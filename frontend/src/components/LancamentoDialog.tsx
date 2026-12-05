import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImagePlus, X } from "lucide-react";
import { apiGet, apiPost, apiPut, apiUpload } from "@/lib/api";
import { hojeISO } from "@/lib/format";
import { CATEGORIAS, ORDEM_CATEGORIAS } from "@/lib/types";
import type { CategoriaKey, Funcionario, Lancamento, LancamentoInput } from "@/lib/types";
import { Button } from "@/components/ui/button";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: Lancamento | null;
}

export default function LancamentoDialog({ open, onOpenChange, initial = null }: Props) {
  const queryClient = useQueryClient();
  const editando = Boolean(initial);

  const { data: funcionarios = [] } = useQuery({
    queryKey: ["funcionarios"],
    queryFn: () => apiGet<Funcionario[]>("/funcionarios"),
    enabled: open,
  });

  const [valor, setValor] = useState("");
  const [data, setData] = useState(hojeISO());
  const [categoria, setCategoria] = useState<CategoriaKey>("material");
  const [descricao, setDescricao] = useState("");
  const [funcionario, setFuncionario] = useState("");
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const uploadFoto = useMutation({
    mutationFn: (file: File) => apiUpload<{ url: string }>("/upload", file),
    onSuccess: (r) => {
      setFotoUrl(r.url);
      toast.success("Foto da nota anexada");
    },
    onError: () => toast.error("Não foi possível anexar a foto. Tente de novo."),
  });

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setValor(String(initial.valor).replace(".", ","));
      setData(initial.data);
      setCategoria(initial.categoria);
      setDescricao(initial.descricao);
      setFuncionario(initial.funcionario ?? "");
      setFotoUrl(initial.foto_url ?? null);
    } else {
      setValor("");
      setData(hojeISO());
      setCategoria("material");
      setDescricao("");
      setFuncionario("");
      setFotoUrl(null);
    }
  }, [open, initial]);

  const salvar = useMutation({
    mutationFn: (payload: LancamentoInput) =>
      editando && initial
        ? apiPut<Lancamento>(`/lancamentos/${initial.id}`, payload)
        : apiPost<Lancamento>("/lancamentos", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lancamentos"] });
      queryClient.invalidateQueries({ queryKey: ["resumo"] });
      toast.success(editando ? "Lançamento atualizado" : "Lançamento adicionado");
      onOpenChange(false);
    },
    onError: () => toast.error("Não foi possível salvar o lançamento. Tente de novo."),
  });

  function submeter(e: FormEvent) {
    e.preventDefault();
    const valorNum = Number(valor.replace(/\./g, "").replace(",", "."));
    if (!valor || Number.isNaN(valorNum) || valorNum <= 0) {
      toast.error("Informe um valor maior que zero");
      return;
    }
    if (!data) {
      toast.error("Informe a data");
      return;
    }
    if (!descricao.trim()) {
      toast.error("Informe a descrição");
      return;
    }
    salvar.mutate({
      data,
      categoria,
      descricao: descricao.trim(),
      valor: valorNum,
      funcionario: funcionario.trim() || null,
      foto_url: fotoUrl,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" data-testid="lancamento-dialog">
        <DialogHeader>
          <DialogTitle>{editando ? "Editar lançamento" : "Novo lançamento"}</DialogTitle>
          <DialogDescription>
            Registre um gasto da obra: material, funcionários, almoço, mão de obra, frete ou outros.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submeter} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="lancamento-valor">Valor (R$)</Label>
            <Input
              id="lancamento-valor"
              data-testid="lancamento-valor-input"
              inputMode="decimal"
              placeholder="0,00"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              className="font-mono"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lancamento-data">Data</Label>
            <Input
              id="lancamento-data"
              data-testid="lancamento-data-input"
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="lancamento-categoria">Categoria</Label>
            <Select
              value={categoria}
              onValueChange={(v: string) => setCategoria(v as CategoriaKey)}
            >
              <SelectTrigger id="lancamento-categoria" data-testid="lancamento-categoria-select" className="w-full">
                <SelectValue>{(v: string) => CATEGORIAS[v as CategoriaKey]?.label ?? ""}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {ORDEM_CATEGORIAS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {CATEGORIAS[c].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="lancamento-descricao">Descrição</Label>
            <Textarea
              id="lancamento-descricao"
              data-testid="lancamento-descricao-input"
              placeholder="Ex.: 10 sacos de cimento, 4 diárias do Fernando…"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={2}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="lancamento-funcionario">Funcionário (opcional)</Label>
            <Input
              id="lancamento-funcionario"
              data-testid="lancamento-funcionario-input"
              list="lista-funcionarios"
              placeholder="Ex.: Ziva"
              value={funcionario}
              onChange={(e) => setFuncionario(e.target.value)}
            />
            <datalist id="lista-funcionarios">
              {funcionarios.map((f) => (
                <option key={f.id} value={f.nome} />
              ))}
            </datalist>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Foto da nota (opcional)</Label>
            <div className="flex items-center gap-3">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const arquivo = e.target.files?.[0];
                  e.target.value = "";
                  if (!arquivo) return;
                  if (arquivo.size > 6 * 1024 * 1024) {
                    toast.error("Foto muito grande (máximo 6 MB)");
                    return;
                  }
                  uploadFoto.mutate(arquivo);
                }}
                data-testid="lancamento-foto-input"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileRef.current?.click()}
                disabled={uploadFoto.isPending}
                data-testid="lancamento-foto-button"
              >
                <ImagePlus className="size-4" />
                {uploadFoto.isPending ? "Anexando…" : "Adicionar foto"}
              </Button>
              {fotoUrl && (
                <div className="relative">
                  <img
                    src={fotoUrl}
                    alt="Foto da nota"
                    className="size-16 rounded-lg border border-[#1F242D] object-cover"
                    data-testid="lancamento-foto-preview"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon-xs"
                    onClick={() => setFotoUrl(null)}
                    aria-label="Remover foto"
                    data-testid="lancamento-foto-remover-button"
                    className="absolute -right-2 -top-2"
                  >
                    <X className="size-3" />
                  </Button>
                </div>
              )}
            </div>
          </div>
          <DialogFooter className="gap-2 sm:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              data-testid="lancamento-cancelar-button"
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={salvar.isPending} data-testid="lancamento-salvar-button">
              {salvar.isPending ? "Salvando…" : editando ? "Salvar alterações" : "Adicionar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
