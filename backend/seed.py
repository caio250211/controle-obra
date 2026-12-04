"""Seed idempotente: funcionários + todos os lançamentos reais da lista enviada pelo dono.

Executar: cd /app/backend && python seed.py

Obs.: os itens do bloco sem data explícita (areia R$600, lanche, impressão, almoço,
disco de corte, bandeja, comidas) ficaram datados em 06/11/2026, o dia mais próximo
citado na lista — todos editáveis no app.
"""

import asyncio
import uuid
from datetime import datetime, timezone

from lib.db import db, ensure_indexes
from models.obra import Lancamento

FUNCIONARIOS = [
    "André Galvão",
    "Fernando",
    "Ivanildo Sena",
    "Júnior",
    "Landro",
    "Marcelo",
    "Ziva",
]

# (data, categoria, descricao, valor, funcionario)
LANCAMENTOS = [
    # --- DIA 31/10 — compra grande de material (total R$ 3.000 inclui frete) ---
    ("2026-10-31", "material", "150 sacos de areia, 15 sacos de ajigoma, 10 sacos de cimento, 1.300 tijolos, 2 baldes + frete do material", 3000.00, None),
    ("2026-10-31", "almoco", "Almoço dos funcionários", 60.00, None),
    ("2026-10-31", "frete", "Gorjeta do frete", 40.00, None),
    ("2026-10-31", "material", "Material conexões", 96.00, None),
    ("2026-10-31", "material", "Luvas de borracha", 501.00, None),
    ("2026-10-31", "material", "Material (sem descrição na lista)", 311.90, None),
    ("2026-10-31", "almoco", "Almoço dos funcionários", 30.00, None),
    ("2026-10-31", "material", "Canos", 626.00, None),
    # --- Pagamento da semana: dia 06/10 ---
    ("2026-10-06", "funcionarios", "3 diárias + almoço", 705.00, "Ziva"),
    ("2026-10-06", "funcionarios", "4 diárias", 880.00, "Fernando"),
    ("2026-10-06", "funcionarios", "1 diária", 220.00, "Júnior"),
    ("2026-10-06", "funcionarios", "4 diárias", 1500.00, "Marcelo"),
    # --- Pagamento da semana: dia 06/11 ---
    ("2026-11-06", "funcionarios", "Pagamento semanal", 2500.00, "André Galvão"),
    ("2026-11-06", "funcionarios", "Pagamento semanal", 2500.00, "Ivanildo Sena"),
    # --- Bloco sem data explícita na lista → 06/11/2026 ---
    ("2026-11-06", "material", "Material areia", 600.00, None),
    ("2026-11-06", "almoco", "Lanche dos funcionários", 45.00, None),
    ("2026-11-06", "outros", "Impressão", 45.00, None),
    ("2026-11-06", "almoco", "Almoço", 70.00, None),
    ("2026-11-06", "material", "Disco de corte", 28.00, None),
    ("2026-11-06", "material", "Bandeja", 29.00, None),
    ("2026-11-06", "almoco", "Comidas dos funcionários", 75.00, None),
    # --- DIA 12/11 ---
    ("2026-11-12", "mao_de_obra", "Júnior Gasista — sinal do serviço de R$ 6.500", 2000.00, "Júnior (Gasista)"),
    ("2026-11-12", "material", "1 kg de prego", 42.21, None),
    ("2026-11-12", "funcionarios", "5 diárias", 1100.00, "Fernando"),
    ("2026-11-12", "funcionarios", "2 diárias", 700.00, "Marcelo"),
    ("2026-11-12", "funcionarios", "4 diárias", 1400.00, "Landro"),
    ("2026-11-12", "funcionarios", "4 diárias", 1000.00, "Ziva"),
    ("2026-11-12", "almoco", "Almoço da semana (Ziva)", 80.00, "Ziva"),
    # --- dia 14/11 ---
    ("2026-11-14", "material", "Material", 1400.00, None),
    ("2026-11-14", "material", "Régua 2 1/2", 60.00, None),
    ("2026-11-14", "almoco", "Sucos Copanema", 38.90, None),
    ("2026-11-14", "material", "2 baldes de ferro", 115.00, None),
    ("2026-11-14", "frete", "Gorjeta — Seu Francisco (porteiro)", 100.00, None),
    # --- DIA 20/11 ---
    ("2026-11-20", "funcionarios", "Pagamento semanal", 880.00, "Fernando"),
    ("2026-11-20", "funcionarios", "Pagamento semanal", 900.00, "Ziva"),
    ("2026-11-20", "funcionarios", "Pagamento semanal", 930.00, "Júnior"),
    ("2026-11-20", "mao_de_obra", "Júnior (gás) — serviço", 1500.00, "Júnior (Gasista)"),
    ("2026-11-20", "funcionarios", "Pagamento semanal", 2500.00, "André Galvão"),
    ("2026-11-20", "funcionarios", "Pagamento semanal", 2500.00, "Ivanildo Sena"),
    ("2026-11-20", "material", "Material", 225.00, None),
    ("2026-11-20", "almoco", "Sucos Copanema", 37.00, None),
    ("2026-11-20", "almoco", "Almoço dos funcionários", 277.00, None),
    ("2026-11-20", "material", "Material (André)", 165.00, "André Galvão"),
    # --- dia 23/11 ---
    ("2026-11-23", "frete", "Caçamba (entulho)", 490.00, None),
    # --- DIA 27/11 ---
    ("2026-11-27", "funcionarios", "Pagamento semanal", 660.00, "Fernando"),
    ("2026-11-27", "funcionarios", "Pagamento semanal", 700.00, "Marcelo"),
    ("2026-11-27", "funcionarios", "5 diárias (R$ 250 cada)", 1250.00, "Ziva"),
    ("2026-11-27", "almoco", "Almoço da semana (Ziva)", 100.00, "Ziva"),
    ("2026-11-27", "funcionarios", "Pagamento semanal", 440.00, "Júnior"),
    ("2026-11-27", "funcionarios", "Pagamento semanal", 2500.00, "André Galvão"),
    ("2026-11-27", "funcionarios", "Pagamento semanal", 2500.00, "Ivanildo Sena"),
    ("2026-11-27", "material", "Material", 1283.94, None),
    # --- dia 30/11 ---
    ("2026-11-30", "material", "Material conexões", 180.00, None),
    # --- dia 01/12 ---
    ("2026-12-01", "funcionarios", "Diária (pedreiro que não continuou na obra)", 250.00, "Pedreiro"),
    # --- dia 02/12 ---
    ("2026-12-02", "material", "Material DRIWALL", 1313.35, None),
    ("2026-12-02", "almoco", "Comida dos funcionários", 440.55, None),
]


async def seed() -> None:
    if await db.lancamentos.count_documents({}) > 0:
        print("seed: já existem lançamentos — nada a fazer")
        return

    await ensure_indexes()

    for nome in FUNCIONARIOS:
        await db.funcionarios.update_one(
            {"nome": nome},
            {
                "$setOnInsert": {
                    "id": str(uuid.uuid4()),
                    "nome": nome,
                    "criado_em": datetime.now(timezone.utc),
                }
            },
            upsert=True,
        )

    docs = [
        Lancamento(data=data, categoria=categoria, descricao=descricao, valor=valor, funcionario=funcionario).model_dump()
        for data, categoria, descricao, valor, funcionario in LANCAMENTOS
    ]
    await db.lancamentos.insert_many(docs)
    print(f"seed: {len(docs)} lançamentos e {len(FUNCIONARIOS)} funcionários inseridos")


if __name__ == "__main__":
    asyncio.run(seed())
