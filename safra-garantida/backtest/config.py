"""Backtest configuration.

Every number that shapes the result lives here, with a comment saying where it
comes from. Nothing in this file is a forecast; all parameters are choices for a
prototype and should be calibrated with agronomists and an insurer for a real product.
"""

from __future__ import annotations

from dataclasses import dataclass

# --- Data source -----------------------------------------------------------------
# NASA POWER daily point API (free, no key). PRECTOTCORR = bias-corrected
# precipitation, mm/day, on a ~0.5 x 0.625 degree grid (MERRA-2 / GPM IMERG).
POWER_URL = "https://power.larc.nasa.gov/api/temporal/daily/point"
POWER_PARAMETER = "PRECTOTCORR"
POWER_COMMUNITY = "AG"
DATA_START = "19910101"  # first full Dec-Feb season is 1991/92

# --- Trigger design ----------------------------------------------------------------
# Strike and exit are percentiles of the seasonal rainfall distribution over the
# WMO 1991-2020 climate-normal period, so thresholds are set *before* the seasons
# we most care about (2019/20, 2021/22, 2022/23) are seen.
BASELINE_FIRST_SEASON = 1991  # season labelled by its start year (1991 = 1991/92)
BASELINE_LAST_SEASON = 2019  # 2019/20 is the last season that ends inside 2020
STRIKE_PERCENTILE = 20  # payout starts below a "1-in-5 dry season"
EXIT_PERCENTILE = 5  # full payout at a "1-in-20 dry season"

# --- Pricing (ILLUSTRATIVE) --------------------------------------------------------
# Indicative premium = burn cost x (1 + loading). The loading covers expenses,
# cost of capital and reinsurance. 50% is an illustrative assumption, not a quote.
PREMIUM_LOADING = 0.50

# --- Drought replay ----------------------------------------------------------------
# "Drought confirmed" date: the first day on which, even if the rest of the window
# brought the P90 of historically observed remaining rainfall, the season would
# still end below the strike.
CONFIRMATION_PERCENTILE = 90
# Days from end of the window to money in the farmer's account (data publication
# + calculation + transfer). ILLUSTRATIVE operational target.
PARAMETRIC_SETTLEMENT_DAYS = 7

REPLAY_LOCATION = "passo_fundo"
REPLAY_SEASON = 2021

KEY_SEASONS = (2019, 2021, 2022)  # RS droughts named in the brief


@dataclass(frozen=True)
class Window:
    """Critical crop window, (month, day) start in year Y to (month, day) end in Y+1."""

    start: tuple[int, int]
    end: tuple[int, int]
    label: str


# Soy flowering + grain fill. In southern Brazil soy is mostly sown Oct-Dec, so
# the reproductive stage falls roughly Dec-Feb. In the Centre-West, sowing starts
# in mid-September, so the sensitive stage shifts earlier (Nov-Jan).
SOUTH_SOY = Window(start=(12, 1), end=(2, 28), label="Dec 1 - Feb 28")
CENTER_WEST_SOY = Window(start=(11, 1), end=(1, 31), label="Nov 1 - Jan 31")


@dataclass(frozen=True)
class Location:
    id: str
    name: str
    state: str
    lat: float
    lon: float
    window: Window
    pool: str  # "rs" = Rio Grande do Sul pool; others join the multi-region pool


LOCATIONS: tuple[Location, ...] = (
    # Rio Grande do Sul soy belt (planalto / missões). Each point must fall in a
    # distinct NASA POWER grid cell (~0.5 x 0.625 deg); Ijuí was dropped because it
    # shares a cell with Cruz Alta, which would double-count one series in the pool.
    Location("passo_fundo", "Passo Fundo", "RS", -28.2628, -52.4067, SOUTH_SOY, "rs"),
    Location("cruz_alta", "Cruz Alta", "RS", -28.6386, -53.6064, SOUTH_SOY, "rs"),
    Location("santo_angelo", "Santo Ângelo", "RS", -28.2994, -54.2631, SOUTH_SOY, "rs"),
    Location("sao_luiz_gonzaga", "São Luiz Gonzaga", "RS", -28.4083, -54.9614, SOUTH_SOY, "rs"),
    Location("santa_rosa", "Santa Rosa", "RS", -27.8708, -54.4814, SOUTH_SOY, "rs"),
    # Other soy regions, used to test whether geographic spread reduces pool risk
    Location("londrina", "Londrina", "PR", -23.3045, -51.1696, SOUTH_SOY, "other"),
    Location("rio_verde", "Rio Verde", "GO", -17.7923, -50.9192, CENTER_WEST_SOY, "other"),
    Location("sorriso", "Sorriso", "MT", -12.5425, -55.7211, CENTER_WEST_SOY, "other"),
)
