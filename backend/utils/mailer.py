import asyncio
import hashlib
import hmac
import logging
import re
import secrets
import smtplib
from email.message import EmailMessage
from email.utils import formataddr, formatdate, make_msgid

from config import settings

logger = logging.getLogger(__name__)

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def normalize_email(email: str) -> str:
    return email.strip().lower()


def is_valid_email(email: str) -> bool:
    return bool(EMAIL_RE.match(normalize_email(email)))


def mask_email(email: str) -> str:
    addr = normalize_email(email)
    local, _, domain = addr.partition("@")
    if len(local) <= 2:
        masked = local[:1] + "***"
    else:
        masked = local[:2] + "***"
    return f"{masked}@{domain}"


def generate_code() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def hash_code(code: str) -> str:
    secret = (settings.jwt_secret or "yasny-dom-code").encode("utf-8")
    return hmac.new(secret, code.strip().encode("utf-8"), hashlib.sha256).hexdigest()


def verify_code_hash(code: str, expected_hash: str) -> bool:
    return hmac.compare_digest(hash_code(code), expected_hash)


def _sender_address() -> str:
    if settings.smtp_user and "@" in settings.smtp_user:
        return formataddr(("Ясный Дом", settings.smtp_user))
    return settings.smtp_from


def _is_yandex_smtp() -> bool:
    return "yandex" in settings.smtp_host.lower()


def _send_sync(to_email: str, subject: str, text_body: str, html_body: str) -> None:
    if not settings.smtp_host:
        raise RuntimeError(
            "Почтовый сервер не настроен (укажите SMTP_HOST в настройках сервера)."
        )

    sender = _sender_address()
    domain = (
        settings.smtp_user.split("@", 1)[1]
        if settings.smtp_user and "@" in settings.smtp_user
        else "yasnydom.local"
    )

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = sender
    msg["To"] = to_email
    msg["Date"] = formatdate(localtime=True)
    msg["Message-ID"] = make_msgid(domain=domain)
    if settings.smtp_user and "@" in settings.smtp_user:
        msg["Reply-To"] = settings.smtp_user

    msg.set_content(text_body, subtype="plain", charset="utf-8")
    # Personal Yandex SMTP accounts frequently flag automated HTML emails with 554 5.7.1 SPAM;
    # sending clean RFC-compliant plain text avoids false-positive spam rejections.
    if not _is_yandex_smtp() and html_body:
        msg.add_alternative(html_body, subtype="html", charset="utf-8")

    envelope_from = settings.smtp_user if (settings.smtp_user and "@" in settings.smtp_user) else None

    if settings.smtp_use_ssl:
        with smtplib.SMTP_SSL(settings.smtp_host, settings.smtp_port, timeout=15) as server:
            if settings.smtp_user:
                server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(msg, from_addr=envelope_from, to_addrs=[to_email])
    else:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
            server.ehlo()
            if settings.smtp_use_tls:
                server.starttls()
                server.ehlo()
            if settings.smtp_user:
                server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(msg, from_addr=envelope_from, to_addrs=[to_email])


async def send_email(to_email: str, subject: str, text_body: str, html_body: str) -> None:
    await asyncio.to_thread(_send_sync, to_email, subject, text_body, html_body)


def _render_code_email(title: str, intro: str, code: str, ttl_minutes: int) -> tuple[str, str]:
    text = (
        f"Здравствуйте!\n\n"
        f"{intro}\n\n"
        f"Код подтверждения: {code}\n\n"
        f"Код действует {ttl_minutes} минут.\n"
        f"Если вы не запрашивали это письмо, просто проигнорируйте его.\n\n"
        f"С уважением,\n"
        f"Ясный Дом"
    )
    html = f"""<!doctype html>
<html lang="ru">
  <body style="margin:0;padding:24px;background:#f4f7fa;font-family:Arial,Helvetica,sans-serif;color:#16202c;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #dce4ed;border-radius:10px;">
      <tr>
        <td style="padding:28px;">
          <div style="font-size:13px;font-weight:700;color:#0b6b5f;margin-bottom:8px;">Ясный Дом</div>
          <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#16202c;">{title}</h1>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.55;color:#475569;">{intro}</p>
          <div style="background:#eef8f6;border:1px solid #b7e1da;border-radius:8px;padding:16px;text-align:center;margin-bottom:20px;">
            <div style="font-size:28px;font-weight:700;letter-spacing:0.22em;color:#0b6b5f;font-family:monospace;">{code}</div>
          </div>
          <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">
            Код действителен {ttl_minutes} минут. Если вы не запрашивали это действие, просто проигнорируйте письмо.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>"""
    return text, html


async def send_verification_email(to_email: str, code: str, ttl_minutes: int = 15) -> None:
    text, html = _render_code_email(
        title="Подтверждение электронной почты",
        intro="Введите этот код в личном кабинете сервиса Ясный Дом, чтобы привязать почту к вашему аккаунту.",
        code=code,
        ttl_minutes=ttl_minutes,
    )
    await send_email(to_email, "Код подтверждения почты — Ясный Дом", text, html)


async def send_password_reset_email(to_email: str, code: str, ttl_minutes: int = 15) -> None:
    text, html = _render_code_email(
        title="Восстановление пароля",
        intro="Вы запросили сброс пароля в сервисе Ясный Дом. Введите этот код на странице восстановления.",
        code=code,
        ttl_minutes=ttl_minutes,
    )
    await send_email(to_email, "Восстановление пароля — Ясный Дом", text, html)
