import styles from "./Header.module.css";

const STATUS_TEXT = {
  checking: "Bağlanıyor…",
  online: "Bağlı",
  offline: "Backend kapalı",
};

/** Uygulama başlığı ve backend bağlantı durumu rozeti. */
export default function Header({ status, info }) {
  return (
    <header className={styles.header}>
      <div>
        <h1 className={styles.title}>Akıllı Nesne Tespit &amp; Sayım Aracı</h1>
        <p className={styles.subtitle}>
          Görsel yükleyin; YOLO26 nesneleri tespit etsin, sınıflarına göre saysın.
        </p>
      </div>

      <div className={`${styles.badge} ${styles[status]}`} title={info?.device ? `Cihaz: ${info.device}` : undefined}>
        <span className={styles.dot} aria-hidden="true" />
        <span>
          {STATUS_TEXT[status]}
          {info?.model_name && status === "online" && (
            <span className={styles.model}> · {info.model_name}</span>
          )}
        </span>
      </div>
    </header>
  );
}
