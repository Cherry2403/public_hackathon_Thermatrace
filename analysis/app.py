"""
Thermal Water Temperature Dashboard
This Streamlit application monitors water temperature anomalies using Landsat satellite data.
It analyzes thermal hotspots by comparing outlet temperatures against background reference areas.
"""

# Import necessary libraries
import ee  # Google Earth Engine for satellite data access
import streamlit as st  # Web framework for interactive dashboards
import pandas as pd  # Data manipulation and analysis
import folium  # Interactive map visualization
from streamlit_folium import st_folium  # Streamlit wrapper for Folium maps
import os  # Operating system utilities
from dotenv import load_dotenv  # Load environment variables from .env file

import numpy as np  # Numerical computations
from sklearn.linear_model import Ridge  # Machine learning for interpolation
import matplotlib.pyplot as plt  # Data visualization





# Load environment variables from .env file
load_dotenv()

# ==================== CONFIGURATION ====================
# Retrieve configuration parameters from environment variables
PROJECT_ID = os.getenv("PROJECT_ID")  # Google Earth Engine project ID

LON = float(os.getenv("LON"))  # Default longitude for analysis location
LAT = float(os.getenv("LAT"))  # Default latitude for analysis location

# Initialize session state for coordinates (allows interactive map clicks to update)
if "lat" not in st.session_state:
    st.session_state.lat = LAT

if "lon" not in st.session_state:
    st.session_state.lon = LON

# Date range and thresholds for analysis
START_DATE = os.getenv("START_DATE")  # Analysis start date (format: YYYY-MM-DD)
END_DATE = os.getenv("END_DATE")  # Analysis end date

# Temperature thresholds for risk assessment
ABS_TEMP_LIMIT_C = float(os.getenv("ABS_TEMP_LIMIT_C"))  # Absolute temperature threshold (°C)
DELTA_LIMIT_C = float(os.getenv("DELTA_LIMIT_C"))  # Temperature difference threshold (°C)

# ==================== PAGE CONFIGURATION ====================
# Configure Streamlit page settings (title, layout)
st.set_page_config(page_title="Thermal Water Dashboard", layout="wide")

# ==================== GOOGLE EARTH ENGINE SETUP ====================
@st.cache_resource
def init_gee():
    """
    Initialize Google Earth Engine (GEE) connection.
    Uses cached initialization to avoid repeated authentication.
    """
    ee.Authenticate()  # Authenticate using stored credentials
    ee.Initialize(project=PROJECT_ID)  # Initialize with project ID

init_gee()

# ==================== HELPER FUNCTIONS ====================
def add_ee_layer(self, ee_object, vis_params, name):
    """
    Add Earth Engine image layer to Folium map.
    Converts EE objects to map tiles and adds them as interactive layers.
    
    Args:
        self: Folium map object
        ee_object: Earth Engine Geometry, Feature, FeatureCollection, or Image
        vis_params: Dictionary with visualization parameters (palette, min, max, color)
        name: Layer name to display in map controls
    """
    # If object is a Geometry / Feature / FeatureCollection, paint it onto an empty image
    if isinstance(ee_object, ee.geometry.Geometry):
        ee_object = ee.Image().byte().paint(
            featureCollection=ee.FeatureCollection([ee.Feature(ee_object)]),
            color=1,
            width=3,
        )
        vis_params = {
            "palette": [vis_params.get("color", "white")]
        }

    elif isinstance(ee_object, ee.feature.Feature):
        ee_object = ee.Image().byte().paint(
            featureCollection=ee.FeatureCollection([ee_object]),
            color=1,
            width=3,
        )
        vis_params = {
            "palette": [vis_params.get("color", "white")]
        }

    elif isinstance(ee_object, ee.featurecollection.FeatureCollection):
        ee_object = ee.Image().byte().paint(
            featureCollection=ee_object,
            color=1,
            width=3,
        )
        vis_params = {
            "palette": [vis_params.get("color", "white")]
        }

    else:
        ee_object = ee.Image(ee_object)

    # Get map tiles from Earth Engine
    map_id_dict = ee_object.getMapId(vis_params)

    # Add tiles as layer to Folium map
    folium.raster_layers.TileLayer(
        tiles=map_id_dict["tile_fetcher"].url_format,
        attr="Google Earth Engine",
        name=name,
        overlay=True,
        control=True,
    ).add_to(self)

