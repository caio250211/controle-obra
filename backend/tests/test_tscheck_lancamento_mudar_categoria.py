"""Mudar a categoria de um lançamento TEST_ de Material para Almoço: KPI Material
cai e KPI Almoço sobe pelo mesmo valor; filtro por categoria mostra o item na
categoria nova."""

import uuid

from .conftest import api_url


def _totais_por_categoria(resumo_json):
    return {c["categoria"]: c["total"] for c in resumo_json["por_categoria"]}


def test_mudar_categoria_lancamento_atualiza_kpis(auth_client):
    valor = 77.70
    r = auth_client.post(
        "/lancamentos",
        json={
            "data": "2026-01-16",
            "categoria": "material",
            "descricao": f"TEST_categoria_{uuid.uuid4().hex[:8]}",
            "valor": valor,
        },
    )
    assert r.status_code == 201, r.text
    lanc = r.json()
    lanc_id = lanc["id"]

    try:
        antes = _totais_por_categoria(auth_client.get("/resumo").json())

        r = auth_client.put(f"/lancamentos/{lanc_id}", json={"categoria": "almoco"})
        assert r.status_code == 200, r.text
        assert r.json()["categoria"] == "almoco"

        depois = _totais_por_categoria(auth_client.get("/resumo").json())

        assert round(antes.get("material", 0) - depois.get("material", 0), 2) == round(valor, 2)
        assert round(depois.get("almoco", 0) - antes.get("almoco", 0), 2) == round(valor, 2)

        r = auth_client.get("/lancamentos?categoria=almoco")
        assert any(l["id"] == lanc_id for l in r.json())
        r = auth_client.get("/lancamentos?categoria=material")
        assert all(l["id"] != lanc_id for l in r.json())
    finally:
        auth_client.delete(f"/lancamentos/{lanc_id}")
