import { INVESTMENT, type PoolLedger, type PoolSeason } from '@safra/engine';
import { productBacktest, type Product } from '../../data/products';
import { formatBRLCompact, formatPct, formatReturn } from '../../lib/format';

interface Props {
  product: Product;
  ledger?: PoolLedger;
  onDeposit: (product: Product) => void;
}

export function ProductCard({ product, ledger, onDeposit }: Props) {
  const headingId = `product-${product.id}`;
  if (product.status !== 'open' || !ledger) {
    return (
      <article className="product product--soon" aria-labelledby={headingId}>
        <p className="product__crop">
          {product.crop} · <span className="tag">Opens 2027</span>
        </p>
        <h2 id={headingId} className="product__name">
          {product.name}
        </h2>
        <p className="product__blurb">{product.blurb}</p>
        <button type="button" className="btn btn--ghost" disabled>
          Not open yet
        </button>
      </article>
    );
  }

  const { outlook, history } = productBacktest(product.id);
  const states = [...new Set(product.members.map((m) => m.state))].join(' · ');
  const capital = ledger.seniorCapitalBRL + ledger.juniorCapitalBRL;
  const needed = Math.max(0, ledger.requiredCapitalBRL - capital);

  return (
    <article className="product" aria-labelledby={headingId}>
      <p className="product__crop">
        {product.crop} · {states} · {product.members.length} municipalities
      </p>
      <h2 id={headingId} className="product__name">
        {product.name}
      </h2>
      <p className="product__blurb">{product.blurb}</p>

      <PayoutStrip history={history} />

      <dl className="product__returns">
        <div>
          <dt>Senior</dt>
          <dd className={outlook.senior.historicalAverageReturn < 0 ? 'is-neg' : undefined}>
            {formatReturn(outlook.senior.historicalAverageReturn)}
            <span>a season · lost in {formatPct(outlook.senior.lossFrequency)} of seasons</span>
          </dd>
        </div>
        <div>
          <dt>Junior</dt>
          <dd>
            {formatReturn(outlook.junior.historicalAverageReturn)}
            <span>a season · lost in {formatPct(outlook.junior.lossFrequency)} of seasons</span>
          </dd>
        </div>
      </dl>
      {product.warning && (
        <p className="product__warning" role="note">
          {product.warning}
        </p>
      )}

      <div className="product__book">
        <p className="product__facts">
          {ledger.contracts} contracts · {ledger.hectares.toLocaleString('en-US')} ha ·{' '}
          {formatBRLCompact(ledger.sumInsuredBRL)} cover
        </p>
        <div className="meter" aria-hidden>
          <span className="meter__fill" style={{ width: `${Math.min(1, ledger.funding) * 100}%` }} />
        </div>
        <p className="product__funding">
          <strong>{formatBRLCompact(capital)}</strong> of {formatBRLCompact(ledger.requiredCapitalBRL)} raised ·{' '}
          {needed > 0 ? `${formatBRLCompact(needed)} to go` : 'fully funded'}
        </p>
      </div>

      <button
        type="button"
        className="btn btn--primary product__cta"
        onClick={() => onDeposit(product)}
        aria-label={`Deposit in ${product.name}`}
      >
        Deposit <span aria-hidden>→</span>
      </button>
      <p className="product__min">From {formatBRLCompact(INVESTMENT.minimumBRL)}</p>
    </article>
  );
}

/** One bar per season since 1991/92: how much of its cover the pool paid out. Droughts stand out. */
function PayoutStrip({ history }: { history: PoolSeason[] }) {
  const worst = history.reduce((a, b) => (b.payout > a.payout ? b : a));
  const first = history[0]?.label ?? '';
  const last = history.at(-1)?.label ?? '';
  return (
    <figure className="strip">
      <div
        className="strip__bars"
        role="img"
        aria-label={`Pool payouts per season, ${first} to ${last}. Worst: ${worst.label}, ${formatPct(worst.payout)} of cover.`}
      >
        {history.map((h) => (
          <span
            key={h.label}
            className={h.payout >= 0.15 ? 'is-drought' : undefined}
            style={{ height: `${Math.max(3, (h.payout / Math.max(0.01, worst.payout)) * 100)}%` }}
            title={`${h.label}: ${formatPct(h.payout)} of cover paid`}
          />
        ))}
      </div>
      <figcaption>
        <span>{first}</span>
        <span>
          Payouts by season · worst {worst.label}, {formatPct(worst.payout)}
        </span>
        <span>{last}</span>
      </figcaption>
    </figure>
  );
}