# Register custom method on Folium Map class
folium.Map.add_ee_layer = add_ee_layer


# ==================== SIDEBAR CONTROLS ====================
# Configure sidebar dashboard title and instructions
st.sidebar.title("Thermal Hotspot Dashboard")

st.sidebar.info("Click anywhere on the map to move the analysis point.")

# Input controls for latitude/longitude
lat = st.sidebar.number_input(
    "Latitude",
    value=float(st.session_state.lat),
    format="%.6f",
    key="lat_input",
)

lon = st.sidebar.number_input(
    "Longitude",
    value=float(st.session_state.lon),
    format="%.6f",
    key="lon_input",
)

# Button to apply manually typed coordinates
if st.sidebar.button("Use typed coordinates"):
    st.session_state.lat = lat
    st.session_state.lon = lon
    st.rerun()  # Refresh page with new coordinates

# Get current coordinates from session state
lat = st.session_state.lat
lon = st.session_state.lon

# Date range filters
start_date = st.sidebar.date_input("Start date", value=pd.to_datetime(START_DATE))
end_date = st.sidebar.date_input("End date", value=pd.to_datetime(END_DATE))

# Satellite imagery filters and display settings
cloud_limit = st.sidebar.slider("Max cloud cover", 0, 100, 40)  # Filter out cloudy scenes
temp_min = st.sidebar.slider("Map min temp °C", 0, 30, 5)  # Map color scale minimum
temp_max = st.sidebar.slider("Map max temp °C", 10, 40, 30)  # Map color scale maximum

# ==================== ANALYSIS GEOMETRY SETUP ====================
# Define geographic regions for analysis
site = ee.Geometry.Point([lon, lat])  # Central analysis point
analysis_buffer = site.buffer(500)  # 500m radius for satellite data selection
outlet_buffer = site.buffer(300)  # Outlet zone (thermal hotspot area)
background_buffer = analysis_buffer.difference(site.buffer(200))  # Reference area outside hotspot


# ==================== DATA PROCESSING FUNCTIONS ====================
def get_observation_dataframe(collection, outlet_buffer, background_buffer):
    """
    Extract temperature observations from Landsat image collection.
    Calculates outlet and background temperatures for each satellite overpass.
    
    Args:
        collection: Earth Engine ImageCollection with processed Landsat data
        outlet_buffer: Geometry of hotspot outlet zone
        background_buffer: Geometry of reference background area
        
    Returns:
        DataFrame with columns: date, satellite, cloud_cover, outlet_temp_c, 
        background_temp_c, delta_temp_c
    """
    def add_stats(image):
        """Extract statistics for a single Landsat image."""
        # Select water temperature band and apply water mask
        water_temp_img = image.select("water_temp_c").updateMask(image.select("water_mask"))

        # Calculate mean temperature in outlet zone
        outlet_mean = water_temp_img.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=outlet_buffer,
            scale=100,
            maxPixels=1e9,
            bestEffort=True,
        ).get("water_temp_c")

        # Calculate mean temperature in background reference zone
        background_mean = water_temp_img.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=background_buffer,
            scale=100,
            maxPixels=1e9,
            bestEffort=True,
        ).get("water_temp_c")

        # Check if both zones have valid data
        has_data = ee.Algorithms.If(
            ee.Algorithms.IsEqual(outlet_mean, None),
            False,
            ee.Algorithms.If(
                ee.Algorithms.IsEqual(background_mean, None),
                False,
                True,
            ),
        )

        # Calculate temperature difference (outlet - background)
        delta = ee.Algorithms.If(
            has_data,
            ee.Number(outlet_mean).subtract(ee.Number(background_mean)),
            None,
        )

        # Add computed statistics to image as properties
        return image.set({
            "date": image.date().format("YYYY-MM-dd"),
            "satellite": image.get("SPACECRAFT_ID"),
            "cloud_cover": image.get("CLOUD_COVER"),
            "outlet_temp_c": outlet_mean,
            "background_temp_c": background_mean,
            "delta_temp_c": delta,
            "has_data": has_data,
        })

    # Process all images and filter for valid data
    processed = collection.map(add_stats).filter(ee.Filter.eq("has_data", True))

    # Convert image properties to feature collection
    features = processed.map(
        lambda img: ee.Feature(None, {
            "date": img.get("date"),
            "satellite": img.get("satellite"),
            "cloud_cover": img.get("cloud_cover"),
            "outlet_temp_c": img.get("outlet_temp_c"),
            "background_temp_c": img.get("background_temp_c"),
            "delta_temp_c": img.get("delta_temp_c"),
        })
    )

    # Extract data from Earth Engine to local Python
    rows = features.getInfo()["features"]
    data = [row["properties"] for row in rows]

    # Create pandas DataFrame
    df = pd.DataFrame(data)

    if df.empty:
        return df

    # Parse dates and sort chronologically
    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values("date").reset_index(drop=True)

    return df

