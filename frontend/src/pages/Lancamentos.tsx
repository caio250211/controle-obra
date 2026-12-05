import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { apiDelete, apiGet } from "@/lib/api";
import { fmtBRL, fmtData, fmtMes } from "@/lib/format";
import { ORDEM_CATEGORIAS } from "@/lib/types";
import type { Funcionario, Lancamento, Resumo } from "@/lib/types";
import CategoryBadge from "@/components/CategoryBadge";
import LancamentoDialog from "@/components/LancamentoDialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const TODOS = "todos";

const LABEL_CATEGORIA: Record<string, string> = {
  material: "Material",
  funcionarios: "Funcionários",
  almoco: "Almoço",
  mao_de_obra: "Mão de Obra",
  frete: "Frete",
  outros: "Outros",
};

export default function Lancamentos() {
  const queryClient = useQueryClient();
  const [categoria, setCategoria] = useState<string>(TODOS);
  const [funcionario, setFuncionario] = useState<string>(TODOS);
  const [mes, setMes] = useState<string>(TODOS);
  const [busca, setBusca] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editando, setEditando] = useState<Lancamento | null>(null);

  const resumo = useQuery({ queryKey: ["resumo"], queryFn: () => apiGet<Resumo>("/resumo") });
  const funcionarios = useQuery({
    queryKey: ["funcionarios"],
    queryFn: () => apiGet<Funcionario[]>("/funcionarios"),
  });

  const qs = useMemo(() => {
    const p = new URLSearchParams();
    if (categoria !== TODOS) p.set("categoria", categoria);
    if (funcionario !== TODOS) p.set("funcionario", funcionario);
    if (mes !== TODOS) p.set("mes", mes);
    return p.toString();
  }, [categoria, funcionario, mes]);

  const lancamentos = useQuery({
    queryKey: ["lancamentos", { categoria, funcionario, mes }],
    queryFn: () => apiGet<Lancamento[]>(`/lancamentos?${qs}`),
  });

  const excluir = useMutation({
    mutationFn: (id: string) => apiDelete<void>(`/lancamentos/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lancamentos"] });
      queryClient.invalidateQueries({ queryKey: ["resumo"] });
      toast.success("Lançamento excluído");
    },
    onError: () => toast.error("Não foi possível excluir o lançamento"),
  });

  const lista = useMemo(() => {
    const dados = lancamentos.data ?? [];
    const termo = busca.trim().toLowerCase();
    if (!termo) return dados;
    return dados.filter(
      (l) =>
        l.descricao.toLowerCase().includes(termo) ||
        (l.funcionario ?? "").toLowerCase().includes(termo),
    );
  }, [lancamentos.data, busca]);

  const totalLista = lista.reduce((acc, l) => acc + l.valor, 0);

  // Opções de mês vindas do resumo (independente dos filtros atuais)
  const meses = resumo.data?.por_mes.map((m) => m.mes) ?? [];

  // Funcionários do cadastro + nomes que aparecem em pagamentos (ex.: Pedreiro)
  const opcoesFuncionarios = Array.from(
    new Set([
      ...(funcionarios.data ?? []).map((f) => f.nome),
      ...(resumo.data?.por_funcionario ?? []).map((f) => f.funcionario),
    ]),
  ).sort((a, b) => a.localeCompare(b, "pt-BR"));

  function abrirNovo() {
    setEditando(null);
    setDialogOpen(true);
  }

  function abrirEdicao(l: Lancamento) {
    setEditando(l);
    setDialogOpen(true);
  }

  return (
    <div className="animate-in fade-in space-y-5 duration-200">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">Lançamentos</h1>
          <p className="mt-1 text-sm text-muted-foreground" data-testid="lancamentos-total-filtrado">
            {lancamentos.isPending
              ? "carregando…"
              : `${lista.length} ${lista.length === 1 ? "lançamento" : "lançamentos"} · Total ${fmtBRL(totalLista)}`}
          </p>
        </div>
        <Button onClick={abrirNovo} className="hidden md:inline-flex" data-testid="lancamentos-novo-button">
          <Plus className="size-4" /> Novo lançamento
        </Button>
      </div>

      {/* Filtros */}
      <Card className="border-[#1F242D] bg-card">
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="filtro-busca">Buscar</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="filtro-busca"
                data-testid="filtro-busca-input"
                placeholder="Descrição ou funcionário…"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Categoria</Label>
            <Select value={categoria} onValueChange={(v: string) => setCategoria(v)}>
              <SelectTrigger data-testid="filtro-categoria-select" className="w-full">
                <SelectValue>
                  {(v: string) => (v === TODOS ? "Todas as categorias" : LABEL_CATEGORIA[v] ?? v)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todas as categorias</SelectItem>
                {ORDEM_CATEGORIAS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {LABEL_CATEGORIA[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Funcionário</Label>
            <Select value={funcionario} onValueChange={(v: string) => setFuncionario(v)}>
              <SelectTrigger data-testid="filtro-funcionario-select" className="w-full">
                <SelectValue>{(v: string) => (v === TODOS ? "Todos" : v)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todos</SelectItem>
                {opcoesFuncionarios.map((nome) => (
                  <SelectItem key={nome} value={nome}>
                    {nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Mês</Label>
            <Select value={mes} onValueChange={(v: string) => setMes(v)}>
              <SelectTrigger data-testid="filtro-mes-select" className="w-full">
                <SelectValue>{(v: string) => (v === TODOS ? "Todos os meses" : fmtMes(v))}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todos os meses</SelectItem>
                {meses.map((m) => (
                  <SelectItem key={m} value={m}>
                    {fmtMes(m)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Lista */}
      <Card className="border-[#1F242D] bg-card">
        <CardContent className="divide-y divide-[#1F242D] p-0">
          {lancamentos.isPending &&
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="p-4">
                <div className="h-10 animate-pulse rounded-lg bg-secondary/60" />
              </div>
            ))}

          {!lancamentos.isPending && lista.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-12 text-center" data-testid="lancamentos-vazio">
              <p className="font-heading text-base font-bold">Nenhum lançamento encontrado</p>
              <p className="text-sm text-muted-foreground">
                {busca || categoria !== TODOS || funcionario !== TODOS || mes !== TODOS
                  ? "Tente ajustar os filtros."
                  : "Adicione o primeiro gasto da obra."}
              </p>
              <button
                type="button"
                onClick={abrirNovo}
                className={buttonVariants({ size: "sm" })}
                data-testid="lancamentos-vazio-cta"
              >
                <Plus className="size-4" /> Novo lançamento
              </button>
            </div>
          )}

          {lista.map((l) => (
            <div
              key={l.id}
              data-testid="lancamento-linha"
              className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-secondary/40"
            >
              <div className="flex min-w-0 items-center gap-3">
              {l.foto_url && (
                <a href={l.foto_url} target="_blank" rel="noreferrer" className="shrink-0">
                  <img
                    src={l.foto_url}
                    alt="Foto da nota"
                    className="size-10 rounded-lg border border-[#1F242D] object-cover"
                    data-testid="lancamento-foto-thumb"
                  />
                </a>
              )}
              <div className="min-w-0 space-y-1">
                <p className="truncate text-sm font-medium">{l.descricao}</p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="font-mono">{fmtData(l.data)}</span>
                  <CategoryBadge categoria={l.categoria} curto />
                  {l.funcionario && <span>· {l.funcionario}</span>}
                </div>
              </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <p className="mr-1 font-mono text-sm font-bold">{fmtBRL(l.valor)}</p>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => abrirEdicao(l)}
                  aria-label={`Editar ${l.descricao}`}
                  data-testid={`lancamento-editar-${l.id}`}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => excluir.mutate(l.id)}
                  aria-label={`Excluir ${l.descricao}`}
                  data-testid={`lancamento-excluir-${l.id}`}
                  className="text-muted-foreground hover:text-destructive"
                  disabled={excluir.isPending}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <LancamentoDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={editando}
      />
    </div>
  );
}
