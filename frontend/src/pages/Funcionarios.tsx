import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2, UserRound } from "lucide-react";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import { fmtBRL } from "@/lib/format";
import type { Funcionario, Resumo } from "@/lib/types";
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
    </div>
  );
}