def build_daily_interpolation(df):
    """
    Build daily temperature interpolation from sparse satellite observations.
    Uses linear interpolation + Ridge regression to estimate temperatures on days without data.
    
    Args:
        df: DataFrame with satellite observations (columns: date, outlet_temp_c, 
            background_temp_c, delta_temp_c)
            
    Returns:
        DataFrame with daily records including interpolated/predicted values and risk flags
    """
    # Create daily date range spanning entire observation period
    daily = pd.DataFrame({
        "date": pd.date_range(df["date"].min(), df["date"].max(), freq="D")
    })

    # Merge observations into daily dataframe
    obs = df[["date", "outlet_temp_c", "background_temp_c", "delta_temp_c"]].copy()
    daily = daily.merge(obs, on="date", how="left")

    # Add seasonal features (day of year in sine/cosine form for model)
    daily["day_of_year"] = daily["date"].dt.dayofyear
    daily["sin_season"] = np.sin(2 * np.pi * daily["day_of_year"] / 365.25)
    daily["cos_season"] = np.cos(2 * np.pi * daily["day_of_year"] / 365.25)

    # Linear interpolation of observed values, then forward/backward fill gaps
    daily["background_interp_c"] = daily["background_temp_c"].interpolate("linear").bfill().ffill()
    daily["delta_interp_c"] = daily["delta_temp_c"].interpolate("linear").bfill().ffill()

    # Train Ridge regression model on observed background temperatures
    train = daily.dropna(subset=["background_temp_c"]).copy()

    if len(train) >= 3:  # Need minimum samples for model training
        # Features: day of year + seasonal sine/cosine
        X = train[["day_of_year", "sin_season", "cos_season"]]
        y = train["background_temp_c"]

        # Ridge regression with weak regularization
        model = Ridge(alpha=1.0)
        model.fit(X, y)

        # Predict background temperature for all days
        daily["background_model_c"] = model.predict(
            daily[["day_of_year", "sin_season", "cos_season"]]
        )

        # Blend interpolation (65%) with seasonal model (35%)
        daily["background_pred_c"] = (
            0.65 * daily["background_interp_c"]
            + 0.35 * daily["background_model_c"]
        )
    else:
        # Not enough data for model - use interpolation only
        daily["background_pred_c"] = daily["background_interp_c"]

    # Use interpolated delta directly as prediction
    daily["delta_pred_c"] = daily["delta_interp_c"]
    
    # Calculate outlet temperature as background + delta
    daily["outlet_pred_c"] = daily["background_pred_c"] + daily["delta_pred_c"]

    # ==================== RISK ASSESSMENT ====================
    # Identify days exceeding temperature thresholds
    daily["absolute_temp_flag"] = daily["outlet_pred_c"] >= ABS_TEMP_LIMIT_C
    daily["delta_temp_flag"] = daily["delta_pred_c"] >= DELTA_LIMIT_C

    # Assign risk level based on threshold violations
    # HIGH: Both thresholds exceeded
    # MEDIUM: Either threshold exceeded
    # LOW: Neither threshold exceeded
    daily["risk_level"] = np.select(
        [
            daily["absolute_temp_flag"] & daily["delta_temp_flag"],
            daily["absolute_temp_flag"] | daily["delta_temp_flag"],
        ],
        ["HIGH", "MEDIUM"],
        default="LOW",
    )

    return daily


