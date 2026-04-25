# 🌊 Thermal Water Temperature Dashboard

A Streamlit-based interactive dashboard for monitoring water temperature anomalies using satellite thermal data from Landsat. This application analyzes thermal hotspots by comparing outlet temperatures against background reference areas.

## Overview

This dashboard helps detect and track thermal anomalies in water bodies, such as:
- Power plant cooling water discharge zones
- Industrial waste heat locations
- Other thermal pollution hotspots

By leveraging satellite thermal imaging from Landsat 8 and 9, the system provides:
- **Real-time thermal monitoring** via Landsat satellite data
- **Historical analysis** with daily interpolation
- **Risk assessment** based on customizable temperature thresholds
- **Interactive mapping** to explore results geographically

## Features

### 🗺️ Interactive Map Visualization
- Click anywhere on the map to change the analysis location
- Multiple overlay layers:
  - **Water Temperature**: Landsat thermal band with color-coded scale
  - **NDWI (Water Index)**: Shows water vs. vegetation distinction
  - **Analysis Zones**: Visual boundaries for outlet and background areas
  - **Satellite Imagery**: Reference basemap

### 📊 Temperature Analysis
- **Outlet Temperature**: Mean water temperature in hotspot zone
- **Background Temperature**: Reference temperature from surrounding area
- **Delta (ΔT)**: Temperature anomaly (outlet - background)
- **Risk Level**: HIGH/MEDIUM/LOW classification

### 📈 Time-Series Interpolation
- Historical temperature observations from Landsat overpasses
- Daily temperature predictions using:
  - Linear interpolation between observations
  - Ridge regression seasonal modeling
  - Blended predictions for robustness
- Risk level tracking over time

### 📥 Data Export
- Download raw Landsat observations as CSV
- Download daily interpolated temperature series
- Use exported data for further analysis

## Requirements

- Python 3.8+
- Google Earth Engine account (free) with authentication
- Internet connection

## Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd thermal-demo
```

### 2. Create Virtual Environment
```bash
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

Or manually install:
```bash
pip install streamlit streamlit-folium pandas folium scikit-learn matplotlib python-dotenv google-auth-httplib2 google-auth-oauthlib google-cloud-storage earthengine-api
```

### 4. Google Earth Engine Setup

