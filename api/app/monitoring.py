"""Error reports to Sentry. Does nothing unless SENTRY_DSN is set.

A report says where the code failed and with what kind of error, never what anyone typed,
who they are or what was in the database.
"""

import sentry_sdk
from sentry_sdk.transport import Transport
from sentry_sdk.types import Event, Hint

from app import config


def without_messages(event: Event, hint: Hint) -> Event:
    """Blank each error's message before the report is sent.

    A message can quote data: a database error, for one, can include an email address.
    """
    for error in event.get("exception", {}).get("values", []):
        error["value"] = ""
    return event


def start(transport: Transport | None = None) -> None:
    """Turn reporting on. Tests pass a transport that keeps reports instead of sending them."""
    if not config.sentry_dsn():
        return
    sentry_sdk.init(
        dsn=config.sentry_dsn(),
        transport=transport,
        before_send=without_messages,
        # The SDK collects all of these unless told not to.
        data_collection={
            "user_info": False,
            "cookies": {"mode": "off"},
            "http_headers": {"request": {"mode": "off"}},
            "http_bodies": [],
            "url_query_params": {"mode": "off"},
            "database_query_data": False,
            "queues": False,
            "stack_frame_variables": False,
        },
        max_breadcrumbs=0,  # the trail of earlier log lines and requests
        auto_session_tracking=False,  # errors only, no usage counts
    )
