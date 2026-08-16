/**
 * Etiket yerleşimi: birbirine yakın kutuların etiketleri üst üste binmesin.
 *
 * Her etiket için tercih sırasına göre aday konumlar üretilir; yerleştirilmiş
 * etiketlerle çakışmayan ilk aday seçilir. Adaylar canvas sınırları içinde
 * kalacak şekilde kırpılır, böylece üst kenardaki nesnelerin etiketi kesilmez.
 */

/** Etiketler arasında bırakılan dikey boşluk (px). */
const GAP = 2;

/** Kutunun altında son çare olarak denenecek ek satır sayısı. */
const EXTRA_SLOTS = 3;

/** İki dikdörtgenin kesişim alanı; kesişmiyorlarsa 0. */
function overlapArea(a, b) {
  const width = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return width > 0 && height > 0 ? width * height : 0;
}

/** Adayın yerleşmiş tüm etiketlerle toplam örtüşme alanı. */
function overlapCost(rect, placed) {
  let total = 0;
  for (const other of placed) total += overlapArea(rect, other);
  return total;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

/**
 * Bir kutu için tercih sırasına göre olası etiket y konumları.
 *
 * 1. Kutunun hemen üstü — varsayılan, yalnızca canvas'a sığıyorsa.
 * 2. Kutunun içinde üst kenara yapışık — üst kenara yakın nesnelerde kullanılır
 *    (eski davranışta etiket canvas dışına taşıp kesiliyordu).
 * 3. Kutunun içinde kademeli olarak aşağı — çakışmayı çözmek için. Kutu
 *    yüksekliği boyunca tüm satırlar denenir; sabit bir üst sınır konursa
 *    iç içe geçmiş kalabalık sahnelerde adaylar tükenip çakışma kalıyor.
 * 4. Kutunun altı ve altındaki birkaç satır — son çare.
 */
function buildCandidates(box, labelHeight, canvasHeight) {
  const candidates = [];
  const above = box.y - labelHeight;
  const below = box.y + box.h;
  const step = labelHeight + GAP;

  if (above >= 0) candidates.push(above);
  candidates.push(box.y);

  for (let y = box.y + step; y + labelHeight <= below; y += step) {
    candidates.push(y);
  }

  for (let k = 0; k <= EXTRA_SLOTS; k += 1) {
    const y = below + k * step;
    if (y + labelHeight > canvasHeight) break;
    candidates.push(y);
  }

  const maxY = Math.max(0, canvasHeight - labelHeight);
  return candidates.map((y) => clamp(y, 0, maxY));
}

/**
 * Etiketlerin çakışmayan konumlarını hesaplar.
 *
 * @param {Array<{box: {x: number, y: number, w: number, h: number}, labelWidth: number}>} items
 * @param {object} options
 * @param {number} options.canvasWidth
 * @param {number} options.canvasHeight
 * @param {number} options.labelHeight Tüm etiketler için sabit yükseklik
 * @returns {Array<{x: number, y: number, w: number, h: number}>} `items` ile aynı sırada
 */
export function layoutLabels(items, { canvasWidth, canvasHeight, labelHeight }) {
  const placed = [];
  const result = new Array(items.length);

  // Yukarıdan aşağıya yerleştir: çakışmalar düzenli biçimde aşağı doğru kaydırılır,
  // sonuç kutuların geliş sırasından bağımsız ve kararlı olur.
  const order = items
    .map((_, index) => index)
    .sort((a, b) => items[a].box.y - items[b].box.y || items[a].box.x - items[b].box.x);

  for (const index of order) {
    const { box, labelWidth } = items[index];

    // Yatayda canvas dışına taşma: etiketi içeri çek.
    const width = Math.min(labelWidth, canvasWidth);
    const x = clamp(box.x, 0, Math.max(0, canvasWidth - width));

    const candidates = buildCandidates(box, labelHeight, canvasHeight);

    // Tamamen boş ilk adayı seç; hiçbiri boş değilse en az örtüşeni kullan.
    let rect = null;
    let fallback = null;

    for (const y of candidates) {
      const candidate = { x, y, w: width, h: labelHeight };
      const cost = overlapCost(candidate, placed);

      if (cost === 0) {
        rect = candidate;
        break;
      }
      if (fallback === null || cost < fallback.cost) fallback = { candidate, cost };
    }

    if (!rect) rect = fallback.candidate;

    placed.push(rect);
    result[index] = rect;
  }

  return result;
}
