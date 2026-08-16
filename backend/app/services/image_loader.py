"""Yüklenen dosyanın doğrulanması ve PIL görseline çevrilmesi."""

from __future__ import annotations

import io

from fastapi import HTTPException, UploadFile, status
from PIL import Image, UnidentifiedImageError

from app.config import Settings

# Bellek bombası (decompression bomb) koruması.
Image.MAX_IMAGE_PIXELS = 80_000_000


async def load_upload_as_image(file: UploadFile, settings: Settings) -> Image.Image:
    """UploadFile'ı doğrular ve RGB bir PIL görseline dönüştürür.

    Raises:
        HTTPException: 400 (boş/geçersiz dosya), 413 (çok büyük),
            415 (desteklenmeyen tür).
    """
    if not file or not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Dosya yüklenmedi. 'file' alanıyla bir görsel gönderin.",
        )

    content_type = (file.content_type or "").split(";")[0].strip().lower()
    if content_type and content_type not in settings.allowed_content_types:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=(
                f"Desteklenmeyen dosya türü: '{content_type}'. "
                f"Desteklenenler: {', '.join(settings.allowed_content_types)}."
            ),
        )

    raw = await file.read()
    await file.close()

    if not raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Yüklenen dosya boş.",
        )

    if len(raw) > settings.max_upload_bytes:
        limit_mb = settings.max_upload_bytes / (1024 * 1024)
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Dosya çok büyük. Üst sınır {limit_mb:.0f} MB.",
        )

    try:
        image = Image.open(io.BytesIO(raw))
        image.load()  # bozuk dosyaları burada yakala
    except UnidentifiedImageError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Dosya geçerli bir görsel olarak okunamadı.",
        ) from exc
    except Image.DecompressionBombError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Görsel çözünürlüğü çok yüksek.",
        ) from exc
    except OSError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Görsel okunamadı: {exc}",
        ) from exc

    # EXIF yönlendirmesini uygula ki kutular kullanıcının gördüğü görselle hizalansın.
    try:
        from PIL import ImageOps

        image = ImageOps.exif_transpose(image)
    except Exception:  # noqa: BLE001 - EXIF bozuksa orijinali kullan
        pass

    return image.convert("RGB")
