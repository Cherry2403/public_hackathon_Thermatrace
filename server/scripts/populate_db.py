"""
Populate db.duckdb from source CSV files.
Assumes init_db.py has already been run.

Usage: .venv/bin/python3 scripts/populate_db.py
"""

import duckdb
from pathlib import Path

DB_PATH = "data/db.duckdb"
DATA_DIR = Path("data")

MEASUREMENTS_CSV = DATA_DIR / "WKP_meetwaarden_wgs84.csv"
DATACENTERS_CSV = DATA_DIR / "datacenters_coordinates.csv"


def populate_datacenters(con: duckdb.DuckDBPyConnection) -> None:
    con.execute(f"""
        INSERT INTO datacenters (name, address, country, lat, lon)
        SELECT
            datacenter_name,
            address,
            'NL',
            latitude,
            longitude
        FROM read_csv_auto('{DATACENTERS_CSV}', header = true)
    """)
    count = con.execute("SELECT COUNT(*) FROM datacenters").fetchone()[0]
    print(f"  Inserted {count} datacenters")


def populate_sensors(con: duckdb.DuckDBPyConnection) -> None:
    # Group by MeetobjectCode to deduplicate — one row per physical station
    con.execute(f"""
        INSERT INTO sensors (name, organization, country, lat, lon)
        SELECT
            MeetobjectCode,
            ANY_VALUE(WaterbeheerderNaam),
            'NL',
            ANY_VALUE(Latitude_WGS84),
            ANY_VALUE(Longitude_WGS84)
        FROM read_csv_auto('{MEASUREMENTS_CSV}', header = true, delim = ';')
        WHERE GrootheidCode = 'T'
        GROUP BY MeetobjectCode
    """)
    count = con.execute("SELECT COUNT(*) FROM sensors").fetchone()[0]
    print(f"  Inserted {count} sensors")


def populate_measurements(con: duckdb.DuckDBPyConnection) -> None:
    type_id = con.execute(
        "SELECT id FROM measurement_types WHERE name = 'temperature'"
    ).fetchone()[0]

    con.execute(f"""
        INSERT INTO measurements (
            sensor_id,
            measurement_type_id,
            measured_at,
            value,
            limit_qualifier,
            quality_flag
        )
        SELECT
            s.id,
            '{type_id}'::UUID,
            epoch(strptime(
                CASE
                    WHEN raw.Begindatum IS NOT NULL AND raw.Begintijd IS NOT NULL
                        THEN CAST(raw.Begindatum AS VARCHAR) || ' ' || CAST(raw.Begintijd AS VARCHAR)
                    WHEN raw.Einddatum IS NOT NULL AND raw.Eindtijd IS NOT NULL
                        THEN CAST(raw.Einddatum AS VARCHAR) || ' ' || CAST(raw.Eindtijd AS VARCHAR)
                    WHEN raw.Resultaatdatum IS NOT NULL AND raw.Resultaattijd IS NOT NULL
                        THEN CAST(raw.Resultaatdatum AS VARCHAR) || ' ' || CAST(raw.Resultaattijd AS VARCHAR)
                END,
                '%Y-%m-%d %H:%M:%S'
            )),
            TRY_CAST(raw.Numeriekewaarde AS DOUBLE),
            NULLIF(raw.Limietsymbool, ''),
            NULLIF(CAST(raw.KwaliteitsoordeelCode AS VARCHAR), '')
        FROM read_csv_auto('{MEASUREMENTS_CSV}', header = true, delim = ';') AS raw
        JOIN sensors s ON s.name = raw.MeetobjectCode
        WHERE raw.GrootheidCode = 'T'
          AND (
              (raw.Begindatum IS NOT NULL AND raw.Begintijd IS NOT NULL)
              OR (raw.Einddatum IS NOT NULL AND raw.Eindtijd IS NOT NULL)
              OR (raw.Resultaatdatum IS NOT NULL AND raw.Resultaattijd IS NOT NULL)
          )
    """)
    count = con.execute("SELECT COUNT(*) FROM measurements").fetchone()[0]
    print(f"  Inserted {count} measurements")


def populate_db() -> None:
    con = duckdb.connect(DB_PATH)

    print("Populating datacenters...")
    populate_datacenters(con)

    print("Populating sensors...")
    populate_sensors(con)

    print("Populating measurements...")
    populate_measurements(con)

    con.close()
    print("Done.")


if __name__ == "__main__":
    populate_db()
