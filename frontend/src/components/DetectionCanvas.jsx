import { useEffect, useRef, useState } from "react";

import { getClassColor } from "../utils/classColors";
import { toPercent } from "../utils/format";
import { layoutLabels } from "../utils/labelLayout";
import Spinner from "./Spinner";
import styles from "./DetectionCanvas.module.css";

/**
 * Canvas'ın dahili çözünürlüğü için üst sınır. Çok büyük fotoğraflarda
 * (örn. 6000×4000) bellek tüketimini sınırlar; görsel kalitesi ekranda
 * gözle görülür şekilde düşmez.
 */
const MAX_CANVAS_WIDTH = 1600;

/**
 * Sonuç görselleştirmesi: orijinal görselin üzerine sınırlayıcı kutuları çizer.
 *
 * Canvas'ın **dahili çözünürlüğü** görselin kendi piksel boyutundadır (üst
 * sınırla kırpılır); **ekrandaki boyutu** ise CSS ile (`width: 100%`) kapsayıcıya
 * göre ayarlanır. Böylece çizim, kapsayıcı genişliğini ölçmeye hiç ihtiyaç
 * duymaz — eskiden ölçülen genişliği canvas'a inline yazmak, grid sütununun
 * min-content'ini büyütüp taşmaya yol açıyordu.
 *
 * KOORDİNAT HİZASI — neden ayrıca `scaleX`/`scaleY` hesaplanmıyor:
 * Kutular görselle **aynı bitmap'in içine** çizilir; ikisi de tek bir
 * `renderScale` katsayısıyla ölçeklenmiştir. Tarayıcı bu bitmap'i ekrana
 * basarken tek düzgün bir katsayı uygular (CSS'te yalnızca `width` verilir,
 * yükseklik orandan gelir), dolayısıyla kutular görselle birlikte ölçeklenir.
 * `naturalWidth/clientWidth` oranını çalışma anında hesaplayıp kutulara ayrıca
 * uygulamak gereksiz olurdu ve yeniden boyutlandırma/yerleşim zamanlamasına
 * bağımlı, kırılgan bir yol olurdu. Hiza garantisi tek bir kurala dayanır:
 * elementin ekrandaki en-boy oranı bitmap oranıyla aynı kalmalıdır.
 */
export default function DetectionCanvas({ imageUrl, detections, loading }) {
  const canvasRef = useRef(null);
  const [image, setImage] = useState(null);

  // Görseli canvas'a çizebilmek için HTMLImageElement olarak yükle.
  useEffect(() => {
    if (!imageUrl) {
      setImage(null);
      return undefined;
    }

    let cancelled = false;
    const element = new Image();
    element.onload = () => {
      if (!cancelled) setImage(element);
    };
    element.src = imageUrl;

    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  // Asıl çizim. Tüm koordinatlar canvas'ın dahili piksel uzayındadır.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;

    // Kutular orijinal görsel koordinatlarında geldiği için, canvas dahili
    // çözünürlüğü kırpıldığında aynı katsayıyla ölçeklenmeleri gerekir.
    const renderScale = Math.min(1, MAX_CANVAS_WIDTH / image.naturalWidth);
    const width = Math.round(image.naturalWidth * renderScale);
    const height = Math.round(image.naturalHeight * renderScale);

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);

    // Font ve çizgi kalınlığı canvas çözünürlüğüne orantılı: CSS küçültünce
    // ekranda tutarlı bir boyutta görünürler.
    const baseFontSize = Math.max(12, Math.min(64, width / 45));
    const crowdFactor = detections.length > 24 ? 0.78 : detections.length > 12 ? 0.88 : 1;
    const fontSize = Math.max(10, baseFontSize * crowdFactor);
    const lineWidth = Math.max(2, Math.min(8, width / 320));

    // measureText doğru sonuç vermesi için font ayarı ölçümden önce yapılmalı.
    ctx.font = `600 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
    ctx.textBaseline = "middle";

    const paddingX = fontSize * 0.4;
    const labelHeight = Math.round(fontSize * 1.6);

    // Kutuları canvas koordinatlarına ölçekle ve etiket genişliklerini ölç.
    const items = detections.map((detection) => {
      const text = `${detection.label} ${toPercent(detection.score)}`;
      return {
        text,
        color: getClassColor(detection.label, detection.class_id),
        box: {
          x: detection.box.xmin * renderScale,
          y: detection.box.ymin * renderScale,
          w: (detection.box.xmax - detection.box.xmin) * renderScale,
          h: (detection.box.ymax - detection.box.ymin) * renderScale,
        },
        labelWidth: ctx.measureText(text).width + paddingX * 2,
      };
    });

    // Çakışmayan etiket konumlarını hesapla (canvas sınırları içinde kalır).
    const labelRects = layoutLabels(items, {
      canvasWidth: width,
      canvasHeight: height,
      labelHeight,
    });

    // 1. geçiş: kutular. Önce hepsi çizilir ki hiçbir kutu çizgisi etiketin üstüne binmesin.
    ctx.lineWidth = lineWidth;
    for (const { color, box } of items) {
      ctx.strokeStyle = color;
      ctx.strokeRect(box.x, box.y, box.w, box.h);
    }

    // 2. geçiş: etiketler.
    items.forEach(({ color, text }, index) => {
      const rect = labelRects[index];

      ctx.fillStyle = color;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

      // Metin, arka plan kutusunun dışına taşmasın.
      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();
      ctx.fillStyle = "#ffffff";
      ctx.fillText(text, rect.x + paddingX, rect.y + rect.h / 2);
      ctx.restore();
    });
  }, [image, detections]);

  /** Kutuları çizilmiş görseli PNG olarak indirir. */
  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "tespit-sonucu.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <section className={styles.wrapper}>
      <header className={styles.header}>
        <h2 className={styles.heading}>Sonuç</h2>
        {image && !loading && (
          <button type="button" onClick={handleDownload} className={styles.downloadButton}>
            PNG indir
          </button>
        )}
      </header>

      <div className={styles.canvasArea}>
        {image ? (
          <>
            <canvas ref={canvasRef} className={styles.canvas} />
            {loading && (
              <div className={styles.overlay}>
                <Spinner label="Analiz ediliyor…" />
              </div>
            )}
          </>
        ) : (
          <p className={styles.empty}>
            Sonuçları görmek için soldan bir görsel yükleyin.
          </p>
        )}
      </div>
    </section>
  );
}
