"""Sağlık kontrolü ve model meta bilgisi endpoint'leri."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from app.schemas import HealthResponse
from app.services.detector import ObjectDetector, get_detector

router = APIRouter(tags=["meta"])


@router.get("/health", response_model=HealthResponse, summary="Servis durumu")
async def health(
    detector: Annotated[ObjectDetector, Depends(get_detector)],
) -> HealthResponse:
    return HealthResponse(
        status="ok" if detector.is_loaded else "loading",
        model_name=detector.model_name,
        model_loaded=detector.is_loaded,
        device=detector.device,
        num_classes=len(detector.class_names),
    )


@router.get(
    "/classes",
    response_model=dict[int, str],
    summary="Modelin tanıyabildiği sınıflar",
)
async def classes(
    detector: Annotated[ObjectDetector, Depends(get_detector)],
) -> dict[int, str]:
    return detector.class_names
