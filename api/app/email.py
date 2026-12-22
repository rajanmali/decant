"""Sending the sign-in email through Resend."""

import logging
from html import escape

import httpx2

from app import config

logger = logging.getLogger(__name__)


class EmailNotSent(Exception):
    pass


def sign_in_text(link: str) -> str:
    return (
        f"Sign in to Decant:\n\n{link}\n\n"
        "The link works once, for 15 minutes. If you did not ask for it, ignore this email."
    )


def sign_in_html(link: str) -> str:
    """The same message as the text version. Inline styles, because email apps ignore the rest."""
    url = escape(link, quote=True)
    ring = escape(f"{config.app_url()}/email-ring.png", quote=True)
    # The colours of DESIGN.md. Mail apps drop web fonts, so the text uses the system sans-serif.
    glass, vial, ink, mist, line = "#e9efee", "#fbfcfb", "#1d2b57", "#566175", "#bcc8ca"
    sans = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"
    page = f"margin:0;padding:24px 12px;background:{glass};color:{ink};font-family:{sans}"
    card = f"max-width:480px;margin:0 auto;padding:28px 24px;background:{vial};border-radius:16px"
    button = f"display:inline-block;padding:12px 24px;background:{ink};color:{vial}"
    button += ";border-radius:999px;font-weight:600;text-decoration:none"
    small = f"margin:0 0 8px;font-size:14px;color:{mist}"
    rule = f"margin:24px 0 16px;border:0;border-top:1px solid {line}"
    return f"""<!doctype html>
<html lang="en">
<body style="{page};font-size:16px;line-height:1.5">
  <div style="{card}">
    <img src="{ring}" width="48" height="48" alt="Decant" style="display:block;margin:0 0 8px">
    <p style="margin:0 0 24px;font-size:28px;font-weight:600">Decant</p>
    <p style="margin:0 0 24px">Press the button to sign in. It works once, for 15 minutes.</p>
    <p style="margin:0 0 24px"><a href="{url}" style="{button}">Sign in to Decant</a></p>
    <hr style="{rule}">
    <p style="{small}">Or copy this address into your browser:</p>
    <p style="{small};word-break:break-all">{url}</p>
    <p style="{small}">If you did not ask for this, you can ignore it.</p>
  </div>
</body>
</html>"""


def send_sign_in_link(to: str, link: str) -> None:
    if not config.resend_api_key():
        raise EmailNotSent("RESEND_API_KEY is not set")

    try:
        response = httpx2.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {config.resend_api_key()}"},
            json={
                "from": config.email_from(),
                "to": [to],
                "subject": "Your Decant sign-in link",
                "text": sign_in_text(link),
                "html": sign_in_html(link),
            },
            timeout=10,
        )
        response.raise_for_status()
    except httpx2.HTTPError as error:
        # The error type only: the message could contain the address.
        logger.error("Sign-in email failed: %s", type(error).__name__)
        raise EmailNotSent from error
