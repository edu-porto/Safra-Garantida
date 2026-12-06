import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { INVESTMENT, investmentOutlook, type Deposit, type Tier } from '@safra/engine';
import { ProcessTimeline, type Stage } from '../../components/ProcessTimeline';
import { productBacktest, type Product } from '../../data/products';
import { addDeposit } from '../../state/bookStore';
import { formatBRL, formatPct, formatReturn } from '../../lib/format';

const MAX_DEPOSIT = 1_000_000;
const QUICK_AMOUNTS = [1_000, 5_000, 10_000, 50_000];
const SUBMIT_DELAY_MS = 900;

const TIER_COPY: Record<Tier, { title: string; body: string }> = {
  senior: {
    title: 'Senior: steadier',
    body: `Paid first, up to ${formatPct(INVESTMENT.seniorTargetReturn)} a season. Loses only after junior is used up.`,
  },
  junior: {
    title: 'Junior: higher return',
    body: 'First-loss: keeps everything above the senior target, but can lose it all in a bad drought.',
  },
};

interface Props {
  product: Product | null;
  onClose: () => void;
}

/** Deposit into one pool: tier, amount, outcomes, risk acknowledgement, confirmation. */
export function DepositDialog({ product, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [tier, setTier] = useState<Tier>('senior');
  const [amountText, setAmountText] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState<Deposit | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (product && !dialog.open) {
      setTier('senior');
      setAmountText('');
      setAccepted(false);
      setShowErrors(false);
      setBusy(false);
      setPlaced(null);
      dialog.showModal();
    } else if (!product && dialog.open) {
      dialog.close();
    }
  }, [product]);

  const amount = amountText.trim() === '' ? NaN : Number(amountText);
  const amountValid = amount >= INVESTMENT.minimumBRL && amount <= MAX_DEPOSIT;
  const backtest = product && product.status === 'open' ? productBacktest(product.id) : null;
  const outlook = backtest && amountValid ? investmentOutlook(backtest.history, tier, amount) : null;

  const error = !amountValid
    ? `Enter an amount from ${formatBRL(INVESTMENT.minimumBRL)} to ${formatBRL(MAX_DEPOSIT)}.`
    : !accepted
      ? 'Please confirm you understand the risks.'
      : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (error || !product) {
      setShowErrors(true);
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      setPlaced(addDeposit({ poolId: product.id, tier, amountBRL: amount }));
      setBusy(false);
    }, SUBMIT_DELAY_MS);
  };

  return (
    <dialog ref={ref} className="dialog" aria-labelledby={titleId} onClose={onClose}>
      {product && (
        <div className="dialog__body">
          <header className="dialog__head">
            <div>
              <p className="kicker">{placed ? 'Deposit received' : 'Deposit'}</p>
              <h2 id={titleId}>{product.name}</h2>
            </div>
            <button type="button" className="dialog__close" onClick={onClose} aria-label="Close">
              ×
            </button>
          </header>

          {placed ? (
            <Placed deposit={placed} product={product} onClose={onClose} />
          ) : (
            <form className="form" onSubmit={submit} noValidate>
              <fieldset className="field">
                <legend>Risk tier</legend>
                <div className="options options--2">
                  {(['senior', 'junior'] as const).map((t) => {
                    const o = backtest?.outlook[t];
                    return (
                      <label key={t} className={tier === t ? 'option is-active' : 'option'}>
                        <input type="radio" name="tier" checked={tier === t} onChange={() => setTier(t)} />
                        <strong>{TIER_COPY[t].title}</strong>
                        <span>{TIER_COPY[t].body}</span>
                        {o && (
                          <span className="option__meta">
                            Backtested {formatReturn(o.historicalAverageReturn)} avg/season · loses in{' '}
                            {formatPct(o.lossFrequency)} of seasons
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="field">
                <label htmlFor="deposit-amount">Amount (R$)</label>
                <input
                  id="deposit-amount"
                  type="number"
                  inputMode="decimal"
                  placeholder={`e.g. 5000 · min. ${INVESTMENT.minimumBRL}`}
                  min={INVESTMENT.minimumBRL}
                  max={MAX_DEPOSIT}
                  step={100}
                  value={amountText}
                  onChange={(e) => setAmountText(e.target.value)}
                  aria-invalid={showErrors && !amountValid}
                  aria-describedby="deposit-amount-hint"
                />
                <div className="chips" role="group" aria-label="Quick amounts">
                  {QUICK_AMOUNTS.map((v) => (
                    <button key={v} type="button" className="chip" onClick={() => setAmountText(String(v))}>
                      {formatBRL(v)}
                    </button>
                  ))}
                </div>
                <p id="deposit-amount-hint" className="hint">
                  Paid by Pix into the pool’s Fiagro fund account.
                </p>
              </div>

              {outlook ? (
                <div>
                  <div className="card__head">
                    <span>What your deposit could be worth after one season</span>
                  </div>
                  <ul className="scenarios scenarios--row">
                    {outlook.scenarios.map((s) => (
                      <li key={s.key} className={`scenario scenario--${s.returnRate >= 0 ? 'up' : 'down'}`}>
                        <div>
                          <strong>{s.title}</strong>
                          <span>{s.description}</span>
                        </div>
                        <div className="scenario__value">
                          <span>{formatBRL(s.endValueBRL)}</span>
                          <small>{formatReturn(s.returnRate)}</small>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="placeholder-box">
                  Enter an amount to see what it could be worth in a normal, bad and extreme season.
                </div>
              )}

              <label className={accepted ? 'check is-checked' : 'check'}>
                <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                <span className="check__body">
                  <span className="check__title">
                    I understand I can lose money{tier === 'junior' ? ', including all of it' : ''}.
                  </span>
                  <span className="check__why">
                    Returns depend on rainfall. Past seasons don’t guarantee future ones, and the climate is shifting.
                  </span>
                </span>
              </label>

              {showErrors && error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}

              <div className="dialog__actions">
                <button type="button" className="btn btn--ghost" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={busy} aria-busy={busy}>
                  {busy ? (
                    <>
                      <span className="spinner" aria-hidden /> Processing…
                    </>
                  ) : amountValid ? (
                    `Deposit ${formatBRL(amount)}`
                  ) : (
                    'Deposit'
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </dialog>
  );
}

function Placed({ deposit, product, onClose }: { deposit: Deposit; product: Product; onClose: () => void }) {
  const stages: Stage[] = [
    {
      id: 'order',
      title: 'Deposit registered',
      status: 'done',
      detail: `${formatBRL(deposit.amountBRL)} into ${product.name}, ${deposit.tier} tier. Ref. ${deposit.id}.`,
      when: 'Now',
    },
    {
      id: 'pix',
      title: 'Payment by Pix',
      status: 'current',
      detail: 'Scan the Pix code we send you. The deposit counts once it clears.',
      when: 'Within minutes',
    },
    {
      id: 'fund',
      title: 'Held in a regulated Fiagro fund',
      status: 'upcoming',
      detail: 'The fund administrator holds your money, not Safra Garantida.',
      when: 'Within 2 business days',
    },
    {
      id: 'season',
      title: 'Backs farmer contracts this season',
      status: 'upcoming',
      detail: 'Farmers’ premiums flow into the pool; drought payouts are paid from it, automatically.',
      when: 'Until the crop window closes',
    },
    {
      id: 'return',
      title: 'Return distributed',
      status: 'upcoming',
      detail: 'Credited to you, or rolled into next season’s pool.',
      when: 'After the season settles',
    },
  ];
  return (
    <div className="flow">
      <div className="confirmation__hero card">
        <div className="confirmation__check" aria-hidden>
          ✓
        </div>
        <div>
          <h3>Deposit summary</h3>
          <p className="muted">
            {formatBRL(deposit.amountBRL)} · {deposit.tier === 'senior' ? 'Senior' : 'Junior'} tier · ref.{' '}
            {deposit.id}{' '}
          </p>
        </div>
      </div>
      <ProcessTimeline stages={stages} label="Deposit lifecycle" />
      <div className="dialog__actions">
        <Link to="/admin" className="btn btn--ghost">
          See it in Admin
        </Link>
        <button type="button" className="btn btn--primary" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}
