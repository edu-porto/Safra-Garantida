import type { Quote } from '@safra/engine';
import { formatBRL, formatPct } from '../../lib/format';

/** On small screens the price panel sits below the form; this keeps the price in view while answering. */
export function MobilePriceBar({ quote }: { quote: Quote | null }) {
  return (
    <div className="mobile-price" aria-hidden>
      {quote ? (
        <>
          <span>Season premium</span>
          <strong>{formatBRL(quote.premiumBRL)}</strong>
          {quote.discount > 0 && <em>−{formatPct(quote.discount)} for adapting</em>}
        </>
      ) : (
        <span>Your price appears after step 1</span>
      )}
    </div>
  );
}
