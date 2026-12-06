import { useMemo, useState } from 'react';
import { FEES, poolLedger, totalLedger, type LedgerScenario, type PoolLedger, type Tier } from '@safra/engine';
import { PageHeader } from '../../components/PageHeader';
import { StatCard } from '../../components/StatCard';
import { OPEN_PRODUCTS, productById } from '../../data/products';
import { SEASON_LABELS, scenarioLabel } from '../../lib/scenario';
import { resetUserRecords, useBook } from '../../state/bookStore';
import { formatBRL, formatBRLCompact, formatDate, formatPct, formatReturn } from '../../lib/format';
import { ContractsTable } from './ContractsTable';

export function AdminPage() {
  const book = useBook();
  const [scenario, setScenario] = useState<LedgerScenario>('expected');

  const ledgers = useMemo(
    () => OPEN_PRODUCTS.map((p) => poolLedger(p.id, book.contracts, book.deposits, scenario)),
    [book, scenario],
  );
  const totals = totalLedger(ledgers);
  const shortfall = ledgers.reduce((s, l) => s + l.shortfallBRL, 0);
  const userRecords = book.userContracts.length + book.userDeposits.length;
  const tierReturn = (poolId: string, tier: Tier) => {
    const l = ledgers.find((x) => x.poolId === poolId);
    return l ? (tier === 'senior' ? l.seniorReturn : l.juniorReturn) : 0;
  };

  return (
    <>
      <PageHeader title="Platform overview">
        Every contract and deposit on the platform, what each pool earns us, and how the book would do in any season of
        real rainfall.
      </PageHeader>

      <section className="card toolbar" aria-label="Scenario">
        <div className="field">
          <label htmlFor="scenario">Season to apply to this book</label>
          <select id="scenario" value={scenario} onChange={(e) => setScenario(e.target.value)}>
            <option value="expected">Expected season (average of all {SEASON_LABELS.length})</option>
            {SEASON_LABELS.map((s) => (
              <option key={s} value={s}>
                Replay {s} rainfall
              </option>
            ))}
          </select>
        </div>
        <p className="muted toolbar__note">
          {scenarioLabel(scenario)}: claims come from that season’s real rainfall at each contract’s municipality.
          Premiums and our revenue don’t change with the weather.
        </p>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={resetUserRecords}
          disabled={userRecords === 0}
          title="Remove the contracts and deposits you created in this browser"
        >
          Clear my test records{userRecords > 0 ? ` (${userRecords})` : ''}
        </button>
      </section>

      <section className="grid grid--3 admin-kpis" aria-label="Key figures">
        <StatCard
          value={formatBRL(totals.platformRevenueBRL)}
          label={`Platform revenue: our ${formatPct(FEES.platformShareOfPremium)} of premiums`}
          tone="accent"
        />
        <StatCard value={formatBRL(totals.premiumsBRL)} label="Premiums written" />
        <StatCard value={formatBRL(totals.capitalBRL)} label="Capital deposited by investors" />
        <StatCard value={formatBRLCompact(totals.sumInsuredBRL)} label="Cover written" />
        <StatCard
          value={formatBRL(totals.claimsBRL)}
          label={`Paid to farmers (${scenario === 'expected' ? 'expected' : scenario})`}
          tone={totals.claimsBRL > totals.premiumsBRL ? 'warn' : 'default'}
        />
        <StatCard
          value={`${totals.investorResultBRL >= 0 ? '+' : '−'}${formatBRL(Math.abs(totals.investorResultBRL))}`}
          label="Investors’ result this season"
          tone={totals.investorResultBRL < 0 ? 'warn' : 'default'}
        />
      </section>

      {shortfall > 0 && (
        <div className="callout callout--warn" role="note">
          <strong>Under-funded pools.</strong>{' '}
          {scenario === 'expected' ? 'On average per season' : `With ${scenario} rainfall`}, {formatBRL(shortfall)} of
          claims would exceed the capital deposited. Raise deposits, or stop writing contracts, until each pool is 100%
          funded.
        </div>
      )}

      <section className="card" aria-labelledby="pools-title">
        <div className="card__head">
          <h2 id="pools-title">Pools</h2>
        </div>
        <RevenueBars ledgers={ledgers} />
        <div className="table-wrap" role="region" aria-label="Pools table" tabIndex={0}>
          <table className="table table--admin">
            <thead>
              <tr>
                <th scope="col">Pool</th>
                <th scope="col">Contracts</th>
                <th scope="col">Hectares</th>
                <th scope="col">Cover</th>
                <th scope="col">Premiums</th>
                <th scope="col">Our revenue</th>
                <th scope="col">Claims</th>
                <th scope="col">Reinsurer pays</th>
                <th scope="col">Capital (sen./jun.)</th>
                <th scope="col">Funded</th>
                <th scope="col">Investor result</th>
                <th scope="col">Senior / junior return</th>
              </tr>
            </thead>
            <tbody>
              {ledgers.map((l) => (
                <tr key={l.poolId}>
                  <th scope="row">{productById(l.poolId).name}</th>
                  <td>{l.contracts}</td>
                  <td>{l.hectares.toLocaleString('en-US')}</td>
                  <td>{formatBRLCompact(l.sumInsuredBRL)}</td>
                  <td>{formatBRL(l.premiumsBRL)}</td>
                  <td className="cell--strong">{formatBRL(l.platformRevenueBRL)}</td>
                  <td className={l.claimsBRL > 0 ? 'cell--paid' : undefined}>{formatBRL(l.claimsBRL)}</td>
                  <td>{formatBRL(l.reinsuranceRecoveryBRL)}</td>
                  <td>
                    {formatBRLCompact(l.seniorCapitalBRL)} / {formatBRLCompact(l.juniorCapitalBRL)}
                  </td>
                  <td className={l.funding < 1 ? 'cell--warn' : undefined}>{formatPct(l.funding)}</td>
                  <td className={l.investorResultBRL < 0 ? 'cell--neg' : 'cell--pos'}>
                    {formatBRL(l.investorResultBRL)}
                  </td>
                  <td>
                    {formatReturn(l.seniorReturn)} / {formatReturn(l.juniorReturn)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td>{totals.contracts}</td>
                <td>{totals.hectares.toLocaleString('en-US')}</td>
                <td>{formatBRLCompact(totals.sumInsuredBRL)}</td>
                <td>{formatBRL(totals.premiumsBRL)}</td>
                <td className="cell--strong">{formatBRL(totals.platformRevenueBRL)}</td>
                <td>{formatBRL(totals.claimsBRL)}</td>
                <td>{formatBRL(ledgers.reduce((s, l) => s + l.reinsuranceRecoveryBRL, 0))}</td>
                <td>{formatBRLCompact(totals.capitalBRL)}</td>
                <td>{formatPct(totals.requiredCapitalBRL ? totals.capitalBRL / totals.requiredCapitalBRL : 0)}</td>
                <td>{formatBRL(totals.investorResultBRL)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="fineprint">
          Of every premium: {formatPct(FEES.platformShareOfPremium)} is our revenue,{' '}
          {formatPct(FEES.frontingShareOfPremium)} goes to the licensed insurer that issues the policies, part buys
          reinsurance for losses above 30% of cover, and the rest belongs to the pool’s investors. Our revenue does not
          depend on the weather: drought risk sits with investors and the reinsurer.
        </p>
      </section>

      <ContractsTable contracts={book.contracts} scenario={scenario} />

      <section className="card" aria-labelledby="deposits-title">
        <div className="card__head">
          <h2 id="deposits-title">Deposits ({book.deposits.length})</h2>
        </div>
        <div className="table-wrap table-wrap--tall" role="region" aria-label="Deposits table" tabIndex={0}>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Ref.</th>
                <th scope="col">Investor</th>
                <th scope="col">Pool</th>
                <th scope="col">Tier</th>
                <th scope="col">Amount</th>
                <th scope="col">Result this season</th>
                <th scope="col">Date</th>
              </tr>
            </thead>
            <tbody>
              {[...book.deposits].reverse().map((d) => {
                const r = tierReturn(d.poolId, d.tier);
                return (
                  <tr key={d.id} className={d.source === 'user' ? 'is-new' : undefined}>
                    <td>{d.id}</td>
                    <td>
                      {d.investorName} {d.source === 'user' && <span className="pill pill--new">New</span>}
                    </td>
                    <td>{productById(d.poolId).name}</td>
                    <td>{d.tier === 'senior' ? 'Senior' : 'Junior'}</td>
                    <td>{formatBRL(d.amountBRL)}</td>
                    <td className={r < 0 ? 'cell--neg' : 'cell--pos'}>
                      {formatBRL(d.amountBRL * r)} ({formatReturn(r)})
                    </td>
                    <td>{formatDate(d.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function RevenueBars({ ledgers }: { ledgers: PoolLedger[] }) {
  const max = Math.max(1, ...ledgers.map((l) => l.platformRevenueBRL));
  return (
    <figure className="bars">
      <figcaption>Our revenue by pool</figcaption>
      <ul>
        {ledgers.map((l) => (
          <li key={l.poolId}>
            <span className="bars__label">{productById(l.poolId).name}</span>
            <span className="bars__track" aria-hidden>
              <span className="bars__fill" style={{ width: `${(l.platformRevenueBRL / max) * 100}%` }} />
            </span>
            <span className="bars__value">{formatBRL(l.platformRevenueBRL)}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
