/** Page header in the storefront's style: a small uppercase label over a large, tightly tracked title. */
export default function PageHead({
  eyebrow,
  title,
  muted,
  lede,
  children,
}: {
  eyebrow: string;
  title: string;
  /** Optional second half of the title, shown in grey like the storefront headlines. */
  muted?: string;
  lede?: React.ReactNode;
  /** Buttons or links shown on the right. */
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-[clamp(28px,4vw,44px)] flex flex-wrap items-end justify-between gap-5">
      <div>
        <span className="mb-3.5 block text-eyebrow font-medium uppercase text-ink-3">{eyebrow}</span>
        <h1 className="m-0 text-display font-medium text-ink">
          {title}
          {muted && (
            <>
              {' '}
              <span className="text-ink-3">{muted}</span>
            </>
          )}
        </h1>
        {lede && <p className="mb-0 mt-3.5 max-w-[56ch] text-body text-ink-2">{lede}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
    </div>
  );
}
