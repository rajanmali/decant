import httpx2
import pytest

from app.email import EmailNotSent, send_sign_in_link, sign_in_html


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


def test_sends_html_and_text_with_the_link(monkeypatch: pytest.MonkeyPatch) -> None:
    sent: dict[str, object] = {}

    def accept(url: str, **kwargs: dict[str, object]) -> httpx2.Response:
        sent.update(kwargs["json"])
        return httpx2.Response(200, request=httpx2.Request("POST", url))

    monkeypatch.setenv("RESEND_API_KEY", "test-key")
    monkeypatch.setattr(httpx2, "post", accept)

    send_sign_in_link("person@example.com", "https://decant.example/sign-in/verify#token=a&b")

    assert "https://decant.example/sign-in/verify#token=a&b" in str(sent["text"])
    # In the HTML the & is written as &amp;, which is what a browser expects in an address.
    assert 'href="https://decant.example/sign-in/verify#token=a&amp;b"' in str(sent["html"])
    assert "15 minutes" in str(sent["html"])


def test_the_link_cannot_break_out_of_the_html() -> None:
    page = sign_in_html('http://x/"><script>alert(1)</script>')

    assert "<script>" not in page


def test_the_email_uses_the_app_colours_and_the_ring(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_URL", "https://decant.example")

    page = sign_in_html("https://decant.example/sign-in/verify#token=abc")

    assert "#e9efee" in page  # Glass, the page
    assert "#1d2b57" in page  # Ink, the text and the button
    assert "border-radius:999px" in page  # the button is a pill
    assert 'src="https://decant.example/email-ring.png"' in page
    assert 'alt="Decant"' in page
