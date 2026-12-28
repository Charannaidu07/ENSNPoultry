"""OCR & PDF rate-card extraction hooks.

Uses pytesseract when installed for image rate cards and pypdf for PDF tables.
"""
from io import BytesIO
from typing import Dict
from scrapers.whatsapp_parser import parse_whatsapp_rate_message


def parse_pdf_rate_card(pdf_bytes: bytes) -> Dict:
    try:
        from pypdf import PdfReader
    except ImportError:
        return {"error": "pypdf is not installed", "records": [], "count": 0}

    reader = PdfReader(BytesIO(pdf_bytes))
    extracted = "\n".join(page.extract_text() or "" for page in reader.pages)
    result = parse_whatsapp_rate_message(extracted)
    result["channel"] = "pdf"
    result["raw_text_preview"] = extracted[:500]
    return result


def parse_image_rate_card(image_bytes: bytes) -> Dict:
    try:
        import pytesseract
        from PIL import Image
    except ImportError:
        return {
            "error": "Optional OCR dependencies (pytesseract + Pillow + Tesseract binary) not installed",
            "records": [],
            "count": 0,
        }

    img = Image.open(BytesIO(image_bytes))
    text = pytesseract.image_to_string(img)
    result = parse_whatsapp_rate_message(text)
    result["channel"] = "ocr"
    result["raw_text_preview"] = text[:500]
    return result
