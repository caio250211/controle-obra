"""Login único do app (usuário/senha fixos no .env) + JWT Bearer para as rotas protegidas.

LOGIN_USUARIO / LOGIN_SENHA / JWT_SECRET vivem em backend/.env. Sem papéis: os dados
da obra são globais para quem estiver logado.
"""

import hmac
import os
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel

router = APIRouter()


def _usuario() -> str:
    return os.environ.get("LOGIN_USUARIO", "estudio23")


def _senha() -> str:
    return os.environ.get("LOGIN_SENHA", "")


def _segredo() -> str:
    segredo = os.environ.get("JWT_SECRET", "")
    if not segredo:
        # sem segredo não há como validar sessão — falhe rápido e visível
        raise HTTPException(status_code=503, detail="Auth não configurada (JWT_SECRET ausente)")
    return segredo


class LoginIn(BaseModel):
    usuario: str
    senha: str


def _cria_token(usuario: str) -> str:
    payload = {"sub": usuario, "exp": datetime.now(timezone.utc) + timedelta(days=30)}
    return jwt.encode(payload, _segredo(), algorithm="HS256")


@router.post("/auth/login")
async def login(input: LoginIn):
    if not _senha():
        raise HTTPException(status_code=503, detail="Auth não configurada (LOGIN_SENHA ausente)")
    usuario_ok = hmac.compare_digest(input.usuario.strip().lower(), _usuario().lower())
    senha_ok = hmac.compare_digest(input.senha, _senha())
    if not (usuario_ok and senha_ok):
        raise HTTPException(status_code=401, detail="Usuário ou senha incorretos")
    return {"token": _cria_token(_usuario()), "usuario": _usuario()}


def require_user(request: Request) -> dict:
    """Dependency das rotas protegidas — valida o JWT Bearer e devolve o usuário."""
    auth = request.headers.get("authorization", "")
    token = auth[7:] if auth.lower().startswith("bearer ") else ""
    if not token:
        raise HTTPException(status_code=401, detail="Não autenticado")
    try:
        jwt.decode(token, _segredo(), algorithms=["HS256"], leeway=5)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Sessão expirada ou inválida")
    return {"user_id": _usuario()}


@router.get("/auth/me")
async def me(request: Request):
    require_user(request)
    return {"usuario": _usuario()}
