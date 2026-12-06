"""Render the README chart from data/results/backtest.json.

Usage:  python -m backtest.plot
"""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
RESULTS = ROOT / "data" / "results" / "backtest.json"
OUT = ROOT / "docs" / "img" / "backtest.png"

# Validated categorical slots 1-2 (blue, orange) + recessive inks.
BLUE, ORANGE = "#257de0", "#f47230"
TEXT, TEXT_2, GRID = "#191919", "#666666", "#e6e6e6"


def style(ax: plt.Axes) -> None:
    ax.spines[["top", "right", "left"]].set_visible(False)
    ax.spines["bottom"].set_color(TEXT_2)
    ax.tick_params(colors=TEXT_2, labelsize=8, length=0)
    ax.grid(axis="y", color=GRID, linewidth=0.8)
    ax.set_axisbelow(True)


def main() -> None:
    data = json.loads(RESULTS.read_text(encoding="utf-8"))
    loc = next(item for item in data["locations"] if item["id"] == data["replay"]["location"].lower().replace(" ", "_"))
    seasons = loc["seasons"]
    labels = [s["label"] for s in seasons]
    x = range(len(seasons))

    fig, (top, bottom) = plt.subplots(2, 1, figsize=(10, 7.2), dpi=160, gridspec_kw={"hspace": 0.55})
    fig.patch.set_facecolor("white")

    # Panel 1: seasonal rainfall vs trigger
    colors = [ORANGE if s["payout_fraction"] > 0 else BLUE for s in seasons]
    top.bar(x, [s["rainfall_mm"] for s in seasons], color=colors, width=0.72, edgecolor="white", linewidth=1)
    for value, name in ((loc["strike_mm"], "strike: payout starts"), (loc["exit_mm"], "exit: 100% payout")):
        top.axhline(value, color=TEXT, linewidth=1, linestyle=(0, (4, 3)))
        top.text(
            -0.5,
            value + 10,
            f"{name} ({value:.0f} mm)",
            ha="left",
            fontsize=8,
            color=TEXT,
            bbox={"facecolor": "white", "edgecolor": "none", "pad": 1},
        )
    # Staggered call-outs so adjacent drought seasons never collide.
    callout_heights = iter((560, 700, 620))
    for i, s in enumerate(seasons):
        if s["label"] in {"2019/20", "2021/22", "2022/23"}:
            top.annotate(
                f"{s['label']}: {s['payout_fraction']:.0%} paid",
                xy=(i, s["rainfall_mm"]),
                xytext=(i, next(callout_heights)),
                ha="center",
                fontsize=7.5,
                color=TEXT,
                arrowprops={"arrowstyle": "-", "color": TEXT_2, "linewidth": 0.8},
            )
    top.set_title(
        f"{loc['name']} ({loc['state']}): soy-season rainfall, {loc['window']}  ·  orange = payout triggered",
        loc="left",
        fontsize=10,
        color=TEXT,
    )
    top.set_ylabel("mm in window", fontsize=8, color=TEXT_2)
    top.set_xticks(list(x)[::3], labels[::3])
    style(top)

    # Panel 2: pool payouts, RS only vs multi-region
    rs, multi = data["pools"]
    pool_labels = [p["label"] for p in rs["by_season"]]
    px = range(len(pool_labels))
    bottom.plot(
        px, [p["payout_fraction"] * 100 for p in rs["by_season"]], color=ORANGE, linewidth=2, marker="o", markersize=4
    )
    bottom.plot(
        px, [p["payout_fraction"] * 100 for p in multi["by_season"]], color=BLUE, linewidth=2, marker="o", markersize=4
    )
    for pool, name in ((rs, "RS only"), (multi, "Multi-region")):
        bottom.text(
            len(px) - 0.6, pool["by_season"][-1]["payout_fraction"] * 100, name, color=TEXT, fontsize=8, va="center"
        )
    bottom.set_xlim(-0.8, len(px) + 2.6)
    bottom.legend(
        [
            f"Rio Grande do Sul only (avg correlation {rs['avg_pairwise_correlation']:.2f})",
            f"Multi-region RS+PR+GO+MT (avg correlation {multi['avg_pairwise_correlation']:.2f}; volatility -{multi['volatility_reduction']:.0%})",
        ],
        fontsize=8,
        frameon=False,
        loc="upper left",
    )
    bottom.set_ylim(0, 140)
    bottom.set_yticks(range(0, 101, 20))
    bottom.set_title(
        "Pool payout as % of sum insured: spreading across regions smooths the bad years",
        loc="left",
        fontsize=10,
        color=TEXT,
    )
    bottom.set_ylabel("% of sum insured", fontsize=8, color=TEXT_2)
    bottom.set_xticks(list(px)[::3], pool_labels[::3])
    style(bottom)

    fig.text(
        0.01,
        0.005,
        f"Source: {data['meta']['source']}, data through {data['meta']['data_through']}. "
        f"Strike/exit = P{data['meta']['strike_percentile']}/P{data['meta']['exit_percentile']} of {data['meta']['baseline']} seasons.",
        fontsize=7,
        color=TEXT_2,
    )
    OUT.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(OUT, bbox_inches="tight")
    print(f"wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
