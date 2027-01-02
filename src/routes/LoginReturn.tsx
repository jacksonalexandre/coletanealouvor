import { useEffect, useState } from "react";
import { clearLoginPopup } from "@/lib/loginPopup";
import { supabase } from "@/lib/supabase";

/**
 * Janela de login voltando do Google: o cliente do Supabase lê a sessão da URL e
 * avisa a janela de controle sozinho. Não monta o controle, que ao abrir mandaria
 * "nada no ar" para a projeção.
 */
export default function LoginReturn() {
  const [message, setMessage] = useState("Concluindo o login…");

  useEffect(() => {
    let timer = 0;
    void supabase?.auth.getSession().then(({ data, error }) => {
      clearLoginPopup();
      if (!data.session) {
        setMessage(`Não foi possível entrar${error ? `: ${error.message}` : ""}. Feche esta janela e tente de novo.`);
        return;
      }
      setMessage("Login concluído. Pode fechar esta janela.");
      // Um instante para o aviso chegar à janela de controle antes de fechar.
      timer = window.setTimeout(() => window.close(), 600);
    });
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex h-dvh items-center justify-center px-6 text-center text-sm text-ink-200">{message}</div>
  );
}
