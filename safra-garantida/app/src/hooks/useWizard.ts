import { useCallback, useEffect, useRef, useState } from 'react';

export interface WizardStep<Id extends string> {
  id: Id;
  label: string;
}

/**
 * Step state for a guided flow. Moving to a step scrolls to the top of the flow and
 * moves keyboard/screen-reader focus to its heading, so users always know where they are.
 */
export function useWizard<Id extends string>(steps: readonly WizardStep<Id>[]) {
  const [index, setIndex] = useState(0);
  const [furthest, setFurthest] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!moved.current) return;
    headingRef.current?.focus({ preventScroll: true });
    // scroll-margin-top in CSS keeps the stepper visible above the heading.
    headingRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [index]);

  const goTo = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(steps.length - 1, next));
      moved.current = true;
      setIndex(clamped);
      setFurthest((f) => Math.max(f, clamped));
    },
    [steps.length],
  );

  return {
    steps,
    index,
    step: steps[index]!,
    furthest,
    isFirst: index === 0,
    isLast: index === steps.length - 1,
    next: () => goTo(index + 1),
    back: () => goTo(index - 1),
    goTo,
    reset: () => {
      setFurthest(0);
      goTo(0);
    },
    headingRef,
  };
}
