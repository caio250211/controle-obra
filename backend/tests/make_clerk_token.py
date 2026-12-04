"""Gera token de sessão + ticket de sign-in para testes (instância de desenvolvimento do Clerk).

Uso: cd /app/backend && python tests/make_clerk_token.py
Escreve o JWT em /tmp/clerk_token.txt e o ticket em /tmp/clerk_ticket.txt (nunca imprime a secret key).
"""

import json
import os
import urllib.request

from dotenv import load_dotenv

load_dotenv("/app/backend/.env")

SK = os.environ["CLERK_SECRET_KEY"]  # sk_test_… no preview; nunca imprimir
EMAIL = "jane+clerk_test@example.com"
PASSWORD = "Test-pass-12345!"


def bapi(path: str, body: dict | None = None, method: str = "POST") -> dict:
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(
        "https://api.clerk.com/v1" + path,
        data=data,
        method=method,
        headers={
            "Authorization": "Bearer " + SK,
            "Content-Type": "application/json",
            "User-Agent": "emergent-test",
        },
    )
    return json.load(urllib.request.urlopen(req))


# Usuário de teste idempotente
try:
    user = bapi(
        "/users",
        {
            "email_address": [EMAIL],
            "password": PASSWORD,
            "skip_password_checks": True,
        },
    )
except Exception:
    found = bapi(f"/users?email_address={EMAIL}", method="GET")
    user = found["data"][0]

session = bapi("/sessions", {"user_id": user["id"]})  # somente instâncias de desenvolvimento
token = bapi(f"/sessions/{session['id']}/tokens", {"expires_in_seconds": 600})["jwt"]
ticket = bapi("/sign_in_tokens", {"user_id": user["id"], "expires_in_seconds": 600})["token"]

with open("/tmp/clerk_token.txt", "w") as f:
    f.write(token)
with open("/tmp/clerk_ticket.txt", "w") as f:
    f.write(ticket)

print(f"OK user={user['id']} token e ticket salvos em /tmp")
