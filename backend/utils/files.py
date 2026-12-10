import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

UPLOAD_URL_PREFIX = "/uploads"


async def save_photo(photo: UploadFile) -> str:
    if not (photo.content_type or "").startswith("image/"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Файл должен быть изображением")
    suffix = Path(photo.filename or "").suffix.lower()
    filename = f"{uuid.uuid4().hex}{suffix}"
    content = await photo.read()
    (UPLOAD_DIR / filename).write_bytes(content)
    return filename


def photo_url(filename: str) -> str:
    return f"{UPLOAD_URL_PREFIX}/{filename}"


def delete_photo(filename: str) -> None:
    """Удаляет файл из папки загрузок, если он существует."""
    try:
        (UPLOAD_DIR / filename).unlink(missing_ok=True)
    except OSError:
        pass
