import type { ReactNode } from 'react';

export type StageStatus = 'done' | 'current' | 'upcoming';

export interface Stage {
  id: string;
  title: string;
  detail: ReactNode;
  status: StageStatus;
  when?: string;
}

/** A vertical timeline of what happens, in order, with each stage's status. */
export function ProcessTimeline({ stages, label }: { stages: Stage[]; label: string }) {
  return (
    <ol className="process" aria-label={label}>
      {stages.map((s) => (
        <li
          key={s.id}
          className={`process__stage is-${s.status}`}
          aria-current={s.status === 'current' ? 'step' : undefined}
        >
          <span className="process__marker" aria-hidden>
            {s.status === 'done' ? '✓' : ''}
          </span>
          <div className="process__body">
            <div className="process__head">
              <strong>{s.title}</strong>
              <span className="sr-only">
                {s.status === 'done' ? '(done)' : s.status === 'current' ? '(in progress)' : '(upcoming)'}
              </span>
            </div>
            <div className="process__detail">{s.detail}</div>
            {s.when && <div className="process__when">{s.when}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}
