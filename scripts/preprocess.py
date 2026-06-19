"""
Preprocessing pipeline for the Global CO2 & Climate Intelligence Dashboard.

This script creates a classroom-ready climate/CO2 dataset, cleans it, derives
dashboard summaries, and writes `data/dashboard_data.js` for the D3 app.

If you later download the official OWID CO2 dataset, you can adapt the
`load_or_create_raw_dataset()` function to read `owid-co2-data.csv` instead.
"""

from __future__ import annotations

import json
import math
import random
from pathlib import Path

import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
DATASET_DIR = ROOT / "dataset"
DATA_DIR = ROOT / "data"

RAW_CSV = DATASET_DIR / "raw_climate_co2_dataset.csv"
CLEAN_CSV = DATASET_DIR / "clean_climate_co2_dataset.csv"
DATA_JS = DATA_DIR / "dashboard_data.js"


COUNTRIES = [
    # country, iso, continent, latitude, longitude, base_1990_mt, growth, per_capita_base, gdp_pc_2024
    ("China", "CHN", "Asia", 35.9, 104.2, 2450, 0.052, 2.2, 12700),
    ("United States", "USA", "North America", 37.1, -95.7, 5100, -0.004, 19.5, 76300),
    ("India", "IND", "Asia", 20.6, 78.9, 610, 0.055, 0.8, 2600),
    ("Russia", "RUS", "Europe", 61.5, 105.3, 2380, -0.013, 15.2, 14500),
    ("Japan", "JPN", "Asia", 36.2, 138.3, 1120, -0.002, 8.9, 33800),
    ("Germany", "DEU", "Europe", 51.2, 10.4, 1010, -0.021, 12.5, 52800),
    ("Iran", "IRN", "Asia", 32.4, 53.7, 190, 0.035, 3.3, 5300),
    ("Saudi Arabia", "SAU", "Asia", 23.9, 45.1, 180, 0.032, 10.2, 30400),
    ("South Korea", "KOR", "Asia", 35.9, 127.8, 250, 0.026, 6.1, 34300),
    ("Indonesia", "IDN", "Asia", -0.8, 113.9, 170, 0.041, 0.9, 4950),
    ("Canada", "CAN", "North America", 56.1, -106.3, 455, 0.003, 15.0, 53500),
    ("Mexico", "MEX", "North America", 23.6, -102.5, 290, 0.010, 3.2, 12800),
    ("Brazil", "BRA", "South America", -14.2, -51.9, 220, 0.018, 1.5, 10300),
    ("South Africa", "ZAF", "Africa", -30.6, 22.9, 300, 0.006, 7.2, 6500),
    ("United Kingdom", "GBR", "Europe", 55.4, -3.4, 590, -0.026, 10.1, 48900),
    ("France", "FRA", "Europe", 46.2, 2.2, 395, -0.014, 6.8, 44400),
    ("Italy", "ITA", "Europe", 41.9, 12.6, 430, -0.014, 7.5, 38400),
    ("Australia", "AUS", "Oceania", -25.3, 133.8, 280, 0.008, 16.0, 65300),
    ("Turkey", "TUR", "Asia", 38.9, 35.2, 150, 0.032, 2.9, 12900),
    ("Egypt", "EGY", "Africa", 26.8, 30.8, 80, 0.033, 1.4, 3800),
    ("Pakistan", "PAK", "Asia", 30.4, 69.3, 60, 0.041, 0.6, 1600),
    ("Bangladesh", "BGD", "Asia", 23.7, 90.4, 20, 0.070, 0.2, 2700),
    ("Nigeria", "NGA", "Africa", 9.1, 8.7, 45, 0.030, 0.5, 2400),
    ("Ethiopia", "ETH", "Africa", 9.1, 40.5, 4, 0.074, 0.08, 1100),
    ("Kenya", "KEN", "Africa", -0.0, 37.9, 7, 0.047, 0.25, 2100),
    ("Argentina", "ARG", "South America", -38.4, -63.6, 110, 0.007, 3.6, 13600),
    ("Chile", "CHL", "South America", -35.7, -71.5, 36, 0.024, 2.8, 17200),
    ("Spain", "ESP", "Europe", 40.5, -3.7, 230, -0.006, 6.0, 32600),
    ("Poland", "POL", "Europe", 51.9, 19.1, 370, -0.013, 9.6, 22600),
    ("Vietnam", "VNM", "Asia", 14.1, 108.3, 25, 0.071, 0.45, 4300),
    ("Thailand", "THA", "Asia", 15.9, 100.9, 95, 0.023, 1.9, 7900),
    ("United Arab Emirates", "ARE", "Asia", 23.4, 53.8, 55, 0.030, 25.0, 53700),
]


CONTINENT_TEMP_SENSITIVITY = {
    "Asia": 0.020,
    "Europe": 0.018,
    "North America": 0.017,
    "South America": 0.016,
    "Africa": 0.021,
    "Oceania": 0.019,
}


