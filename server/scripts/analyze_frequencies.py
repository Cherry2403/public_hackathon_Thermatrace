import pandas as pd

CSV_FILE = "WKP_meetwaarden_20260424202917.csv"

df = pd.read_csv(CSV_FILE, sep=";", low_memory=False)

# Filter to temperature measurements only
temp = df[df["GrootheidCode"].astype(str).str.strip() == "T"].copy()
temp["Begindatum"] = pd.to_datetime(temp["Begindatum"], errors="coerce")
temp = temp.dropna(subset=["Begindatum"])

# Calculate interval stats per unique location
rows = []
for loc, group in temp.groupby("MeetobjectLokaalID"):
    group = group.sort_values("Begindatum")
    diffs = group["Begindatum"].diff().dt.days.dropna()
    if len(diffs) > 0:
        rows.append(
            {
                "LocationID": loc,
                "Records": len(group),
                "Median_days": diffs.median(),
                "Mean_days": round(diffs.mean(), 1),
                "Min_days": diffs.min(),
                "Max_days": diffs.max(),
            }
        )

summary = pd.DataFrame(rows).sort_values("Median_days")

print("=== Per-location collection frequency (days between measurements) ===")
print(summary.to_string(index=False))
print()

all_diffs = (
    temp.sort_values("Begindatum")
    .groupby("MeetobjectLokaalID")["Begindatum"]
    .diff()
    .dt.days.dropna()
)

print("=== Overall stats across all locations ===")
print(f"  Mean interval:   {all_diffs.mean():.1f} days")
print(f"  Median interval: {all_diffs.median():.0f} days")
print(f"  Min interval:    {all_diffs.min():.0f} days")
print(f"  Max interval:    {all_diffs.max():.0f} days")
print()

fastest = summary.loc[summary["Median_days"].idxmin(), "LocationID"]
slowest = summary.loc[summary["Median_days"].idxmax(), "LocationID"]
print(
    f"  Most frequent location:  {fastest} ({summary['Median_days'].min():.0f} day median)"
)
print(
    f"  Least frequent location: {slowest} ({summary['Median_days'].max():.0f} day median)"
)
