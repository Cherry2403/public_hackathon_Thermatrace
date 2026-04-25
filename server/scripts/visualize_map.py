import pandas as pd
import folium

DATACENTERS_FILE = "datacenters_coordinates.csv"
LINKS_FILE = "sensors_linked_to_datacenters.csv"
OUTPUT_FILE = "map_test.html"
RADIUS_KM = 1.0

# Pick 2 datacenters to visualise
TEST_DCS = ["Dataplace Arnhem", "Cellnex Datatower Amsterdam"]

datacenters = pd.read_csv(DATACENTERS_FILE)
links = pd.read_csv(LINKS_FILE)

datacenters = datacenters[datacenters["datacenter_name"].isin(TEST_DCS)]
links = links[links["datacenter_name"].isin(TEST_DCS)]
sensors = links[
    ["MeetobjectLokaalID", "Omschrijving", "Latitude_WGS84", "Longitude_WGS84"]
].drop_duplicates()

# Centre on mean of the two datacenters
centre_lat = datacenters["latitude"].mean()
centre_lon = datacenters["longitude"].mean()

m = folium.Map(location=[centre_lat, centre_lon], zoom_start=8)

for _, dc in datacenters.iterrows():
    folium.CircleMarker(
        location=[dc["latitude"], dc["longitude"]],
        radius=10,
        color="#e63946",
        fill=True,
        fill_color="#e63946",
        fill_opacity=0.9,
        tooltip=dc["datacenter_name"],
    ).add_to(m)

    folium.Circle(
        location=[dc["latitude"], dc["longitude"]],
        radius=RADIUS_KM * 1000,
        color="#e63946",
        fill=False,
        weight=1,
    ).add_to(m)

for _, s in sensors.iterrows():
    folium.CircleMarker(
        location=[s["Latitude_WGS84"], s["Longitude_WGS84"]],
        radius=6,
        color="#2a9d8f",
        fill=True,
        fill_color="#2a9d8f",
        fill_opacity=0.8,
        tooltip=f"{s['MeetobjectLokaalID']}: {s['Omschrijving']}",
    ).add_to(m)

m.save(OUTPUT_FILE)
print(f"Saved {OUTPUT_FILE} — {len(datacenters)} datacenters, {len(sensors)} sensors")
