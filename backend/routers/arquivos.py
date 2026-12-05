"""Upload e servição de fotos de notas/recibos dos lançamentos.

POST /api/upload (protegido): recebe multipart campo "foto", salva em UPLOAD_DIR e
devolve {url}. GET /api/arquivos/{nome} é público mas o nome é uuid hex não-adivinhável.
"""

import os
import re
import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from fastapi.responses import FileResponse

from routers.auth import require_user

router = APIRouter()

UPLOAD_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "uploads")
)
os.makedirs(UPLOAD_DIR, exist_ok=True)

EXT_OK = {".jpg", ".jpeg", ".png", ".webp", ".heic"}
MAX_BYTES = 6 * 1024 * 1024  # 6 MB
NOME_RE = re.compile(r"[a-f0-9]{32}\.(jpg|jpeg|png|webp|heic)")


@router.post("/upload", status_code=201)
async def upload(foto: UploadFile, _: dict = Depends(require_user)):
    ext = os.path.splitext(foto.filename or "")[1].lower()
    if ext not in EXT_OK:
        raise HTTPException(status_code=400, detail="Formato não suportado (use JPG, PNG ou WEBP)")
    data = await foto.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=400, detail="Foto muito grande (máximo 6 MB)")
    nome = f"{uuid.uuid4().hex}{ext}"
    with open(os.path.join(UPLOAD_DIR, nome), "wb") as f:
        f.write(data)
    return {"url": f"/api/arquivos/{nome}"}


@router.get("/arquivos/{nome}")
async def arquivo(nome: str):
    if not NOME_RE.fullmatch(nome):
        raise HTTPException(status_code=404, detail="Arquivo não encontrado")
    caminho = os.path.join(UPLOAD_DIR, nome)
    if not os.path.isfile(caminho):
        raise HTTPException(status_code=404, detail="Arquivo não encontrado")
    return FileResponse(caminho)
