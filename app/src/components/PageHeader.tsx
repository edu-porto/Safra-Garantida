import type { ReactNode } from 'react';

interface Props {
  kicker?: string;
  title: string;
  children?: ReactNode;
  /** Key figures shown in the header band. */
  figures?: ReactNode;
}

/** Full-width field-green band that opens every page. */
export function PageHeader({ kicker, title, children, figures }: Props) {
  return (
    <header className="page-header">
      <div className="page-header__inner">
        {kicker && <p className="page-header__kicker">{kicker}</p>}
        <h1>{title}</h1>
        {children && <div className="lede">{children}</div>}
        {figures && <div className="page-header__figures">{figures}</div>}
      </div>
    </header>
  );
}
