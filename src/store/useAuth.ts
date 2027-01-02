import type { Session } from "@supabase/supabase-js";
import { create } from "zustand";
import { markLoginPopup } from "@/lib/loginPopup";
import { startPreferenceSync, type SyncStatus } from "@/lib/preferenceSync";
import { supabase } from "@/lib/supabase";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  picture: string | null;
};

type AuthState = {
  user: AuthUser | null;
  /** Sessão já lida do armazenamento (ou da URL, na volta do Google). */
  ready: boolean;
  /** Mensagem para o operador quando o login falha (offline, redirect recusado…). */
  authError: string | null;
  /** Preferências na conta: desligado (sem login), enviando, em dia ou com erro. */
  syncStatus: SyncStatus;
  syncError: string | null;
  /** Lê a sessão atual e passa a ouvir as mudanças; seguro chamar mais de uma vez. */
  initAuth: () => Promise<void>;
  /** `popup`: em outra janela, sem recarregar esta (algo no ar). */
  signIn: (popup?: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  /** Liga a sincronização das preferências com a conta (só na tela de controle). */
  startSync: (onApplied: () => void) => void;
};

function userFromSession(session: Session | null): AuthUser | null {
  if (!session) return null;
  const { id, email, user_metadata: meta } = session.user;
  const text = (value: unknown) => (typeof value === "string" && value ? value : null);
  return {
    id,
    email: email ?? "",
    name: text(meta.full_name) ?? text(meta.name) ?? email ?? "",
    picture: text(meta.avatar_url) ?? text(meta.picture),
  };
}

let initialized = false;

export const useAuth = create<AuthState>((set) => ({
  user: null,
  ready: false,
  authError: null,
  syncStatus: "off",
  syncError: null,

  initAuth: async () => {
    if (!supabase || initialized) return;
    initialized = true;
    supabase.auth.onAuthStateChange((_event, session) => {
      set({ user: userFromSession(session), ready: true });
    });
    const { data, error } = await supabase.auth.getSession();
    set({ user: userFromSession(data.session), ready: true, authError: error?.message ?? null });
  },

  signIn: async (popup = false) => {
    if (!supabase) return;
    // Aberta já, ainda dentro do clique: depois do await o navegador bloquearia.
    const loginWindow = popup ? window.open("about:blank", "coletanea-login", "popup,width=500,height=650") : null;
    if (popup && !loginWindow) {
      set({ authError: "O navegador bloqueou a janela de login. Libere pop-ups para este site." });
      return;
    }
    // Volta para a raiz do app (no GitHub Pages fica em /<repo>/).
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: new URL(import.meta.env.BASE_URL, window.location.origin).href,
        skipBrowserRedirect: popup,
      },
    });
    if (error) {
      loginWindow?.close();
      set({ authError: error.message });
      return;
    }
    set({ authError: null });
    if (loginWindow && data.url) {
      markLoginPopup();
      loginWindow.location.href = data.url;
    }
  },

  signOut: async () => {
    // As preferências ficam no navegador: sair não apaga nada.
    await supabase?.auth.signOut();
    set({ user: null });
  },

  startSync: (onApplied) => {
    startPreferenceSync({
      onApplied,
      onStatus: (syncStatus, error) => set({ syncStatus, syncError: error ?? null }),
    });
  },
}));

/**
 * Cadastrar, trocar ou remover o vídeo de um hino exige login. Build sem
 * Supabase não tem login nenhum: aí segue liberado, como antes.
 */
export const canEditHymns = (state: Pick<AuthState, "user">) => !supabase || !!state.user;
