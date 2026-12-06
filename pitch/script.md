# Safra Garantida: speaker script

Every number below is either sourced (named on the slide) or computed by the backtest in this repo. Numbers that are
product assumptions are called "illustrative" out loud.

---

## Full version (≈ 4 minutes, ~600 words)

**[Slide 1: Hook]**
Every extra degree of warming takes about 120 calories a day off every person’s plate. That’s not my estimate; it’s
from a study published in *Nature* last year. About four and a half percent of the world’s food, per degree.

**[Slide 2: The 2035 problem]**
At the same time, the OECD and FAO expect global food consumption to grow around 13% by 2034, almost all of it in
lower-income countries. More mouths, from a climate that produces less. And Brazil sits right in the middle of that
equation: it helps feed around 800 million people, one in ten humans.

**[Slide 3: The protection gap]**
So you’d expect Brazilian farmers to be well protected. They’re not. Only about 3% of planted area is insured, down
from 13 million hectares in 2021 to 3 million in 2025, as the government cut its premium subsidy.
And the risk is real: in 2021/22, drought in Rio Grande do Sul destroyed an estimated 36 billion reais of soy and corn.
Eight of the state’s last ten soy harvests came in below expectations because of weather. Farmers are carrying that
risk alone.

**[Slide 4: The solution]**
Safra Garantida changes who carries it. Anyone can back a farmer’s harvest; farmers are paid automatically when the
weather hits; and the farms that adapt pay less. We’re the technology and distribution layer: a licensed insurer
issues the policies, and investor money goes through a regulated fund.

**[Slide 5: Three pillars]**
Three pillars. One: parametric protection. The payout follows an objective rule, like rainfall in the crop’s critical
window. No inspector, no paperwork, money in days.
Two: backed by people. Anyone can put in from 100 reais, into diversified pools across regions, never a single farm,
with risk tiers and reinsurance for extreme years.
Three: adaptation pays. No-till, cover crops, rotation, a regular environmental registration: each one cuts the
premium. Brazil already does this for credit in the Plano Safra; we do it for protection.

**[Slide 6: The platform]**
The platform is two screens. On the left, the pools: each one shows where it insures, what it returned in 35 seasons
of real rainfall, and how much capital it still needs. You pick a pool, a tier and an amount, and you deposit. On the
right, our admin view: every contract, every deposit, and how much we earn from each pool: 7% of premiums, whatever
the weather. Pick any past season, say 2021/22, and the whole book is replayed: claims jump, investors absorb them,
our revenue doesn't move. The farmer, meanwhile, just sees the rule: “if Passo Fundo gets less than 307 millimetres,
you're paid.”

**[Slide 7: Proof, the replay]**
Does it work? We pulled 35 years of daily NASA rainfall and replayed the 2021/22 season. Passo Fundo got 250
millimetres against a 332 trigger. The rule pays 79% of cover. By February 9th the drought was already statistically
locked in; the money would have landed on March 7th. A traditional claim waits for an inspection after harvest, months
later.

**[Slide 8: Proof, the backtest]**
And it’s not cherry-picked. We set the thresholds only from 1991-to-2020 data, then ran every season since. All three
recent droughts triggered in all five municipalities we tested.
The data also answered the hardest objection for us. Inside one state, droughts are 92% correlated: pooling there
barely helps. Spread the pool across four states and the correlation halves and volatility falls 28%. With the same
illustrative structure, the safe senior tier goes from losing money to earning about 4% a season. Diversification is
what makes this investable.

**[Slide 9: Why it’s original]**
Parametric insurance isn’t new: SEWA paid 46,000 women automatically after India’s 2024 heatwaves. What’s new is
putting crowd capital behind it and making adaptation cheaper, so the system gets safer as it grows.

**[Slide 10: Objections]**
The obvious questions: drought hits everyone at once, so multi-region pools, tiers and reinsurance. Regulation:
licensed insurer, regulated fund. Basis risk, when the index doesn’t match the farm, is real; we reduce it with
hyperlocal data and we show the farmer every past season before they buy.

**[Slide 11: Impact by 2035]**
By 2035 our targets are 10 million hectares protected, payouts in under a week, and most covered farms adapting.
Targets, not forecasts.

**[Slide 12: Close]**
The demo and the code are live: backtest, pricing engine, tests. The climate will take calories off the world’s
plate. Safra Garantida makes sure it doesn’t also take the farm.

---

## 60-second version (~150 words)

Every extra degree of warming takes about 120 calories a day off every person’s plate, while the world will need 13%
more food by 2034. Brazil feeds one in ten people, yet only 3% of its farmland is insured, and that share is falling.

Safra Garantida lets anyone back a farmer’s harvest. Farmers get parametric cover: if rainfall in the critical window
drops below a trigger, they’re paid automatically, in days, with no inspection. Investors fund diversified,
multi-region pools from 100 reais. And farms that adapt, with no-till, cover crops or a regular CAR, pay less.

We tested it on 35 years of NASA rainfall. The 2021/22 Rio Grande do Sul drought would have paid Passo Fundo 79% of
cover by March 7th. All three recent droughts triggered in every municipality tested. The demo and code are live.

---

## The 5 most likely evaluator questions

**1. What about basis risk: the rain gauge says fine but my farm is ruined?**
It’s the core weakness of any index product, and our prototype uses a coarse ~50 km grid, so we state it openly.
A real version uses INMET stations, 5 km satellite rainfall and a crop-health index as a second trigger, and the farmer
sees every historical season under their rule before buying.

**2. Your premiums look expensive, around 20% of cover. Who pays that?**
That rate covers frequent, partial payouts. At Passo Fundo the Standard level paid in about one season in four
historically, and the farmer chooses the level (Essential is ~13%). The bigger lesson is that recent seasons triggered
far more often than the 1991–2020 climate suggests, which is exactly why this risk can’t stay on farmers’ balance
sheets.

**3. Why would adaptation lower the price if the index doesn’t depend on farm practices?**
In a pure index it doesn’t lower expected payouts, so the discount is an incentive funded by an adaptation budget:
impact investors, redirected subsidy or lenders, as Plano Safra already does for credit. They fund it because adapted
farms lose less, default less and have less basis risk.

**4. Is this legal? Can retail investors take insurance risk?**
Not directly, and we don’t try. A licensed insurer issues every policy and cedes risk to a regulated vehicle such as a
Fiagro fund that investors buy into, with SUSEP and CVM rules shaping the final structure. That is also our business
model: we keep a platform fee on every premium (7% in the prototype) and carry no weather risk ourselves, as the admin
screen shows pool by pool.

**5. What is real in the prototype and what is assumed?**
The rainfall, triggers, payouts, correlations and the drought replay are real, computed from NASA data and
reproducible in CI. Loadings, fees, reinsurance cost and the tranche structure are illustrative and labelled that way
in the code and the UI.
