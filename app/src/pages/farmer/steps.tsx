/** The four input steps of the farmer flow. Each is a plain controlled component. */
import {
  COVERAGE_LEVELS,
  MAX_ADAPTATION_DISCOUNT,
  PRACTICES,
  PRICING,
  type CoverageLevel,
  type Quote,
} from '@safra/engine';
import { PayoutHistoryChart } from '../../components/PayoutHistoryChart';
import { locations } from '../../data/backtest';
import { formatBRL, formatPct } from '../../lib/format';
import type { FarmerErrors, FarmerForm } from './farmerForm';

interface StepProps {
  form: FarmerForm;
  update: (patch: Partial<FarmerForm>) => void;
  errors: FarmerErrors;
  /** Only show errors after the user tried to continue. */
  showErrors: boolean;
}

const CROPS = [
  { id: 'soy', label: 'Soy', available: true },
  { id: 'corn', label: 'Corn (coming next)', available: false },
  { id: 'wheat', label: 'Wheat (coming next)', available: false },
];

const VERIFICATION_LABEL = { satellite: 'Satellite', registry: 'Registry check', declaration: 'Declared + spot check' };

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p className="error" id={id} role="alert">
      {message}
    </p>
  ) : null;
}

export function FarmStep({ form, update, errors, showErrors }: StepProps) {
  const location = locations.find((l) => l.id === form.locationId);
  const err = (key: keyof FarmerErrors) => (showErrors ? errors[key] : undefined);
  return (
    <>
      <div className="field">
        <label htmlFor="crop">Crop</label>
        <select id="crop" defaultValue="soy">
          {CROPS.map((c) => (
            <option key={c.id} value={c.id} disabled={!c.available}>
              {c.label}
            </option>
          ))}
        </select>
        <p className="hint">Soy is backtested; corn and wheat need their own crop windows.</p>
      </div>

      <div className="field">
        <label htmlFor="municipality">Municipality</label>
        <select
          id="municipality"
          value={form.locationId}
          onChange={(e) => update({ locationId: e.target.value })}
          aria-invalid={Boolean(err('locationId'))}
          aria-describedby="municipality-hint municipality-error"
        >
          <option value="" disabled>
            Select a municipality…
          </option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name} ({l.state})
            </option>
          ))}
        </select>
        <p className="hint" id="municipality-hint">
          {location
            ? `Critical window for soy here: ${location.window}.`
            : 'Eight soy municipalities in RS, PR, GO and MT.'}
        </p>
        <FieldError id="municipality-error" message={err('locationId')} />
      </div>

      <div className="field">
        <label htmlFor="area">Planted area (hectares)</label>
        <input
          id="area"
          type="number"
          inputMode="decimal"
          placeholder="e.g. 120"
          min={PRICING.minAreaHa}
          max={PRICING.maxAreaHa}
          value={form.areaHa}
          onChange={(e) => update({ areaHa: e.target.value })}
          aria-invalid={Boolean(err('areaHa'))}
          aria-describedby="area-error"
        />
        <FieldError id="area-error" message={err('areaHa')} />
      </div>
    </>
  );
}

export function CoverStep({ form, update, errors, showErrors }: StepProps) {
  const err = showErrors ? errors.sumInsuredPerHa : undefined;
  return (
    <>
      <div className="field">
        <label htmlFor="sum">Cover per hectare (R$)</label>
        <input
          id="sum"
          type="number"
          inputMode="decimal"
          placeholder="e.g. 1500"
          min={100}
          step={100}
          value={form.sumInsuredPerHa}
          onChange={(e) => update({ sumInsuredPerHa: e.target.value })}
          aria-invalid={Boolean(err)}
          aria-describedby="sum-hint sum-error"
        />
        <p className="hint" id="sum-hint">
          The most you can receive per hectare. A good rule of thumb: what a lost season would cost you.
        </p>
        <FieldError id="sum-error" message={err} />
      </div>

      <fieldset className="field">
        <legend>Coverage level</legend>
        <div className="segmented" role="radiogroup" aria-label="Coverage level">
          {(Object.keys(COVERAGE_LEVELS) as CoverageLevel[]).map((key) => (
            <label key={key} className={form.level === key ? 'segment is-active' : 'segment'}>
              <input
                type="radio"
                name="level"
                value={key}
                checked={form.level === key}
                onChange={() => update({ level: key })}
              />
              <strong>{COVERAGE_LEVELS[key].label}</strong>
              <span>{COVERAGE_LEVELS[key].blurb}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}

export function AdaptStep({ form, update }: StepProps) {
  const toggle = (id: string) =>
    update({
      practices: form.practices.includes(id) ? form.practices.filter((p) => p !== id) : [...form.practices, id],
    });
  return (
    <fieldset className="field">
      <legend>Which of these do you already do?</legend>
      <p className="hint">
        Each lowers your premium, up to {formatPct(MAX_ADAPTATION_DISCOUNT)} off. Optional: skip if none apply.
      </p>
      <ul className="checklist">
        {PRACTICES.map((p) => (
          <li key={p.id}>
            <label className={form.practices.includes(p.id) ? 'check is-checked' : 'check'}>
              <input type="checkbox" checked={form.practices.includes(p.id)} onChange={() => toggle(p.id)} />
              <span className="check__body">
                <span className="check__title">{p.label}</span>
                <span className="check__why">
                  {p.why} · Verified by: {VERIFICATION_LABEL[p.verifiedBy]}
                </span>
              </span>
              <span className="check__discount">−{formatPct(p.discount)}</span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

interface ReviewProps extends StepProps {
  quote: Quote;
  municipality: string;
  onEdit: (step: number) => void;
}

export function ReviewStep({ form, update, errors, showErrors, quote, municipality, onEdit }: ReviewProps) {
  const err = showErrors ? errors.acceptedBasisRisk : undefined;
  const practices = PRACTICES.filter((p) => form.practices.includes(p.id)).map((p) => p.label);
  const rows: [string, string, number][] = [
    ['Farm', `Soy · ${municipality} · ${Number(form.areaHa).toLocaleString('en-US')} ha`, 0],
    ['Cover', `${formatBRL(quote.sumInsuredBRL)} total · ${COVERAGE_LEVELS[form.level].label} level`, 1],
    ['Adaptive practices', practices.length ? practices.join(', ') : 'None selected', 2],
  ];
  return (
    <>
      <dl className="review">
        {rows.map(([label, value, step]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <span>{value}</span>
              <button type="button" className="link-btn" onClick={() => onEdit(step)}>
                Edit<span className="sr-only"> {label.toLowerCase()}</span>
              </button>
            </dd>
          </div>
        ))}
      </dl>

      <div className="trigger">
        <h3>The trigger, in plain words</h3>
        <p>{quote.triggerText}</p>
      </div>

      <div>
        <div className="card__head">
          <span>What this cover would have paid, season by season</span>
        </div>
        <PayoutHistoryChart history={quote.history} />
      </div>

      <div className="field">
        <label className={form.acceptedBasisRisk ? 'check is-checked' : 'check'}>
          <input
            type="checkbox"
            checked={form.acceptedBasisRisk}
            onChange={(e) => update({ acceptedBasisRisk: e.target.checked })}
            aria-invalid={Boolean(err)}
            aria-describedby="ack-error"
          />
          <span className="check__body">
            <span className="check__title">
              I understand payouts follow the rainfall index, not an inspection of my farm.
            </span>
            <span className="check__why">
              If my fields suffer but rainfall stays above the trigger, there is no payout (this is called basis risk).
            </span>
          </span>
        </label>
        <FieldError id="ack-error" message={err} />
      </div>
    </>
  );
}
