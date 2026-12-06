/** Back / Continue row. Continue is a submit button: the surrounding form decides what it does, so Enter works too. */
interface WizardNavProps {
  onBack?: () => void;
  nextLabel: string;
  canContinue: boolean;
  /** Why "Continue" is disabled, shown next to the button. */
  blockedReason?: string;
  busy?: boolean;
}

export function WizardNav({ onBack, nextLabel, canContinue, blockedReason, busy = false }: WizardNavProps) {
  return (
    <div className="wizard-nav">
      {onBack ? (
        <button type="button" className="btn btn--ghost" onClick={onBack} disabled={busy}>
          ← Back
        </button>
      ) : (
        <span />
      )}
      <div className="wizard-nav__next">
        {!canContinue && blockedReason && (
          <span className="wizard-nav__reason" role="status">
            {blockedReason}
          </span>
        )}
        <button type="submit" className="btn btn--primary" disabled={!canContinue || busy} aria-busy={busy}>
          {busy ? <span className="spinner" aria-hidden /> : null}
          {busy ? 'Working…' : nextLabel}
        </button>
      </div>
    </div>
  );
}
