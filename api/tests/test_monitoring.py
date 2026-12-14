from collections.abc import Iterator

import pytest
import sentry_sdk
from fastapi import FastAPI, Request
from fastapi.testclient import TestClient
from sentry_sdk.envelope import Envelope
from sentry_sdk.transport import Transport

from app import monitoring


class KeptReports(Transport):
    """Holds what would have been sent to Sentry."""

    def __init__(self) -> None:
        super().__init__()
        self.sent: list[str] = []

    def capture_envelope(self, envelope: Envelope) -> None:
        self.sent.append(envelope.serialize().decode())


@pytest.fixture
def reports(monkeypatch: pytest.MonkeyPatch) -> Iterator[KeptReports]:
    monkeypatch.setenv("SENTRY_DSN", "https://public@sentry.invalid/1")
    kept = KeptReports()
    monitoring.start(transport=kept)
    yield kept
    monkeypatch.delenv("SENTRY_DSN")
    sentry_sdk.init()  # off again for the other tests


def test_a_report_says_where_it_failed_but_nothing_about_who_or_what(reports: KeptReports) -> None:
    # Put together while running: a report quotes source lines, which must not contain them.
    secret = {name: f"{name}-{7 * 6}" for name in ("message", "body", "query", "cookie", "address")}
    app = FastAPI()

    @app.post("/boom")
    async def boom(request: Request) -> None:
        typed = (await request.body()).decode()
        raise ValueError(secret["message"] + typed)

    TestClient(app, raise_server_exceptions=False).post(
        f"/boom?q={secret['query']}",
        content=secret["body"],
        headers={"Cookie": f"session={secret['cookie']}", "X-Forwarded-For": secret["address"]},
    )
    sentry_sdk.flush()

    report = "".join(reports.sent)
    assert "ValueError" in report
    assert '"function":"boom"' in report
    for private in secret.values():
        assert private not in report
    assert '"vars"' not in report


def test_reporting_stays_off_without_a_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("SENTRY_DSN", raising=False)
    started: list[object] = []
    monkeypatch.setattr(sentry_sdk, "init", lambda **options: started.append(options))

    monitoring.start()

    assert started == []
