"""Pure functions for the parametric drought trigger. No I/O, no plotting."""

from __future__ import annotations

import datetime as dt
from collections.abc import Sequence

import numpy as np
import pandas as pd

from backtest.config import Window


def window_bounds(window: Window, season: int) -> tuple[dt.date, dt.date]:
    """Window for a season labelled by its start year (2021 -> the 2021/22 season)."""
    start = dt.date(season, *window.start)
    end_year = season + 1 if window.end < window.start else season
    return start, dt.date(end_year, *window.end)


def season_label(season: int) -> str:
    return f"{season}/{(season + 1) % 100:02d}"


def season_rainfall(daily: pd.DataFrame, window: Window, season: int) -> float | None:
    """Total rainfall (mm) inside the window, or None if the window has missing days."""
    start, end = window_bounds(window, season)
    mask = (daily["date"].dt.date >= start) & (daily["date"].dt.date <= end)
    days_expected = (end - start).days + 1
    if mask.sum() < days_expected:
        return None
    return float(daily.loc[mask, "rain_mm"].sum())


def thresholds(baseline_totals: Sequence[float], strike_pct: float, exit_pct: float) -> tuple[float, float]:
    """Strike and exit (mm) as percentiles of the baseline seasonal totals."""
    if exit_pct >= strike_pct:
        raise ValueError("exit percentile must be below the strike percentile")
    values = np.asarray(baseline_totals, dtype=float)
    return float(np.percentile(values, strike_pct)), float(np.percentile(values, exit_pct))


def payout_fraction(rainfall_mm: float, strike_mm: float, exit_mm: float) -> float:
    """Share of the sum insured paid out.

    0 at or above the strike, 1 at or below the exit, linear in between.
    Mirrors `payoutFraction` in engine/src/trigger.ts; a parity test checks both agree.
    """
    if strike_mm <= exit_mm:
        raise ValueError("strike must be above exit")
    if rainfall_mm >= strike_mm:
        return 0.0
    if rainfall_mm <= exit_mm:
        return 1.0
    return (strike_mm - rainfall_mm) / (strike_mm - exit_mm)


def confirmation_date(
    cumulative_mm: Sequence[float],
    dates: Sequence[dt.date],
    remaining_capacity_mm: Sequence[float],
    strike_mm: float,
) -> dt.date | None:
    """First date where rain so far + a high estimate of rain still to come < strike.

    `remaining_capacity_mm[i]` is a high percentile of historical rainfall between
    day i+1 and the end of the window. Returns None if the drought is never confirmed.
    """
    for date, so_far, still_possible in zip(dates, cumulative_mm, remaining_capacity_mm, strict=True):
        if so_far + still_possible < strike_mm:
            return date
    return None
