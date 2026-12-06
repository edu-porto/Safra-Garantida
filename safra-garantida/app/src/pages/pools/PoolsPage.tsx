import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { poolLedger, totalLedger } from '@safra/engine';
import { PageHeader } from '../../components/PageHeader';
import { OPEN_PRODUCTS, PRODUCTS, productBacktest, productById, type Product } from '../../data/products';
import { useBook } from '../../state/bookStore';
import { formatBRL, formatBRLCompact, formatDate, formatReturn } from '../../lib/format';
import { DepositDialog } from './DepositDialog';
import { ProductCard } from './ProductCard';

export function PoolsPage() {
  const book = useBook();
  const [depositing, setDepositing] = useState<Product | null>(null);

  const ledgers = useMemo(
    () => new Map(OPEN_PRODUCTS.map((p) => [p.id, poolLedger(p.id, book.contracts, book.deposits, 'expected')])),
    [book],
  );
  const totals = totalLedger([...ledgers.values()]);

  return (
    <>
      <PageHeader
        title="Back Brazilian harvests against drought"
        figures={
          <dl className="figures" aria-label="Platform at a glance">
            <div>
              <dt>Capital in the pools</dt>
              <dd>{formatBRLCompact(totals.capitalBRL)}</dd>
            </div>
            <div>
              <dt>Farm contracts this season</dt>
              <dd>{totals.contracts}</dd>
            </div>
            <div>
              <dt>Soy protected</dt>
              <dd>{`${Math.round(totals.hectares).toLocaleString('en-US')} ha`}</dd>
            </div>
            <div>
              <dt>Cover written</dt>
              <dd>{formatBRLCompact(totals.sumInsuredBRL)}</dd>
            </div>
          </dl>
        }
      >
        Each pool collects premiums from farmers who bought rainfall-triggered drought cover. Your deposit is the
        capital that pays them when the rain fails, and earns the premiums when it doesn’t.
      </PageHeader>

      <h2 className="section__title">Available pools</h2>
      <div className="products">
        {PRODUCTS.map((p) => (
          <ProductCard key={p.id} product={p} ledger={ledgers.get(p.id)} onDeposit={setDepositing} />
        ))}
      </div>

      <MyPositions />

      <p className="fineprint">
        Returns are backtested: each pool’s contracts applied to every season of NASA rainfall since 1991/92. Past
        seasons don’t guarantee future ones. <Link to="/admin">Open the admin view</Link>.
      </p>

      <DepositDialog product={depositing} onClose={() => setDepositing(null)} />
    </>
  );
}

function MyPositions() {
  const { userDeposits } = useBook();
  return (
    <section className="card positions" aria-labelledby="positions-title">
      <div className="card__head">
        <h2 id="positions-title">My positions</h2>
      </div>
      {userDeposits.length === 0 ? (
        <div className="placeholder-box">
          You have no deposits yet. Choose a pool above and press <strong>Deposit</strong>: it will show up here and in
          the admin view.
        </div>
      ) : (
        <div className="table-wrap" role="region" aria-label="My deposits" tabIndex={0}>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Ref.</th>
                <th scope="col">Pool</th>
                <th scope="col">Tier</th>
                <th scope="col">Amount</th>
                <th scope="col">Backtested avg/season</th>
                <th scope="col">Date</th>
              </tr>
            </thead>
            <tbody>
              {userDeposits.map((d) => {
                const avg = productBacktest(productById(d.poolId).id).outlook[d.tier].historicalAverageReturn;
                return (
                  <tr key={d.id}>
                    <td>{d.id}</td>
                    <td>{productById(d.poolId).name}</td>
                    <td>{d.tier === 'senior' ? 'Senior' : 'Junior'}</td>
                    <td>{formatBRL(d.amountBRL)}</td>
                    <td>
                      {formatReturn(avg)} ≈ {formatBRL(d.amountBRL * avg)}
                    </td>
                    <td>{formatDate(d.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
