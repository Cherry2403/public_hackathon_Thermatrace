import pandas as pd
import numpy as np

SENSORS_FILE = "WKP_meetwaarden_wgs84.csv"
DATACENTERS_FILE = "datacenters_coordinates.csv"
OUTPUT_FILE = "sensors_linked_to_datacenters.csv"
RADIUS_KM = 1.0


def haversine(lat1, lon1, lat2, lon2):
    """Vectorised haversine distance (km) between point (lat1, lon1)
    and arrays of points (lat2, lon2)."""
    R = 6371.0
    lat1, lon1, lat2, lon2 = map(np.radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = np.sin(dlat / 2) ** 2 + np.cos(lat1) * np.cos(lat2) * np.sin(dlon / 2) ** 2
    return R * 2 * np.arcsin(np.sqrt(a))


print("Loading data...")
sensors_df = pd.read_csv(SENSORS_FILE, sep=";", low_memory=False)
datacenters_df = pd.read_csv(DATACENTERS_FILE)

# Deduplicate sensors to unique locations
unique_sensors = (
    sensors_df[
        ["MeetobjectLokaalID", "Omschrijving", "Latitude_WGS84", "Longitude_WGS84"]
    ]
    .drop_duplicates(subset="MeetobjectLokaalID")
    .dropna(subset=["Latitude_WGS84", "Longitude_WGS84"])
    .reset_index(drop=True)
)
print(f"  {len(unique_sensors)} unique sensor locations")
print(f"  {len(datacenters_df)} datacenters")

sensor_lats = unique_sensors["Latitude_WGS84"].to_numpy()
sensor_lons = unique_sensors["Longitude_WGS84"].to_numpy()

# For each datacenter, find sensors within radius
results = []
for _, dc in datacenters_df.iterrows():
    if not dc["latitude"] or not dc["longitude"]:
        continue

    distances = haversine(dc["latitude"], dc["longitude"], sensor_lats, sensor_lons)
    nearby = unique_sensors[distances <= RADIUS_KM].copy()

    if nearby.empty:
        continue

    nearby["datacenter_name"] = dc["datacenter_name"]
    nearby["datacenter_city"] = dc["city"]
    nearby["datacenter_address"] = dc["address"]
    nearby["datacenter_lat"] = dc["latitude"]
    nearby["datacenter_lon"] = dc["longitude"]
    nearby["distance_km"] = np.round(distances[distances <= RADIUS_KM], 4)
    results.append(nearby)

if results:
    output = pd.concat(results, ignore_index=True)
    output = output[
        [
            "datacenter_name",
            "datacenter_city",
            "datacenter_address",
            "datacenter_lat",
            "datacenter_lon",
            "MeetobjectLokaalID",
            "Omschrijving",
            "Latitude_WGS84",
            "Longitude_WGS84",
            "distance_km",
        ]
    ]
    output.to_csv(OUTPUT_FILE, index=False)

    print("\nResults:")
    print(f"  {len(output)} sensor-datacenter links found")
    print(
        f"  {output['datacenter_name'].nunique()} datacenters have at least one sensor within {RADIUS_KM}km"
    )
    print(f"  {output['MeetobjectLokaalID'].nunique()} unique sensors linked")
    print("\nPer datacenter:")
    summary = (
        output.groupby("datacenter_name")["MeetobjectLokaalID"]
        .count()
        .rename("sensors_within_1km")
        .sort_values(ascending=False)
    )
    print(summary.to_string())
    print(f"\nOutput written to {OUTPUT_FILE}")
else:
    print("No sensors found within radius of any datacenter.")
