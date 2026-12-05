"""Modelos Pydantic do domínio da obra — espelhados à mão em frontend/src/lib/types.ts."""

import re
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator

CATEGORIAS = ("material", "funcionarios", "almoco", "mao_de_obra", "frete", "outros")
DATA_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _valida_data(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    if not DATA_RE.fullmatch(v):
        raise ValueError("data deve estar no formato AAAA-MM-DD")
    return v


def _valida_categoria(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    if v not in CATEGORIAS:
        raise ValueError(f"categoria deve ser uma de: {', '.join(CATEGORIAS)}")
    return v


def _valida_descricao(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    v = v.strip()
    if not v:
        raise ValueError("descrição é obrigatória")
    return v


def _valida_valor(v: Optional[float]) -> Optional[float]:
    if v is None:
        return None
    if v <= 0:
        raise ValueError("valor deve ser maior que zero")
    return round(v, 2)


def _valida_funcionario(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    return v.strip() or None


def _valida_foto(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    v = v.strip()
    if len(v) > 500:
        raise ValueError("url da foto muito longa")
    return v or None


class LancamentoBase(BaseModel):
    data: str
    categoria: str
    descricao: str
    valor: float
    funcionario: Optional[str] = None
    foto_url: Optional[str] = None

    _data = field_validator("data")(classmethod(lambda cls, v: _valida_data(v)))
    _categoria = field_validator("categoria")(classmethod(lambda cls, v: _valida_categoria(v)))
    _descricao = field_validator("descricao")(classmethod(lambda cls, v: _valida_descricao(v)))
    _valor = field_validator("valor")(classmethod(lambda cls, v: _valida_valor(v)))
    _funcionario = field_validator("funcionario")(classmethod(lambda cls, v: _valida_funcionario(v)))
    _foto = field_validator("foto_url")(classmethod(lambda cls, v: _valida_foto(v)))


class LancamentoCreate(LancamentoBase):
    pass


class LancamentoUpdate(BaseModel):
    data: Optional[str] = None
    categoria: Optional[str] = None
    descricao: Optional[str] = None
    valor: Optional[float] = None
    funcionario: Optional[str] = None
    foto_url: Optional[str] = None

    _data = field_validator("data")(classmethod(lambda cls, v: _valida_data(v)))
    _categoria = field_validator("categoria")(classmethod(lambda cls, v: _valida_categoria(v)))
    _descricao = field_validator("descricao")(classmethod(lambda cls, v: _valida_descricao(v)))
    _valor = field_validator("valor")(classmethod(lambda cls, v: _valida_valor(v)))
    _funcionario = field_validator("funcionario")(classmethod(lambda cls, v: _valida_funcionario(v)))
    _foto = field_validator("foto_url")(classmethod(lambda cls, v: _valida_foto(v)))


class Lancamento(LancamentoBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    criado_em: datetime = Field(default_factory=utcnow)


class FuncionarioBase(BaseModel):
    nome: str

    @field_validator("nome")
    @classmethod
    def valida_nome(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("nome é obrigatório")
        return v


class FuncionarioCreate(FuncionarioBase):
    pass


class Funcionario(FuncionarioBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    criado_em: datetime = Field(default_factory=utcnow)


class CategoriaTotal(BaseModel):
    categoria: str
    total: float


class FuncionarioTotal(BaseModel):
    funcionario: str
    total: float
    pagamentos: int


class MesTotal(BaseModel):
    mes: str  # AAAA-MM
    total: float


class Resumo(BaseModel):
    total_geral: float
    contagem: int
    por_categoria: List[CategoriaTotal]
    por_funcionario: List[FuncionarioTotal]
    por_mes: List[MesTotal]
