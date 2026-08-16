"""/predict endpoint'i: görsel yükle, nesneleri tespit et ve say."""

from __future__ import annotations

import logging
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status

from app.config import Settings, get_settings
from app.schemas import ErrorResponse, ImageInfo, PredictionResponse
from app.services.detector import (
    InferenceError,
    ModelNotLoadedError,
    ObjectDetector,
    get_detector,
)
from app.services.image_loader import load_upload_as_image

logger = logging.getLogger(__name__)

router = APIRouter(tags=["detection"])


@router.post(
    "/predict",
    response_model=PredictionResponse,
    summary="Görseldeki nesneleri tespit et ve say",
    responses={
        400: {"model": ErrorResponse, "description": "Geçersiz veya bozuk dosya"},
        413: {"model": ErrorResponse, "description": "Dosya çok büyük"},
        415: {"model": ErrorResponse, "description": "Desteklenmeyen dosya türü"},
        503: {"model": ErrorResponse, "description": "Model hazır değil"},
    },
)
async def predict(
    settings: Annotated[Settings, Depends(get_settings)],
    detector: Annotated[ObjectDetector, Depends(get_detector)],
    file: Annotated[UploadFile, File(description="Analiz edilecek görsel dosyası")],
    confidence_threshold: Annotated[
        float,
        Query(
            ge=0.0,
            le=1.0,
            description="Bu eşiğin altındaki tespitler elenir (0-1).",
        ),
    ] = 0.7,
) -> PredictionResponse:
    """Yüklenen görselde YOLO ile nesne tespiti yapar.

    Kutu koordinatları **orijinal görselin** piksel uzayındadır; frontend
    canvas'ta ölçekleme yaparken `image.width/height` alanlarını kullanır.
    """
    image = await load_upload_as_image(file, settings)

    try:
        detections, inference_ms = await detector.predict(image, confidence_threshold)
    except ModelNotLoadedError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model henüz yüklenmedi, birazdan tekrar deneyin.",
        ) from exc
    except InferenceError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Model inference sırasında hata oluştu: {exc}",
        ) from exc

    return PredictionResponse(
        detections=detections,
        counts=ObjectDetector.count_by_label(detections),
        total=len(detections),
        confidence_threshold=confidence_threshold,
        model_name=detector.model_name,
        inference_ms=round(inference_ms, 2),
        image=ImageInfo(
            filename=file.filename,
            width=image.width,
            height=image.height,
        ),
    )