# ==================== LANDSAT IMAGE PROCESSING ====================
def mask_landsat(image):
    """
    Remove cloud and shadow pixels from Landsat image.
    Uses QA_PIXEL quality assurance band to mask unreliable pixels.
    
    Args:
        image: Earth Engine Landsat Collection 2 Level 2 image
        
    Returns:
        Image with cloud/shadow pixels masked out
    """
    qa = image.select("QA_PIXEL")
    # Bitwise AND operations to check quality flags
    mask = (
        qa.bitwiseAnd(1 << 4).eq(0)  # Cloud shadow bit
        .And(qa.bitwiseAnd(1 << 3).eq(0))  # Cloud bit
        .And(qa.bitwiseAnd(1 << 2).eq(0))  # Cloud confidence
        .And(qa.bitwiseAnd(1 << 1).eq(0))  # Cirrus clouds
    )
    return image.updateMask(mask)

def add_temperature(image):
    """
    Convert thermal band (ST_B10) to water temperature in Celsius.
    Uses Landsat Level 2 radiometric rescaling formula.
    
    Args:
        image: Earth Engine Landsat image
        
    Returns:
        Image with added 'water_temp_c' band
    """
    # Convert digital numbers to top-of-atmosphere radiance, then to brightness temperature
    temp_k = image.select("ST_B10").multiply(0.00341802).add(149.0)
    # Convert Kelvin to Celsius
    temp_c = temp_k.subtract(273.15).rename("water_temp_c")
    return image.addBands(temp_c)

def add_water_mask(image):
    """
    Create water/non-water mask using NDWI (Normalized Difference Water Index).
    NDWI = (Green - NIR) / (Green + NIR). Water has high NDWI values.
    
    Args:
        image: Earth Engine Landsat image (must include SR_B3 green, SR_B5 NIR bands)
        
    Returns:
        Image with added 'NDWI' and 'water_mask' bands
    """
    # Apply radiometric rescaling to reflectance bands
    green = image.select("SR_B3").multiply(0.0000275).add(-0.2)
    nir = image.select("SR_B5").multiply(0.0000275).add(-0.2)
    
    # Calculate NDWI
    ndwi = green.subtract(nir).divide(green.add(nir)).rename("NDWI")
    
    # Water mask: pixels with NDWI > -0.2, dilated by 1 pixel
    water_mask = ndwi.gt(-0.2).rename("water_mask").focal_max(radius=1)
    
    return image.addBands(ndwi).addBands(water_mask)

def prepare_image(image):
    """
    Prepare Landsat image for analysis (cloud masking, temperature extraction, water detection).
    
    Args:
        image: Raw Landsat image
        
    Returns:
        Processed image with water temperature and masks
    """
    return add_water_mask(add_temperature(mask_landsat(image)))


# ==================== LANDSAT DATA COLLECTION AND FILTERING ====================
# Query Landsat 8 and 9 Collection 2 Level 2 imagery
# Collection 2 provides atmospherically corrected surface reflectance and temperature data
landsat = (
    ee.ImageCollection("LANDSAT/LC08/C02/T1_L2")  # Landsat 8
    .merge(ee.ImageCollection("LANDSAT/LC09/C02/T1_L2"))  # Landsat 9
    .filterBounds(analysis_buffer)  # Spatial filter: area of interest
    .filterDate(str(start_date), str(end_date))  # Temporal filter: date range
    .filter(ee.Filter.lt("CLOUD_COVER", cloud_limit))  # Quality filter: cloud cover
    .map(prepare_image)  # Apply processing pipeline to each image
)

# Get number of scenes available
count = landsat.size().getInfo()
st.sidebar.write(f"Landsat scenes: **{count}**")

if count == 0:
    st.error("No Landsat scenes found. Increase date range or cloud limit.")
    st.stop()

# Get the most recent image for current visualization
latest = ee.Image(landsat.sort("system:time_start", False).first())


