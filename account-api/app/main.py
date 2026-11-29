"""HaRemoteLab account, session and trial API.

This service stores account/licensing metadata only; it never receives Home
Assistant entities, states, access tokens or service credentials.
"""
import hashlib
import ipaddress
import os
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode

import jwt
import psycopg
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, EmailStr, Field
from psycopg.rows import dict_row
from psycopg.conninfo import make_conninfo

from app.email import EmailDeliveryError, send_account_email

app = FastAPI(title="HaRemoteLab Account API", version="0.2.0",
              docs_url=None, redoc_url=None, openapi_url=None)
bearer = HTTPBearer(auto_error=False)
hasher = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=2)
DUMMY_HASH = hasher.hash(secrets.token_urlsafe(32))
ACCESS_MINUTES = 15
REFRESH_DAYS = 30
TRIAL_HOURS = 48
ISSUER = "https://api.haremotelab.it"
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def utcnow():
    return datetime.now(timezone.utc)


def db():
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL is not configured")
    return psycopg.connect(make_conninfo(url), connect_timeout=3, row_factory=dict_row)


def token_secret():
    value = os.environ.get("ACCOUNT_TOKEN_SECRET", "")
    if len(value) < 64:
        raise RuntimeError("ACCOUNT_TOKEN_SECRET must contain at least 64 characters")
    return value


