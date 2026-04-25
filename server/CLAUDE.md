# Project Summary

## Product Concept
A monitoring product that tracks water temperature changes in surface water bodies across the Netherlands, spatially associated with data center locations. The goal is to observe and analyse temperature trends in water bodies near DCs.

## Data Sources

### Sensor Measurements
- **Source**: WaterKwaliteitsPortaal (WKP) — `WKP_meetwaarden_20260424202917.csv`
- ~785k measurement records from Dutch surface water monitoring stations
- Coordinates stored in Dutch RD (Rijksdriehoekstelsel) system, converted to WGS84 lat/lon
- Temperature (`GrootheidCode = T`) is the primary parameter of interest
- Collection frequency varies by sensor: typically monthly (~30 days) or bi-weekly (~14 days)

### Data Centers
- **Source**: `location.txt` — a list of 122 Dutch datacenters with names and addresses
- Geocoded using OSM/Nominatim (primary) with PDOK Locatieserver as fallback
- Output: `datacenters_coordinates.csv`

## Spatial Linking
- Sensors are linked to datacenters within a **1km radius** using haversine distance
- 91 of 122 datacenters have at least one nearby sensor
- 201 unique sensors are linked to at least one datacenter
- Output: `sensors_linked_to_datacenters.csv`

## Scripts
| Script | Purpose |
|---|---|
| `filter_by_location.py` | Filter sensor data by location ID |
| `analyse_frequencies.py` | Calculate measurement frequency per sensor location |
| `add_wgs84_columns.py` | Convert RD coordinates to WGS84 lat/lon in the sensor CSV |
| `geocode_datacenters.py` | Parse datacenter list and geocode addresses |
| `link_sensors_to_datacenters.py` | Spatially link sensors to datacenters within 1km |
| `visualise_map.py` | Generate interactive Folium HTML map of all DCs and sensors |

## Key Files
| File | Description |
|---|---|
| `WKP_meetwaarden_wgs84.csv` | Full sensor dataset with WGS84 coordinates added |
| `datacenters_coordinates.csv` | Datacenters with geocoded lat/lon |
| `sensors_linked_to_datacenters.csv` | Sensor–datacenter links within 1km |
| `location_ids.txt` | List of sensor location IDs of interest |
| `rd2wgs84.py` | RD → WGS84 coordinate conversion library |

## Environment
- Python virtual environment at `.venv/`
- Run scripts with `.venv/bin/python3 <script>.py`
