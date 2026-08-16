"""Uygulama yapılandırması.

Tüm ayarlar ortam değişkenleriyle (veya backend/.env dosyasıyla) override edilebilir.
Örnek:  MODEL_NAME=yolo26m.pt uvicorn main:app
"""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        protected_namespaces=(),
    )

    app_name: str = "Akıllı Nesne Tespit & Sayım Aracı"
    app_version: str = "1.0.0"

    # --- Model ---
    # İlk çalıştırmada ağırlıklar Ultralytics tarafından otomatik indirilir.
    model_name: str = "yolo26s.pt"
    # Ağırlıkların indirileceği/aranacağı klasör (backend/models).
    model_dir: str = "models"
    # "cpu", "cuda", "0" ... None ise Ultralytics kendi seçer.
    device: str | None = None

    # --- Inference varsayılanları ---
    default_confidence_threshold: float = 0.7
    iou_threshold: float = 0.45
    max_detections: int = 300
    # Modele girmeden önce görselin uzun kenarı bu boyuta ölçeklenir.
    image_size: int = 640

    # --- Yükleme limitleri ---
    max_upload_bytes: int = 10 * 1024 * 1024  # 10 MB
    allowed_content_types: tuple[str, ...] = (
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/bmp",
    )

    # --- CORS ---
    # Virgülle ayrılmış liste olarak da verilebilir:
    # CORS_ORIGINS='["http://localhost:5173"]'
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ]


@lru_cache
def get_settings() -> Settings:
    """Ayarları tek sefer okuyup önbellekler."""
    return Settings()
