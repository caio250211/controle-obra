import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import { fmtBRL, fmtData } from "@/lib/format";
import type { Funcionario, Lancamento, Resumo } from "@/lib/types";
import CategoryBadge from "@/components/CategoryBadge";
import LancamentoDialog from "@/components/LancamentoDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Funcionarios() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [nome, setNome] = useState("");
  const [emEdicao, setEmEdicao] = useState<Funcionario | null>(null);
  const [novoNome, setNovoNome] = useState("");
  const [lancamentoEmEdicao, setLancamentoEmEdicao] = useState<Lancamento | null>(null);

  const funcionarios = useQuery({
    queryKey: ["funcionarios"],
    queryFn: () => apiGet<Funcionario[]>("/funcionarios"),
  });
  const resumo = useQuery({ queryKey: ["resumo"], queryFn: () => apiGet<Resumo>("/resumo") });

  const totais = new Map(
    (resumo.data?.por_funcionario ?? []).map((f) => [f.funcionario, f]),
  );

  const adicionar = useMutation({
    mutationFn: (nomeNovo: string) => apiPost<Funcionario>("/funcionarios", { nome: nomeNovo }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["funcionarios"] });
      toast.success("Funcionário cadastrado");
      setDialogOpen(false);
      setNome("");
    },
    onError: (erro) => {
      const status = (erro as { status?: number }).status;
      toast.error(status === 409 ? "Esse funcionário já está cadastrado" : "Não foi possível cadastrar");
    },
  });

  const excluir = useMutation({
    mutationFn: (id: string) => apiDelete<void>(`/funcionarios/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["funcionarios"] });
      toast.success("Funcionário removido do cadastro (os lançamentos ficam no histórico)");
    },
    onError: () => toast.error("Não foi possível remover"),
  });

  const renomear = useMutation({
    mutationFn: ({ id, nome: novo }: { id: string; nome: string }) =>
      apiPut<Funcionario>(`/funcionarios/${id}`, { nome: novo }),
    onSuccess: (atualizado) => {
      // sincroniza cadastro, totais e o histórico de pagamentos com o nome novo
      queryClient.invalidateQueries({ queryKey: ["funcionarios"] });
      queryClient.invalidateQueries({ queryKey: ["resumo"] });
      queryClient.invalidateQueries({ queryKey: ["lancamentos"] });
      toast.success("Funcionário atualizado — pagamentos e totais sincronizados");
      setEmEdicao(atualizado);
      setNovoNome(atualizado.nome);
    },
    onError: (erro) => {
      const status = (erro as { status?: number }).status;
      toast.error(status === 409 ? "Já existe um funcionário com esse nome" : "Não foi possível salvar");
    },
  });

  // Pagamentos (lançamentos) do funcionário em edição — refaz a busca a cada mudança
  const pagamentos = useQuery({
    queryKey: ["lancamentos", { funcionario: emEdicao?.nome }],
    queryFn: () =>
      apiGet<Lancamento[]>(
        `/lancamentos?funcionario=${encodeURIComponent(emEdicao?.nome ?? "")}&limit=200`,
      ),
    enabled: Boolean(emEdicao),
  });
  const totalPagamentos = (pagamentos.data ?? []).reduce((acc, l) => acc + l.valor, 0);

  function submeter(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim()) {
      toast.error("Informe o nome do funcionário");
      return;
    }
    adicionar.mutate(nome.trim());
  }

  return (
    <div className="animate-in fade-in space-y-5 duration-200">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">Funcionários</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Cadastro da equipe e quanto cada um já recebeu na obra.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} data-testid="funcionario-novo-button">
          <Plus className="size-4" /> Novo funcionário
        </Button>
      </div>

      {funcionarios.isPending && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-secondary/60" />
          ))}
        </div>
      )}

      {!funcionarios.isPending && (funcionarios.data ?? []).length === 0 && (
        <Card className="border-dashed" data-testid="funcionarios-vazio">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="font-heading text-lg font-bold">Nenhum funcionário cadastrado</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Cadastre a equipe para acompanhar as diárias e o total pago para cada um.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {(funcionarios.data ?? []).map((f) => {
          const t = totais.get(f.nome);
          return (
            <Card
              key={f.id}
              data-testid={`funcionario-card-${f.nome.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              className="border-[#1F242D] bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F59E0B]/40"
            >
              <CardContent className="flex items-start justify-between gap-3 p-4">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                    <UserRound className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-heading text-base font-bold">{f.nome}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {t ? `${t.pagamentos} ${t.pagamentos === 1 ? "pagamento" : "pagamentos"}` : "sem pagamentos ainda"}
                    </p>
                    <p className="mt-1.5 font-mono text-lg font-bold text-primary" data-testid={`funcionario-total-${f.nome.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
                      {t ? fmtBRL(t.total) : fmtBRL(0)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => {
                      setEmEdicao(f);
                      setNovoNome(f.nome);
                    }}
                    aria-label={`Editar ${f.nome}`}
                    data-testid={`funcionario-editar-${f.id}`}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => excluir.mutate(f.id)}
                    aria-label={`Remover ${f.nome}`}
                    data-testid={`funcionario-excluir-${f.id}`}
                    className="text-muted-foreground hover:text-destructive"
                    disabled={excluir.isPending}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md" data-testid="funcionario-dialog">
          <DialogHeader>
            <DialogTitle>Novo funcionário</DialogTitle>
            <DialogDescription>Cadastre um trabalhador da obra para acompanhar os pagamentos.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submeter} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="funcionario-nome">Nome</Label>
              <Input
                id="funcionario-nome"
                data-testid="funcionario-nome-input"
                placeholder="Ex.: Ziva"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                data-testid="funcionario-cancelar-button"
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={adicionar.isPending} data-testid="funcionario-salvar-button">
                {adicionar.isPending ? "Salvando…" : "Cadastrar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Editar funcionário: nome (propaga para os pagamentos) + lista para editar valores */}
      <Dialog
        open={Boolean(emEdicao)}
        onOpenChange={(open) => {
          if (!open) setEmEdicao(null);
        }}
      >
        <DialogContent className="sm:max-w-lg" data-testid="funcionario-editar-dialog">
          <DialogHeader>
            <DialogTitle>Editar funcionário</DialogTitle>
            <DialogDescription>
              O nome novo vale também para os pagamentos já lançados — tudo sincronizado.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="funcionario-editar-nome">Nome</Label>
            <div className="flex gap-2">
              <Input
                id="funcionario-editar-nome"
                data-testid="funcionario-editar-nome-input"
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
              />
              <Button
                onClick={() => {
                  if (!emEdicao) return;
                  if (!novoNome.trim()) {
                    toast.error("Informe o nome");
                    return;
                  }
                  renomear.mutate({ id: emEdicao.id, nome: novoNome.trim() });
                }}
                disabled={renomear.isPending || novoNome.trim() === emEdicao?.nome}
                data-testid="funcionario-editar-salvar-button"
              >
                {renomear.isPending ? "Salvando…" : "Salvar nome"}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>
              Pagamentos ({pagamentos.data?.length ?? 0}) · {fmtBRL(totalPagamentos)}
            </Label>
            <div className="max-h-64 divide-y divide-[#1F242D] overflow-y-auto rounded-xl border border-[#1F242D]">
              {pagamentos.isPending && (
                <div className="p-4">
                  <div className="h-8 animate-pulse rounded-lg bg-secondary/60" />
                </div>
              )}
              {!pagamentos.isPending && (pagamentos.data ?? []).length === 0 && (
                <p className="p-4 text-center text-sm text-muted-foreground" data-testid="pagamentos-vazio">
                  Nenhum pagamento lançado para este funcionário
                </p>
              )}
              {(pagamentos.data ?? []).map((l) => (
                <div
                  key={l.id}
                  data-testid="pagamento-linha"
                  className="flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-medium">{l.descricao}</p>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="font-mono">{fmtData(l.data)}</span>
                      <CategoryBadge categoria={l.categoria} curto />
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <p className="font-mono text-sm font-bold">{fmtBRL(l.valor)}</p>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setLancamentoEmEdicao(l)}
                      aria-label={`Editar pagamento ${l.descricao}`}
                      data-testid={`pagamento-editar-${l.id}`}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <Pencil className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Toque no lápis para editar valor, data, descrição ou categoria do pagamento —
              os totais de categoria, mês e funcionário atualizam na hora.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edição de um pagamento — reaproveita o diálogo de lançamentos; salvar sincroniza tudo */}
      <LancamentoDialog
        open={Boolean(lancamentoEmEdicao)}
        onOpenChange={(open) => {
          if (!open) setLancamentoEmEdicao(null);
        }}
        initial={lancamentoEmEdicao}
      />
    </div>
  );
}
