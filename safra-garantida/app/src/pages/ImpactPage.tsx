import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { locations, pools } from '../data/backtest';
import { formatPct } from '../lib/format';

/** 2035 TARGETS: our ambition, not forecasts. Context numbers carry their sources. */
const TARGETS = [
  {
    value: '10M ha',
    label: 'of farmland protected',
    context: 'Brazil’s insured farmland was 13.45M ha in 2021 and 3.2M ha in 2025 (CNseg/FGV).',
  },
  {
    value: '≤ 7 days',
    label: 'from the end of a bad season to money in the account',
    context: 'Traditional indemnity claims wait for a field inspection after harvest.',
  },
  {
    value: '60%',
    label: 'of covered farms using at least two adaptive practices',
    context: 'Verified by satellite where possible (soil cover, rotation, planting dates).',
  },
  {
    value: '1M',
    label: 'people backing harvest pools, from R$100',
    context: 'Through a regulated vehicle such as a Fiagro fund.',
  },
];

const ROADMAP = [
  ['Now', 'Real-data backtest, pricing engine, pools marketplace and admin.'],
  ['Pilot', 'One licensed insurer, one cooperative in Rio Grande do Sul, soy only, INMET station + satellite data.'],
  ['Scale', 'Corn and wheat windows, satellite crop-health index (NDVI) as a second trigger, multi-state pools.'],
  ['2035', 'A national, investor-backed protection layer that pays in days and rewards adaptation.'],
];

export function ImpactPage() {
  const [rsOnly, multi] = [pools[0]!, pools[1]!];
  const avgRecent =
    locations.reduce((sum, l) => sum + l.seasons.filter((s) => s.season >= 2020 && s.payout_fraction > 0).length, 0) /
    locations.reduce((sum, l) => sum + l.seasons.filter((s) => s.season >= 2020).length, 0);

  return (
    <>
      <PageHeader kicker="Impact" title="What success looks like in 2035">
        These are targets we would hold ourselves to, not forecasts.
      </PageHeader>

      <section className="grid grid--4">
        {TARGETS.map((t) => (
          <div key={t.value} className="stat stat--target">
            <div className="stat__value">{t.value}</div>
            <div className="stat__label">{t.label}</div>
            <div className="stat__meta"></div>
            <p className="stat__source">{t.context}</p>
          </div>
        ))}
      </section>

      <section className="section">
        <h2 className="section__title">What the data already shows</h2>
        <div className="grid grid--3">
          <StatCard
            value={formatPct(avgRecent)}
            label="of 2020/21–2025/26 seasons triggered across our 8 municipalities, against roughly 20% expected from the 1991–2020 climate."
            tone="warn"
          />
          <StatCard
            value={`−${formatPct(multi.volatility_reduction)}`}
            label="payout volatility in a multi-region pool vs single regions: diversification is measurable."
          />
          <StatCard
            value={multi.avg_pairwise_correlation?.toFixed(2) ?? '—'}
            label={`average correlation between regions in the multi-region pool, vs ${rsOnly.avg_pairwise_correlation?.toFixed(2)} inside Rio Grande do Sul.`}
          />
        </div>
        <p className="fineprint">
          The recent jump in triggers may reflect a drying climate, a change in the satellite inputs behind NASA POWER,
          or both. A real product would verify it against INMET weather-station records before pricing.
        </p>
      </section>

      <section className="section card">
        <h2>Roadmap</h2>
        <ol className="roadmap">
          {ROADMAP.map(([stage, text]) => (
            <li key={stage}>
              <strong>{stage}</strong>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
