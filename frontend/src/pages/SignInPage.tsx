import { SignIn } from "@clerk/react";
import { Link } from "react-router-dom";

const LOGO_URL =
  "https://customer-assets-39nsmqrw.emergentagent.net/job_bf4eacea-65fc-4d6d-b415-5a9e3c8e6b32/artifacts/e6fb5f542b633293_WhatsApp%20Image%202026-12-03%20at%2022.20.16.jpeg";

const BG_URL =
  "https://images.unsplash.com/photo-1569258592171-357ea26da4df?crop=entropy&cs=srgb&fm=jpg&q=85";

export default function SignInPage() {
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
        <div className="w-full max-w-[400px] space-y-8">
          <Link to="/" className="flex items-center justify-center gap-3" data-testid="auth-brand">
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
          </Link>
          <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" withSignUp />
        </div>
      </main>
    </div>
  );
}