def digest(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def init_db():
    statements = [
        """CREATE TABLE IF NOT EXISTS accounts (
            id UUID PRIMARY KEY, email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL, email_verified_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now())""",
        """CREATE TABLE IF NOT EXISTS email_verifications (
            id UUID PRIMARY KEY, account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
            token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL,
            used_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now())""",
        """CREATE TABLE IF NOT EXISTS account_sessions (
            id UUID PRIMARY KEY, family_id UUID NOT NULL, account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
            refresh_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL,
            revoked_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now())""",
        """CREATE TABLE IF NOT EXISTS account_trials (
            account_id UUID PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
            started_at TIMESTAMPTZ NOT NULL, expires_at TIMESTAMPTZ NOT NULL)""",
        """CREATE TABLE IF NOT EXISTS api_rate_limits (
            bucket TEXT NOT NULL, window_start TIMESTAMPTZ NOT NULL, hits INTEGER NOT NULL,
            PRIMARY KEY(bucket, window_start))"""
    ]
    with db() as conn:
        for statement in statements:
            conn.execute(statement)


@app.on_event("startup")
def startup():
    init_db()


def rate_limit(request: Request, action: str, limit: int = 8, subject: str | None = None):
    # Nginx must overwrite X-Real-IP with $remote_addr. Never trust client-supplied X-Forwarded-For.
    raw_ip = request.headers.get("x-real-ip", "").strip()
    try:
        ip = str(ipaddress.ip_address(raw_ip))
    except ValueError:
        ip = request.client.host if request.client else "unknown"
    # Optional subject is already hashed (e.g. email digest) before it is included.
    identity = subject or ip
    bucket = digest(action + ":" + identity)
    now = utcnow()
    window = now.replace(minute=(now.minute // 10) * 10, second=0, microsecond=0)
    with db() as conn:
        row = conn.execute(
            """INSERT INTO api_rate_limits(bucket, window_start, hits) VALUES (%s,%s,1)
               ON CONFLICT(bucket, window_start) DO UPDATE SET hits=api_rate_limits.hits+1
               RETURNING hits""", (bucket, window)).fetchone()
        conn.execute("DELETE FROM api_rate_limits WHERE window_start < %s", (now - timedelta(hours=2),))
    if row["hits"] > limit:
        raise HTTPException(429, "Troppe richieste. Riprova più tardi.")


def make_access(account_id: str, session_id: str) -> tuple[str, int]:
    now = utcnow()
    payload = {"sub": str(account_id), "sid": str(session_id),
               "iss": ISSUER, "iat": now, "exp": now + timedelta(minutes=ACCESS_MINUTES)}
    return jwt.encode(payload, token_secret(), algorithm="HS256"), ACCESS_MINUTES * 60


def create_session(conn, account_id, family_id=None):
    session_id = uuid.uuid4()
    family_id = family_id or uuid.uuid4()
    refresh = secrets.token_urlsafe(48)
    conn.execute(
        """INSERT INTO account_sessions(id,family_id,account_id,refresh_hash,expires_at)
           VALUES (%s,%s,%s,%s,%s)""",
        (session_id, family_id, account_id, digest(refresh), utcnow() + timedelta(days=REFRESH_DAYS)))
    access, expires = make_access(account_id, session_id)
    return {"access_token": access, "refresh_token": refresh,
            "token_type": "Bearer", "expires_in": expires}


def current_account(credentials: HTTPAuthorizationCredentials = Depends(bearer)):
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(401, "Autenticazione richiesta")
    try:
        payload = jwt.decode(credentials.credentials, token_secret(),
                             algorithms=["HS256"], issuer=ISSUER,
                             options={"require": ["sub", "sid", "exp", "iss"]})
        account_id, session_id = uuid.UUID(payload["sub"]), uuid.UUID(payload["sid"])
    except Exception:
        raise HTTPException(401, "Sessione non valida o scaduta") from None
    with db() as conn:
        row = conn.execute(
            """SELECT a.id,a.email,a.email_verified_at,s.id AS session_id
               FROM accounts a JOIN account_sessions s ON s.account_id=a.id
               WHERE a.id=%s AND s.id=%s AND s.revoked_at IS NULL AND s.expires_at>now()""",
            (account_id, session_id)).fetchone()
    if not row:
        raise HTTPException(401, "Sessione non valida o scaduta")
    return row


class RegisterBody(BaseModel):
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)


class VerifyBody(BaseModel):
    verification_token: str = Field(min_length=32, max_length=256)


class ResendVerificationBody(BaseModel):
    email: EmailStr


class LoginBody(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RefreshBody(BaseModel):
    refresh_token: str = Field(min_length=32, max_length=256)


def verification_email(account_id, email):
    raw = secrets.token_urlsafe(40)
    with db() as conn:
        # Keep only the newest unused verification token for this account.
        conn.execute(
            "DELETE FROM email_verifications WHERE account_id=%s AND used_at IS NULL",
            (account_id,))
        conn.execute(
            "INSERT INTO email_verifications(id,account_id,token_hash,expires_at) VALUES (%s,%s,%s,%s)",
            (uuid.uuid4(), account_id, digest(raw), utcnow() + timedelta(hours=24)))
    base = os.environ.get("PUBLIC_WEB_BASE_URL", "https://haremotelab.it").rstrip("/")
    action_url = base + "/verify-email?" + urlencode({"token": raw})
    try:
        send_account_email({"event": "verify_email", "to": email,
                            "name": email.split("@", 1)[0], "action_url": action_url})
    except EmailDeliveryError:
        raise HTTPException(503, "Invio email temporaneamente non disponibile. Riprova più tardi.") from None


@app.get("/health/live", include_in_schema=False)
def liveness():
    return {"status": "ok"}


@app.get("/health/ready", include_in_schema=False)
def readiness():
    try:
        with db() as conn:
            conn.execute("SELECT 1")
        token_secret()
    except Exception:
        raise HTTPException(503, "Service not ready") from None
    return {"status": "ok", "database": "ok"}


@app.post("/v1/accounts", status_code=202)
def register(body: RegisterBody, request: Request):
    rate_limit(request, "register", 5)
    email = str(body.email).strip().lower()
    if not EMAIL_RE.match(email):
        raise HTTPException(422, "Indirizzo email non valido")
    try:
        password_hash = hasher.hash(body.password)
    except Exception:
        raise HTTPException(400, "Password non valida") from None
    account_id = uuid.uuid4()
    with db() as conn:
        created = conn.execute(
            """INSERT INTO accounts(id,email,password_hash) VALUES (%s,%s,%s)
               ON CONFLICT(email) DO NOTHING RETURNING id""",
            (account_id, email, password_hash)).fetchone()
    if created:
        verification_email(account_id, email)
    # Identical response for new and existing addresses; never expose account IDs.
    return {"email_verification_required": True}


@app.post("/v1/accounts/verification-email", status_code=202)
def resend_verification(body: ResendVerificationBody, request: Request):
    rate_limit(request, "resend-verification", 5)
    email = str(body.email).strip().lower()
    rate_limit(request, "resend-verification-email", 3, digest(email))
    with db() as conn:
        account = conn.execute(
            "SELECT id,email_verified_at FROM accounts WHERE email=%s", (email,)
        ).fetchone()
    if account and not account["email_verified_at"]:
        try:
            verification_email(account["id"], email)
        except HTTPException:
            # Keep the response indistinguishable for unknown, verified and undeliverable addresses.
            pass
    return {"email_verification_required": True}


@app.get("/v1/accounts/verify-email", response_class=HTMLResponse, include_in_schema=False)
def verify_email_page(token: str = ""):
    # The token is placed in a hidden field and submitted only after the user clicks.
    if not token or len(token) > 256 or not re.fullmatch(r"[A-Za-z0-9_-]+", token):
        return HTMLResponse("<h1>Link non valido</h1><p>Richiedi una nuova email di verifica.</p>", status_code=400)
    safe_token = token
    return HTMLResponse("""<!doctype html>
<html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Verifica email · HaRemoteLab</title>
<style>body{font:16px system-ui;background:#101827;color:#f5f7fb;display:grid;min-height:90vh;place-items:center;margin:0}
main{max-width:440px;padding:32px;border:1px solid #344256;border-radius:18px;background:#182438}
button{background:#70d6b2;color:#102019;border:0;border-radius:10px;padding:13px 20px;font-weight:700;cursor:pointer}
p{line-height:1.55;color:#d4deea}</style>
<main><h1>Verifica il tuo indirizzo email</h1>
<p>Conferma di voler verificare l'indirizzo associato al tuo account HaRemoteLab.</p>
<button id="verify">Verifica email</button><p id="result" role="status"></p></main>
<script>
const token = "__TOKEN__";
history.replaceState(null, "", "/v1/accounts/verify-email");
document.getElementById("verify").addEventListener("click", async () => {
 const button=document.getElementById("verify"), result=document.getElementById("result");
 button.disabled=true; result.textContent="Verifica in corso…";
 try {
  const response=await fetch("/v1/accounts/verify-email",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({verification_token:token})});
  const data=await response.json();
  if(!response.ok) throw new Error(data.detail || "Link non valido o scaduto");
  result.textContent="Email verificata. Ora puoi accedere a HaRemoteLab.";
  button.hidden=true;
 } catch(error) { result.textContent=error.message; button.disabled=false; }
});
</script></html>""".replace("__TOKEN__", safe_token), headers={
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    }))


@app.post("/v1/accounts/verify-email")
def verify_email(body: VerifyBody, request: Request):
    rate_limit(request, "verify", 12)
    with db() as conn:
        row = conn.execute(
            """SELECT v.id,v.account_id FROM email_verifications v
               WHERE v.token_hash=%s AND v.used_at IS NULL AND v.expires_at>now() FOR UPDATE""",
            (digest(body.verification_token),)).fetchone()
        if not row:
            raise HTTPException(400, "Link di verifica non valido o scaduto")
        conn.execute("UPDATE email_verifications SET used_at=now() WHERE id=%s", (row["id"],))
        conn.execute("UPDATE accounts SET email_verified_at=now() WHERE id=%s", (row["account_id"],))
    return {"email_verified": True}


@app.post("/v1/sessions")
def login(body: LoginBody, request: Request):
    rate_limit(request, "login", 10)
    email = str(body.email).strip().lower()
    with db() as conn:
        row = conn.execute("SELECT id,password_hash,email_verified_at FROM accounts WHERE email=%s",
                           (email,)).fetchone()
        stored_hash = row["password_hash"] if row else DUMMY_HASH
        try:
            valid = hasher.verify(stored_hash, body.password)
        except (VerifyMismatchError, VerificationError, Exception):
            valid = False
        if not row or not valid or not row["email_verified_at"]:
            raise HTTPException(401, "Credenziali non valide o email non verificata")
        return create_session(conn, row["id"])


@app.post("/v1/sessions/refresh")
def refresh(body: RefreshBody, request: Request):
    rate_limit(request, "refresh", 20)
    token_hash = digest(body.refresh_token)
    failure = None
    result = None
    with db() as conn:
        row = conn.execute("SELECT * FROM account_sessions WHERE refresh_hash=%s FOR UPDATE",
                           (token_hash,)).fetchone()
        if not row:
            failure = "Refresh token non valido"
        elif row["revoked_at"] is not None:
            # Commit family revocation before returning the authentication error.
            conn.execute("UPDATE account_sessions SET revoked_at=COALESCE(revoked_at,now()) WHERE family_id=%s",
                         (row["family_id"],))
            failure = "Sessione revocata: effettua nuovamente l'accesso"
        elif row["expires_at"] <= utcnow():
            conn.execute("UPDATE account_sessions SET revoked_at=now() WHERE id=%s", (row["id"],))
            failure = "Refresh token scaduto"
        else:
            conn.execute("UPDATE account_sessions SET revoked_at=now() WHERE id=%s", (row["id"],))
            result = create_session(conn, row["account_id"], row["family_id"])
    if failure:
        raise HTTPException(401, failure)
    return result


@app.delete("/v1/sessions/current")
def logout(account=Depends(current_account)):
    with db() as conn:
        conn.execute("UPDATE account_sessions SET revoked_at=now() WHERE id=%s",
                     (account["session_id"],))
    return {"logged_out": True}


def entitlement(account_id):
    with db() as conn:
        trial = conn.execute("SELECT started_at,expires_at FROM account_trials WHERE account_id=%s",
                             (account_id,)).fetchone()
    if not trial:
        return {"plan": "free", "premium": False, "trial_status": "not_started",
                "trial_expires_at": None, "license_status": "none", "features": []}
    active = trial["expires_at"] > utcnow()
    return {"plan": "premium_trial" if active else "free", "premium": active,
            "trial_status": "active" if active else "expired",
            "trial_started_at": trial["started_at"].isoformat(),
            "trial_expires_at": trial["expires_at"].isoformat(),
            "license_status": "trial" if active else "none", "features": []}


@app.post("/v1/trials")
def start_trial(account=Depends(current_account)):
    if not account["email_verified_at"]:
        raise HTTPException(403, "Verifica prima l'indirizzo email")
    with db() as conn:
        created = conn.execute(
            """INSERT INTO account_trials(account_id,started_at,expires_at)
               VALUES (%s,now(),now() + interval '48 hours')
               ON CONFLICT(account_id) DO NOTHING RETURNING account_id""",
            (account["id"],)).fetchone()
        trial = conn.execute("SELECT started_at,expires_at FROM account_trials WHERE account_id=%s",
                             (account["id"],)).fetchone()
    result = {"plan": "premium_trial" if trial["expires_at"] > utcnow() else "free",
              "trial_status": "active" if trial["expires_at"] > utcnow() else "expired",
              "started_at": trial["started_at"].isoformat(),
              "expires_at": trial["expires_at"].isoformat(),
              "premium": trial["expires_at"] > utcnow()}
    if created and result["trial_status"] == "active":
        try:
            send_account_email({"event": "trial_started", "to": account["email"],
                                "name": account["email"].split("@", 1)[0]})
        except EmailDeliveryError:
            # Trial creation remains committed; email failure does not roll back entitlement.
            pass
    return result


@app.get("/v1/me/entitlement")
def get_entitlement(account=Depends(current_account)):
    return {"account_id": str(account["id"]), **entitlement(account["id"])}
