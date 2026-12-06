import type { Quote } from '@safra/engine';
import { Skeleton } from '../../components/Skeleton';
import { formatBRL, formatPct } from '../../lib/format';

interface Props {
  quote: Quote | null;
  areaHa: number | null;
  municipality?: string;
}

/** Live price panel. Before the farm is described it shows placeholders, never an empty box. */
export function QuoteSummary({ quote, areaHa, municipality }: Props) {
  if (!quote || !areaHa) {
    return (
      <div className="card quote quote--placeholder" aria-live="polite">
        <div className="card__head">
          <span>Your season premium</span>
        </div>
        <Skeleton width="60%" height={44} />
        <p className="muted">Your price appears here as soon as you tell us where the farm is and how big it is.</p>
        <dl className="quote__facts">
          {['Total cover', 'Seasons that paid', 'Paid in'].map((label) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                <Skeleton width="70%" height={18} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }

  const paidSeasons = quote.history.filter((h) => h.fraction > 0).length;
  return (
    <div className="card quote" aria-live="polite">
      <div className="card__head">
        <span>Your season premium{municipality ? ` · ${municipality}` : ''}</span>
      </div>
      <div className="quote__price">
        {quote.discount > 0 && <s className="quote__was">{formatBRL(quote.premiumBeforeDiscountBRL)}</s>}
        <span data-testid="premium">{formatBRL(quote.premiumBRL)}</span>
      </div>
      <p className="quote__rate">
        {formatPct(quote.premiumRate, 1)} of cover · {formatBRL(quote.premiumBRL / areaHa)} per ha
      </p>
      {quote.discount > 0 && (
        <p className="quote__saving">
          You save {formatBRL(quote.savingsBRL)} ({formatPct(quote.discount)}) for adapting 🌱
        </p>
      )}
      <dl className="quote__facts">
        <div>
          <dt>Total cover</dt>
          <dd>{formatBRL(quote.sumInsuredBRL)}</dd>
        </div>
        <div>
          <dt>Seasons that paid</dt>
          <dd>
            {paidSeasons} of {quote.history.length}
          </dd>
        </div>
        <div>
          <dt>Paid in</dt>
          <dd>~7 days</dd>
        </div>
      </dl>
    </div>
  );
}
