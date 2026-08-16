"""YOLO tabanlı nesne tespit servisi.

Model, uygulama açılışında (lifespan) bir kez yüklenir ve süreç boyunca bellekte
tutulur; `/predict` her istekte yalnızca inference çalıştırır.
"""

from __future__ import annotations

import asyncio
import logging
import threading
import time
from collections import Counter
from pathlib import Path

from PIL import Image

from app.config import Settings
from app.schemas import BoundingBox, Detection

logger = logging.getLogger(__name__)


class ModelNotLoadedError(RuntimeError):
    """Model henüz yüklenmemişken inference denendiğinde fırlatılır."""


class InferenceError(RuntimeError):
    """Inference sırasında beklenmeyen bir hata oluştuğunda fırlatılır."""


class ObjectDetector:
    """Ultralytics YOLO modelini saran ince bir servis katmanı.

    Ultralytics `predict` çağrısı bloklayıcı ve thread-safe değildir; bu yüzden
    çağrı bir kilit altında ve ayrı bir thread'de çalıştırılır, böylece FastAPI
    event loop'u bloke olmaz.
    """

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._model = None
        self._lock = threading.Lock()

    # ------------------------------------------------------------------ #
    # Yaşam döngüsü
    # ------------------------------------------------------------------ #
    def load(self) -> None:
        """Ağırlıkları diskten yükler; yoksa Ultralytics otomatik indirir."""
        if self._model is not None:
            return

        # Ağırlıkları backend/models altında tut, çalışma dizinini kirletme.
        model_dir = Path(self._settings.model_dir).resolve()
        model_dir.mkdir(parents=True, exist_ok=True)

        weights = Path(self._settings.model_name)
        local_weights = model_dir / weights.name
        # Ağırlık zaten indirilmişse yerel kopyayı kullan, yoksa isimle çağır
        # (Ultralytics indirip çalışma dizinine koyar, sonra models/ altına taşırız).
        target = str(local_weights) if local_weights.exists() else self._settings.model_name

        logger.info("Model yukleniyor: %s", target)
        started = time.perf_counter()

        from ultralytics import YOLO  # ağır import, yalnızca gerektiğinde

        model = YOLO(target)

        if self._settings.device:
            model.to(self._settings.device)

        # İlk çağrı lazy init yaptığı için ısınma turu at: ilk gerçek istek hızlı olsun.
        model.predict(
            Image.new("RGB", (self._settings.image_size, self._settings.image_size)),
            imgsz=self._settings.image_size,
            verbose=False,
        )

        self._model = model

        # Ultralytics ağırlığı cwd'ye indirdiyse models/ altına taşı.
        downloaded = Path(weights.name)
        if downloaded.exists() and not local_weights.exists():
            try:
                downloaded.replace(local_weights)
            except OSError:  # pragma: no cover - taşınamazsa sorun değil
                logger.debug("Agirlik dosyasi tasinamadi: %s", downloaded)

        logger.info(
            "Model hazir (%.2f sn, %d sinif, cihaz=%s)",
            time.perf_counter() - started,
            len(self.class_names),
            self.device,
        )

    def unload(self) -> None:
        self._model = None

    # ------------------------------------------------------------------ #
    # Durum
    # ------------------------------------------------------------------ #
    @property
    def is_loaded(self) -> bool:
        return self._model is not None

    @property
    def model_name(self) -> str:
        return self._settings.model_name

    @property
    def device(self) -> str:
        if self._model is None:
            return "unknown"
        return str(getattr(self._model, "device", self._settings.device or "cpu"))

    @property
    def class_names(self) -> dict[int, str]:
        if self._model is None:
            return {}
        return dict(self._model.names)

    # ------------------------------------------------------------------ #
    # Inference
    # ------------------------------------------------------------------ #
    async def predict(
        self, image: Image.Image, confidence_threshold: float
    ) -> tuple[list[Detection], float]:
        """Görselde nesne tespiti yapar.

        Returns:
            (tespit listesi, inference süresi ms)
        """
        if self._model is None:
            raise ModelNotLoadedError("Model henüz yüklenmedi.")

        return await asyncio.to_thread(self._predict_sync, image, confidence_threshold)

    def _predict_sync(
        self, image: Image.Image, confidence_threshold: float
    ) -> tuple[list[Detection], float]:
        started = time.perf_counter()
        try:
            with self._lock:
                results = self._model.predict(
                    image,
                    conf=confidence_threshold,
                    iou=self._settings.iou_threshold,
                    max_det=self._settings.max_detections,
                    imgsz=self._settings.image_size,
                    verbose=False,
                )
        except Exception as exc:  # noqa: BLE001 - router'da 500'e çevriliyor
            logger.exception("Inference basarisiz")
            raise InferenceError(str(exc)) from exc

        elapsed_ms = (time.perf_counter() - started) * 1000
        return self._to_detections(results), elapsed_ms

    def _to_detections(self, results) -> list[Detection]:
        """Ultralytics sonuçlarını API şemasına çevirir."""
        detections: list[Detection] = []
        names = self.class_names

        for result in results:
            boxes = getattr(result, "boxes", None)
            if boxes is None or len(boxes) == 0:
                continue

            # xyxy: orijinal görsel koordinatlarında (Ultralytics ölçeği geri alır)
            coords = boxes.xyxy.cpu().tolist()
            scores = boxes.conf.cpu().tolist()
            class_ids = boxes.cls.cpu().int().tolist()

            for (xmin, ymin, xmax, ymax), score, class_id in zip(
                coords, scores, class_ids, strict=True
            ):
                detections.append(
                    Detection(
                        label=names.get(class_id, str(class_id)),
                        score=round(float(score), 4),
                        class_id=int(class_id),
                        box=BoundingBox(
                            xmin=round(float(xmin), 2),
                            ymin=round(float(ymin), 2),
                            xmax=round(float(xmax), 2),
                            ymax=round(float(ymax), 2),
                        ),
                    )
                )

        # En güvenilir tespitler başta olsun.
        detections.sort(key=lambda d: d.score, reverse=True)
        return detections

    # ------------------------------------------------------------------ #
    # Yardımcı
    # ------------------------------------------------------------------ #
    @staticmethod
    def count_by_label(detections: list[Detection]) -> dict[str, int]:
        """Sınıf bazlı sayım; en çok bulunandan aza doğru sıralı."""
        counter = Counter(d.label for d in detections)
        return dict(counter.most_common())


# Süreç genelinde tek örnek; lifespan içinde load() edilir.
_detector: ObjectDetector | None = None


def init_detector(settings: Settings) -> ObjectDetector:
    global _detector
    if _detector is None:
        _detector = ObjectDetector(settings)
    return _detector


def get_detector() -> ObjectDetector:
    """FastAPI dependency: yüklü detector örneğini döner."""
    if _detector is None:
        raise ModelNotLoadedError("Detector başlatılmadı.")
    return _detector
