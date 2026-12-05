"""CRUD básico de lançamentos e funcionários TEST_: criar, editar, excluir —
dados reais não são tocados."""

import uuid


def test_crud_lancamento(auth_client):
    r = auth_client.post(
        "/lancamentos",
        json={
            "data": "2026-01-18",
            "categoria": "outros",
            "descricao": f"TEST_crud_{uuid.uuid4().hex[:8]}",
            "valor": 10.5,
        },
    )
    assert r.status_code == 201, r.text
    lanc_id = r.json()["id"]

    r = auth_client.put(f"/lancamentos/{lanc_id}", json={"valor": 20.5})
    assert r.status_code == 200
    assert r.json()["valor"] == 20.5

    r = auth_client.delete(f"/lancamentos/{lanc_id}")
    assert r.status_code == 204

    r = auth_client.get(f"/lancamentos?categoria=outros")
    assert all(l["id"] != lanc_id for l in r.json())


def test_crud_funcionario(auth_client):
    nome = f"TEST_crud_{uuid.uuid4().hex[:8]}"
    r = auth_client.post("/funcionarios", json={"nome": nome})
    assert r.status_code == 201, r.text
    func_id = r.json()["id"]

    r = auth_client.post("/funcionarios", json={"nome": nome})
    assert r.status_code == 409

    r = auth_client.delete(f"/funcionarios/{func_id}")
    assert r.status_code == 204

    r = auth_client.get("/funcionarios")
    assert all(f["id"] != func_id for f in r.json())
