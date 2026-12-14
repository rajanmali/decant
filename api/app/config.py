"""Settings read from the environment. See .env.example."""

import os


def app_url() -> str:
    """Where people open the app. Used in emailed links and to reject other sites."""
    return os.environ.get("APP_URL", "http://localhost:3000").rstrip("/")


def sentry_dsn() -> str:
    """Where error reports go. Empty means none are sent."""
    return os.environ.get("SENTRY_DSN", "")


def resend_api_key() -> str:
    return os.environ.get("RESEND_API_KEY", "")


def email_from() -> str:
    return os.environ.get("EMAIL_FROM", "")


def google_client_id() -> str:
    return os.environ.get("GOOGLE_CLIENT_ID", "")


def google_client_secret() -> str:
    return os.environ.get("GOOGLE_CLIENT_SECRET", "")
