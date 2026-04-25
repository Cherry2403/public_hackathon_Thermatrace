import pandas as pd

CSV_FILE = "WKP_meetwaarden_20260424202917.csv"

df = pd.read_csv(CSV_FILE, sep=";", low_memory=False)

def filter_by_location(location_id: str) -> pd.DataFrame:
    """
    Filter rows by location ID.
    Matches against MeetobjectLokaalID (e.g. '9032')
    or MeetobjectCode (e.g. 'NL02_9032').
    """
    mask = (
        (df["MeetobjectLokaalID"].astype(str) == str(location_id)) |
        (df["MeetobjectCode"].astype(str) == str(location_id))
    )
    return df[mask]


if __name__ == "__main__":
    location_id = input("Enter location ID (e.g. '9032' or 'NL02_9032'): ").strip()
    result = filter_by_location(location_id)

    if result.empty:
        print(f"No records found for location ID: {location_id}")
    else:
        print(f"Found {len(result)} records for location ID: {location_id}")
        print(result.to_string(index=False))
