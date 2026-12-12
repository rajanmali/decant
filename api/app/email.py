"""Sending the sign-in email through Resend."""

import logging

import httpx2

from app import config

logger = logging.getLogger(__name__)


class EmailNotSent(Exception):
    pass


def send_sign_in_link(to: str, link: str) -> None:
    if not config.resend_api_key():
        raise EmailNotSent("RESEND_API_KEY is not set")

    text = f"Sign in to Decant:\n\n{link}\n\nThe link works once, for 15 minutes."
    try:
        response = httpx2.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {config.resend_api_key()}"},
            json={
                "from": config.email_from(),
                "to": [to],
                "subject": "Your Decant sign-in link",
                "text": text,
            },
            timeout=10,
        )
        response.raise_for_status()
    except httpx2.HTTPError as error:
        # The error type only: the message could contain the address.
        logger.error("Sign-in email failed: %s", type(error).__name__)
        raise EmailNotSent from error
