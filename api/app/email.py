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
    ink, paper, muted = "#26221c", "#f8f3e8", "#625a4d"
    sans = "Helvetica,Arial,sans-serif"
    serif = "Georgia,'Times New Roman',serif"
    page = f"margin:0;padding:24px 12px;background:{paper};color:{ink};font-family:{sans}"
    button = f"display:inline-block;padding:12px 20px;background:{ink};color:{paper}"
    button += ";border-radius:6px;text-decoration:none"
    small = f"margin:0 0 8px;font-size:14px;color:{muted}"
    return f"""<!doctype html>
<html lang="en">
<body style="{page};font-size:16px;line-height:1.5">
  <div style="max-width:480px;margin:0 auto">
    <p style="margin:0 0 24px;font-family:{serif};font-size:28px">Decant</p>
    <p style="margin:0 0 24px">Press the button to sign in. It works once, for 15 minutes.</p>
    <p style="margin:0 0 24px"><a href="{url}" style="{button}">Sign in to Decant</a></p>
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
