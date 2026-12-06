# Safra Garantida

**Drought insurance for Brazilian farmers that pays automatically, funded by anyone who wants to back the harvest.**

> *Safra garantida* is Portuguese for "guaranteed harvest".

[Português](README.pt-BR.md) · **Live demo:** https://edu-porto.github.io/safra-garantida/ · **Pitch:** [slides](pitch/slides.md) ([PDF](pitch/slides.pdf)) · [script](pitch/script.md)

[![CI](https://github.com/edu-porto/safra-garantida/actions/workflows/ci.yml/badge.svg)](https://github.com/edu-porto/safra-garantida/actions/workflows/ci.yml)

![The pools screen: every insurance pool, its drought record and its returns](docs/img/pools.png)

---

## Contents

1. [The idea in one minute](#the-idea-in-one-minute)
2. [The problem](#the-problem)
3. [How it works](#how-it-works)
4. [The platform: two screens](#the-platform-two-screens)
5. [Business model](#business-model)
6. [Does it work? The evidence](#does-it-work-the-evidence)
7. [What is real and what is assumed](#what-is-real-and-what-is-assumed)
8. [Objections, answered](#objections-answered)
9. [Limitations](#limitations)
10. [Under the hood](#under-the-hood)
11. [Run it yourself](#run-it-yourself)
12. [Roadmap](#roadmap)
13. [Sources and license](#sources-and-license)

---

## The idea in one minute

By 2035 the world will need more food from a climate that produces less of it. In Brazil the farmers who grow that food carry almost all of the weather risk themselves: only about 3% of planted area is insured.

Safra Garantida connects three groups:

| Who | What they get |
|---|---|
| **Farmers** | Drought cover that pays **automatically** when rainfall at their municipality falls below a published threshold. There's no claim, no field inspection, and the money arrives in days. Farms that adopt climate-smart practices pay **up to 25% less**. |
| **Investors** | A way to put money, from R$100, into **diversified pools of farm contracts**, never a single farm. They earn the premiums in normal seasons and pay farmers in droughts. |
| **The platform** | A **7% fee on every premium**, whatever the weather. The drought risk itself sits with investors and a reinsurer. |

The prototype proves the core claim with **35 seasons of real NASA rainfall**. The rule would have paid farmers in every municipality we tested in each of the three big Rio Grande do Sul droughts (2019/20, 2021/22, 2022/23). It also shows that spreading a pool across four states cuts payout volatility by 28%.

---

## The problem

| Fact | Source |
|---|---|
| Each +1 °C of warming cuts food production by ~120 kcal per person per day (~4.4%). Global yields will be ~8% lower by 2050 whatever happens to emissions. | Hultgren et al., *Nature* (2025) |
| Global consumption of agricultural and fish commodities grows ~13% by 2034, almost all in low- and middle-income countries. | OECD-FAO Agricultural Outlook 2025–2034 |
| Brazil helps feed roughly 10% of the world (~800 million people). | Embrapa |
| Insured farmland in Brazil fell from 13.45M ha (2021) to 3.2M ha (2025), about **3% of planted area**. Rural insurance premiums fell 8.8% in 2025, to R$12.9bn, as the federal premium subsidy (PSR) was cut. | CNseg / FGV |
| The 2021/22 Rio Grande do Sul drought caused an estimated **R$36.14bn** in soy and corn losses. Eight of the state's last ten soy harvests came in below expected yields because of weather. | FecoAgro/RS; Embrapa |

The world needs more food from a less reliable climate, and the safety net under the people who grow it is shrinking.

Traditional crop insurance doesn't close the gap. It is slow, because a loss notice is followed by an inspection after harvest and payment months later. It needs a subsidy to be affordable. And it is capacity-constrained, because only insurers and reinsurers carry the risk.

---

## How it works

```mermaid
flowchart LR
    F[Farmer] -- premium --> P[(Harvest pool)]
    I[Investors<br/>senior and junior] -- deposits --> P
    P -- automatic payout<br/>when rain is below the trigger --> F
    P -- 7% of premiums --> S[Safra Garantida]
    P -- 5% of premiums --> INS[Licensed insurer<br/>issues the policies]
    P -- reinsurance premium --> R[Reinsurer]
    R -- pays losses above<br/>30% of cover --> P
    P -- what is left<br/>after the season --> I
```

### 1. The farmer buys cover

The farmer picks a municipality, planted area, amount of cover per hectare and a coverage level. The app shows the rule in plain words before they pay. For example: *"If Passo Fundo gets less than 307 mm of rain between Dec 1 and Feb 28, you're paid."*

The trigger is **parametric**: it depends only on objective data, not on an assessment of the farm.

- **Critical window.** Soy is most sensitive to drought at flowering and grain fill. That is Dec 1–Feb 28 in the South (RS, PR) and Nov 1–Jan 31 in the Centre-West (GO, MT).
- **Index.** Total rainfall in that window at the municipality's NASA POWER grid cell.
- **Thresholds come from history.** They use only the 1991/92–2019/20 seasons. The *strike* is a low percentile of past rainfall, and payouts start below it. The *exit* is a lower percentile, and at or below it 100% of cover is paid. In between, the payout is linear:

  ```
  payout = (strike − rain) / (strike − exit),  clipped to 0–100%
  ```

| Level | Strike / exit | Passo Fundo trigger | Premium rate* | Paid in 2021/22 |
|---|---|---|---|---|
| Essential | P10 / P2 | 262 mm | 12.6% of cover | 21% |
| Standard | P15 / P3 | 307 mm | 21.9% of cover | 60% |
| Plus | P20 / P5 | 332 mm | 28.6% of cover | 79% |

\*Premium = historical average payout × (1 + 50% loading), before adaptation discounts.

**Adaptation discounts.** The discounts stack up to a 25% cap:

| Practice | Discount |
|---|---|
| No-till with permanent soil cover | 8% |
| Cover crops | 6% |
| Crop rotation | 5% |
| Staggered planting | 4% |
| Efficient irrigation | 4% |
| A regular CAR (rural environmental registry) | 3% |

Each one can be verified by satellite or public registry. Brazil already uses the same logic for credit: Plano Safra 2026/27 cuts loan interest for a regular CAR.

### 2. Investors fund the pools

Each pool backs contracts in a set of municipalities. Investors choose a **tier**:

- **Senior** is paid first, up to a 7% return per season. It only loses money after the junior tier is wiped out.
- **Junior** takes the first loss. In exchange it keeps everything above the senior target, and it can lose all of it in a severe drought.

A **reinsurer** pays every loss above 30% of the pool's total cover, so investors never risk more than that layer. That is also how much capital a pool needs: **30% of the cover it writes**. Each pool shows a funding bar with its progress.

A worked example: a pool has R$1,000,000 of capital, half senior and half junior.

| Season | Pool result after premiums, fees and claims | Senior | Junior |
|---|---|---|---|
| Good | +R$120,000 | +7% (R$35,000) | +17% (R$85,000) |
| Bad | −R$300,000 | +7%, still paid first | −67% |
| Extreme | −R$700,000 | −40% | −100% |

### 3. The season settles itself

When the window closes, the rainfall is published, payouts are computed by the rule and sent by Pix, with a target of 7 days. Premiums net of claims, fees and reinsurance flow back to investors through the senior/junior waterfall.

The drought replay also finds the date a drought was **"locked in"**: the first day on which even a wet end of season could no longer lift rainfall above the trigger. For Passo Fundo in 2021/22 that was **Feb 9, 2022**, which makes an advance payout possible.

---

## The platform: two screens

The product is defined by two screens. Everything else in the repo supports them.

### Pools: see the products and deposit

![Deposit dialog](docs/img/deposit.png)

The landing page lists every pool on offer:

| Pool | Where | Senior, avg per season | Junior, avg per season |
|---|---|---|---|
| **Brazil Soy Multi-Region** | RS, PR, GO, MT (8 municipalities) | **+4.2%**, lost money in 17% of seasons | +18.2%, lost in 31% |
| **Centre-West Soy** | Rio Verde (GO), Sorriso (MT) | +2.9%, lost in 29% | +20.4%, lost in 37% |
| **Rio Grande do Sul Soy** | 5 neighbouring RS municipalities | **−1.3%**, lost in 14% | +13.9%, lost in 23% |
| Brazil Safrinha Corn | MT, PR, MS | opens 2027 | |

Returns are backtested on 35 seasons of real rainfall.

Each card shows:

- the pool's **drought record**: one bar per season since 1991/92, with droughts in red;
- the backtested returns of both tiers;
- this season's book: contracts, hectares and cover;
- how much capital it still needs.

The single-state RS pool carries a warning because the data shows that one drought hits every farm in it at once.

Pressing **Deposit** opens a dialog with these steps:

1. Choose a tier.
2. Choose an amount.
3. See what the deposit would be worth after a normal, bad and extreme season, from the real record.
4. Confirm you understand the risk.
5. Confirm the deposit.

A timeline then shows what happens next: Pix, the Fiagro fund, the season, the return. The deposit appears under **My positions**.

### Admin: every contract, every deposit, and the profit per pool

![Admin view replaying the 2021/22 season](docs/img/admin.png)

- **Key figures.** Platform revenue, premiums written, capital deposited, cover written, claims and the investors' result.
- **Pools table and revenue chart.** For each pool: contracts, hectares, cover, premiums, **our revenue**, claims, what the reinsurer pays, senior/junior capital, % funded, investor result and the return of each tier.
- **Contracts table.** Every farm and farmer, filterable by pool, municipality or name, with the premium and the payout each contract would receive.
- **Deposits table.** Every investor, with the result of their deposit this season.
- **Season selector.** Replays the whole book against **any season since 1991/92** with that season's real rainfall, or against the expected (average) season. Choose 2021/22 and claims jump, investors absorb them, and our revenue doesn't move.
- **Under-funding alert.** If claims in a season would exceed the capital deposited, Admin shows the shortfall. That is the signal to raise capital or stop selling cover.

**The two screens share one book.** A deposit made on Pools, or a contract bought in **Get covered** (the farmer flow), appears in Admin immediately, marked *New*. The rest of the book is a seeded sample: 54 fictional farms and their farmers, and fictional investors. Every price and payout in it comes from the real engine and real rainfall.

### Supporting pages

| Page | What it does |
|---|---|
| **Get covered** | A 5-step farmer flow: farm → cover → adapt → review → protected. The price updates live, ticking a practice visibly lowers the premium, and the review shows every past season's payout under the chosen rule. Confirming adds the contract to the book. |
| **Drought replay** | Day-by-day rainfall in Passo Fundo through the 2021/22 drought against the trigger: when the drought was locked in and when the farmer would have been paid, compared with a traditional claim. |
| **About / Impact 2035** | The thesis, sourced facts, 2035 targets and roadmap. |

<p>
  <img src="docs/img/farmer.png" alt="Farmer flow" width="49%">
  <img src="docs/img/replay.png" alt="Drought replay" width="49%">
</p>

---

## Business model

Safra Garantida is the **technology and distribution layer**. It does not carry weather risk:

- a **licensed insurer** issues every policy (fronting);
- investor money is held in a **regulated vehicle**, such as a **Fiagro** fund;
- a **reinsurer** takes the extreme tail.

| Of every R$100 of premium | Goes to |
|---|---|
| R$7 | **Safra Garantida**: pricing, data, distribution, platform |
| R$5 | The licensed insurer that issues the policy |
| a share, set by the pool's risk | Reinsurance (1.3 × the expected loss above 30% of cover) |
| the rest | The pool: pays farmers' claims, then returns to investors |

Revenue grows with the premiums written, not with luck. The fee split is an assumption for the prototype and lives in one constant ([`engine/src/config.ts`](engine/src/config.ts)).

---

## Does it work? The evidence

### The trigger catches real droughts

All 8 municipalities, 35 complete seasons each (1991/92–2025/26), Plus design (P20/P5):

| Municipality | State | Median rain (mm) | Trigger (mm) | Seasons that paid | Avg share of cover paid | Paid since 2020/21 |
|---|---|---|---|---|---|---|
| Passo Fundo | RS | 432 | 332 | 29% | 19.0% | 4 of 6 |
| Cruz Alta | RS | 460 | 304 | 26% | 14.4% | 3 of 6 |
| Santo Ângelo | RS | 459 | 305 | 26% | 15.0% | 3 of 6 |
| São Luiz Gonzaga | RS | 461 | 286 | 23% | 14.7% | 2 of 6 |
| Santa Rosa | RS | 490 | 295 | 23% | 13.0% | 2 of 6 |
| Londrina | PR | 538 | 467 | 34% | 25.1% | 6 of 6 |
| Rio Verde | GO | 635 | 564 | 31% | 24.4% | 5 of 6 |
| Sorriso | MT | 790 | 576 | 29% | 16.8% | 4 of 6 |

- **2019/20, 2021/22, 2022/23:** all five RS municipalities triggered in all three droughts. The RS pool paid 50%, 96% and 100% of cover.
- **Passo Fundo 2021/22:** 250 mm against a 332 mm trigger → **79% of cover paid**. The drought was locked in on Feb 9 and the money would have arrived on **Mar 7, 2022**. A traditional claim waits for an inspection after harvest.

![Seasonal rainfall against the trigger, 1991/92–2025/26](docs/img/backtest.png)

### Diversification is what makes it investable

| Pool | Avg correlation between members | Payout volatility cut | Senior tier | Junior tier |
|---|---|---|---|---|
| Rio Grande do Sul only | 0.92 | 3% | **−1.3%** per season | +13.9% |
| Multi-region (RS+PR+GO+MT) | 0.46 | **28%** | **+4.2%** per season | +18.2% |

Within one state, a drought hits everyone at once and even the "safe" tier loses money. Across four states it doesn't. That is why the recommended product is the multi-region pool, and why the RS pool carries a warning.

---

## What is real and what is assumed

| Real (computed from data, reproducible in CI) | Assumed (product choices for the prototype) |
|---|---|
| Daily rainfall for 8 municipalities, 1991–2026 (NASA POWER) | 50% premium loading |
| Triggers, payouts, burn costs, correlations | Fee split: 7% platform, 5% insurer |
| The 2021/22 day-by-day replay and the "locked in" date | Reinsurance at 1.3× expected loss above 30% of cover |
| Backtested tier returns under the stated structure | 50/50 senior/junior split, 7% senior target |
| Prices and payouts of every contract in the book | The sample customers (fictional people and farms) |
| Problem statistics, quoted from the sources below | 7-day settlement target; the traditional-claim timeline in the replay |

---

## Objections, answered

| Objection | Answer |
|---|---|
| **"A drought hits everyone at once."** | True within one state, and the data shows it (0.92 correlation in RS). So the core product is **multi-region**, with correlation 0.46 and volatility 28% lower. It also uses **tiers** and **reinsurance** above 30% of cover. Investors never back a single farm. |
| **"This is regulated."** | Yes. A licensed insurer issues every policy and investor money goes through a regulated vehicle such as a Fiagro fund. SUSEP and CVM rules shape the final structure. |
| **"Farmers skip insurance today."** | Because it is slow, bureaucratic and getting more expensive as the PSR subsidy shrinks. This pays in days, needs no claim, and gets cheaper when you adapt. |
| **"The index won't match my farm."** | That is basis risk, the core weakness of any parametric product, and we name it. The mitigations: finer data (stations and 5 km satellite rainfall, not one 50 km grid cell), a second trigger on satellite crop health, and full transparency, so the farmer sees the exact rule and every past season before buying. |
| **"Why would people invest?"** | Weather doesn't follow the stock market, and every real invested protects a harvest. In the diversified pool the senior tier did not lose money in 83% of past seasons. |
| **"Why discount adaptation if the index ignores the farm?"** | In a pure rainfall index the discount is an incentive, funded by an adaptation budget: impact investors, redirected subsidy or lenders. They fund it because adapted farms lose less, default less and have less basis risk, the same logic as Plano Safra's interest cut. |

---

## Limitations

- **Basis risk.** NASA POWER is a ~0.5° × 0.625° grid (~50 km). Ijuí had to be dropped because it shares a grid cell with Cruz Alta. A real product needs INMET stations, CHIRPS (~5 km) and satellite crop-health indices.
- **Rainfall only.** Real losses also depend on heat, soil water, planting date and timing within the window. Excess rain and hail are not covered.
- **One crop.** Only soy is backtested; corn and wheat need their own windows.
- **Recent seasons trigger far more often than designed.** 60% of seasons since 2020/21 triggered, against ~20% expected. This may be climate change, a change in the satellite inputs behind NASA's recent record, or both. Six seasons is too few to conclude, but it shows that **pricing on the past can underprice the future**. A real product needs trend-adjusted pricing.
- **In-sample design.** Thresholds come from 1991–2020 and the burn cost uses all seasons. The only out-of-sample check is 2020/21–2025/26.
- **Simplified finance.** There is no capital model, tax or time value of money, and the structure parameters are assumptions, not quotes.
- **Prototype software.** There is no login, payments or back end. The book lives in the browser.

---

## Under the hood

```mermaid
flowchart LR
    NASA[(NASA POWER<br/>daily rainfall)] --> BT[backtest/<br/>Python]
    BT --> JSON[(backtest.json)]
    JSON --> ENG[engine/<br/>TypeScript, pure functions]
    ENG --> APP[app/<br/>React + Vite]
    JSON --> APP
    JSON -. parity test .-> ENG
```

| Part | What it does |
|---|---|
| [`backtest/`](backtest) | **Python.** Downloads and caches rainfall, computes triggers, payouts, pool statistics and the drought replay, and exports one JSON file. CI re-runs it and fails if the result changes. |
| [`engine/`](engine) | **TypeScript, no UI, no I/O.** Its modules: `trigger` (thresholds and payouts), `pricing` (quotes), `adaptation` (discounts), `pools` (pool economics, tier waterfall, outlooks) and `book` (contracts, deposits, the per-pool ledger behind Admin). Every parameter is in `config.ts`. A **parity test** proves the TypeScript engine reproduces the Python backtest exactly. |
| [`app/`](app) | **React 19 + Vite 7** static site, so there's no server. Its parts: `pages/pools`, `pages/admin`, `pages/farmer`, the replay and about pages; `state/` (the shared book in `localStorage`); `data/` (products and the seeded sample book). |
| [`e2e/`](e2e) | **Playwright** journeys on desktop and a phone viewport. They cover deposits, admin filters and season replay, the farmer flow, keyboard use, **axe** accessibility scans and console errors. |
| [`pitch/`](pitch) | Slides (Marp) and the talk script. |

```
safra-garantida/
├── backtest/          fetch.py, trigger.py, run_backtest.py, plot.py, tests/
├── engine/            src/{config,trigger,pricing,adaptation,pools,book,stats}.ts, tests/
├── app/               src/{pages,components,state,data,hooks,lib}/
├── e2e/               browser journeys + accessibility
├── data/raw/          cached NASA POWER rainfall (8 CSVs)
├── data/results/      backtest.json
├── docs/              architecture.md, screenshots
├── pitch/             slides.md, slides.pdf, script.md
└── .github/workflows/ ci.yml (checks), deploy.yml (GitHub Pages)
```

**Quality gates in CI:**

- TypeScript in strict mode (`noUncheckedIndexedAccess`), ESLint and Prettier;
- **74 unit tests** (Vitest), **40 browser tests** (Playwright, desktop + mobile) and **12 Python tests** (pytest), plus Ruff;
- a production build;
- a check that the backtest reproduces byte for byte.

More detail: [`docs/architecture.md`](docs/architecture.md).

---

## Run it yourself

You need **Node 20+**. Python 3.12 is only needed to re-run the backtest.

```bash
npm install
npm run dev          # http://localhost:5173
```

Run the checks:

```bash
npm test             # unit tests: engine + app logic
npm run lint && npm run typecheck
npm run test:e2e     # builds the app and drives it in a real browser
```

Re-run the backtest from NASA data:

```bash
pip install -r backtest/requirements.txt
python -m backtest.fetch          # uses cached CSVs; --force re-downloads
python -m backtest.run_backtest   # writes data/results/backtest.json
python -m backtest.plot           # writes docs/img/backtest.png
pytest
```

### Publish the demo on GitHub Pages

1. Push the repo to GitHub (branch `main`).
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. [`deploy.yml`](.github/workflows/deploy.yml) builds and publishes the app on every push to `main`.

---

## Roadmap

1. **Data:** INMET stations and CHIRPS (~5 km) to cut basis risk; satellite NDVI as a second trigger; excess-rain cover.
2. **Product:** corn and wheat windows; trend-adjusted pricing; advance payouts on the "locked in" date.
3. **Partners:** a licensed insurer for a pilot with one RS cooperative, a reinsurer, and a Fiagro fund for investor capital.
4. **Verification:** SICAR integration for CAR status; satellite detection of soil cover, rotation and planting dates.
5. **Platform:** accounts and login, Pix in and out, an auditable record of every data reading behind each payout.

---

## Sources and license

| Data | Source |
|---|---|
| Daily precipitation, 1991 → today | [NASA POWER](https://power.larc.nasa.gov/) daily point API, parameter `PRECTOTCORR`, community `AG` (free, no key) |
| Problem and context statistics | OECD-FAO Agricultural Outlook 2025–2034; Hultgren et al., *Nature* (2025); Embrapa; CNseg/FGV; FecoAgro/RS; Plano Safra 2026/27 |
| Precedents for automatic payouts | SEWA parametric heat insurance (India, 46,000+ women paid after the May 2024 heatwaves); Etherisc (Kenya) |

[MIT License](LICENSE). Safra Garantida is a prototype, not an offer of insurance or investment.
