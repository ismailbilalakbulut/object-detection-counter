"""API istek/yanıt şemaları (Pydantic)."""

from pydantic import BaseModel, Field


class BoundingBox(BaseModel):
    """Orijinal görsel piksel koordinatlarında sınırlayıcı kutu."""

    xmin: float = Field(..., description="Sol kenar (px)")
    ymin: float = Field(..., description="Üst kenar (px)")
    xmax: float = Field(..., description="Sağ kenar (px)")
    ymax: float = Field(..., description="Alt kenar (px)")


class Detection(BaseModel):
    """Tek bir nesne tespiti."""

    label: str = Field(..., description="Sınıf adı, örn. 'person'")
    score: float = Field(..., ge=0.0, le=1.0, description="Güven skoru (0-1)")
    box: BoundingBox
    class_id: int = Field(..., description="Modelin sınıf indeksi")


class ImageInfo(BaseModel):
    """Yüklenen görselin meta bilgisi; frontend ölçeklemede kullanır."""

    filename: str | None = None
    width: int
    height: int


class PredictionResponse(BaseModel):
    """/predict endpoint yanıtı."""

    detections: list[Detection]
    counts: dict[str, int] = Field(
        default_factory=dict,
        description="Sınıf bazlı sayım, örn. {'person': 3, 'car': 2}",
    )
    total: int = Field(..., description="Toplam tespit sayısı")
    confidence_threshold: float
    model_name: str
    inference_ms: float = Field(..., description="Inference süresi (milisaniye)")
    image: ImageInfo


class HealthResponse(BaseModel):
    status: str
    model_name: str
    model_loaded: bool
    device: str
    num_classes: int


class ErrorResponse(BaseModel):
    detail: str
