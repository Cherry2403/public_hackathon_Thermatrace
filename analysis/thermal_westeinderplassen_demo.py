# thermal_westeinderplassen_demo.py

import ee
import pandas as pd
import numpy as np
from sklearn.linear_model import Ridge
import matplotlib.pyplot as plt

import os
from dotenv import load_dotenv

load_dotenv()

PROJECT_ID = os.getenv("PROJECT_ID")

LON = float(os.getenv("LON"))
LAT = float(os.getenv("LAT"))

START_DATE = os.getenv("START_DATE")
END_DATE = os.getenv("END_DATE")

ABS_TEMP_LIMIT_C = float(os.getenv("ABS_TEMP_LIMIT_C"))
DELTA_LIMIT_C = float(os.getenv("DELTA_LIMIT_C"))


def init_gee():
    ee.Authenticate()
    ee.Initialize(project=PROJECT_ID)


def get_landsat_observations():
    site = ee.Geometry.Point([LON, LAT])
    analysis_buffer = site.buffer(500)  
    # For a lake demo, use center lake zone as "outlet" and a wider lake/background ring.
    # outlet_zone = site.buffer(500)
    outlet_zone = site.buffer(200)
    background_buffer = analysis_buffer.difference(site.buffer(250))

    landsat = (
        ee.ImageCollection("LANDSAT/LC08/C02/T1_L2")
        .merge(ee.ImageCollection("LANDSAT/LC09/C02/T1_L2"))
        .filterBounds(background_buffer)
        .filterDate(START_DATE, END_DATE)
        .filter(ee.Filter.lt("CLOUD_COVER", 45))
    )

    def mask_landsat(image):
        qa = image.select("QA_PIXEL")
        cloud_shadow = 1 << 4
        cloud = 1 << 3
        cirrus = 1 << 2
        dilated_cloud = 1 << 1

        mask = (
            qa.bitwiseAnd(cloud_shadow).eq(0)
            .And(qa.bitwiseAnd(cloud).eq(0))
            .And(qa.bitwiseAnd(cirrus).eq(0))
            .And(qa.bitwiseAnd(dilated_cloud).eq(0))
        )
        return image.updateMask(mask)

    def add_temperature(image):
        temp_k = image.select("ST_B10").multiply(0.00341802).add(149.0)
        temp_c = temp_k.subtract(273.15).rename("water_temp_c")
        return image.addBands(temp_c)

    def add_water_mask(image):
        green = image.select("SR_B3").multiply(0.0000275).add(-0.2)
        nir = image.select("SR_B5").multiply(0.0000275).add(-0.2)
        ndwi = green.subtract(nir).divide(green.add(nir)).rename("NDWI")
        water_mask = ndwi.gt(0.0).rename("water_mask")
        return image.addBands(ndwi).addBands(water_mask)

    def add_stats(image):
        image = mask_landsat(image)
        image = add_temperature(image)
        image = add_water_mask(image)

        water_temp = image.select("water_temp_c").updateMask(image.select("water_mask"))

        outlet_mean = water_temp.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=outlet_zone,
            scale=100,
            maxPixels=1e9,
            bestEffort=True,
        ).get("water_temp_c")

        background_mean = water_temp.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=background_buffer,
            scale=100,
            maxPixels=1e9,
            bestEffort=True,
        ).get("water_temp_c")

        outlet_null = ee.Algorithms.IsEqual(outlet_mean, None)
        background_null = ee.Algorithms.IsEqual(background_mean, None)

        has_data = ee.Algorithms.If(
            outlet_null,
            False,
            ee.Algorithms.If(background_null, False, True),
        )

        delta = ee.Algorithms.If(
            has_data,
            ee.Number(outlet_mean).subtract(ee.Number(background_mean)),
            None,
        )

        anomaly = ee.Algorithms.If(
            has_data,
            ee.Number(outlet_mean).gte(ABS_TEMP_LIMIT_C).Or(
                ee.Number(delta).gte(DELTA_LIMIT_C)
            ),
            False,
        )

        return image.set(
            {
                "date": image.date().format("YYYY-MM-dd"),
                "satellite": image.get("SPACECRAFT_ID"),
                "cloud_cover": image.get("CLOUD_COVER"),
                "outlet_temp_c": outlet_mean,
                "background_temp_c": background_mean,
                "delta_temp_c": delta,
                "has_data": has_data,
                "anomaly_flag": anomaly,
            }
        )

    processed = landsat.map(add_stats).filter(ee.Filter.eq("has_data", True))

    features = processed.map(
        lambda img: ee.Feature(
            None,
            {
                "date": img.get("date"),
                "satellite": img.get("satellite"),
                "cloud_cover": img.get("cloud_cover"),
                "outlet_temp_c": img.get("outlet_temp_c"),
                "background_temp_c": img.get("background_temp_c"),
                "delta_temp_c": img.get("delta_temp_c"),
                "anomaly_flag": img.get("anomaly_flag"),
            },
        )
    )

    rows = features.getInfo()["features"]
    data = [row["properties"] for row in rows]

    df = pd.DataFrame(data)
    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values("date").reset_index(drop=True)

    return df


