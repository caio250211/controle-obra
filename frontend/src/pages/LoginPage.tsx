import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { LogIn } from "lucide-react";
import { apiPost } from "@/lib/api";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const LOGO_URL =
  "https://customer-assets-39nsmqrw.emergentagent.net/job_bf4eacea-65fc-4d6d-b415-5a9e3c8e6b32/artifacts/e6fb5f542b633293_WhatsApp%20Image%202026-12-03%20at%2022.20.16.jpeg";

const BG_URL =
  "https://images.unsplash.com/photo-1569258592171-357ea26da4df?crop=entropy&cs=srgb&fm=jpg&q=85";

interface LoginResp {
  token: string;
  usuario: string;
}

export default function LoginPage() {
  const { logado, entrar } = useAuth();
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");

  const login = useMutation({
    mutationFn: () => apiPost<LoginResp>("/auth/login", { usuario: usuario.trim(), senha }),
    onSuccess: (r) => {
      entrar(r.token, r.usuario);
      toast.success("Bem-vindo de volta!");
      navigate("/", { replace: true });
    },
    onError: (erro) => {
      const status = (erro as { status?: number }).status;
      toast.error(
        status === 401
          ? "Usuário ou senha incorretos"
          : "Não foi possível entrar agora. Tente de novo.",
      );
    },
  });

  if (logado) return <Navigate to="/" replace />;

  function submeter(e: FormEvent) {
    e.preventDefault();
    if (!usuario.trim() || !senha) {
      toast.error("Preencha usuário e senha");
      return;
    }
    login.mutate();
  }

  return (
    <div className="flex min-h-svh bg-background text-foreground">
      {/* Painel de marca — some no mobile para o formulário ficar em tela cheia */}
      <aside className="relative hidden w-1/2 lg:block">
        <img src={BG_URL} alt="" className="absolute inset-0 size-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D11] via-[#0B0D11]/80 to-[#0B0D11]/40" />
        <div className="absolute bottom-10 left-10 max-w-md space-y-3">
          <p className="font-heading text-3xl font-extrabold leading-tight">
            Cada real da obra, sob controle.
          </p>
          <p className="text-sm text-muted-foreground">
            Material, funcionários, almoço e serviços — tudo registrado, do cimento ao café.
          </p>
        </div>
      </aside>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <form onSubmit={submeter} className="w-full max-w-sm space-y-6" data-testid="login-form">
          <div className="flex items-center justify-center gap-3">
            <img
              src={LOGO_URL}
              alt="Logo Estúdio"
              className="size-12 rounded-full border border-[#1F242D] object-cover"
            />
            <span className="flex flex-col leading-tight">
              <span className="font-heading text-lg font-extrabold tracking-[0.18em]">ESTÚDIO</span>
              <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
                Gestão de Obra
              </span>
            </span>
          </div>

          <div className="space-y-2">
            <Label htmlFor="login-usuario">Usuário</Label>
            <Input
              id="login-usuario"
              data-testid="login-usuario-input"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              placeholder="seu usuário"
              autoComplete="username"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="login-senha">Senha</Label>
            <Input
              id="login-senha"
              data-testid="login-senha-input"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••"
              autoComplete="current-password"
            />
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={login.isPending}
            data-testid="login-entrar-button"
          >
            <LogIn className="size-4" />
            {login.isPending ? "Entrando…" : "Entrar"}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Acesso restrito à gestão da obra.
          </p>
        </form>
      </main>
    </div>
  );
}
