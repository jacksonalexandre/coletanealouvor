import { useApp } from "@/store/useApp";
import { useAuth } from "@/store/useAuth";

/** Entra com o Google; com algo no ar, em outra janela, para não interromper a projeção. */
export function signIn() {
  const { liveHymnId, liveLink, passage, draw, countdown, displayWindow } = useApp.getState();
  const busy = liveHymnId != null || !!liveLink || !!passage || !!draw || !!countdown || !!displayWindow;
  return useAuth.getState().signIn(busy);
}
