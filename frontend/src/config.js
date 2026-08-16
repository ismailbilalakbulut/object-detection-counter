/**
 * Uygulama yapılandırması.
 * Backend adresi `.env` dosyasındaki VITE_API_BASE_URL ile verilir; hardcode edilmez.
 */

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

export const config = {
  /** Backend kök adresi, sondaki "/" temizlenmiş halde. */
  apiBaseUrl: rawBaseUrl.replace(/\/+$/, ""),

  /** Slider'da varsayılan güven eşiği (backend varsayılanıyla aynı). */
  defaultConfidence: 0.7,

  /** Slider hareketi bittikten sonra istek atmadan önce beklenen süre (ms). */
  sliderDebounceMs: 400,

  /** Backend'in kabul ettiği üst sınır ile aynı tutulmalı (10 MB). */
  maxUploadBytes: 10 * 1024 * 1024,

  acceptedMimeTypes: ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/bmp"],
};
