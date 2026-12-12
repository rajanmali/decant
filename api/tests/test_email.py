import httpx2
import pytest

from app.email import EmailNotSent, send_sign_in_link


def test_needs_a_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("RESEND_API_KEY", raising=False)

    with pytest.raises(EmailNotSent):
        send_sign_in_link("person@example.com", "http://link")


def test_a_refusal_is_logged_without_the_address(
    monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    def refuse(url: str, **kwargs: object) -> httpx2.Response:
        return httpx2.Response(403, request=httpx2.Request("POST", url))

    monkeypatch.setenv("RESEND_API_KEY", "test-key")
    monkeypatch.setattr(httpx2, "post", refuse)

    with pytest.raises(EmailNotSent):
        send_sign_in_link("person@example.com", "http://link")

    assert "Sign-in email failed" in caplog.text
    assert "person@example.com" not in caplog.text
