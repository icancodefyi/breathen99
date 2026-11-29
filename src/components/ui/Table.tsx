import type { ReactNode } from 'react';

/** Data tables: a soft panel, small uppercase headings, hairline row dividers. */
export function Table({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="overflow-x-auto rounded-(--radius-card) bg-surface">
      <table aria-label={label} className="w-full border-collapse text-[0.92rem] tabular-nums">
        {children}
      </table>
    </div>
  );
}

export function Th({ children, num = false }: { children?: ReactNode; num?: boolean }) {
  return (
    <th
      scope="col"
      className={`whitespace-nowrap px-6 pb-3.5 pt-5 text-eyebrow font-medium uppercase tracking-[0.14em] text-ink-3 ${num ? 'text-right' : 'text-left'}`}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  num = false,
  className = '',
}: {
  children?: ReactNode;
  num?: boolean;
  className?: string;
}) {
  return (
    <td className={`border-t border-line px-6 py-[18px] align-top ${num ? 'text-right' : 'text-left'} ${className}`}>
      {children}
    </td>
  );
}

/** Empty state inside a table panel. */
export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-6 py-16 text-center text-ink-3">{children}</div>;
}
