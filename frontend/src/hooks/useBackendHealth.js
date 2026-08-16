import { useCallback, useEffect, useState } from "react";

import { fetchHealth } from "../api/detectionApi";

/**
 * Backend'in ve modelin hazır olup olmadığını açılışta bir kez kontrol eder.
 * @returns {{status: "checking"|"online"|"offline", info: object|null, refresh: Function}}
 */
export function useBackendHealth() {
  const [status, setStatus] = useState("checking");
  const [info, setInfo] = useState(null);

  const check = useCallback(async (signal) => {
    try {
      const data = await fetchHealth(signal);
      setInfo(data);
      setStatus(data.model_loaded ? "online" : "checking");
    } catch (error) {
      if (error.name === "AbortError") return;
      setStatus("offline");
      setInfo(null);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    check(controller.signal);
    return () => controller.abort();
  }, [check]);

  // Backend frontend'den sonra açılabilir (ya da model hâlâ yükleniyor olabilir).
  // Hazır olana kadar yoklamaya devam et; aksi halde rozet kalıcı olarak
  // "kapalı" kalıyor ve sayfayı yenilemekten başka çare olmuyor.
  useEffect(() => {
    if (status === "online") return undefined;
    const timer = setInterval(() => check(), 5000);
    return () => clearInterval(timer);
  }, [status, check]);

  return { status, info, refresh: check };
}
