import { useState } from "react";
import { HymnField } from "@/components/HymnField";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FileField, LinkField, Segmented, useVideoTitle } from "@/components/MediaFields";
import { fileTitle } from "@/lib/files";
import { originalTitle } from "@/lib/setlist";
import { DEFAULT_VIDEO_TITLE, parseVideoId, watchUrl } from "@/lib/youtube";
import { useApp } from "@/store/useApp";
import type { LocalFile, SetlistItem } from "@/lib/types";

/** Edita um item da programação: o título e, à parte, o que ele abre. */
export function SetlistItemEditor({ item, onClose }: { item: SetlistItem | null; onClose: () => void }) {
  return (
    <Dialog open={!!item} onOpenChange={(open) => !open && onClose()}>
      <DialogContent title="Editar item" description="O título é só o que aparece na programação; o que abre é escolhido à parte.">
        {item && <EditForm key={item.uid} item={item} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

type Source = "none" | "hymn" | "passage" | "link" | "file";

function EditForm({ item, onDone }: { item: SetlistItem; onDone: () => void }) {
  const update = useApp((state) => state.updateSetlistItem);
  const hymns = useApp((state) => state.hymns);
  const bible = useApp((state) => state.bible);

  const isOriginal = item.type === "hymn" || item.type === "passage";
  const original = originalTitle(item, hymns, bible);
  const [title, setTitle] = useState(item.type === "label" ? item.text : (item.title ?? ""));
  const [source, setSource] = useState<Source>(
    item.type === "hymn" || item.type === "passage"
      ? item.type
      : item.type === "label"
        ? "none"
        : item.file
          ? "file"
          : "link",
  );
  const [hymnId, setHymnId] = useState<number | null>(item.type === "hymn" ? item.hymnId : null);
  const [url, setUrl] = useState(item.type === "video" && item.videoId ? watchUrl(item.videoId) : "");
  const [file, setFile] = useState<LocalFile | null>(item.type === "video" ? (item.file ?? null) : null);

  const videoId = parseVideoId(url);
  const { title: videoTitle } = useVideoTitle(source === "link" ? videoId : null);

  // Sem título digitado, vale o do próprio conteúdo.
  const fallback =
    source === "link"
      ? (videoTitle ?? DEFAULT_VIDEO_TITLE)
      : source === "file"
        ? file
          ? fileTitle(file.name)
          : ""
        : source === "hymn"
          ? (hymns.find((hymn) => hymn.id === hymnId)?.title ?? original)
          : original;

  const build = (): SetlistItem | null => {
    const { uid } = item;
    const typed = title.trim();
    if (source === "link") return videoId ? { uid, type: "video", videoId, title: typed || fallback } : null;
    if (source === "file") return file ? { uid, type: "video", file, title: typed || fallback } : null;
    if (source === "none") return typed || isOriginal ? { uid, type: "label", text: typed || fallback } : null;
    // Hino ou passagem: título em branco (ou igual) fica com o do próprio conteúdo.
    const own = typed && typed !== fallback ? typed : undefined;
    if (source === "hymn") return hymnId != null ? { uid, type: "hymn", hymnId, title: own } : null;
    if (item.type === "passage") return { ...item, title: own };
    return null;
  };
  const next = build();

  const save = () => {
    if (!next) return;
    update(next);
    onDone();
  };

  const options: { id: Source; label: string }[] = [
    ...(item.type === "passage" ? [{ id: "passage" as const, label: "Passagem" }] : []),
    { id: "hymn", label: "Hino" },
    { id: "link", label: "Link do YouTube" },
    { id: "file", label: "Arquivo do computador" },
    { id: "none", label: "Nada" },
  ];

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1 block text-xs text-ink-400" htmlFor="item-title">
          Título
        </label>
        <Input
          id="item-title"
          autoFocus
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && save()}
          placeholder={source === "none" && !isOriginal ? "Ex: Oração inicial" : fallback}
        />
      </div>

      <div className="space-y-2">
        <p className="text-xs text-ink-400">O que abre</p>
        <Segmented options={options} value={source} onChange={setSource} />
      </div>

      {source === "passage" && <p className="text-sm text-ink-200">{original}</p>}
      {source === "hymn" && <HymnField hymnId={hymnId} onChange={setHymnId} />}
      {source === "link" && <LinkField url={url} onChange={setUrl} onEnter={save} />}
      {source === "file" && <FileField file={file} onChange={setFile} />}

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button onClick={save} disabled={!next}>
          Salvar
        </Button>
      </div>
    </div>
  );
}
