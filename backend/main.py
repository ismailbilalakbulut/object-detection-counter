"""Akıllı Nesne Tespit & Sayım Aracı — FastAPI giriş noktası.

Çalıştırma (backend/ klasörü içinden):
    uvicorn main:app --reload
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import __version__
from app.config import get_settings
from app.routers import health, predict
from app.services.detector import ModelNotLoadedError, init_detector

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger("objectcounter")

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Model uygulama açılışında BİR KEZ yüklenir, istek başına değil.

    İlk çalıştırmada ağırlık dosyası (yolo26s.pt) Ultralytics tarafından
    otomatik indirilir; bu yüzden ilk açılış birkaç saniye sürebilir.
    """
    detector = init_detector(settings)
    logger.info("Model yukleniyor, ilk acilista agirliklar indirilebilir...")
    detector.load()
    logger.info("Baslangic tamam - API hazir.")
    try:
        yield
    finally:
        detector.unload()
        logger.info("Kapatiliyor, model bellekten birakildi.")


app = FastAPI(
    title=settings.app_name,
    version=__version__,
    description=(
        "Yüklenen görsellerdeki nesneleri Ultralytics YOLO26 ile tespit eder, "
        "sınıf bazında sayar ve sınırlayıcı kutuları JSON olarak döner. "
        "Servis tamamen stateless'tır — hiçbir görsel veya sonuç saklanmaz."
    ),
    lifespan=lifespan,
)

# React dev sunucusunun (localhost:5173) API'ye (localhost:8000) erişebilmesi için.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(predict.router)


@app.exception_handler(ModelNotLoadedError)
async def model_not_loaded_handler(_: Request, exc: ModelNotLoadedError) -> JSONResponse:
    """Model hazır değilken gelen istekler 503 döner (500 yerine)."""
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={"detail": f"Model hazır değil: {exc}"},
    )


@app.get("/", tags=["meta"], summary="API kökü")
async def root() -> dict[str, str]:
    return {
        "name": settings.app_name,
        "version": __version__,
        "model": settings.model_name,
        "docs": "/docs",
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
