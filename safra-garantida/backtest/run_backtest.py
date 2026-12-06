"""Run the historical backtest and export JSON (for the web app) and a chart (for the README).

Usage:  python -m backtest.run_backtest
"""

from __future__ import annotations

import datetime as dt
import json
from pathlib import Path

import numpy as np
import pandas as pd

from backtest import config
from backtest.fetch import load_location
from backtest.trigger import (
    confirmation_date,
    payout_fraction,
    season_label,
    season_rainfall,
    thresholds,
    window_bounds,
)

ROOT = Path(__file__).resolve().parent.parent
RESULTS_DIR = ROOT / "data" / "results"


def complete_seasons(daily: pd.DataFrame, window: config.Window) -> list[int]:
    last_day = daily["date"].max().date()
    first = int(config.DATA_START[:4])
    return [s for s in range(first, last_day.year + 1) if window_bounds(window, s)[1] <= last_day]


def assert_distinct_grid_cells(series: dict[str, pd.DataFrame]) -> None:
    """Two locations in one NASA POWER cell would double-count one series in the pool."""
    seen: dict[bytes, str] = {}
    for loc_id, frame in series.items():
        key = frame["rain_mm"].to_numpy().tobytes()
        if key in seen:
            raise ValueError(f"{loc_id} and {seen[key]} share a grid cell; pick another location")
        seen[key] = loc_id


def analyse_location(location: config.Location, daily: pd.DataFrame) -> dict:
    seasons = complete_seasons(daily, location.window)
    totals = {s: season_rainfall(daily, location.window, s) for s in seasons}
    # Round once, to the precision we export, so the app's engine recomputes identical numbers.
    totals = {s: round(v, 1) for s, v in totals.items() if v is not None}
    baseline = [v for s, v in totals.items() if config.BASELINE_FIRST_SEASON <= s <= config.BASELINE_LAST_SEASON]
    strike, exit_ = thresholds(baseline, config.STRIKE_PERCENTILE, config.EXIT_PERCENTILE)

    rows = [
        {
            "season": s,
            "label": season_label(s),
            "rainfall_mm": v,
            "payout_fraction": round(payout_fraction(v, strike, exit_), 6),
        }
        for s, v in totals.items()
    ]
    payouts = np.array([r["payout_fraction"] for r in rows])
    burn_cost = float(payouts.mean())
    recent = [r for r in rows if r["season"] > config.BASELINE_LAST_SEASON]
    return {
        "id": location.id,
        "name": location.name,
        "state": location.state,
        "lat": location.lat,
        "lon": location.lon,
        "pool": location.pool,
        "window": location.window.label,
        "median_mm": round(float(np.median(baseline)), 1),
        "strike_mm": round(strike, 1),
        "exit_mm": round(exit_, 1),
        "seasons": rows,
        "stats": {
            "n_seasons": len(rows),
            "trigger_frequency": round(float((payouts > 0).mean()), 4),
            "burn_cost": round(burn_cost, 4),
            "payout_std": round(float(payouts.std(ddof=0)), 4),
            "worst_payout": round(float(payouts.max()), 4),
            # Small sample (seasons after the baseline). Descriptive only, not a trend estimate.
            "recent_seasons": len(recent),
            "recent_triggers": sum(r["payout_fraction"] > 0 for r in recent),
            "indicative_premium_rate": round(burn_cost * (1 + config.PREMIUM_LOADING), 4),
        },
    }


def pool_stats(name: str, members: list[dict]) -> dict:
    """Equal sum insured per member. Pool payout = mean of member payout fractions."""
    by_season = pd.DataFrame(
        {m["id"]: {r["season"]: r["payout_fraction"] for r in m["seasons"]} for m in members}
    ).dropna()
    pool = by_season.mean(axis=1)
    single_std = float(np.mean([by_season[c].std(ddof=0) for c in by_season.columns]))
    corr = by_season.corr().to_numpy()
    off_diag = corr[~np.eye(len(corr), dtype=bool)]
    return {
        "name": name,
        "members": list(by_season.columns),
        "burn_cost": round(float(pool.mean()), 4),
        "payout_std": round(float(pool.std(ddof=0)), 4),
        "avg_single_location_std": round(single_std, 4),
        "volatility_reduction": round(1 - float(pool.std(ddof=0)) / single_std, 4),
        "worst_season": season_label(int(pool.idxmax())),
        "worst_payout": round(float(pool.max()), 4),
        "avg_pairwise_correlation": round(float(np.nanmean(off_diag)), 3) if off_diag.size else None,
        "by_season": [{"label": season_label(int(s)), "payout_fraction": round(float(v), 4)} for s, v in pool.items()],
    }


