import type { WizardStep } from '../hooks/useWizard';

interface StepperProps<Id extends string> {
  steps: readonly WizardStep<Id>[];
  current: number;
  /** Highest step reached; earlier steps can be revisited. */
  furthest: number;
  onSelect: (index: number) => void;
  /** Disable navigation, e.g. once the flow is complete. */
  locked?: boolean;
}

/** Progress indicator: where you are, what's done, what's next. */
export function Stepper<Id extends string>({ steps, current, furthest, onSelect, locked = false }: StepperProps<Id>) {
  const progress = steps.length > 1 ? (current / (steps.length - 1)) * 100 : 100;
  return (
    <nav className="stepper" aria-label="Progress">
      <div className="stepper__bar" aria-hidden>
        <span style={{ width: `${progress}%` }} />
      </div>
      <ol>
        {steps.map((step, i) => {
          const state = i < current ? 'done' : i === current ? 'current' : 'upcoming';
          const reachable = !locked && i <= furthest && i !== current;
          return (
            <li key={step.id} className={`stepper__step is-${state}`}>
              <button
                type="button"
                onClick={() => onSelect(i)}
                disabled={!reachable}
                aria-current={i === current ? 'step' : undefined}
                aria-label={`Step ${i + 1} of ${steps.length}: ${step.label}${state === 'done' ? ' (completed)' : ''}`}
              >
                <span className="stepper__dot" aria-hidden>
                  {state === 'done' ? '✓' : i + 1}
                </span>
                <span className="stepper__label" aria-hidden>
                  {step.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
