"""Foto da nota de pagamento: upload multipart devolve {url}, a URL pública serve
a imagem, associar ao lançamento mantém foto_url após edição; upload de arquivo
não-imagem -> 400."""

import io
import uuid

from .conftest import api_url


def test_upload_foto_e_associa_ao_lancamento(auth_client):
    with open("/app/tests/test-results/nota.png", "rb") as f:
        img_bytes = f.read()

    r = auth_client.post(
        "/upload", files={"foto": ("nota.png", img_bytes, "image/png")}
    )
    assert r.status_code == 201, r.text
    url = r.json()["url"]
    assert url.startswith("/api/arquivos/")

    # URL pública devolve a imagem (sem Bearer)
    import httpx

    r_pub = httpx.get(api_url(url.replace("/api", "", 1)), timeout=30)
    assert r_pub.status_code == 200, r_pub.text

    lanc_id = None
    try:
        r = auth_client.post(
            "/lancamentos",
            json={
                "data": "2026-01-17",
                "categoria": "material",
                "descricao": f"TEST_foto_{uuid.uuid4().hex[:8]}",
                "valor": 55.0,
                "foto_url": url,
            },
        )
        assert r.status_code == 201, r.text
        lanc_id = r.json()["id"]
        assert r.json()["foto_url"] == url

        # editar outro campo mantém a foto
        r = auth_client.put(f"/lancamentos/{lanc_id}", json={"valor": 56.0})
        assert r.status_code == 200
        assert r.json()["foto_url"] == url
    finally:
        if lanc_id:
            auth_client.delete(f"/lancamentos/{lanc_id}")


def test_upload_arquivo_nao_imagem_400(auth_client):
    r = auth_client.post(
        "/upload", files={"foto": ("nota.txt", io.BytesIO(b"nao e imagem"), "text/plain")}
    )
    assert r.status_code == 400, r.text
