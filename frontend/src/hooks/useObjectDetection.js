import { useCallback, useEffect, useState } from "react";

import { detectObjects } from "../api/detectionApi";

/**
 * Verilen dosya ve güven eşiği için backend'den tespitleri çeker.
 *
 * `confidenceThreshold` debounce edilmiş değerdir; her değişiminde yeni bir
 * istek atılır ve önceki istek AbortController ile iptal edilir, böylece geç
 * dönen eski yanıtlar yenisinin üzerine yazamaz.
 *
 * @param {File|null} file
 * @param {number} confidenceThreshold
 */
export function useObjectDetection(file, confidenceThreshold) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    if (!file) {
      setResult(null);
      setError(null);
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    detectObjects(file, confidenceThreshold, controller.signal)
      .then((data) => {
        setResult(data);
        setLoading(false);
      })
      .catch((requestError) => {
        // İptal edilen istek: ardından zaten yeni bir istek başlıyor.
        if (requestError.name === "AbortError") return;
        setError(requestError.message);
        setResult(null);
        setLoading(false);
      });

    return () => controller.abort();
  }, [file, confidenceThreshold, retryNonce]);

  const retry = useCallback(() => setRetryNonce((n) => n + 1), []);
  const clearError = useCallback(() => setError(null), []);

  return { result, loading, error, retry, clearError };
}
