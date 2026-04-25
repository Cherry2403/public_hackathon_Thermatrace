# app.py

import os
from dotenv import load_dotenv

import ee
import streamlit as st
import pandas as pd
import folium
from streamlit_folium import st_folium

load_dotenv()

PROJECT_ID = os.getenv("PROJECT_ID", "ee-ajaynld13")
LON = float(os.getenv("LON", "4.72975"))
LAT = float(os.getenv("LAT", "52.24287"))
START_DATE = os.getenv("START_DATE", "2023-01-01")
END_DATE = os.getenv("END_DATE", "2026-04-24")
ABS_TEMP_LIMIT_C = float(os.getenv("ABS_TEMP_LIMIT_C", "25.0"))
DELTA_LIMIT_C = float(os.getenv("DELTA_LIMIT_C", "1.0"))

st.set_page_config(page_title="Thermal Water Dashboard", layout="wide")

@st.cache_resource
def init_gee():
    ee.Authenticate()
    ee.Initialize(project=PROJECT_ID)

init_gee()

def add_ee_layer(self, ee_object, vis_params, name):
    map_id = ee.Image(ee_object).getMapId(vis_params)
    folium.raster_layers.TileLayer(
        tiles=map_id["tile_fetcher"].url_format,
        attr="Google Earth Engine",
        name=name,
        overlay=True,
        control=True,
    ).add_to(self)

folium.Map.add_ee_layer = add_ee_layer

def geometry_layer(geometry, color, width=2):
    return ee.FeatureCollection([ee.Feature(geometry)]).style(
        color=color,
        fillColor="00000000",
        width=width,
    )

st.sidebar.title("Thermal Hotspot Dashboard")

lat = st.sidebar.number_input("Latitude", value=LAT, format="%.6f")
lon = st.sidebar.number_input("Longitude", value=LON, format="%.6f")

start_date = st.sidebar.date_input("Start date", value=pd.to_datetime(START_DATE))
end_date = st.sidebar.date_input("End date", value=pd.to_datetime(END_DATE))

cloud_limit = st.sidebar.slider("Max cloud cover", 0, 100, 40)
analysis_radius = st.sidebar.slider("Analysis radius (m)", 250, 2000, 500)

site = ee.Geometry.Point([lon, lat])
analysis_buffer = site.buffer(analysis_radius)

landsat = (
    ee.ImageCollection("LANDSAT/LC08/C02/T1_L2")
    .merge(ee.ImageCollection("LANDSAT/LC09/C02/T1_L2"))
    .filterBounds(analysis_buffer)
    .filterDate(str(start_date), str(end_date))
    .filter(ee.Filter.lt("CLOUD_COVER", cloud_limit))
)

latest = ee.Image(landsat.sort("system:time_start", False).first())

temp = latest.select("ST_B10").multiply(0.00341802).add(149.0).subtract(273.15)

st.title("🌊 Thermal Map")

m = folium.Map(location=[lat, lon], zoom_start=13)

m.add_ee_layer(
    temp,
    {"min": 5, "max": 30, "palette": ["blue","cyan","yellow","orange","red"]},
    "Temperature"
)

st_folium(m, height=700)
