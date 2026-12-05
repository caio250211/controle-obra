"""Editar funcionário (lápis no card): renomear propaga para os lançamentos dele
(cadastro + histórico sincronizados) e nome duplicado -> 409. Usa SOMENTE
funcionários/lançamentos TEST_ criados por este teste."""

import uuid

from .conftest import api_url


def _nome(suffix: str) -> str:
    return f"TEST_{suffix}_{uuid.uuid4().hex[:8]}"


def test_renomear_funcionario_sincroniza_lancamentos(auth_client):
    nome_a = _nome("FuncA")
    nome_b = _nome("FuncB")

    r = auth_client.post("/funcionarios", json={"nome": nome_a})
    assert r.status_code == 201, r.text
    func_id = r.json()["id"]

    r = auth_client.post(
        "/lancamentos",
        json={
            "data": "2026-01-15",
            "categoria": "funcionarios",
            "descricao": f"{nome_a} diaria tscheck",
            "valor": 123.45,
            "funcionario": nome_a,
        },
    )
    assert r.status_code == 201, r.text
    lanc_id = r.json()["id"]

    try:
        # renomeia -> deve propagar para o lançamento já criado
        r = auth_client.put(f"/funcionarios/{func_id}", json={"nome": nome_b})
        assert r.status_code == 200, r.text
        assert r.json()["nome"] == nome_b

        r = auth_client.get(f"/lancamentos?funcionario={nome_b}")
        assert r.status_code == 200
        ids = [l["id"] for l in r.json()]
        assert lanc_id in ids, "lançamento não foi sincronizado com o nome novo"

        r = auth_client.get(f"/lancamentos?funcionario={nome_a}")
        assert all(l["id"] != lanc_id for l in r.json()), "nome antigo ainda aparece no histórico"
    finally:
        auth_client.delete(f"/lancamentos/{lanc_id}")
        auth_client.delete(f"/funcionarios/{func_id}")


def test_renomear_para_nome_existente_409(auth_client):
    nome_a = _nome("Existe")
    nome_b = _nome("Ocupado")

    r = auth_client.post("/funcionarios", json={"nome": nome_a})
    func_a_id = r.json()["id"]
    r = auth_client.post("/funcionarios", json={"nome": nome_b})
    func_b_id = r.json()["id"]

    try:
        r = auth_client.put(f"/funcionarios/{func_a_id}", json={"nome": nome_b})
        assert r.status_code == 409, r.text
        assert "já existe" in r.json()["detail"].lower()
    finally:
        auth_client.delete(f"/funcionarios/{func_a_id}")
        auth_client.delete(f"/funcionarios/{func_b_id}")
