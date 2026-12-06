import datetime as dt

import pandas as pd
import pytest

from backtest.config import CENTER_WEST_SOY, SOUTH_SOY
from backtest.trigger import (
    confirmation_date,
    payout_fraction,
    season_label,
    season_rainfall,
    thresholds,
    window_bounds,
)


class TestPayoutFraction:
    def test_no_payout_at_or_above_strike(self):
        assert payout_fraction(300, strike_mm=300, exit_mm=200) == 0.0
        assert payout_fraction(450, strike_mm=300, exit_mm=200) == 0.0

    def test_full_payout_at_or_below_exit(self):
        assert payout_fraction(200, strike_mm=300, exit_mm=200) == 1.0
        assert payout_fraction(50, strike_mm=300, exit_mm=200) == 1.0

    def test_linear_between_strike_and_exit(self):
        assert payout_fraction(250, strike_mm=300, exit_mm=200) == pytest.approx(0.5)
        assert payout_fraction(275, strike_mm=300, exit_mm=200) == pytest.approx(0.25)

    def test_rejects_inverted_thresholds(self):
        with pytest.raises(ValueError):
            payout_fraction(100, strike_mm=200, exit_mm=300)


class TestThresholds:
    def test_percentiles_use_linear_interpolation(self):
        strike, exit_ = thresholds([100, 200, 300, 400, 500], strike_pct=20, exit_pct=5)
        assert strike == pytest.approx(180)
        assert exit_ == pytest.approx(120)

    def test_exit_must_be_below_strike(self):
        with pytest.raises(ValueError):
            thresholds([1, 2, 3], strike_pct=5, exit_pct=20)


class TestWindows:
    def test_window_crossing_new_year(self):
        assert window_bounds(SOUTH_SOY, 2021) == (dt.date(2021, 12, 1), dt.date(2022, 2, 28))
        assert window_bounds(CENTER_WEST_SOY, 2021) == (dt.date(2021, 11, 1), dt.date(2022, 1, 31))

    def test_season_label(self):
        assert season_label(2021) == "2021/22"
        assert season_label(1999) == "1999/00"

    def test_season_rainfall_sums_window_only(self):
        dates = pd.date_range("2021-11-25", "2022-03-05", freq="D")
        daily = pd.DataFrame({"date": dates, "rain_mm": 1.0})
        assert season_rainfall(daily, SOUTH_SOY, 2021) == pytest.approx(90.0)  # Dec 1 - Feb 28

    def test_season_rainfall_none_when_incomplete(self):
        dates = pd.date_range("2021-12-01", "2022-01-31", freq="D")
        daily = pd.DataFrame({"date": dates, "rain_mm": 1.0})
        assert season_rainfall(daily, SOUTH_SOY, 2021) is None


class TestConfirmation:
    def test_confirms_when_even_high_remaining_rain_cannot_reach_strike(self):
        dates = [dt.date(2022, 1, d) for d in (1, 2, 3)]
        cumulative = [10.0, 20.0, 30.0]
        remaining_high = [200.0, 150.0, 50.0]
        # day 1: 210 >= 100, day 2: 170 >= 100, day 3: 80 < 100 -> confirmed on day 3
        assert confirmation_date(cumulative, dates, remaining_high, strike_mm=100) == dt.date(2022, 1, 3)

    def test_never_confirmed_in_a_wet_season(self):
        dates = [dt.date(2022, 1, 1), dt.date(2022, 1, 2)]
        assert confirmation_date([150.0, 300.0], dates, [100.0, 0.0], strike_mm=100) is None
