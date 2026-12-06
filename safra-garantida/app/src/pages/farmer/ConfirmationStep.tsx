import type { LocationHistory, Quote } from '@safra/engine';
import { ProcessTimeline, type Stage, type StageStatus } from '../../components/ProcessTimeline';
import { usePlayback } from '../../hooks/usePlayback';
import { formatBRL, formatPct } from '../../lib/format';

interface Props {
  quote: Quote;
  location: LocationHistory;
  areaHa: number;
  /** Contract ID in the platform's book. */
  policyId: string;
  poolName: string;
  onRestart: () => void;
}

/** Contract ID in the platform's book; the insurer's policy number would sit beside it. */
/** Index of the first stage that has not happened yet once the quote is accepted. */
const FIRST_PENDING_STAGE = 1;

export function ConfirmationStep({ quote, location, areaHa, policyId, poolName, onRestart }: Props) {
  const lastSeason = quote.history.at(-1)!;
  const stagesTotal = 7;
  const playback = usePlayback(FIRST_PENDING_STAGE, stagesTotal);
  const status = (i: number): StageStatus =>
    i < playback.position ? 'done' : i === playback.position && !playback.finished ? 'current' : 'upcoming';
  const paid = lastSeason.fraction > 0;
  const showOutcome = playback.position >= 5;

  const stages: Stage[] = (
    [
      {
        id: 'accepted',
        title: 'Quote accepted',
        detail: `${formatBRL(quote.premiumBRL)} premium for ${formatBRL(quote.sumInsuredBRL)} of cover.`,
        when: 'Today',
      },
      {
        id: 'issued',
        title: 'Policy issued by a licensed insurer',
        detail: `Partner insurer issues policy ${policyId}. You receive the contract by e-mail and WhatsApp.`,
        when: 'Within 1 business day',
      },
      {
        id: 'premium',
        title: 'Premium paid via Pix',
        detail: `${formatBRL(quote.premiumBRL)}, payable in one Pix transfer or at harvest through your cooperative.`,
        when: 'Before the window opens',
      },
      {
        id: 'window',
        title: 'Critical window opens',
        detail: `Your cover is live for ${location.window}, when soy flowers and fills grain.`,
        when: `${location.window} · ${lastSeason.label} season`,
      },
      {
        id: 'monitoring',
        title: 'Rainfall monitored every day',
        detail: `Your running total in ${location.name} is shown in the app against the ${Math.round(quote.thresholds.strikeMm)} mm trigger.`,
        when: 'Daily, during the window',
      },
      {
        id: 'calculated',
        title: 'Window closes: payout calculated',
        detail: showOutcome
          ? `${lastSeason.label}: ${lastSeason.rainfallMm} mm fell against a ${Math.round(quote.thresholds.strikeMm)} mm trigger → ${formatPct(lastSeason.fraction)} of cover.`
          : 'Total rainfall is compared with the trigger. No claim form, no inspection.',
        when: 'The day after the window closes',
      },
      {
        id: 'paid',
        title: paid || !showOutcome ? 'Money in your account' : 'No payout needed this season',
        detail: showOutcome
          ? paid
            ? `${formatBRL(lastSeason.amountBRL)} sent by Pix (${formatBRL(lastSeason.amountBRL / areaHa)} per ha).`
            : 'Rain stayed above the trigger. Your cover renews for next season.'
          : 'Sent automatically by Pix.',
        when: '~7 days after the window closes',
      },
    ] satisfies Omit<Stage, 'status'>[]
  ).map((s, i) => ({ ...s, status: status(i) }));

  return (
    <div className="confirmation">
      <div className="card confirmation__hero">
        <div className="confirmation__check" aria-hidden>
          ✓
        </div>
        <div>
          <h3>Policy summary</h3>
          <p className="muted">Issued by our licensed insurance partner. Your contract follows by e-mail.</p>
        </div>
        <dl className="confirmation__facts">
          <div>
            <dt>Policy</dt>
            <dd>{policyId}</dd>
          </div>
          <div>
            <dt>Insurer</dt>
            <dd>Licensed partner</dd>
          </div>
          <div>
            <dt>Backed by</dt>
            <dd>{poolName}</dd>
          </div>
          <div>
            <dt>Cover</dt>
            <dd>{formatBRL(quote.sumInsuredBRL)}</dd>
          </div>
          <div>
            <dt>Premium</dt>
            <dd>{formatBRL(quote.premiumBRL)}</dd>
          </div>
        </dl>
      </div>

      <div className="card">
        <div className="card__head">
          <h3>What happens next</h3>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={playback.play}
            disabled={playback.playing}
          >
            {playback.finished ? '↺ Play again' : `▶ Play the ${lastSeason.label} season`}
          </button>
        </div>
        <p className="muted">
          Press play to see this policy run through the last complete season, using {location.name}’s real rainfall.
        </p>
        <ProcessTimeline stages={stages} label="Policy lifecycle" />
      </div>

      <div className="confirmation__actions">
        <button type="button" className="btn btn--ghost" onClick={onRestart}>
          Start a new quote
        </button>
      </div>
    </div>
  );
}