def build_daily_interpolation(df):
    """
    Demo flow/FLAKE-inspired interpolation:
    - Uses satellite observations as anchors.
    - Adds seasonal forcing.
    - Interpolates background and delta temperature daily.
    - This is not a full FLAKE implementation; it is a demo baseline model.
    """

    daily = pd.DataFrame(
        {"date": pd.date_range(df["date"].min(), df["date"].max(), freq="D")}
    )

    obs = df[["date", "outlet_temp_c", "background_temp_c", "delta_temp_c"]].copy()
    daily = daily.merge(obs, on="date", how="left")

    daily["day_of_year"] = daily["date"].dt.dayofyear
    daily["sin_season"] = np.sin(2 * np.pi * daily["day_of_year"] / 365.25)
    daily["cos_season"] = np.cos(2 * np.pi * daily["day_of_year"] / 365.25)

    # Anchor interpolation
    daily["background_interp_c"] = daily["background_temp_c"].interpolate(
        method="linear"
    )
    daily["delta_interp_c"] = daily["delta_temp_c"].interpolate(method="linear")

    # Fill edges
    daily["background_interp_c"] = daily["background_interp_c"].bfill().ffill()
    daily["delta_interp_c"] = daily["delta_interp_c"].bfill().ffill()

    # Simple model to smooth background temperature with seasonal terms
    train = daily.dropna(subset=["background_temp_c"]).copy()

    X = train[["day_of_year", "sin_season", "cos_season"]]
    y = train["background_temp_c"]

    model = Ridge(alpha=1.0)
    model.fit(X, y)

    daily["background_model_c"] = model.predict(
        daily[["day_of_year", "sin_season", "cos_season"]]
    )

    # Hybrid: satellite interpolation + seasonal model
    daily["background_pred_c"] = (
        0.65 * daily["background_interp_c"] + 0.35 * daily["background_model_c"]
    )

    # Delta temperature is kept anchored to observed anomalies
    daily["delta_pred_c"] = daily["delta_interp_c"]

    daily["outlet_pred_c"] = daily["background_pred_c"] + daily["delta_pred_c"]

    daily["absolute_temp_flag"] = daily["outlet_pred_c"] >= ABS_TEMP_LIMIT_C
    daily["delta_temp_flag"] = daily["delta_pred_c"] >= DELTA_LIMIT_C

    daily["risk_level"] = np.select(
        [
            daily["absolute_temp_flag"] & daily["delta_temp_flag"],
            daily["absolute_temp_flag"] | daily["delta_temp_flag"],
        ],
        ["HIGH", "MEDIUM"],
        default="LOW",
    )

    return daily


def plot_results(df, daily):
    plt.figure(figsize=(14, 7))

    plt.plot(daily["date"], daily["outlet_pred_c"], label="Predicted outlet temp")
    plt.plot(daily["date"], daily["background_pred_c"], label="Predicted background temp")
    plt.scatter(df["date"], df["outlet_temp_c"], label="Landsat outlet observations")
    plt.scatter(df["date"], df["background_temp_c"], label="Landsat background observations")

    plt.axhline(25.0, linestyle="--", label="25°C screening threshold")

    plt.title("Westeinderplassen thermal interpolation demo")
    plt.xlabel("Date")
    plt.ylabel("Temperature °C")
    plt.legend()
    plt.tight_layout()
    plt.savefig("westeinderplassen_thermal_demo.png", dpi=180)
    plt.show()


def main():
    init_gee()

    print("Fetching Landsat observations from Google Earth Engine...")
    df = get_landsat_observations()

    if df.empty:
        raise RuntimeError("No valid Landsat observations found. Try wider buffers or longer dates.")

    print("\nLandsat observations:")
    print(df.head())
    print(f"\nObservation count: {len(df)}")

    daily = build_daily_interpolation(df)

    df.to_csv("westeinderplassen_landsat_observations.csv", index=False)
    daily.to_csv("westeinderplassen_daily_interpolation.csv", index=False)

    print("\nSaved:")
    print("- westeinderplassen_landsat_observations.csv")
    print("- westeinderplassen_daily_interpolation.csv")
    print("- westeinderplassen_thermal_demo.png")

    print("\nLatest interpolated values:")
    print(daily.tail(10)[["date", "outlet_pred_c", "background_pred_c", "delta_pred_c", "risk_level"]])

    plot_results(df, daily)


if __name__ == "__main__":
    main()
