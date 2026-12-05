"""CRUD de lançamentos e funcionários + resumo do dashboard.

Todas as rotas exigem sessão válida — o dependency require_user é aplicado no router inteiro.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pymongo import ASCENDING, DESCENDING, ReturnDocument

from routers.auth import require_user
from lib.db import db
from models.obra import (
    Funcionario,
    FuncionarioCreate,
    FuncionarioTotal,
    Lancamento,
    LancamentoCreate,
    LancamentoUpdate,
    MesTotal,
    Resumo,
    CategoriaTotal,
)

router = APIRouter(dependencies=[Depends(require_user)])


@router.get("/lancamentos", response_model=List[Lancamento])
async def list_lancamentos(
    categoria: Optional[str] = Query(None),
    funcionario: Optional[str] = Query(None),
    mes: Optional[str] = Query(None, description="Filtro por mês, formato AAAA-MM"),
    limit: int = Query(500, ge=1, le=2000),
):
    q: dict = {}
    if categoria:
        q["categoria"] = categoria
    if funcionario:
        q["funcionario"] = funcionario
    if mes:
        q["data"] = {"$regex": f"^{mes}"}
    docs = (
        await db.lancamentos.find(q)
        .sort([("data", DESCENDING), ("criado_em", DESCENDING)])
        .to_list(limit)
    )
    return [Lancamento(**doc) for doc in docs]


@router.post("/lancamentos", response_model=Lancamento, status_code=201)
async def create_lancamento(input: LancamentoCreate):
    lancamento = Lancamento(**input.model_dump())
    await db.lancamentos.insert_one(lancamento.model_dump())
    return lancamento


@router.put("/lancamentos/{id}", response_model=Lancamento)
async def update_lancamento(id: str, input: LancamentoUpdate):
    changes = input.model_dump(exclude_unset=True)
    if not changes:
        raise HTTPException(status_code=400, detail="Nada para atualizar")
    updated = await db.lancamentos.find_one_and_update(
        {"id": id},
        {"$set": changes},
        return_document=ReturnDocument.AFTER,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Lançamento não encontrado")
    return Lancamento(**updated)


@router.delete("/lancamentos/{id}", status_code=204)
async def delete_lancamento(id: str):
    if (await db.lancamentos.delete_one({"id": id})).deleted_count == 0:
        raise HTTPException(status_code=404, detail="Lançamento não encontrado")


@router.get("/funcionarios", response_model=List[Funcionario])
async def list_funcionarios():
    docs = await db.funcionarios.find().sort([("nome", ASCENDING)]).to_list(500)
    return [Funcionario(**doc) for doc in docs]


@router.post("/funcionarios", response_model=Funcionario, status_code=201)
async def create_funcionario(input: FuncionarioCreate):
    if await db.funcionarios.find_one({"nome": input.nome}):
        raise HTTPException(status_code=409, detail="Funcionário já cadastrado")
    funcionario = Funcionario(**input.model_dump())
    await db.funcionarios.insert_one(funcionario.model_dump())
    return funcionario


@router.put("/funcionarios/{id}", response_model=Funcionario)
async def update_funcionario(id: str, input: FuncionarioCreate):
    """Renomeia o funcionário e propaga o nome novo para os lançamentos dele (tudo sincronizado)."""
    atual = await db.funcionarios.find_one({"id": id})
    if not atual:
        raise HTTPException(status_code=404, detail="Funcionário não encontrado")
    novo_nome = input.nome.strip()
    if novo_nome != atual["nome"]:
        # bloqueia nomes já usados no cadastro OU no histórico de pagamentos — senão o renome
        # mistura o histórico de duas pessoas e não dá para desfazer
        if await db.funcionarios.find_one({"nome": novo_nome}) or await db.lancamentos.find_one(
            {"funcionario": novo_nome}
        ):
            raise HTTPException(status_code=409, detail="Já existe um funcionário com esse nome")
        await db.funcionarios.update_one({"id": id}, {"$set": {"nome": novo_nome}})
        # o histórico de pagamentos segue o nome novo — totais nunca se dividem
        await db.lancamentos.update_many({"funcionario": atual["nome"]}, {"$set": {"funcionario": novo_nome}})
    atualizado = await db.funcionarios.find_one({"id": id})
    return Funcionario(**atualizado)


@router.delete("/funcionarios/{id}", status_code=204)
async def delete_funcionario(id: str):
    if (await db.funcionarios.delete_one({"id": id})).deleted_count == 0:
        raise HTTPException(status_code=404, detail="Funcionário não encontrado")


@router.get("/resumo", response_model=Resumo)
async def get_resumo():
    totais_categoria = await db.lancamentos.aggregate(
        [{"$group": {"_id": "$categoria", "total": {"$sum": "$valor"}}}]
    ).to_list(20)
    totais_funcionario = await db.lancamentos.aggregate(
        [
            {"$match": {"funcionario": {"$nin": [None, ""]}}},
            {
                "$group": {
                    "_id": "$funcionario",
                    "total": {"$sum": "$valor"},
                    "pagamentos": {"$sum": 1},
                }
            },
            {"$sort": {"total": DESCENDING}},
        ]
    ).to_list(100)
    totais_mes = await db.lancamentos.aggregate(
        [
            {"$group": {"_id": {"$substrCP": ["$data", 0, 7]}, "total": {"$sum": "$valor"}}},
            {"$sort": {"_id": ASCENDING}},
        ]
    ).to_list(50)
    geral = await db.lancamentos.aggregate(
        [{"$group": {"_id": None, "total": {"$sum": "$valor"}, "contagem": {"$sum": 1}}}]
    ).to_list(1)

    g = geral[0] if geral else {"total": 0, "contagem": 0}
    return Resumo(
        total_geral=g["total"],
        contagem=g["contagem"],
        por_categoria=[
            CategoriaTotal(categoria=d["_id"] or "outros", total=d["total"]) for d in totais_categoria
        ],
        por_funcionario=[
            FuncionarioTotal(funcionario=d["_id"], total=d["total"], pagamentos=d["pagamentos"])
            for d in totais_funcionario
        ],
        por_mes=[MesTotal(mes=d["_id"], total=d["total"]) for d in totais_mes],
    )
