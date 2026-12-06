/** Placeholder shapes shown while content loads, so the layout never jumps. */
export function Skeleton({ width = '100%', height = 16 }: { width?: string | number; height?: number }) {
  return <span className="skeleton" style={{ width, height }} aria-hidden />;
}

export function PageSkeleton() {
  return (
    <div className="page-skeleton" role="status" aria-live="polite">
      <span className="sr-only">Loading page…</span>
      <Skeleton width={120} height={14} />
      <Skeleton width="55%" height={44} />
      <Skeleton width="70%" height={18} />
      <div className="split">
        <div className="card">
          <Skeleton height={20} width="40%" />
          <Skeleton height={44} />
          <Skeleton height={20} width="40%" />
          <Skeleton height={44} />
        </div>
        <div className="card">
          <Skeleton height={20} width="50%" />
          <Skeleton height={56} width="70%" />
          <Skeleton height={16} />
        </div>
      </div>
    </div>
  );
}
