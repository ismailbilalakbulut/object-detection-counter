import styles from "./ErrorBanner.module.css";

/** Kullanıcıya anlaşılır bir hata mesajı gösterir; varsa tekrar deneme sunar. */
export default function ErrorBanner({ message, onRetry, onDismiss }) {
  if (!message) return null;

  return (
    <div className={styles.banner} role="alert">
      <svg
        className={styles.icon}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <line x1="12" y1="7.5" x2="12" y2="13" />
        <line x1="12" y1="16.5" x2="12" y2="16.5" />
      </svg>

      <p className={styles.message}>{message}</p>

      <div className={styles.actions}>
        {onRetry && (
          <button type="button" onClick={onRetry} className={styles.action}>
            Tekrar dene
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className={styles.action}
            aria-label="Hatayı kapat"
          >
            Kapat
          </button>
        )}
      </div>
    </div>
  );
}
