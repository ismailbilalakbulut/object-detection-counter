import { toPercent } from "../utils/format";
import styles from "./ConfidenceSlider.module.css";

/**
 * Güven eşiği slider'ı (0–1).
 *
 * Değer anında ekranda güncellenir; backend isteği App tarafında debounce
 * edilmiş değer üzerinden atılır, böylece her piksel hareketinde istek gitmez.
 */
export default function ConfidenceSlider({ value, onChange, disabled, isPending }) {
  return (
    <section className={styles.wrapper}>
      <div className={styles.labelRow}>
        <label htmlFor="confidence" className={styles.label}>
          Güven eşiği
        </label>
        <span className={styles.value}>
          {toPercent(value)}
          {isPending && <span className={styles.pending} aria-label="güncelleniyor" />}
        </span>
      </div>

      <input
        id="confidence"
        type="range"
        min="0"
        max="1"
        step="0.01"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className={styles.slider}
        style={{ "--fill": `${value * 100}%` }}
      />

      <div className={styles.scale}>
        <span>0%</span>
        <span>50%</span>
        <span>100%</span>
      </div>

      <p className={styles.hint}>
        Eşiğin altında kalan tespitler elenir. Düşürmek daha çok, yükseltmek daha
        güvenilir sonuç verir.
      </p>
    </section>
  );
}
