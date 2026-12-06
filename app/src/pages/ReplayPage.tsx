import { PageHeader } from '../components/PageHeader';
import { ReplayChart } from '../components/ReplayChart';
import { StatCard } from '../components/StatCard';
import { CONTEXT_FACTS } from '../content/evidence';
import { keySeasons, locations, replay } from '../data/backtest';
import { daysBetween, formatDate, formatPct } from '../lib/format';

/**
 * ILLUSTRATIVE timeline for a traditional indemnity claim: loss notice, field inspection by
 * an adjuster after harvest, yield assessment and settlement. Not a measured statistic.
 */
const TRADITIONAL_SETTLEMENT_ILLUSTRATIVE = '2022-08-15';
const TIMELINE_START = '2021-12-01';
const TIMELINE_END = '2022-09-30';

function position(iso: string): string {
  const total = daysBetween(TIMELINE_START, TIMELINE_END);
  return `${(daysBetween(TIMELINE_START, iso) / total) * 100}%`;
}

const MONTHS = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'];

export function ReplayPage() {
  const rs = locations.filter((l) => l.pool === 'rs');
  const keyLabels = keySeasons.map((k) => k.label);
  const deficit = 1 - replay.total_mm / replay.daily.at(-1)!.median_cumulative_mm;

  return (
    <>
      <PageHeader kicker="The proof" title={`Replay: the ${replay.season} drought in ${replay.location}`}>
        Rio Grande do Sul lost an estimated R$36.14 billion in soy and corn that season (FecoAgro/RS). Here is what our
        trigger would have done, day by day, with the real rainfall record.
      </PageHeader>

      <section className="card section--flush">
        <div className="card__head">
          <h2>
            Rainfall through soy flowering, {replay.window} {replay.season}
          </h2>
        </div>
        <ReplayChart replay={replay} />
        <div className="grid grid--4 replay-stats">
          <StatCard
            value={`${replay.total_mm} mm`}
            label={`rain in the window, ${formatPct(deficit)} below a normal season`}
          />
          <StatCard
            value={formatPct(replay.payout_fraction)}
            label="of the cover paid out automatically"
            tone="accent"
          />
          <StatCard
            value={replay.drought_confirmed_on ? formatDate(replay.drought_confirmed_on) : '—'}
            label={`drought locked in: even a wet end of season (P${replay.confirmation_percentile}) couldn’t reach the trigger`}
          />
          <StatCard
            value={formatDate(replay.payout_on)}
            label={`money in the account, ${replay.settlement_days} days after the window closed`}
          />
        </div>
      </section>

      <section className="section card">
        <div className="card__head">
          <h2>Days, not months</h2>
        </div>
        <div className="timeline" aria-label="Timeline comparing parametric and traditional payouts">
          <div className="timeline__axis">
            {MONTHS.map((m) => (
              <span key={m}>{m}</span>
            ))}
          </div>
          <div className="timeline__row">
            <span className="timeline__label">Safra Garantida</span>
            <div className="timeline__track">
              <div className="timeline__bar timeline__bar--fast" style={{ width: position(replay.payout_on) }} />
              <span className="timeline__pin" style={{ left: position(replay.payout_on) }}>
                Paid {formatDate(replay.payout_on)}
              </span>
            </div>
          </div>
          <div className="timeline__row">
            <span className="timeline__label">Traditional claim</span>
            <div className="timeline__track">
              <div
                className="timeline__bar timeline__bar--slow"
                style={{ width: position(TRADITIONAL_SETTLEMENT_ILLUSTRATIVE) }}
              />
              <span className="timeline__pin" style={{ left: position(TRADITIONAL_SETTLEMENT_ILLUSTRATIVE) }}>
                Paid ~Aug 2022*
              </span>
            </div>
          </div>
        </div>
        <p className="fineprint">
          Parametric date: real (window end + {replay.settlement_days}-day operational target). *Traditional timeline is
          illustrative: notice of loss, a field inspection after harvest, yield assessment, then settlement. Actual
          times vary by insurer and season.
        </p>
      </section>

      <section className="section card">
        <div className="card__head">
          <h2>Not a one-off: every recent drought, every municipality</h2>
        </div>
        <div className="table-wrap" role="region" aria-label="Payouts by municipality and season" tabIndex={0}>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Municipality</th>
                <th scope="col">Trigger (mm)</th>
                {keyLabels.map((l) => (
                  <th key={l} scope="col">
                    {l}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rs.map((loc) => (
                <tr key={loc.id}>
                  <th scope="row">{loc.name}</th>
                  <td>{Math.round(loc.strike_mm)}</td>
                  {keyLabels.map((label) => {
                    const s = loc.seasons.find((x) => x.label === label)!;
                    return (
                      <td key={label} className={s.payout_fraction > 0 ? 'cell--paid' : ''}>
                        {Math.round(s.rainfall_mm)} mm → <strong>{formatPct(s.payout_fraction)}</strong>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="fineprint">
          Rain in the Dec 1–Feb 28 window → share of cover paid. Thresholds were set from 1991–2020 seasons only, then
          applied unchanged.
        </p>
      </section>

      <section className="section">
        <h2 className="section__title">Why Rio Grande do Sul</h2>
        <div className="grid grid--4">
          {CONTEXT_FACTS.map((f) => (
            <StatCard key={f.value} value={f.value} label={f.claim} source={f.source} />
          ))}
        </div>
      </section>
    </>
  );
}