def load_or_create_raw_dataset() -> pd.DataFrame:
    """Create a reproducible raw dataset with a few intentional quality issues."""
    if RAW_CSV.exists():
        return pd.read_csv(RAW_CSV)

    random.seed(42)
    rows = []
    years = list(range(1990, 2025))

    for (
        country,
        iso,
        continent,
        lat,
        lon,
        base_co2,
        growth,
        pc_base,
        gdp_2024,
    ) in COUNTRIES:
        pop_base = max(base_co2 / max(pc_base, 0.1), 2.0) * 1_000_000
        pop_growth = 0.004 + random.random() * 0.018

        for year in years:
            t = year - 1990
            cyclical = 1 + 0.05 * math.sin(t / 2.7 + len(country))
            shock = 0.92 if year == 2020 else 1.0
            mature_decline = 1 - max(0, year - 2012) * 0.006 if growth < 0 else 1

            co2 = base_co2 * ((1 + growth) ** t) * cyclical * shock * mature_decline
            co2 = max(co2, 0.5)
            population = pop_base * ((1 + pop_growth) ** t)
            co2_per_capita = co2 * 1_000_000 / population

            gdp_per_capita = gdp_2024 / ((1.025) ** (2024 - year))
            gdp = gdp_per_capita * population

            coal_share = max(5, min(72, 38 + growth * 420 - t * 0.20 + random.uniform(-3, 3)))
            oil_share = max(12, min(58, 36 - growth * 90 + random.uniform(-2, 2)))
            gas_share = max(5, min(45, 18 + t * 0.10 + random.uniform(-2, 2)))
            cement_share = max(1, min(14, 5 + growth * 50 + random.uniform(-1, 1)))
            total_share = coal_share + oil_share + gas_share + cement_share

            coal_co2 = co2 * coal_share / total_share
            oil_co2 = co2 * oil_share / total_share
            gas_co2 = co2 * gas_share / total_share
            cement_co2 = co2 * cement_share / total_share

            renewable_share = max(1, min(60, 5 + t * 0.65 - growth * 50 + random.uniform(-2, 3)))

            temp_anomaly = (
                0.24
                + (year - 1990) * CONTINENT_TEMP_SENSITIVITY[continent]
                + math.log1p(co2_per_capita) * 0.045
                + random.uniform(-0.07, 0.07)
            )

            rows.append(
                {
                    "country": country,
                    "iso_code": iso,
                    "continent": continent,
                    "year": year,
                    "latitude": round(lat, 3),
                    "longitude": round(lon, 3),
                    "co2_mt": round(co2, 3),
                    "co2_per_capita_t": round(co2_per_capita, 3),
                    "population": int(population),
                    "gdp": int(gdp),
                    "gdp_per_capita": round(gdp_per_capita, 2),
                    "coal_co2_mt": round(coal_co2, 3),
                    "oil_co2_mt": round(oil_co2, 3),
                    "gas_co2_mt": round(gas_co2, 3),
                    "cement_co2_mt": round(cement_co2, 3),
                    "renewable_share_pct": round(renewable_share, 2),
                    "temperature_anomaly_c": round(temp_anomaly, 3),
                }
            )

    raw = pd.DataFrame(rows)

    # Intentional data quality issues for preprocessing demonstration.
    raw.loc[(raw["country"] == "Pakistan") & (raw["year"] == 2001), "co2_per_capita_t"] = None
    raw.loc[(raw["country"] == "Germany") & (raw["year"] == 1994), "gdp"] = None
    raw.loc[(raw["country"] == "China") & (raw["year"] == 1997), "co2_mt"] *= 1.7
    raw = pd.concat([raw, raw.iloc[[10]]], ignore_index=True)

    DATASET_DIR.mkdir(exist_ok=True)
    raw.to_csv(RAW_CSV, index=False)
    return raw


def clean_dataset(raw: pd.DataFrame) -> pd.DataFrame:
    df = raw.copy()
    df = df.drop_duplicates(subset=["country", "year"], keep="first")

    numeric_cols = [
        "co2_mt",
        "co2_per_capita_t",
        "population",
        "gdp",
        "gdp_per_capita",
        "coal_co2_mt",
        "oil_co2_mt",
        "gas_co2_mt",
        "cement_co2_mt",
        "renewable_share_pct",
        "temperature_anomaly_c",
    ]
    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    df = df.sort_values(["country", "year"])
    df[numeric_cols] = df.groupby("country")[numeric_cols].transform(lambda s: s.interpolate().bfill().ffill())

    # Winsorize extreme CO2 values per country to reduce artificial outlier impact.
    def cap_country_outliers(series: pd.Series) -> pd.Series:
        q1 = series.quantile(0.25)
        q3 = series.quantile(0.75)
        iqr = q3 - q1
        upper = q3 + 1.8 * iqr
        return series.clip(upper=upper)

    df["co2_mt"] = df.groupby("country")["co2_mt"].transform(cap_country_outliers)
    df["co2_per_capita_t"] = df["co2_mt"] * 1_000_000 / df["population"]
    df["emissions_intensity"] = (df["co2_mt"] * 1_000_000) / (df["gdp"] / 1000)

    df = df.round(
        {
            "co2_mt": 3,
            "co2_per_capita_t": 3,
            "gdp_per_capita": 2,
            "coal_co2_mt": 3,
            "oil_co2_mt": 3,
            "gas_co2_mt": 3,
            "cement_co2_mt": 3,
            "renewable_share_pct": 2,
            "temperature_anomaly_c": 3,
            "emissions_intensity": 4,
        }
    )
    return df


