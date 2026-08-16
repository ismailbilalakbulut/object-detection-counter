/**
 * Sınıf → renk eşlemesi.
 *
 * Renk `class_id` üzerinden seçilir; böylece aynı sınıf her istekte, her
 * görselde aynı rengi alır (rastgele atama yapılmaz).
 */

const PALETTE = [
  "#2563eb", // mavi
  "#dc2626", // kırmızı
  "#16a34a", // yeşil
  "#d97706", // turuncu
  "#7c3aed", // mor
  "#0891b2", // camgöbeği
  "#db2777", // pembe
  "#65a30d", // zeytin
  "#ea580c", // koyu turuncu
  "#0d9488", // deniz yeşili
  "#4f46e5", // indigo
  "#b45309", // kehribar
];

/** Etiket adının basit bir hash'i — class_id yoksa yedek olarak kullanılır. */
function hashLabel(label) {
  let hash = 0;
  for (let i = 0; i < label.length; i += 1) {
    hash = (hash * 31 + label.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

/**
 * Bir tespit sınıfı için sabit renk döner.
 * @param {string} label Sınıf adı
 * @param {number} [classId] Modelin sınıf indeksi
 */
export function getClassColor(label, classId) {
  const index = Number.isInteger(classId) ? classId : hashLabel(label);
  return PALETTE[index % PALETTE.length];
}
