import pandas as pd
from rd2wgs84 import RD_to_WGS84

CSV_FILE = "WKP_meetwaarden_20260424202917.csv"
OUTPUT_FILE = "WKP_meetwaarden_wgs84.csv"

print("Reading CSV...")
df = pd.read_csv(CSV_FILE, sep=";", low_memory=False)

x_col = "MeetobjectGeometriePuntX_RD"
y_col = "MeetobjectGeometriePuntY_RD"

x = pd.to_numeric(df[x_col], errors="coerce")
y = pd.to_numeric(df[y_col], errors="coerce")

valid = x.notna() & y.notna()
print(f"Converting {valid.sum()} of {len(df)} records (rest have no coordinates)...")

lat = pd.Series([None] * len(df), dtype=float)
lon = pd.Series([None] * len(df), dtype=float)

for i in df.index[valid]:
    result = RD_to_WGS84(x[i], y[i])
    lat[i] = result[0]
    lon[i] = result[1]

df.insert(df.columns.get_loc(x_col) + 2, "Latitude_WGS84", lat)
df.insert(df.columns.get_loc(x_col) + 3, "Longitude_WGS84", lon)

print(f"Writing output to {OUTPUT_FILE}...")
df.to_csv(OUTPUT_FILE, sep=";", index=False)
print("Done.")