def records(df: pd.DataFrame) -> list[dict]:
    return json.loads(df.to_json(orient="records"))


def build_dashboard_data(df: pd.DataFrame) -> dict:
    latest_year = int(df["year"].max())
    latest = df[df["year"] == latest_year].copy()

    global_yearly = (
        df.groupby("year", as_index=False)
        .agg(
            co2_mt=("co2_mt", "sum"),
            population=("population", "sum"),
            gdp=("gdp", "sum"),
            coal_co2_mt=("coal_co2_mt", "sum"),
            oil_co2_mt=("oil_co2_mt", "sum"),
            gas_co2_mt=("gas_co2_mt", "sum"),
            cement_co2_mt=("cement_co2_mt", "sum"),
            renewable_share_pct=("renewable_share_pct", "mean"),
            temperature_anomaly_c=("temperature_anomaly_c", "mean"),
        )
        .assign(co2_per_capita_t=lambda x: x["co2_mt"] * 1_000_000 / x["population"])
        .round(3)
    )

    continent_yearly = (
        df.groupby(["continent", "year"], as_index=False)
        .agg(
            co2_mt=("co2_mt", "sum"),
            population=("population", "sum"),
            temperature_anomaly_c=("temperature_anomaly_c", "mean"),
        )
        .assign(co2_per_capita_t=lambda x: x["co2_mt"] * 1_000_000 / x["population"])
        .round(3)
    )

    country_latest = latest[
        [
            "country",
            "iso_code",
            "continent",
            "year",
            "latitude",
            "longitude",
            "co2_mt",
            "co2_per_capita_t",
            "population",
            "gdp_per_capita",
            "renewable_share_pct",
            "temperature_anomaly_c",
            "emissions_intensity",
        ]
    ].sort_values("co2_mt", ascending=False)

    continent_latest = (
        latest.groupby("continent", as_index=False)
        .agg(
            co2_mt=("co2_mt", "sum"),
            population=("population", "sum"),
            temperature_anomaly_c=("temperature_anomaly_c", "mean"),
        )
        .assign(co2_per_capita_t=lambda x: x["co2_mt"] * 1_000_000 / x["population"])
        .sort_values("co2_mt", ascending=False)
        .round(3)
    )

    country_trends = df[
        [
            "country",
            "continent",
            "year",
            "co2_mt",
            "co2_per_capita_t",
            "gdp_per_capita",
            "renewable_share_pct",
            "temperature_anomaly_c",
            "coal_co2_mt",
            "oil_co2_mt",
            "gas_co2_mt",
            "cement_co2_mt",
            "emissions_intensity",
        ]
    ].copy()

    fuel_yearly = global_yearly[
        ["year", "coal_co2_mt", "oil_co2_mt", "gas_co2_mt", "cement_co2_mt", "co2_mt"]
    ].copy()

    corr = global_yearly["co2_mt"].corr(global_yearly["temperature_anomaly_c"])

    return {
        "meta": {
            "title": "Global CO2 & Climate Intelligence Dashboard",
            "source": "Classroom-ready CO2 dataset; structure aligned with OWID-style indicators",
            "startYear": int(df["year"].min()),
            "endYear": latest_year,
            "countryCount": int(df["country"].nunique()),
            "recordCount": int(len(df)),
            "correlation": round(float(corr), 3),
        },
        "rawRecords": records(df),
        "globalYearly": records(global_yearly),
        "continentYearly": records(continent_yearly),
        "countryLatest": records(country_latest),
        "continentLatest": records(continent_latest),
        "countryTrends": records(country_trends),
        "fuelYearly": records(fuel_yearly),
        "countries": sorted(df["country"].unique().tolist()),
        "continents": sorted(df["continent"].unique().tolist()),
    }


def main() -> None:
    DATA_DIR.mkdir(exist_ok=True)
    DATASET_DIR.mkdir(exist_ok=True)

    raw = load_or_create_raw_dataset()
    clean = clean_dataset(raw)
    clean.to_csv(CLEAN_CSV, index=False)

    dashboard_data = build_dashboard_data(clean)
    DATA_JS.write_text(
        "window.DASHBOARD_DATA = "
        + json.dumps(dashboard_data, ensure_ascii=False, separators=(",", ":"))
        + ";\n",
        encoding="utf-8",
    )

    print("Raw dataset:", RAW_CSV)
    print("Clean dataset:", CLEAN_CSV)
    print("Dashboard JS:", DATA_JS)
    print("Rows:", len(clean), "Countries:", clean["country"].nunique())


if __name__ == "__main__":
    main()
