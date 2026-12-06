"""Download and cache daily rainfall from NASA POWER."""

from __future__ import annotations

import argparse
import datetime as dt
import time
from pathlib import Path

import pandas as pd
import requests

from backtest import config

RAW_DIR = Path(__file__).resolve().parent.parent / "data" / "raw"
MISSING_VALUE = -999.0  # NASA POWER fill value


def cache_path(location: config.Location) -> Path:
    return RAW_DIR / f"{location.id}.csv"


def fetch_location(location: config.Location, end: str, retries: int = 4) -> pd.DataFrame:
    params = {
        "parameters": config.POWER_PARAMETER,
        "community": config.POWER_COMMUNITY,
        "latitude": location.lat,
        "longitude": location.lon,
        "start": config.DATA_START,
        "end": end,
        "format": "JSON",
    }
    for attempt in range(retries):
        try:
            response = requests.get(config.POWER_URL, params=params, timeout=120)
            response.raise_for_status()
            break
        except requests.RequestException:
            if attempt == retries - 1:
                raise
            time.sleep(2**attempt)
    series = response.json()["properties"]["parameter"][config.POWER_PARAMETER]
    frame = pd.DataFrame(
        {"date": pd.to_datetime(list(series.keys()), format="%Y%m%d"), "rain_mm": list(series.values())}
    )
    return frame[frame["rain_mm"] != MISSING_VALUE].reset_index(drop=True)


def load_location(location: config.Location) -> pd.DataFrame:
    frame = pd.read_csv(cache_path(location), parse_dates=["date"])
    return frame


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true", help="re-download even if cached")
    args = parser.parse_args()

    RAW_DIR.mkdir(parents=True, exist_ok=True)
    end = (dt.date.today() - dt.timedelta(days=1)).strftime("%Y%m%d")
    for location in config.LOCATIONS:
        path = cache_path(location)
        if path.exists() and not args.force:
            print(f"cached   {location.name}")
            continue
        frame = fetch_location(location, end)
        frame.to_csv(path, index=False, float_format="%.2f", date_format="%Y-%m-%d")
        print(
            f"fetched  {location.name}: {len(frame)} days, {frame.date.min():%Y-%m-%d} -> {frame.date.max():%Y-%m-%d}"
        )


if __name__ == "__main__":
    main()
