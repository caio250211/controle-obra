// Espelho manual dos modelos Pydantic em backend/models/obra.py — manter em sincronia no mesmo edit.

export type CategoriaKey =
  | "material"
  | "funcionarios"
  | "almoco"
  | "mao_de_obra"
  | "frete"
  | "outros";

export interface Lancamento {
  id: string;
  data: string; // AAAA-MM-DD
  categoria: CategoriaKey;
  descricao: string;
  valor: number;
  funcionario: string | null;
  foto_url: string | null;
  criado_em: string;
}

export interface LancamentoInput {
  data: string;
  categoria: CategoriaKey;
  descricao: string;
  valor: number;
  funcionario?: string | null;
  foto_url?: string | null;
}

export interface Funcionario {
  id: string;
  nome: string;
  criado_em: string;
}

export interface CategoriaTotal {
  categoria: CategoriaKey;
  total: number;
}

export interface FuncionarioTotal {
  funcionario: string;
  total: number;
  pagamentos: number;
}

export interface MesTotal {
  mes: string; // AAAA-MM
  total: number;
}

export interface Resumo {
  total_geral: number;
  contagem: number;
  por_categoria: CategoriaTotal[];
  por_funcionario: FuncionarioTotal[];
  por_mes: MesTotal[];
}

export const CATEGORIAS: Record<
  CategoriaKey,
  { label: string; curto: string; cor: string }
> = {
  material: { label: "Gasto com Material", curto: "Material", cor: "#3B82F6" },
  funcionarios: { label: "Diárias & Funcionários", curto: "Funcionários", cor: "#F97316" },
  almoco: { label: "Almoço & Alimentação", curto: "Almoço", cor: "#10B981" },
  mao_de_obra: { label: "Mão de Obra / Serviços", curto: "Mão de Obra", cor: "#A855F7" },
  frete: { label: "Fretes, Caçamba & Gorjetas", curto: "Frete", cor: "#EAB308" },
  outros: { label: "Outros Custos", curto: "Outros", cor: "#64748B" },
};

export const ORDEM_CATEGORIAS: CategoriaKey[] = [
  "material",
  "funcionarios",
  "almoco",
  "mao_de_obra",
  "frete",
  "outros",
];