# ==================== EXTRACT LATEST TEMPERATURE OBSERVATIONS ====================
# Select water temperature band and apply water mask
water_temp = latest.select("water_temp_c").updateMask(latest.select("water_mask"))

# Count valid (water) pixels in outlet zone
outlet_valid_pixels = latest.select("water_mask").reduceRegion(
    reducer=ee.Reducer.sum(),
    geometry=outlet_buffer,
    scale=30,
    maxPixels=1e9,
    bestEffort=True,
).get("water_mask").getInfo()

st.sidebar.write("Outlet water-mask pixels:", outlet_valid_pixels)

# Get NDWI (normalized difference water index) for visualization
ndwi = latest.select("NDWI")

# Calculate mean water temperature in outlet zone
outlet_temp = water_temp.reduceRegion(
    reducer=ee.Reducer.mean(),
    geometry=outlet_buffer,
    scale=100,
    maxPixels=1e9,
    bestEffort=True,
).get("water_temp_c").getInfo()

# Calculate mean water temperature in background reference zone
background_temp = water_temp.reduceRegion(
    reducer=ee.Reducer.mean(),
    geometry=background_buffer,
    scale=100,
    maxPixels=1e9,
    bestEffort=True,
).get("water_temp_c").getInfo()

# Calculate temperature anomaly (outlet - background)
delta_temp = (
    outlet_temp - background_temp
    if outlet_temp is not None and background_temp is not None
    else None
)

def temp_stats(image, geometry):
    """
    Calculate comprehensive temperature statistics (min, max, mean, std dev).
    
    Args:
        image: Temperature image band
        geometry: Area to reduce over
        
    Returns:
        Dictionary with min, max, mean, std dev values
    """
    stats = image.reduceRegion(
        reducer=ee.Reducer.minMax()
            .combine(ee.Reducer.mean(), sharedInputs=True)
            .combine(ee.Reducer.stdDev(), sharedInputs=True),
        geometry=geometry,
        scale=100,
        maxPixels=1e9,
        bestEffort=True,
    ).getInfo()
    return stats

# Get statistics for outlet and background zones
outlet_stats = temp_stats(water_temp, outlet_buffer)
background_stats = temp_stats(water_temp, background_buffer)

# Display detailed statistics
st.write("Outlet stats", outlet_stats)
st.write("Background stats", background_stats)



# ==================== RISK ASSESSMENT ====================
# Determine risk level based on latest observations
risk = "LOW"
if outlet_temp is not None and delta_temp is not None:
    # HIGH risk: Both high absolute temperature AND significant anomaly
    if outlet_temp >= 25 and delta_temp >= 2:
        risk = "HIGH"
    # MEDIUM risk: Either high temperature OR significant anomaly
    elif outlet_temp >= 25 or delta_temp >= 2:
        risk = "MEDIUM"

# ==================== MAIN DASHBOARD ====================
st.title("🌊 Landsat Water Temperature Dashboard")
st.caption("Demo location: Westeinderplassen")

# Display key metrics in columns
c1, c2, c3, c4 = st.columns(4)
c1.metric("Outlet temp °C", f"{outlet_temp:.2f}" if outlet_temp is not None else "No data")
c2.metric("Background temp °C", f"{background_temp:.2f}" if background_temp is not None else "No data")
c3.metric("Delta °C", f"{delta_temp:.2f}" if delta_temp is not None else "No data")
c4.metric("Risk level", risk)


# ==================== INTERACTIVE MAP VISUALIZATION ====================
# Create Folium map centered on analysis point
m = folium.Map(location=[lat, lon], zoom_start=13, tiles="OpenStreetMap")

# Add satellite imagery basemap
folium.TileLayer(
    tiles="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attr="Esri",
    name="Satellite",
    overlay=False,
    control=True,
).add_to(m)

# Add Earth Engine layers
# Layer 1: Landsat water temperature with custom color scale
m.add_ee_layer(
    water_temp,
    {
        "min": temp_min,
        "max": temp_max,
        "palette": ["blue", "cyan", "yellow", "orange", "red"],
    },
    "Landsat water temperature °C",
)

