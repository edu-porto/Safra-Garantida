import { Link } from 'react-router-dom';
import { StatCard } from '../components/StatCard';
import { PRECEDENTS, PROBLEM_FACTS } from '../content/evidence';
import { keySeasons, locations, meta, pools, replay } from '../data/backtest';
import { formatPct } from '../lib/format';

const PILLARS = [
  {
    icon: '⚡',
    title: 'Automatic climate protection',
    body: 'Farmers pick crop, area, location and coverage level. Payouts trigger from objective data such as rainfall, not field inspections. Money arrives in days, not months.',
  },
  {
    icon: '🤝',
    title: 'Backed by people, not just insurers',
    body: 'Anyone can put from R$100 into diversified harvest pools. Investors earn premiums in normal seasons and share losses in bad ones, with risk tiers and reinsurance for extreme years. They never back a single farm.',
  },
  {
    icon: '🌱',
    title: 'Rewards for farms that adapt',
    body: 'Cheaper cover for no-till, cover crops, rotation, efficient irrigation, staggered planting and a regular CAR, verified by satellite wherever possible.',
  },
];

const FLYWHEEL = [
  'Farmer adapts',
  'Lower risk',
  'Cheaper protection',
  'More farmers',
  'More diversified pools',
  'Fewer surprises',
  'Better investor returns',
  'More capital',
];

export function HomePage() {
  const rsCount = locations.filter((l) => l.pool === 'rs').length;
  const allTriggered = keySeasons.every((k) => k.triggered.length === rsCount);
  const multi = pools[1]!;
  const rs = pools[0]!;
  const seasons = locations[0]!.seasons.length;

  return (
    <>
      <section className="hero">
        <div className="hero__copy">
          <p className="kicker">A solution for 2035</p>
          <h1>
            The world will need more food from a climate that produces less of it.{' '}
            <span className="hero__em">Farmers carry that risk alone.</span>
          </h1>
          <p className="lede">
            Safra Garantida lets anyone back a farmer’s harvest, pays farmers automatically when the weather hits, and
            rewards the farms that adapt.
          </p>
          <div className="hero__actions">
            <Link className="btn btn--primary" to="/">
              Browse the pools
            </Link>
            <Link className="btn btn--ghost" to="/protect">
              Price a farm’s cover
            </Link>
            <Link className="btn btn--ghost" to="/replay">
              Replay the 2021/22 drought →
            </Link>
          </div>
        </div>
        <aside className="hero__proof card">
          <div className="card__head">
            <span>Backtest</span>
          </div>
          <p className="proof__big">{allTriggered ? `${keySeasons.length}/${keySeasons.length}` : '—'}</p>
          <p className="proof__text">
            Rio Grande do Sul droughts ({keySeasons.map((k) => k.label).join(', ')}) would have triggered payouts in{' '}
            <strong>all {rsCount} municipalities</strong> tested, using thresholds set only from 1991–2020 data.
          </p>
          <ul className="proof__list">
            <li>
              <strong>{replay.location} 2021/22:</strong> {replay.total_mm} mm vs a {Math.round(replay.strike_mm)} mm
              trigger → <strong>{formatPct(replay.payout_fraction)}</strong> of cover paid
            </li>
            <li>
              <strong>{seasons} seasons</strong> of daily NASA rainfall across {locations.length} soy municipalities
            </li>
            <li>
              Multi-region pool cuts payout volatility by <strong>{formatPct(multi.volatility_reduction)}</strong> vs{' '}
              {formatPct(rs.volatility_reduction)} for an RS-only pool
            </li>
          </ul>
          <p className="fineprint">Data through {meta.data_through}.</p>
        </aside>
      </section>

      <section className="section">
        <h2 className="section__title">The 2035 problem</h2>
        <div className="grid grid--3">
          {PROBLEM_FACTS.map((f) => (
            <StatCard key={f.value} value={f.value} label={f.claim} source={f.source} />
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">Three pillars</h2>
        <div className="grid grid--3">
          {PILLARS.map((p, i) => (
            <article key={p.title} className="card pillar">
              <div className="pillar__num">
                <span aria-hidden>{p.icon}</span> {i + 1}
              </div>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">How it works</h2>
        <div className="grid grid--2">
          <div className="card flow">
            <h3>Farmer</h3>
            <ol className="flow__steps">
              <li>
                <strong>Choose cover</strong>
                <span>Crop, area, municipality and level</span>
              </li>
              <li>
                <strong>Trigger watches the data</strong>
                <span>Rainfall in the crop’s critical window</span>
              </li>
              <li>
                <strong>Paid automatically</strong>
                <span>Within days of the window closing</span>
              </li>
            </ol>
            <Link to="/protect">Try the farmer flow →</Link>
          </div>
          <div className="card flow">
            <h3>Investor</h3>
            <ol className="flow__steps">
              <li>
                <strong>Pick a pool and tier</strong>
                <span>Diversified across regions, from R$100</span>
              </li>
              <li>
                <strong>Premiums flow in</strong>
                <span>Reinsurance takes the extreme tail</span>
              </li>
              <li>
                <strong>Earn or share losses</strong>
                <span>Returns that don’t follow the stock market</span>
              </li>
            </ol>
            <Link to="/">Browse the pools →</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">The flywheel</h2>
        <ol className="flywheel">
          {FLYWHEEL.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="section">
        <h2 className="section__title">It already works elsewhere</h2>
        <div className="grid grid--3">
          {PRECEDENTS.map((f) => (
            <StatCard key={f.value} value={f.value} label={f.claim} source={f.source} />
          ))}
        </div>
      </section>
    </>
  );
}
