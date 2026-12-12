"""Sign in with Google (OAuth 2.0 authorisation code flow with PKCE).

1. /start sends the browser to Google with a random `state` and the hash of a `verifier`.
2. Google sends it back to /callback with a `code`.
3. We swap the code for an access token, proving we hold the verifier, and ask who signed in.
"""

import base64
import hashlib
import logging
import secrets
from typing import Annotated
from urllib.parse import urlencode

import httpx2
from fastapi import APIRouter, Cookie, HTTPException, Query
from fastapi.responses import RedirectResponse

from app import accounts, config, sessions
from app.sessions import SessionDep

router = APIRouter(prefix="/api/auth/google", tags=["sign-in"])
logger = logging.getLogger(__name__)

AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"
PROFILE_URL = "https://openidconnect.googleapis.com/v1/userinfo"

# Remembers state and verifier in the browser while the visitor is at Google.
FLOW_COOKIE = "decant_google"
FLOW_PATH = "/api/auth/google"

Param = Annotated[str | None, Query(max_length=2048)]


def redirect_uri() -> str:
    # Must match the address registered in Google Cloud exactly.
    return f"{config.app_url()}/api/auth/google/callback"


def challenge(verifier: str) -> str:
    digest = hashlib.sha256(verifier.encode()).digest()
    return base64.urlsafe_b64encode(digest).decode().rstrip("=")


@router.get("/start", status_code=303, responses={503: {}})
def start() -> RedirectResponse:
    if not config.google_client_id() or not config.google_client_secret():
        raise HTTPException(status_code=503, detail="Google sign-in is not set up.")

    state, verifier = sessions.new_secret(), sessions.new_secret()
    query = urlencode(
        {
            "client_id": config.google_client_id(),
            "redirect_uri": redirect_uri(),
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "code_challenge": challenge(verifier),
            "code_challenge_method": "S256",
        }
    )
    response = RedirectResponse(f"{AUTHORIZE_URL}?{query}", status_code=303)
    response.set_cookie(
        FLOW_COOKIE,
        f"{state}.{verifier}",  # neither contains a "."
        max_age=600,
        path=FLOW_PATH,
        httponly=True,
        secure=config.app_url().startswith("https://"),
        samesite="lax",  # still sent when Google redirects back
    )
    return response


def fetch_profile(code: str, verifier: str) -> dict[str, object]:
    """Ask Google who this code belongs to."""
    token = httpx2.post(
        TOKEN_URL,
        data={
            "client_id": config.google_client_id(),
            "client_secret": config.google_client_secret(),
            "code": code,
            "code_verifier": verifier,
            "grant_type": "authorization_code",
            "redirect_uri": redirect_uri(),
        },
        timeout=10,
    )
    token.raise_for_status()
    profile = httpx2.get(
        PROFILE_URL,
        headers={"Authorization": f"Bearer {token.json()['access_token']}"},
        timeout=10,
    )
    profile.raise_for_status()
    result: dict[str, object] = profile.json()
    return result


@router.get("/callback", status_code=303)
def callback(
    session: SessionDep,
    code: Param = None,
    state: Param = None,
    flow: Annotated[str | None, Cookie(alias=FLOW_COOKIE)] = None,
) -> RedirectResponse:
    failed = RedirectResponse(f"{config.app_url()}/sign-in?error=google", status_code=303)
    failed.delete_cookie(FLOW_COOKIE, path=FLOW_PATH)

    expected_state, _, verifier = (flow or "").partition(".")
    # The state proves this browser started the sign-in, not someone who sent them a link.
    if not (code and state and verifier):
        return failed
    if not secrets.compare_digest(state.encode(), expected_state.encode()):
        return failed

    try:
        profile = fetch_profile(code, verifier)
    except (httpx2.HTTPError, KeyError, ValueError) as error:
        logger.error("Google sign-in failed: %s", type(error).__name__)
        return failed

    email, name = profile.get("email"), profile.get("name")
    # Only an address Google has confirmed may open the account belonging to it.
    if not isinstance(email, str) or profile.get("email_verified") is not True:
        return failed

    user = accounts.find_or_create(session, email, name if isinstance(name, str) else None)
    response = RedirectResponse(f"{config.app_url()}/", status_code=303)
    response.delete_cookie(FLOW_COOKIE, path=FLOW_PATH)
    sessions.start(session, user, response)
    session.commit()
    return response