def drought_replay(location: config.Location, daily: pd.DataFrame, result: dict) -> dict:
    """Day-by-day cumulative rainfall for one season against the trigger."""
    window = location.window
    season = config.REPLAY_SEASON
    start, end = window_bounds(window, season)
    n_days = (end - start).days + 1

    def cumulative(s: int) -> np.ndarray:
        s_start, _ = window_bounds(window, s)
        mask = (daily["date"].dt.date >= s_start) & (daily["date"].dt.date < s_start + dt.timedelta(days=n_days))
        return daily.loc[mask, "rain_mm"].cumsum().to_numpy()

    baseline_paths = np.array(
        [cumulative(s) for s in range(config.BASELINE_FIRST_SEASON, config.BASELINE_LAST_SEASON + 1)]
    )
    # Historical rain still to come after day i: total - cumulative[i], per baseline season.
    remaining = baseline_paths[:, -1:] - baseline_paths
    remaining_high = np.percentile(remaining, config.CONFIRMATION_PERCENTILE, axis=0)

    path = cumulative(season)
    dates = [start + dt.timedelta(days=i) for i in range(n_days)]
    confirmed = confirmation_date(path, dates, remaining_high, result["strike_mm"])
    total = float(path[-1])
    payout_date = end + dt.timedelta(days=config.PARAMETRIC_SETTLEMENT_DAYS)

    return {
        "location": location.name,
        "state": location.state,
        "season": season_label(season),
        "window": window.label,
        "strike_mm": result["strike_mm"],
        "exit_mm": result["exit_mm"],
        "total_mm": round(total, 1),
        "payout_fraction": round(payout_fraction(total, result["strike_mm"], result["exit_mm"]), 4),
        "confirmation_percentile": config.CONFIRMATION_PERCENTILE,
        "drought_confirmed_on": confirmed.isoformat() if confirmed else None,
        "window_end": end.isoformat(),
        "settlement_days": config.PARAMETRIC_SETTLEMENT_DAYS,
        "payout_on": payout_date.isoformat(),
        "daily": [
            {
                "date": d.isoformat(),
                "rain_mm": round(float(daily_rain), 1),
                "cumulative_mm": round(float(c), 1),
                "median_cumulative_mm": round(float(m), 1),
            }
            for d, daily_rain, c, m in zip(
                dates, np.diff(path, prepend=0.0), path, np.median(baseline_paths, axis=0), strict=True
            )
        ],
    }


def run() -> dict:
    series = {loc.id: load_location(loc) for loc in config.LOCATIONS}
    assert_distinct_grid_cells(series)
    locations = [analyse_location(loc, series[loc.id]) for loc in config.LOCATIONS]

    rs = [loc for loc in locations if loc["pool"] == "rs"]
    pools = [pool_stats("Rio Grande do Sul only", rs), pool_stats("Multi-region (RS + PR + GO + MT)", locations)]

    key_seasons = [
        {
            "label": season_label(s),
            "triggered": [
                loc["name"] for loc in rs if any(r["season"] == s and r["payout_fraction"] > 0 for r in loc["seasons"])
            ],
            "rs_pool_payout": next(
                (p["payout_fraction"] for p in pools[0]["by_season"] if p["label"] == season_label(s)), None
            ),
        }
        for s in config.KEY_SEASONS
    ]

    replay_loc = next(loc for loc in config.LOCATIONS if loc.id == config.REPLAY_LOCATION)
    replay_result = next(loc for loc in locations if loc["id"] == config.REPLAY_LOCATION)

    return {
        "meta": {
            "source": "NASA POWER daily point API, parameter PRECTOTCORR (bias-corrected precipitation)",
            "source_url": "https://power.larc.nasa.gov/",
            "data_through": max(f["date"].max() for f in series.values()).date().isoformat(),
            "baseline_first_season": config.BASELINE_FIRST_SEASON,
            "baseline_last_season": config.BASELINE_LAST_SEASON,
            "baseline": f"{season_label(config.BASELINE_FIRST_SEASON)} to {season_label(config.BASELINE_LAST_SEASON)}",
            "strike_percentile": config.STRIKE_PERCENTILE,
            "exit_percentile": config.EXIT_PERCENTILE,
            "premium_loading": config.PREMIUM_LOADING,
            "note": "Historical burn analysis. Premiums are indicative, not quotes.",
        },
        "locations": locations,
        "pools": pools,
        "key_seasons": key_seasons,
        "replay": drought_replay(replay_loc, series[replay_loc.id], replay_result),
    }


def main() -> None:
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    results = run()
    out = RESULTS_DIR / "backtest.json"
    out.write_text(json.dumps(results, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {out.relative_to(ROOT)}")
    for loc in results["locations"]:
        s = loc["stats"]
        print(
            f"  {loc['name']:<18} median {loc['median_mm']:>6} strike {loc['strike_mm']:>6} exit {loc['exit_mm']:>6}"
            f"  recent {s['recent_triggers']}/{s['recent_seasons']}  freq {s['trigger_frequency']:.0%}  burn {s['burn_cost']:.1%}  premium {s['indicative_premium_rate']:.1%}"
        )
    for pool in results["pools"]:
        print(
            f"  POOL {pool['name']}: burn {pool['burn_cost']:.1%}, vol reduction {pool['volatility_reduction']:.0%}, corr {pool['avg_pairwise_correlation']}, worst {pool['worst_season']} {pool['worst_payout']:.0%}"
        )
    for k in results["key_seasons"]:
        print(f"  {k['label']}: triggered in {k['triggered']} | RS pool payout {k['rs_pool_payout']:.0%}")
    r = results["replay"]
    print(
        f"  REPLAY {r['location']} {r['season']}: {r['total_mm']} mm vs strike {r['strike_mm']} -> payout {r['payout_fraction']:.0%}, confirmed {r['drought_confirmed_on']}, paid {r['payout_on']}"
    )


if __name__ == "__main__":
    main()
