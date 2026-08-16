import { getClassColor } from "../utils/classColors";
import styles from "./ClassFilter.module.css";

/**
 * Sınıf filtresi: hangi sınıfların canvas'ta çizileceğini seçtirir.
 * Tamamen istemci tarafında çalışır — backend'e yeni istek atılmaz.
 */
export default function ClassFilter({ classes, hiddenLabels, onToggle, onSetAll }) {
  if (classes.length === 0) return null;

  const allVisible = hiddenLabels.size === 0;

  return (
    <section className={styles.wrapper}>
      <header className={styles.header}>
        <h2 className={styles.heading}>Sınıf filtresi</h2>
        <button
          type="button"
          className={styles.toggleAll}
          onClick={() => onSetAll(!allVisible)}
        >
          {allVisible ? "Hiçbirini gösterme" : "Tümünü göster"}
        </button>
      </header>

      <ul className={styles.list}>
        {classes.map(({ label, classId, count }) => {
          const checked = !hiddenLabels.has(label);
          return (
            <li key={label}>
              <label className={styles.option}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(label)}
                  className={styles.checkbox}
                />
                <span
                  className={styles.swatch}
                  style={{ backgroundColor: getClassColor(label, classId) }}
                  aria-hidden="true"
                />
                <span className={checked ? styles.label : styles.labelMuted}>{label}</span>
                <span className={styles.count}>{count}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
