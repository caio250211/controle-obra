import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { apiGet, setTokenGetter } from "@/lib/api";
import { getTokenSalvo, limparToken, salvarToken } from "@/lib/auth";

interface AuthCtx {
  pronto: boolean;
  logado: boolean;
  usuario: string | null;
  entrar: (token: string, usuario: string) => void;
  sair: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth precisa estar dentro do AuthProvider");
  return ctx;
}

// Login único: token JWT em localStorage; toda request sai com Bearer via setTokenGetter.
export default function AuthProvider({ children }: { children: ReactNode }) {
  const [pronto, setPronto] = useState(false);
  const [logado, setLogado] = useState(false);
  const [usuario, setUsuario] = useState<string | null>(null);

  useEffect(() => {
    setTokenGetter(async () => getTokenSalvo());
    const token = getTokenSalvo();
    if (!token) {
      setPronto(true);
      return;
    }
    apiGet<{ usuario: string }>("/auth/me")
      .then((r) => {
        setLogado(true);
        setUsuario(r.usuario);
      })
      .catch(() => {
        limparToken();
        setLogado(false);
      })
      .finally(() => setPronto(true));
  }, []);

  const entrar = (token: string, usuarioNovo: string) => {
    salvarToken(token);
    setLogado(true);
    setUsuario(usuarioNovo);
  };

  const sair = () => {
    limparToken();
    setLogado(false);
    setUsuario(null);
  };

  return (
    <Ctx.Provider value={{ pronto, logado, usuario, entrar, sair }}>{children}</Ctx.Provider>
  );
}
