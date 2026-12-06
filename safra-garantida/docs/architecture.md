# Architecture

Safra Garantida is split so that **the numbers have one source of truth** and the UI only renders them.

```mermaid
flowchart LR
    subgraph Data["Data (offline, Python)"]
        NASA[(NASA POWER API<br/>daily rainfall 1991→today)]
        FETCH[backtest/fetch.py<br/>download + cache]
        RAW[(data/raw/*.csv)]
        RUN[backtest/run_backtest.py<br/>trigger + burn analysis]
        JSON[(data/results/backtest.json)]
        PNG[docs/img/backtest.png]
        NASA --> FETCH --> RAW --> RUN --> JSON
        RUN -.-> PNG
    end

    subgraph Engine["engine/ (pure TypeScript)"]
        TRIG[trigger.ts<br/>strike, exit, payout]
        PRICE[pricing.ts<br/>quote a farm]
        ADAPT[adaptation.ts<br/>practice discounts]
        POOLS[pools.ts<br/>pools, reinsurance, tranches]
        BOOK[book.ts<br/>contracts, deposits, pool ledger]
        CFG[config.ts<br/>every parameter]
    end

    subgraph App["app/ (React + Vite)"]
        POOLSUI[Pools: products + deposit]
        ADMIN[Admin: contracts, revenue per pool]
        STORE[(Book store<br/>seed + localStorage)]
        FARM[Farmer flow]
        REPLAY[Drought replay]
        IMPACT[Impact 2035]
    end

    JSON --> Engine
    JSON --> REPLAY
    CFG --> TRIG & PRICE & ADAPT & POOLS & BOOK
    PRICE --> BOOK
    PRICE --> FARM
    ADAPT --> FARM
    POOLS --> POOLSUI
    BOOK --> ADMIN
    FARM -- new contract --> STORE
    POOLSUI -- new deposit --> STORE
    STORE --> ADMIN
    JSON -. parity test .-> TRIG
```

## Layers

| Layer | Responsibility | Rules |
|---|---|---|
| `backtest/` (Python) | Fetch rainfall, compute season totals, thresholds, payouts, pool statistics and the day-by-day replay. Export one JSON file. | Pure functions in `trigger.py`; I/O only in `fetch.py` and `run_backtest.py`. Re-running on cached data must give byte-identical JSON (checked in CI). |
| `engine/` (TypeScript) | Re-price cover for any coverage level, apply adaptation discounts, model pools and tranche waterfalls. | No React, no fetch, no globals. Every tunable number lives in `config.ts`; illustrative ones are tagged `ILLUSTRATIVE`. |
| `app/` (React) | Forms, charts and explanations. | Imports the engine and the JSON; contains no pricing logic. Every number on screen is tagged *Real data*, *Illustrative* or *2035 target*. |

## Why the trigger exists in two languages

Python is the right tool for the data work (pandas, numpy, NASA's API); TypeScript is needed so the browser can
re-price instantly when a farmer changes the coverage level. The risk is drift between the two. `engine/tests/parity.test.ts`
removes it: it recomputes every location's strike, exit and every season's payout in TypeScript and asserts they match
the Python output. The percentile function deliberately uses numpy's default (linear interpolation) definition.

## Data flow at runtime

1. The app is a static site (GitHub Pages). `backtest.json` (~56 KB) is bundled at build time; there is no server.
2. The farmer flow calls `quoteCover()`, which derives thresholds from the 1991–2020 baseline seasons and applies them
   to every season on record to get the burn cost.
3. The Pools screen calls `poolHistory()` and `investmentOutlook()` per pool for backtested tier returns, and
   `poolLedger()` for this season's book and funding.
4. The book (placeholder seed from a seeded PRNG + the visitor's records in `localStorage`) is priced with
   `priceContract()` (same `quoteCover()` as the farmer flow). Admin runs `poolLedger()` per pool for the selected
   scenario: the expected season (mean over all seasons) or one historical season. Per season: claims → reinsurer
   pays above 30% of cover → the rest hits investors through the senior/junior `waterfall()`; platform revenue is
   7% of premiums.

## What a production version adds

```mermaid
flowchart LR
    SAT[Satellite + station data<br/>CHIRPS, INMET, NDVI] --> ORACLE[Data oracle<br/>signed daily readings]
    ORACLE --> ENG[Trigger engine<br/>same rules as today]
    ENG --> INS[Licensed insurer<br/>issues policy, pays claim]
    INS --> PIX[Farmer account<br/>via Pix]
    FIAGRO[Fiagro fund<br/>investor capital] --> INS
    REINS[Reinsurer<br/>extreme tail] --> INS
    SICAR[SICAR + satellite<br/>practice verification] --> ENG
```