# Layer 2: NDWI (water index) - shows water/vegetation distinction
m.add_ee_layer(
    ndwi,
    {
        "min": -0.5,
        "max": 0.8,
        "palette": ["brown", "white", "blue"],
    },
    "NDWI",
)

# Layer 3: Analysis geometry buffers for reference
m.add_ee_layer(analysis_buffer, {"color": "white"}, "500m analysis")
m.add_ee_layer(outlet_buffer, {"color": "red"}, "Outlet zone")
m.add_ee_layer(background_buffer, {"color": "blue"}, "Background zone")

# Add marker at analysis point with location info
folium.Marker(
    [lat, lon],
    popup=f"Analysis point<br>Lat: {lat:.6f}<br>Lon: {lon:.6f}",
    tooltip="Current analysis point",
    icon=folium.Icon(color="red", icon="tint", prefix="fa"),
).add_to(m)

# Add layer control to toggle map layers on/off
folium.LayerControl().add_to(m)

# Render map and capture click events
map_data = st_folium(
    m,
    width=None,
    height=750,
    returned_objects=["last_clicked"],
)

# Update coordinates if user clicked on map
if map_data and map_data.get("last_clicked"):
    clicked_lat = map_data["last_clicked"]["lat"]
    clicked_lon = map_data["last_clicked"]["lng"]

    # Only rerun if coordinates changed significantly
    if (
        abs(clicked_lat - st.session_state.lat) > 1e-6
        or abs(clicked_lon - st.session_state.lon) > 1e-6
    ):
        st.session_state.lat = clicked_lat
        st.session_state.lon = clicked_lon
        st.rerun()





# ==================== TIME-SERIES ANALYSIS ====================
st.divider()
st.subheader("📈 Thermal time-series and interpolation")

# Extract historical observations from all Landsat scenes
obs_df = get_observation_dataframe(landsat, outlet_buffer, background_buffer)

if obs_df.empty:
    st.warning("No valid historical water-temperature observations found for the selected filters.")
else:
    # Build daily interpolated dataset
    daily_df = build_daily_interpolation(obs_df)

    # Create time-series plot
    fig, ax = plt.subplots(figsize=(14, 6))

    # Plot predicted temperature series
    ax.plot(
        daily_df["date"],
        daily_df["outlet_pred_c"],
        label="Predicted outlet temp",
    )

    ax.plot(
        daily_df["date"],
        daily_df["background_pred_c"],
        label="Predicted background temp",
    )

    # Overlay actual satellite observations as scatter points
    ax.scatter(
        obs_df["date"],
        obs_df["outlet_temp_c"],
        label="Landsat outlet observations",
    )

    ax.scatter(
        obs_df["date"],
        obs_df["background_temp_c"],
        label="Landsat background observations",
    )

    # Add threshold line for reference
    ax.axhline(
        ABS_TEMP_LIMIT_C,
        linestyle="--",
        label=f"{ABS_TEMP_LIMIT_C:.1f}°C absolute threshold",
    )

    ax.set_title("Westeinderplassen thermal interpolation demo")
    ax.set_xlabel("Date")
    ax.set_ylabel("Temperature °C")
    ax.legend()
    ax.grid(True, alpha=0.3)

    st.pyplot(fig)

    # Display latest interpolated values in table
    st.subheader("Latest interpolated values")
    st.dataframe(
        daily_df.tail(10)[
            [
                "date",
                "outlet_pred_c",
                "background_pred_c",
                "delta_pred_c",
                "risk_level",
            ]
        ],
        use_container_width=True,
    )

    # ==================== DATA EXPORT ====================
    # Provide download options for analysis data
    st.download_button(
        "Download Landsat observations CSV",
        obs_df.to_csv(index=False),
        file_name="westeinderplassen_landsat_observations.csv",
        mime="text/csv",
    )

    st.download_button(
        "Download daily interpolation CSV",
        daily_df.to_csv(index=False),
        file_name="westeinderplassen_daily_interpolation.csv",
        mime="text/csv",
    )

# ==================== DISCLAIMER ====================
st.info(
    "Landsat thermal information is approximately 100 m native resolution, resampled to 30 m. "
    "This dashboard is for screening, not legal proof."
)