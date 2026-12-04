import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowRight, Wallet } from "lucide-react";
import { apiGet } from "@/lib/api";
import { fmtBRL, fmtCompacto, fmtData, fmtMes } from "@/lib/format";
import { CATEGORIAS, ORDEM_CATEGORIAS } from "@/lib/types";
import type { CategoriaKey, Lancamento, Resumo } from "@/lib/types";
import CategoryBadge from "@/components/CategoryBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

export default function Dashboard() {
  const resumo = useQuery({ queryKey: ["resumo"], queryFn: () => apiGet<Resumo>("/resumo") });
  const recentes = useQuery({
    queryKey: ["lancamentos", "recentes"],
    queryFn: () => apiGet<Lancamento[]>("/lancamentos?limit=8"),
  });

  const r = resumo.data;
  const mapaCategoria = new Map<CategoriaKey, number>(
    (r?.por_categoria ?? []).map((c) => [c.categoria, c.total]),
  );
  const dadosMes = (r?.por_mes ?? []).map((m) => ({ mes: fmtMes(m.mes), total: m.total }));
  const ultimos = (recentes.data ?? []).slice(0, 8);

  return (
    <div className="animate-in fade-in space-y-6 duration-200">
      <div>
        <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">Resumo da obra</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tudo que entrou no controle: material, funcionários, almoço, serviços e fretes.
        </p>
      </div>

      {resumo.isError && (
        <Card className="border-destructive/40 bg-card" data-testid="resumo-erro">
          <CardContent className="py-4 text-sm text-destructive">
            Não foi possível carregar o resumo agora. Tente recarregar a página.
          </CardContent>
        </Card>
      )}

      {r && r.contagem === 0 && (
        <Card className="border-dashed" data-testid="dashboard-vazio">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="font-heading text-lg font-bold">Nenhum lançamento ainda</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Comece registrando o primeiro gasto da obra — material, diária de funcionário, almoço ou serviço.
            </p>
            <Link to="/lancamentos" className={buttonVariants({ size: "sm" })} data-testid="dashboard-vazio-cta">
              Ir para lançamentos <ArrowRight className="size-4" />
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Total geral */}
      <Card className="border-[#1F242D] bg-gradient-to-br from-[#12161E] to-[#181D27]">
        <CardContent className="py-6">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            <Wallet className="size-4 text-primary" />
            Total gasto na obra
          </div>
          <p data-testid="total-geral" className="mt-2 font-mono text-4xl font-bold tracking-tight sm:text-5xl">
            {r ? fmtBRL(r.total_geral) : "R$ —"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground" data-testid="total-contagem">
            {r ? `${r.contagem} lançamentos registrados` : "carregando…"}
          </p>
        </CardContent>
      </Card>

      {/* Totais por categoria */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Gastos por categoria
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          {ORDEM_CATEGORIAS.map((key) => {
            const conf = CATEGORIAS[key];
            const total = mapaCategoria.get(key) ?? 0;
            const pct = r && r.total_geral > 0 ? Math.round((total / r.total_geral) * 100) : 0;
            return (
              <Card
                key={key}
                data-testid={`kpi-categoria-${key}`}
                className="border-[#1F242D] bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F59E0B]/40"
              >
                <CardContent className="p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: conf.cor }}>
                    {conf.curto}
                  </p>
                  <p className="mt-1.5 font-mono text-lg font-bold">{fmtBRL(total)}</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: conf.cor }} />
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">{pct}% do total</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Gráfico mensal + funcionários */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 sm:gap-6">
        <Card className="border-[#1F242D] bg-card lg:col-span-7">
          <CardHeader>
            <CardTitle className="font-heading">Gastos por mês</CardTitle>
            <CardDescription>Evolução do total gasto mês a mês</CardDescription>
          </CardHeader>
          <CardContent>
            {dadosMes.length === 0 ? (
              <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
                Sem dados para o gráfico ainda
              </div>
            ) : (
              <div data-testid="grafico-mensal">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={dadosMes} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="#1F242D" vertical={false} />
                    <XAxis
                      dataKey="mes"
                      tick={{ fill: "#9CA3AF", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#9CA3AF", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) => fmtCompacto(v)}
                      width={56}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(245,158,11,0.08)" }}
                      contentStyle={{
                        background: "#12161E",
                        border: "1px solid #1F242D",
                        borderRadius: 12,
                        color: "#F3F4F6",
                      }}
                      formatter={(value: number, name: string) => [fmtBRL(value), name === "total" ? "Gasto" : name]}
                    />
                    <Bar dataKey="total" fill="#F59E0B" radius={[6, 6, 0, 0]} maxBarSize={56} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-[#1F242D] bg-card lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div className="space-y-1.5">
              <CardTitle className="font-heading">Funcionários</CardTitle>
              <CardDescription>Total já pago para cada um</CardDescription>
            </div>
            <Link
              to="/funcionarios"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              data-testid="link-funcionarios"
            >
              Ver todos <ArrowRight className="size-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {(r?.por_funcionario ?? []).length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Nenhum pagamento a funcionário registrado ainda
              </p>
            )}
            {(r?.por_funcionario ?? []).map((f) => (
              <div
                key={f.funcionario}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#1F242D] bg-[#181D27] px-3 py-2.5"
                data-testid={`resumo-funcionario-${f.funcionario.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{f.funcionario}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {f.pagamentos} {f.pagamentos === 1 ? "pagamento" : "pagamentos"}
                  </p>
                </div>
                <p className="font-mono text-sm font-bold text-primary">{fmtBRL(f.total)}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Últimos lançamentos */}
      <Card className="border-[#1F242D] bg-card">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div className="space-y-1.5">
            <CardTitle className="font-heading">Últimos lançamentos</CardTitle>
            <CardDescription>Os registros mais recentes da obra</CardDescription>
          </div>
          <Link
            to="/lancamentos"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            data-testid="link-lancamentos"
          >
            Ver todos <ArrowRight className="size-3.5" />
          </Link>
        </CardHeader>
        <CardContent className="divide-y divide-[#1F242D]">
          {recentes.isPending &&
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-secondary/60" />
            ))}
          {ultimos.map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0 space-y-1">
                <p className="truncate text-sm font-medium">{l.descricao}</p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="font-mono">{fmtData(l.data)}</span>
                  <CategoryBadge categoria={l.categoria} curto />
                  {l.funcionario && <span>· {l.funcionario}</span>}
                </div>
              </div>
              <p className="shrink-0 font-mono text-sm font-bold">{fmtBRL(l.valor)}</p>
            </div>
          ))}
          {!recentes.isPending && ultimos.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">Nada registrado ainda</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
