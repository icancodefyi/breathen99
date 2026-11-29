import styles from './admin.module.css';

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
    <div className={styles.pageHead}>
      <div>
        <span className={styles.eyebrow}>{eyebrow}</span>
        <h1 className={styles.h1}>
          {title}
          {muted && (
            <>
              {' '}
              <span>{muted}</span>
            </>
          )}
        </h1>
        {lede && <p className={styles.lede}>{lede}</p>}
      </div>
      {children && <div className={styles.headActions}>{children}</div>}
    </div>
  );
}
