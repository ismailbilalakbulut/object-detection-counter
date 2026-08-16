import { useCallback, useEffect, useMemo, useState } from "react";

import ClassFilter from "./components/ClassFilter";
import ConfidenceSlider from "./components/ConfidenceSlider";
import CountsPanel from "./components/CountsPanel";
import DetectionCanvas from "./components/DetectionCanvas";
import ErrorBanner from "./components/ErrorBanner";
import Header from "./components/Header";
import ImageUploader from "./components/ImageUploader";
import { config } from "./config";
import { useBackendHealth } from "./hooks/useBackendHealth";
import { useDebouncedValue } from "./hooks/useDebouncedValue";
import { useObjectDetection } from "./hooks/useObjectDetection";
import styles from "./App.module.css";

export default function App() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [threshold, setThreshold] = useState(config.defaultConfidence);
  // Kullanıcının canvas'ta gizlediği sınıflar (istemci tarafı filtre).
  const [hiddenLabels, setHiddenLabels] = useState(() => new Set());

  // Slider her hareket ettiğinde değil, kullanıcı durduktan sonra istek at.
  const debouncedThreshold = useDebouncedValue(threshold, config.sliderDebounceMs);
  const isPending = threshold !== debouncedThreshold;

  const { status, info, refresh: refreshHealth } = useBackendHealth();
  const { result, loading, error, retry, clearError } = useObjectDetection(
    file,
    debouncedThreshold,
  );

  // Önizleme URL'i dosyayla birlikte oluşturulur ve dosya değişince serbest bırakılır.
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleSelect = useCallback((selected) => {
    setFile(selected);
    setHiddenLabels(new Set());
  }, []);

  const handleClear = useCallback(() => {
    setFile(null);
    setHiddenLabels(new Set());
  }, []);

  const handleToggleClass = useCallback((label) => {
    setHiddenLabels((previous) => {
      const next = new Set(previous);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  }, []);

  /** Tespitleri sınıflara göre grupla: [{label, classId, count}], çoktan aza. */
  const classSummary = useMemo(() => {
    if (!result) return [];
    const grouped = new Map();
    for (const detection of result.detections) {
      const entry = grouped.get(detection.label) ?? {
        label: detection.label,
        classId: detection.class_id,
        count: 0,
      };
      entry.count += 1;
      grouped.set(detection.label, entry);
    }
    return [...grouped.values()].sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label),
    );
  }, [result]);

  const handleSetAllClasses = useCallback(
    (visible) => {
      setHiddenLabels(visible ? new Set() : new Set(classSummary.map((c) => c.label)));
    },
    [classSummary],
  );

  const visibleDetections = useMemo(
    () => (result?.detections ?? []).filter((d) => !hiddenLabels.has(d.label)),
    [result, hiddenLabels],
  );

  const visibleClasses = useMemo(
    () => classSummary.filter((c) => !hiddenLabels.has(c.label)),
    [classSummary, hiddenLabels],
  );

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <Header status={status} info={info} />

        {status === "offline" && (
          <ErrorBanner
            message={`Backend'e bağlanılamadı (${config.apiBaseUrl}). "uvicorn main:app --reload" ile başlattığınızdan emin olun. Bağlantı otomatik olarak yeniden denenir.`}
            onRetry={refreshHealth}
          />
        )}

        {error && (
          <ErrorBanner message={error} onRetry={file ? retry : undefined} onDismiss={clearError} />
        )}

        <main className={styles.layout}>
          <aside className={styles.sidebar}>
            <div className={styles.card}>
              <ImageUploader
                file={file}
                previewUrl={previewUrl}
                onSelect={handleSelect}
                onClear={handleClear}
                disabled={loading}
              />
            </div>

            <div className={styles.card}>
              <ConfidenceSlider
                value={threshold}
                onChange={setThreshold}
                disabled={!file}
                isPending={isPending && Boolean(file)}
              />
            </div>

            {result && (
              <div className={styles.card}>
                <CountsPanel
                  classes={visibleClasses}
                  total={visibleDetections.length}
                  meta={{ modelName: result.model_name, inferenceMs: result.inference_ms }}
                />
              </div>
            )}

            {classSummary.length > 0 && (
              <div className={styles.card}>
                <ClassFilter
                  classes={classSummary}
                  hiddenLabels={hiddenLabels}
                  onToggle={handleToggleClass}
                  onSetAll={handleSetAllClasses}
                />
              </div>
            )}
          </aside>

          <div className={`${styles.card} ${styles.resultCard}`}>
            <DetectionCanvas
              imageUrl={previewUrl}
              detections={visibleDetections}
              loading={loading}
            />
          </div>
        </main>

        <footer className={styles.footer}>
          Ultralytics YOLO26s · FastAPI · React — görseller sunucuda saklanmaz,
          işlendikten sonra bellekten silinir.
        </footer>
      </div>
    </div>
  );
}
