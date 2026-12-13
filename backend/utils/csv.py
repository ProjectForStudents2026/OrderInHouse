import csv
import io

from fastapi import Response


def build_csv(rows: list[list]) -> bytes:
    """Формирует CSV-файл, совместимый с Excel (UTF-8 BOM, разделитель «;»)."""
    buffer = io.StringIO()
    writer = csv.writer(buffer, delimiter=";", lineterminator="\r\n")
    writer.writerows(rows)
    return ("\ufeff" + buffer.getvalue()).encode("utf-8")


def csv_response(rows: list[list], filename: str) -> Response:
    return Response(
        content=build_csv(rows),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