1. Create a Google Earth Engine account:
   - Visit [https://earthengine.google.com/](https://earthengine.google.com/)
   - Click "Sign Up" and complete registration

2. Authenticate with Earth Engine:
   ```bash
   earthengine authenticate
   ```
   This opens a browser window to authorize the application.

### 5. Configure Environment Variables

Create a `.env` file in the project root:
```env
PROJECT_ID=your-google-earth-engine-project-id
LAT=51.9828
LON=4.6432
START_DATE=2023-01-01
END_DATE=2024-12-31
CLOUD_LIMIT=40
ABS_TEMP_LIMIT_C=25
DELTA_LIMIT_C=2
```

**Configuration Parameters:**
- `PROJECT_ID`: Your Google Earth Engine project ID
- `LAT`, `LON`: Default analysis location (latitude, longitude)
- `START_DATE`, `END_DATE`: Date range for historical analysis (YYYY-MM-DD)
- `ABS_TEMP_LIMIT_C`: Absolute temperature threshold for risk (°C)
- `DELTA_LIMIT_C`: Temperature anomaly threshold for risk (°C)

## Usage

### Running the Dashboard
```bash
streamlit run app.py
```

The dashboard will open in your default browser at `http://localhost:8501`

### Navigation

1. **Sidebar Controls**:
   - Enter latitude/longitude manually or click the "Use typed coordinates" button
   - Select date range for analysis
   - Adjust cloud cover tolerance
   - Set temperature scale for map visualization

2. **Interactive Map**:
   - Click anywhere to move the analysis point
   - Toggle map layers on/off using layer control
   - Red circle: Outlet/hotspot zone
   - Blue circle: Background reference zone
   - White circle: 500m analysis area

3. **Key Metrics**:
   - Outlet Temperature: Current water temperature in hotspot
   - Background Temperature: Reference water temperature
   - Delta: Temperature difference
   - Risk Level: Assessment based on thresholds

4. **Time-Series Chart**:
   - View historical temperature trends
   - Compare predicted vs. observed values
   - Identify anomaly periods

5. **Download Data**:
   - Export raw satellite observations
   - Export daily interpolated values for further analysis

## How It Works

### Data Pipeline

1. **Satellite Data Collection**
   - Query Landsat 8 & 9 Collection 2 Level 2 imagery
   - Filter by location, date range, and cloud cover

2. **Image Processing**
   - Remove clouds and shadows using QA bands
   - Calculate water temperature from thermal band (ST_B10)
   - Generate water mask using NDWI (Normalized Difference Water Index)
   - NDWI = (Green - NIR) / (Green + NIR)

3. **Temperature Extraction**
   - Average water temperature in outlet zone (hotspot)
   - Average water temperature in background zone (reference)
   - Calculate temperature anomaly (delta)

4. **Interpolation & Forecasting**
   - Linear interpolation between satellite overpasses
   - Ridge regression for seasonal trend modeling
   - Blend interpolation (65%) with seasonal model (35%)
   - Daily predictions for complete time series

5. **Risk Assessment**
   - **HIGH**: Absolute temp ≥ 25°C AND anomaly ≥ 2°C
   - **MEDIUM**: Absolute temp ≥ 25°C OR anomaly ≥ 2°C
   - **LOW**: Neither threshold exceeded

## Understanding the Analysis Zones

### Outlet Zone (Red)
- 300m radius buffer around analysis point
- Primary area of interest (hotspot location)
- Main thermal anomaly detection zone

### Background Zone (Blue)
- Ring-shaped area between 200m and 500m radius
- Reference area assumed to have "normal" temperatures
- Represents unaffected water body conditions

### Analysis Buffer (White)
- 500m total radius around analysis point
- Used for satellite data selection
- Ensures sufficient imagery coverage

## Interpretation Guide

### Outlet Temperature
- **< 20°C**: Cool/normal water
- **20-25°C**: Moderately warm
- **25-30°C**: Warm, potential concern
- **> 30°C**: High risk

### Delta Temperature (Anomaly)
- **< 1°C**: Minimal anomaly
- **1-2°C**: Moderate anomaly
- **> 2°C**: Significant anomaly

### Risk Levels
- **🟢 LOW**: Normal conditions
- **🟡 MEDIUM**: Monitor situation
- **🔴 HIGH**: Action may be needed

## Troubleshooting

### "No Landsat scenes found"
- Increase the date range (more historical data)
- Increase cloud limit tolerance
- Check if the location has Landsat coverage

### Google Earth Engine authentication fails
- Run `earthengine authenticate` again
- Check internet connection
- Verify Earth Engine account is active

### Map not displaying
- Check browser console for errors
- Ensure coordinates are valid latitude/longitude
- Verify map layers are enabled

### Temperature data shows "No data"
- Insufficient valid water pixels in zone
- Cloud cover too high in available scenes
- Area may not be waterbody

## File Structure

```
thermal-demo/
├── app.py                                    # Main Streamlit application
├── README.md                                 # This file
├── requirements.txt                          # Python dependencies
├── .env                                      # Configuration (create this)
├── westeinderplassen_landsat_observations.csv # Example data
└── westeinderplassen_daily_interpolation.csv  # Example data
```

## Example Locations

### Westeinderplassen (Default)
- Latitude: 51.9828
- Longitude: 4.6432
- Known thermal monitoring location in Netherlands

### Try Other Locations
Enter any latitude/longitude coordinate to analyze other water bodies.

## Performance Notes

- **First load**: Takes 1-2 minutes (Earth Engine data processing)
- **Subsequent loads**: 30-60 seconds (cached GEE initialization)
- **Map interaction**: Clicking updates analysis in ~1-2 seconds
- **Data download**: Large date ranges may take longer

## Limitations

- **Landsat resolution**: ~100m native, resampled to 30m
- **Temporal frequency**: Landsat revisit every 8 days
- **Cloud cover**: Cloudy scenes filtered out, gaps in data
- **Water masking**: NDWI threshold may exclude shallow water
- **Accuracy**: For screening purposes, not legal proof

## Data Sources

- **Satellite Data**: Landsat 8 & 9 Collection 2 Level 2
  - USGS/NASA public dataset
  - Freely available through Google Earth Engine
  
- **Processing**: Google Earth Engine cloud computing platform

## Disclaimer

This dashboard is provided for screening and informational purposes only. The thermal data derived from Landsat satellite imagery is approximately 100m in native resolution and resampled to 30m pixels. This application should not be used as the sole basis for legal, regulatory, or compliance decisions. Always consult with domain experts and conduct ground-truthing for critical applications.

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## License

[Specify your license here]

## Contact

For questions or support, please [contact information].

---

**Last Updated**: 2026-04-25
**Version**: 1.0
