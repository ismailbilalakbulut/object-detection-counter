import { getClassColor } from "../utils/classColors";
import styles from "./CountsPanel.module.css";

/**
 * Sınıf bazlı sayım paneli.
 * Yalnızca canvas'ta görünen (filtrelenmemiş) tespitleri sayar.
 *
 * Hiyerarşi bilinçli olarak iki kademe: üstte toplam, altında sınıf başına tek
 * bir rozet listesi. Daha önce aynı veri üç kez (toplam + özet cümlesi + liste)
 * tekrarlanıyordu.
 */
export default function CountsPanel({ classes, total, meta }) {
  return (
    <section className={styles.wrapper}>
      <header className={styles.header}>
        <h2 className={styles.heading}>Sayım</h2>
        <span className={styles.total}>
          {total} <span className={styles.totalUnit}>nesne</span>
        </span>
      </header>

      {classes.length === 0 ? (
        <p className={styles.empty}>
          Bu eşikte nesne bulunamadı. Güven eşiğini düşürmeyi deneyin.
        </p>
      ) : (
        <ul className={styles.list}>
          {classes.map(({ label, classId, count }) => (
            <li key={label} className={styles.item}>
              <span
                className={styles.badge}
                style={{ backgroundColor: getClassColor(label, classId) }}
              >
                {count}
              </span>
              <span className={styles.label}>{label}</span>
            </li>
          ))}
        </ul>
      )}

      {meta && (
        <footer className={styles.meta}>
          <span>{meta.modelName}</span>
          <span>{meta.inferenceMs} ms</span>
        </footer>
      )}
    </section>
  );
}
