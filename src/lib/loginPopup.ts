/**
 * Login em janela separada, para não recarregar o controle (e cortar a projeção)
 * com algo no ar. A janela volta do Google para a raiz do app; este aviso no
 * localStorage diz a ela que só precisa concluir o login e fechar. Não dá para
 * confiar em window.name/opener: o navegador pode limpá-los ao passar pelo Google.
 */
const KEY = "coletanea:loginPopup";
const VALID_MS = 15 * 60 * 1000;

export function markLoginPopup() {
  try {
    localStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Sem localStorage o login também não persiste.
  }
}

/** Esta página é a janela de login voltando do Google? */
export function isLoginPopupReturn() {
  const { hash, search } = window.location;
  if (!/[#&?](access_token|error|error_code|code)=/.test(hash + search)) return false;
  try {
    const at = Number(localStorage.getItem(KEY));
    return at > 0 && Date.now() - at < VALID_MS;
  } catch {
    return false;
  }
}

export function clearLoginPopup() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nada a limpar.
  }
}
