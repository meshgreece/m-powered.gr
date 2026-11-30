import styles from './styles.module.css';

const NOT_OFFICIAL =
  'Δουλειά μέλους της κοινότητας, γραμμένη ξανά από το m-powered.gr. Δεν είναι οδηγός του ιστότοπου ούτε σύσταση αγοράς.';

/** Credit strip atop every community piece: who did the work, when, and (if public) where the original lives. */
export default function CommunityCredit({
  label,
  author,
  month,
  href,
}: {
  label: string;
  author: string;
  month: string;
  href?: string;
}) {
  return (
    <div className={styles.credit}>
      <div className={styles.strip}>
        <span className={styles.pill}>Από την κοινότητα</span>
        <span>
          {label}: <strong className={styles.author}>{author}</strong>
        </span>
        <span>{month}</span>
        {href && (
          <a href={href} target="_blank" rel="noopener noreferrer">
            Πρωτότυπο ↗
          </a>
        )}
      </div>
      <p className={styles.note}>{NOT_OFFICIAL}</p>
    </div>
  );
}
