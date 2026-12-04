const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function fmtBRL(valor: number): string {
  return brl.format(valor);
}

// "AAAA-MM-DD" → "DD/MM/AAAA" por string — sem Date, sem fuso.
export function fmtData(iso: string): string {
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

// "AAAA-MM" → "Out/26"
export function fmtMes(mes: string): string {
  const [ano, m] = mes.split("-");
  return `${MESES[Number(m) - 1] ?? m}/${ano.slice(2)}`;
}

// Hoje no fuso do navegador como AAAA-MM-DD (default do formulário, editável pelo usuário).
export function hojeISO(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const compacto = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });

// Versão curta para eixos de gráfico: 12500 → "12,5 mil"
export function fmtCompacto(valor: number): string {
  return compacto.format(valor);
}
