import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClerkProvider, useAuth } from "@clerk/react";
import { dark } from "@clerk/ui/themes";
import { setTokenGetter } from "@/lib/api";

// Tema escuro do Clerk com a marca do app (âmbar sobre grafite).
const appearance = {
  theme: dark,
  variables: {
    colorPrimary: "#F59E0B",
    colorPrimaryForeground: "#0B0D11",
    colorBackground: "#12161E",
    colorForeground: "#F3F4F6",
    colorInput: "#181D27",
    colorInputForeground: "#F3F4F6",
    colorBorder: "#1F242D",
    borderRadius: "0.75rem",
    fontFamily: "'IBM Plex Sans', sans-serif",
  },
  captcha: { theme: "dark" as const },
};

// Passa o getToken() do Clerk para a camada de fetch (api.ts) — um único lugar.
function TokenBridge() {
  const { getToken } = useAuth();
  useEffect(() => {
    setTokenGetter(() => getToken());
    return () => setTokenGetter(null);
  }, [getToken]);
  return null;
}

interface ClerkConfig {
  enabled: boolean;
  publishable_key: string;
  proxy_url: string;
}

// Inicia o Clerk a partir da config runtime do backend — chaves de produção sem rebuild.
// Precisa renderizar dentro do <BrowserRouter> (main.tsx) para o Clerk navegar sem reload.
export default function ClerkAuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [config, setConfig] = useState<ClerkConfig | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  // Tenta de novo enquanto o backend reinicia: os componentes do Clerk quebram
  // se renderizarem sem <ClerkProvider>.
  useEffect(() => {
    let cancelled = false;
    const load = async (attempt = 0) => {
      try {
        const cfg = await (await fetch("/api/clerk/config")).json();
        if (cfg.enabled) return cancelled || setConfig(cfg);
      } catch {
        // backend ainda não respondeu — tenta de novo abaixo
      }
      if (cancelled) return;
      if (attempt >= 20) return setUnavailable(true);
      setTimeout(() => load(attempt + 1), 1500);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (unavailable)
    return (
      <p style={{ padding: 24 }}>Login indisponível neste momento. Atualize a página para tentar de novo.</p>
    );
  if (!config) return null;

  return (
    <ClerkProvider
      publishableKey={config.publishable_key}
      proxyUrl={config.proxy_url || undefined}
      appearance={appearance}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
      afterSignOutUrl="/"
    >
      <TokenBridge />
      {children}
    </ClerkProvider>
  );
}
