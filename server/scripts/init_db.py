"""
Database initialization script.
Run once to set up db.duckdb with the required schema.
Not part of the backend application code.

Usage: .venv/bin/python3 scripts/init_db.py
"""

import duckdb

DB_PATH = "data/db.duckdb"


def init_db():
    con = duckdb.connect(DB_PATH)

    con.execute("""
        CREATE TABLE IF NOT EXISTS measurement_types (
            id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name        VARCHAR NOT NULL UNIQUE,
            unit        VARCHAR NOT NULL,
            description VARCHAR
        )
    """)

    con.execute("""
        CREATE TABLE IF NOT EXISTS datacenters (
            id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name        VARCHAR NOT NULL,
            year_built  INTEGER,
            address     VARCHAR,
            country     VARCHAR NOT NULL,
            lat         DOUBLE NOT NULL,
            lon         DOUBLE NOT NULL
        )
    """)

    con.execute("""
        CREATE TABLE IF NOT EXISTS sensors (
            id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name         VARCHAR NOT NULL,
            organization VARCHAR,
            country      VARCHAR NOT NULL,
            lat          DOUBLE NOT NULL,
            lon          DOUBLE NOT NULL
        )
    """)

    con.execute("""
        CREATE TABLE IF NOT EXISTS measurements (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            sensor_id           UUID NOT NULL REFERENCES sensors(id),
            measurement_type_id UUID NOT NULL REFERENCES measurement_types(id),
            measured_at         BIGINT NOT NULL,
            value               DOUBLE,
            limit_qualifier     VARCHAR,
            quality_flag        VARCHAR
        )
    """)

    # Haversine distance macro (returns km)
    con.execute("""
        CREATE OR REPLACE MACRO haversine_km(lat1, lon1, lat2, lon2) AS
            2 * 6371 * asin(sqrt(
                sin(radians((lat2 - lat1) / 2)) ^ 2 +
                cos(radians(lat1)) * cos(radians(lat2)) *
                sin(radians((lon2 - lon1) / 2)) ^ 2
            ))
    """)

    # Seed known measurement types
    con.execute("""
        INSERT INTO measurement_types (name, unit, description)
        SELECT 'temperature', 'C', 'Water temperature in degrees Celsius'
        WHERE NOT EXISTS (
            SELECT 1 FROM measurement_types WHERE name = 'temperature'
        )
    """)

    print(f"Database initialized at {DB_PATH}")
    con.close()


if __name__ == "__main__":
    init_db()
