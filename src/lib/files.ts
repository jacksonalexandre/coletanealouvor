import { useEffect, useState } from "react";
import { openDB, type IDBPDatabase } from "idb";
import type { LocalFile } from "@/lib/types";

/**
 * Arquivos do computador usados na programação. O navegador não deixa reabrir
 * um caminho do disco depois, então guardamos uma cópia em IndexedDB; a janela
 * de projeção lê do mesmo banco, só com o id. Fica num banco separado do acervo
 * para não depender de migração de versão com outra aba aberta.
 */
const STORE = "arquivos";
let dbPromise: Promise<IDBPDatabase> | null = null;

function db() {
  if (!dbPromise) {
    dbPromise = openDB("coletanea-arquivos", 1, {
      upgrade(database) {
        database.createObjectStore(STORE);
      },
    }).catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

export const FILE_ACCEPT = "video/*,audio/*,image/*,.mkv";

const EXTENSIONS: Record<LocalFile["kind"], RegExp> = {
  video: /\.(mp4|m4v|webm|mov|mkv|ogv|avi|wmv|mpe?g)$/i,
  audio: /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|wma)$/i,
  image: /\.(jpe?g|png|gif|webp|avif|bmp|svg)$/i,
};

function kindOf(file: File): LocalFile["kind"] | null {
  const kinds = ["video", "audio", "image"] as const;
  // Alguns sistemas não informam o tipo; aí vale a extensão.
  return (
    kinds.find((kind) => file.type.startsWith(`${kind}/`)) ??
    kinds.find((kind) => EXTENSIONS[kind].test(file.name)) ??
    null
  );
}

/** Nome do arquivo sem a extensão, para servir de título. */
export const fileTitle = (name: string) => name.replace(/\.[^.]+$/, "") || name;

/** Copia o arquivo para o navegador. Lança um erro já com a mensagem para o operador. */
export async function importFile(file: File): Promise<LocalFile> {
  const kind = kindOf(file);
  if (!kind) throw new Error("Só dá para abrir vídeo, áudio ou imagem.");
  // A hora no começo do id é o que diz à limpeza se o arquivo é recente.
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    // Pede para o navegador não descartar os arquivos quando faltar espaço.
    void navigator.storage?.persist?.().catch(() => false);
    await (await db()).put(STORE, file, id);
  } catch (error) {
    throw new Error(
      error instanceof DOMException && error.name === "QuotaExceededError"
        ? "Não há espaço no navegador para guardar este arquivo."
        : "Não foi possível guardar o arquivo neste navegador.",
    );
  }
  return { id, name: file.name, kind };
}

const KEEP_MS = 24 * 60 * 60 * 1000;

/** Apaga arquivos que saíram da programação; os do último dia ficam, podem estar em uso em outra aba. */
export async function pruneFiles(used: Set<string>) {
  try {
    const database = await db();
    for (const key of await database.getAllKeys(STORE)) {
      const id = String(key);
      if (!used.has(id) && Date.now() - Number(id.split("-")[0]) > KEEP_MS) await database.delete(STORE, key);
    }
  } catch {
    // Limpeza é melhor esforço.
  }
}

const MISSING = "Este arquivo não está neste aparelho. Edite o item e escolha o arquivo de novo.";

/** Endereço temporário do arquivo guardado, para <video>, <audio> e <img>. */
export function useFileUrl(id: string | null) {
  const [state, setState] = useState<{ id: string; url: string | null; error: string | null } | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    let url: string | null = null;
    void (async () => {
      let blob: Blob | undefined;
      try {
        blob = (await (await db()).get(STORE, id)) as Blob | undefined;
      } catch {
        // Sem acesso ao banco: mesmo aviso de arquivo ausente.
      }
      if (cancelled) return;
      if (blob) url = URL.createObjectURL(blob);
      setState({ id, url, error: url ? null : MISSING });
    })();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
      setState(null);
    };
  }, [id]);

  // Enquanto o novo não carrega, não devolve o endereço do anterior.
  return state && state.id === id ? state : { id, url: null, error: null };
}

/** O arquivo está guardado neste navegador? A programação sincroniza com a conta; os arquivos, não. */
export function useFileMissing(id: string | null) {
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    setMissing(false);
    if (!id) return;
    let cancelled = false;
    void db()
      .then((database) => database.count(STORE, id))
      .then((count) => !cancelled && setMissing(count === 0))
      .catch(() => !cancelled && setMissing(true));
    return () => {
      cancelled = true;
    };
  }, [id]);
  return missing;
}
