import { config } from "../config";

/**
 * Backend'den gelen hataları taşıyan hata tipi.
 * `status` alanı HTTP kodunu içerir (ağ hatasında 0).
 */
export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Backend'in {"detail": "..."} formatındaki hata gövdesini okumaya çalışır. */
async function readErrorDetail(response) {
  try {
    const body = await response.json();
    if (typeof body?.detail === "string") return body.detail;
    // FastAPI doğrulama hataları dizi döner.
    if (Array.isArray(body?.detail)) {
      return body.detail.map((e) => e.msg).join(", ");
    }
  } catch {
    /* gövde JSON değilse aşağıdaki genel mesaja düşülür */
  }
  return `Sunucu ${response.status} hatası döndürdü.`;
}

/**
 * Görseli backend'e gönderip tespitleri alır.
 *
 * @param {File} file Analiz edilecek görsel
 * @param {number} confidenceThreshold 0-1 arası güven eşiği
 * @param {AbortSignal} [signal] İsteği iptal etmek için
 * @returns {Promise<{detections: Array, counts: Object, total: number,
 *   inference_ms: number, model_name: string, image: {width: number, height: number}}>}
 */
export async function detectObjects(file, confidenceThreshold, signal) {
  const formData = new FormData();
  formData.append("file", file);

  const url = `${config.apiBaseUrl}/predict?confidence_threshold=${confidenceThreshold}`;

  let response;
  try {
    response = await fetch(url, { method: "POST", body: formData, signal });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      `Backend'e ulaşılamadı (${config.apiBaseUrl}). Sunucunun çalıştığından emin olun.`,
    );
  }

  if (!response.ok) {
    throw new ApiError(await readErrorDetail(response), response.status);
  }

  return response.json();
}

/** Servisin ve modelin hazır olup olmadığını kontrol eder. */
export async function fetchHealth(signal) {
  const response = await fetch(`${config.apiBaseUrl}/health`, { signal });
  if (!response.ok) throw new ApiError("Sağlık kontrolü başarısız.", response.status);
  return response.json();
}
