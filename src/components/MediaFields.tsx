import { useEffect, useRef, useState } from "react";
import { FolderOpen, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FILE_ACCEPT, importFile, useFileUrl } from "@/lib/files";
import { cn } from "@/lib/utils";
import { fetchVideoTitle, parseVideoId, thumbnailUrl } from "@/lib/youtube";
import type { LocalFile } from "@/lib/types";

/** Botões lado a lado para escolher uma opção (ex: link ou arquivo). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={option.id === value}
          onClick={() => onChange(option.id)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs",
            option.id === value
              ? "border-brand-600 bg-brand-600/15 text-ink-100"
              : "border-ink-700 text-ink-300 hover:text-ink-100",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Campo do link do YouTube, com aviso de link inválido e miniatura. */
export function LinkField({
  url,
  onChange,
  onEnter,
  autoFocus,
}: {
  url: string;
  onChange: (url: string) => void;
  onEnter?: () => void;
  autoFocus?: boolean;
}) {
  const videoId = parseVideoId(url);
  return (
    <div className="space-y-2">
      <label className="block text-xs text-ink-400" htmlFor="link-url">
        Link do vídeo no YouTube
      </label>
      <Input
        id="link-url"
        autoFocus={autoFocus}
        value={url}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => event.key === "Enter" && onEnter?.()}
        placeholder="https://www.youtube.com/watch?v=… ou youtu.be/…"
      />
      {url.trim() !== "" && !videoId && (
        <p className="text-xs text-amber-400">Não reconheci um vídeo do YouTube nesse link.</p>
      )}
      {videoId && (
        <img
          src={thumbnailUrl(videoId)}
          alt=""
          className="aspect-video w-full rounded-lg border border-ink-700 bg-black object-cover"
        />
      )}
    </div>
  );
}

/** Botão que abre o seletor de arquivos e guarda a cópia no navegador. */
export function FileButton({
  children,
  onPicked,
  onError,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "onClick" | "onError"> & {
  onPicked: (file: LocalFile) => void;
  onError: (message: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    onError(null);
    try {
      onPicked(await importFile(file));
    } catch (error) {
      onError(error instanceof Error ? error.message : "Não foi possível abrir o arquivo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={FILE_ACCEPT}
        className="hidden"
        onChange={(event) => {
          void pick(event.target.files?.[0]);
          // Permite escolher o mesmo arquivo de novo.
          event.target.value = "";
        }}
      />
      <Button type="button" {...props} disabled={busy} onClick={() => inputRef.current?.click()}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <FolderOpen className="size-4" />}
        {children}
      </Button>
    </>
  );
}

/** Escolha do arquivo do computador, com prévia. */
export function FileField({ file, onChange }: { file: LocalFile | null; onChange: (file: LocalFile) => void }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <FileButton variant="outline" className="w-full" onPicked={onChange} onError={setError}>
        {file ? "Trocar arquivo" : "Escolher arquivo"}
      </FileButton>
      {file ? (
        <>
          <p className="text-xs break-all text-ink-300">{file.name}</p>
          <FilePreview file={file} />
        </>
      ) : (
        <p className="text-xs text-ink-400">
          Vídeo, áudio ou imagem. Uma cópia fica guardada neste navegador, só neste aparelho.
        </p>
      )}
      {error && <p className="text-xs text-amber-400">{error}</p>}
    </div>
  );
}

export function FilePreview({ file }: { file: LocalFile }) {
  const { url, error } = useFileUrl(file.kind === "audio" ? null : file.id);
  if (file.kind === "audio") return null;
  if (error) return <p className="text-xs text-amber-400">{error}</p>;
  return (
    <div className="aspect-video w-full overflow-hidden rounded-lg border border-ink-700 bg-black">
      {url && file.kind === "image" && <img src={url} alt="" className="size-full object-contain" />}
      {url && file.kind === "video" && (
        <video src={`${url}#t=0.5`} muted playsInline preload="metadata" className="size-full object-contain" />
      )}
    </div>
  );
}

/** Título do vídeo no YouTube, buscado quando o link muda. */
export function useVideoTitle(videoId: string | null) {
  const [found, setFound] = useState<{ videoId: string; title: string | null } | null>(null);
  useEffect(() => {
    if (!videoId) return;
    let cancelled = false;
    void fetchVideoTitle(videoId).then((title) => {
      if (!cancelled) setFound({ videoId, title });
    });
    return () => {
      cancelled = true;
    };
  }, [videoId]);
  const current = videoId && found?.videoId === videoId ? found : null;
  return { title: current?.title ?? null, loading: !!videoId && !current };
}
