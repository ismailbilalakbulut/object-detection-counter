import { useCallback, useRef, useState } from "react";

import { config } from "../config";
import { formatBytes } from "../utils/format";
import styles from "./ImageUploader.module.css";

/**
 * Sürükle-bırak ve dosya seçme destekli görsel yükleme alanı.
 * Seçilen görselin önizlemesini gösterir.
 */
export default function ImageUploader({ file, previewUrl, onSelect, onClear, disabled }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState(null);

  /** Dosyayı backend'e göndermeden önce tür/boyut açısından doğrular. */
  const validate = useCallback((candidate) => {
    if (!config.acceptedMimeTypes.includes(candidate.type)) {
      return `Desteklenmeyen dosya türü: ${candidate.type || "bilinmiyor"}. JPG, PNG, WEBP veya BMP yükleyin.`;
    }
    if (candidate.size > config.maxUploadBytes) {
      return `Dosya çok büyük (${formatBytes(candidate.size)}). Üst sınır ${formatBytes(config.maxUploadBytes)}.`;
    }
    return null;
  }, []);

  const handleFiles = useCallback(
    (files) => {
      const candidate = files?.[0];
      if (!candidate) return;

      const message = validate(candidate);
      setLocalError(message);
      if (!message) onSelect(candidate);
    },
    [onSelect, validate],
  );

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    handleFiles(event.dataTransfer.files);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const openFileDialog = () => inputRef.current?.click();

  return (
    <section className={styles.wrapper}>
      <div
        className={[
          styles.dropzone,
          isDragging ? styles.dragging : "",
          previewUrl ? styles.hasPreview : "",
        ]
          .filter(Boolean)
          .join(" ")}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDragging(false)}
        onClick={previewUrl ? undefined : openFileDialog}
        onKeyDown={(event) => {
          if (!previewUrl && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            openFileDialog();
          }
        }}
        role={previewUrl ? undefined : "button"}
        tabIndex={previewUrl ? undefined : 0}
        aria-label="Görsel yükleme alanı"
      >
        {previewUrl ? (
          <div className={styles.preview}>
            {/* Görseli sabit yükseklikli bir çerçeveye hapset: kart sınırlarını
                aşamaz, padding'i ezemez, dosya adının üstüne binemez. */}
            <div className={styles.previewFrame}>
              <img src={previewUrl} alt="Yüklenen görselin önizlemesi" />
            </div>
            <div className={styles.previewMeta}>
              <span className={styles.fileName} title={file?.name}>
                {file?.name}
              </span>
              <span className={styles.fileSize}>{formatBytes(file?.size ?? 0)}</span>
            </div>
          </div>
        ) : (
          <div className={styles.placeholder}>
            <UploadIcon />
            <p className={styles.title}>Görseli buraya sürükleyip bırakın</p>
            <p className={styles.subtitle}>veya dosya seçmek için tıklayın</p>
            <p className={styles.hint}>
              JPG · PNG · WEBP · BMP — en fazla {formatBytes(config.maxUploadBytes)}
            </p>
          </div>
        )}
      </div>

      <div className={styles.actions}>
        <button type="button" onClick={openFileDialog} disabled={disabled} className={styles.primaryButton}>
          {previewUrl ? "Başka görsel seç" : "Dosya seç"}
        </button>
        {previewUrl && (
          <button type="button" onClick={onClear} disabled={disabled} className={styles.ghostButton}>
            Temizle
          </button>
        )}
      </div>

      {localError && <p className={styles.error}>{localError}</p>}

      <input
        ref={inputRef}
        type="file"
        accept={config.acceptedMimeTypes.join(",")}
        onChange={(event) => {
          handleFiles(event.target.files);
          // Aynı dosyanın tekrar seçilebilmesi için input'u sıfırla.
          event.target.value = "";
        }}
        className={styles.hiddenInput}
        disabled={disabled}
      />
    </section>
  );
}

function UploadIcon() {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}
