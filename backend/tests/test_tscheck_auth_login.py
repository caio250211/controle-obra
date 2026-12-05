"""Login único (estudio23/1784): sucesso devolve token, senha errada 401,
rota protegida sem Bearer também 401."""

import httpx

from .conftest import api_url


def test_login_success_returns_token():
    r = httpx.post(api_url("/auth/login"), json={"usuario": "estudio23", "senha": "1784"}, timeout=30)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["usuario"] == "estudio23"
    assert isinstance(body["token"], str) and len(body["token"]) > 10


def test_login_wrong_password_401():
    r = httpx.post(
        api_url("/auth/login"), json={"usuario": "estudio23", "senha": "senha-errada"}, timeout=30
    )
    assert r.status_code == 401, r.text
    assert "incorret" in r.json()["detail"].lower()


def test_protected_route_without_bearer_401():
    r = httpx.get(api_url("/resumo"), timeout=30)
    assert r.status_code == 401, r.text
