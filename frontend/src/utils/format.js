/** Küçük biçimlendirme yardımcıları. */

/** 0.9464 -> "95%" */
export function toPercent(score, digits = 0) {
  return `${(score * 100).toFixed(digits)}%`;
}

/** Bayt -> okunabilir boyut. */
export function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}
