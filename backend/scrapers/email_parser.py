"""Automated email rate-sheet parser (delegates body text to WhatsApp/text parser)."""
from typing import Dict
from scrapers.whatsapp_parser import parse_whatsapp_rate_message


def parse_email_rate_sheet(subject: str, body: str) -> Dict:
    combined = f"{subject}\n{body}"
    result = parse_whatsapp_rate_message(combined)
    result["channel"] = "email"
    return result
