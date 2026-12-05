import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, LogOut, Plus, ReceiptText, Users } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import LancamentoDialog from "@/components/LancamentoDialog";

const LOGO_URL =
  "https://customer-assets-39nsmqrw.emergentagent.net/job_bf4eacea-65fc-4d6d-b415-5a9e3c8e6b32/artifacts/e6fb5f542b633293_WhatsApp%20Image%202026-12-03%20at%2022.20.16.jpeg";

const NAV = [
  { to: "/", label: "Resumo", icon: LayoutDashboard, testid: "nav-resumo" },
  { to: "/lancamentos", label: "Lançamentos", icon: ReceiptText, testid: "nav-lancamentos" },
  { to: "/funcionarios", label: "Funcionários", icon: Users, testid: "nav-funcionarios" },
];

export default function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { usuario, sair } = useAuth();
  const [novoOpen, setNovoOpen] = useState(false);

  const sairDaConta = () => {
    sair();
    navigate("/login", { replace: true });
  };

  const ativo = (to: string) =>
    to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground selection:bg-[#F59E0B] selection:text-black">
      <header
        data-testid="app-header"
        className="sticky top-0 z-40 w-full border-b border-[#1F242D] bg-[#0B0D11]/85 backdrop-blur-xl"
      >
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-3 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <img
              src={LOGO_URL}
              alt="Logo Estúdio"
              className="size-10 rounded-full border border-[#1F242D] object-cover"
            />
            <span className="flex flex-col leading-tight">
              <span className="font-heading text-base font-extrabold tracking-[0.18em] text-foreground">
                ESTÚDIO
              </span>
              <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
                Gestão de Obra
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" data-testid="nav-principal">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                data-testid={item.testid}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  ativo(item.to)
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              className="hidden md:inline-flex"
              onClick={() => setNovoOpen(true)}
              data-testid="novo-lancamento-button"
            >
              <Plus className="size-4" />
              Novo lançamento
            </Button>
            <Button variant="outline" size="sm" onClick={sairDaConta} data-testid="sair-button">
              <LogOut className="size-4" />
              <span className="hidden sm:inline">{usuario ?? "Sair"}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-6 sm:py-6 lg:px-8">
        <Outlet />
      </main>

      {/* FAB mobile: ação rápida “+ Lançamento” */}
      <button
        type="button"
        data-testid="fab-novo-lancamento"
        onClick={() => setNovoOpen(true)}
        aria-label="Novo lançamento"
        className="fixed bottom-20 right-4 z-50 inline-flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_20px_-5px_rgba(245,158,11,0.5)] transition-transform duration-100 active:scale-95 md:hidden"
      >
        <Plus className="size-6" />
      </button>

      {/* Dock inferior mobile */}
      <nav
        data-testid="dock-mobile"
        className="sticky bottom-0 z-40 grid grid-cols-3 border-t border-[#1F242D] bg-[#0B0D11]/95 backdrop-blur-xl md:hidden"
      >
        {NAV.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            data-testid={`${item.testid}-mobile`}
            className={cn(
              "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
              ativo(item.to) ? "text-primary" : "text-muted-foreground",
            )}
          >
            <item.icon className="size-5" />
            {item.label}
          </Link>
        ))}
      </nav>

      <LancamentoDialog open={novoOpen} onOpenChange={setNovoOpen} />
    </div>
  );
}
