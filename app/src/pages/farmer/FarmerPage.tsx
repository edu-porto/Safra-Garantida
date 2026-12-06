import { useMemo, useState, type FormEvent } from 'react';
import { quoteCover } from '@safra/engine';
import { PageHeader } from '../../components/PageHeader';
import { Stepper } from '../../components/Stepper';
import { WizardNav } from '../../components/WizardNav';
import { useWizard, type WizardStep } from '../../hooks/useWizard';
import { baseline, locations } from '../../data/backtest';
import { productById } from '../../data/products';
import { addContract } from '../../state/bookStore';
import { ConfirmationStep } from './ConfirmationStep';
import { MobilePriceBar } from './MobilePriceBar';
import { QuoteSummary } from './QuoteSummary';
import { AdaptStep, CoverStep, FarmStep, ReviewStep } from './steps';
import {
  EMPTY_FARMER_FORM,
  EXAMPLE_FARM,
  canPrice,
  coverErrors,
  farmErrors,
  parsePositive,
  reviewErrors,
  type FarmerErrors,
  type FarmerForm,
} from './farmerForm';

type StepId = 'farm' | 'cover' | 'adapt' | 'review' | 'done';

const STEPS: readonly WizardStep<StepId>[] = [
  { id: 'farm', label: 'Your farm' },
  { id: 'cover', label: 'Your cover' },
  { id: 'adapt', label: 'Adapt & save' },
  { id: 'review', label: 'Review' },
  { id: 'done', label: 'Protected' },
];

const STEP_COPY: Record<StepId, { title: string; intro: string; next: string }> = {
  farm: {
    title: 'Tell us about your farm',
    intro: 'Where you farm decides your rainfall history and your price.',
    next: 'Continue',
  },
  cover: {
    title: 'Choose your cover',
    intro: 'How much you could receive, and how dry it must get to pay.',
    next: 'Continue',
  },
  adapt: {
    title: 'Adapt and save',
    intro: 'Practices that make farms more resilient lower your premium.',
    next: 'Review my cover',
  },
  review: { title: 'Review and confirm', intro: 'Check everything before you get protected.', next: 'Get protected' },
  done: { title: 'You’re protected', intro: 'Here is what happens from now until the money arrives.', next: '' },
};

/** Simulated submission time, so the user sees the request being processed. */
const SUBMIT_DELAY_MS = 900;

/** New farmer contracts are underwritten by the diversified pool. */
const FARMER_POOL = productById('multi');

export function FarmerPage() {
  const wizard = useWizard(STEPS);
  const [form, setForm] = useState<FarmerForm>(EMPTY_FARMER_FORM);
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [policyId, setPolicyId] = useState('');

  const update = (patch: Partial<FarmerForm>) => setForm((f) => ({ ...f, ...patch }));
  const location = locations.find((l) => l.id === form.locationId);
  const areaHa = parsePositive(form.areaHa);

  const quote = useMemo(() => {
    if (!location || !canPrice(form)) return null;
    return quoteCover({
      history: location,
      baseline,
      level: form.level,
      areaHa: Number(form.areaHa),
      sumInsuredPerHa: Number(form.sumInsuredPerHa),
      practices: form.practices,
    });
  }, [form, location]);

  const errorsByStep: Record<StepId, FarmerErrors> = {
    farm: farmErrors(form),
    cover: coverErrors(form),
    adapt: {},
    review: reviewErrors(form),
    done: {},
  };
  const stepId = wizard.step.id;
  const errors = errorsByStep[stepId];
  const stepValid = Object.keys(errors).length === 0;
  const copy = STEP_COPY[stepId];

  const goTo = (i: number) => {
    setShowErrors(false);
    wizard.goTo(i);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!stepValid) {
      setShowErrors(true);
      return;
    }
    if (stepId === 'review') {
      setSubmitting(true);
      window.setTimeout(() => {
        const contract = addContract({
          poolId: FARMER_POOL.id,
          locationId: form.locationId,
          areaHa: Number(form.areaHa),
          sumInsuredPerHa: Number(form.sumInsuredPerHa),
          level: form.level,
          practices: form.practices,
        });
        setPolicyId(contract.id);
        setSubmitting(false);
        goTo(wizard.index + 1);
      }, SUBMIT_DELAY_MS);
      return;
    }
    goTo(wizard.index + 1);
  };

  const restart = () => {
    setForm(EMPTY_FARMER_FORM);
    setShowErrors(false);
    wizard.reset();
  };

  const stepProps = { form, update, errors, showErrors };
  const done = stepId === 'done';

  return (
    <>
      <PageHeader kicker="For farmers" title="Protect your harvest in four steps">
        Priced from 35 seasons of real rainfall where you farm. Takes about two minutes.
      </PageHeader>

      <Stepper steps={STEPS} current={wizard.index} furthest={wizard.furthest} onSelect={goTo} locked={done} />

      <div className={done ? 'flow flow--wide' : 'split flow'}>
        <section className="card form" aria-labelledby="step-title">
          <div className="step-head">
            <p className="kicker">
              Step {wizard.index + 1} of {STEPS.length}
            </p>
            <h2 id="step-title" ref={wizard.headingRef} tabIndex={-1}>
              {copy.title}
            </h2>
            <p className="muted">{copy.intro}</p>
            {stepId === 'farm' && !form.locationId && (
              <button type="button" className="link-btn" onClick={() => update(EXAMPLE_FARM)}>
                Just exploring? Fill in an example farm
              </button>
            )}
          </div>

          {done && quote && location && areaHa ? (
            <ConfirmationStep
              quote={quote}
              location={location}
              areaHa={areaHa}
              policyId={policyId}
              poolName={FARMER_POOL.name}
              onRestart={restart}
            />
          ) : (
            <form className="form" onSubmit={onSubmit} noValidate>
              {stepId === 'farm' && <FarmStep {...stepProps} />}
              {stepId === 'cover' && <CoverStep {...stepProps} />}
              {stepId === 'adapt' && <AdaptStep {...stepProps} />}
              {stepId === 'review' && quote && location && (
                <ReviewStep {...stepProps} quote={quote} municipality={location.name} onEdit={goTo} />
              )}
              <WizardNav
                onBack={wizard.isFirst ? undefined : () => goTo(wizard.index - 1)}
                nextLabel={copy.next}
                canContinue={!showErrors || stepValid}
                blockedReason={showErrors && !stepValid ? 'Fix the highlighted fields to continue.' : undefined}
                busy={submitting}
              />
            </form>
          )}
        </section>

        {!done && <MobilePriceBar quote={quote} />}
        {!done && (
          <aside className="quote-col" aria-label="Live price">
            <QuoteSummary quote={quote} areaHa={areaHa} municipality={location?.name} />
          </aside>
        )}
      </div>
    </>
  );
}
