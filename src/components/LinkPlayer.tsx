import { useState } from "react";
import { Link2, ListPlus, Loader2, Play } from "lucide-react";
import { InsertPosition } from "@/components/InsertPosition";
import { FileField, LinkField, Segmented, useVideoTitle } from "@/components/MediaFields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { fileTitle } from "@/lib/files";
import { cn } from "@/lib/utils";
import { DEFAULT_VIDEO_TITLE, parseVideoId } from "@/lib/youtube";
import { useApp } from "@/store/useApp";
import type { LiveLink, LocalFile } from "@/lib/types";

/** Ícone de link no topo: abre um link do YouTube ou um arquivo, na hora ou pela programação. */
export function LinkPlayer() {
  const liveLink = useApp((state) => state.liveLink);
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={liveLink ? "secondary" : "ghost"} size="icon" title="Link do YouTube ou arquivo">
          <Link2 className={cn("size-4", liveLink && "text-brand-400")} />
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Link ou arquivo"
        description="Qualquer mídia fora do hinário: projeta na hora ou entra na programação."
      >
        <LinkForm onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function LinkForm({ onDone }: { onDone: () => void }) {
  const playLink = useApp((state) => state.playLink);
  const addVideoToSetlist = useApp((state) => state.addVideoToSetlist);
  const [source, setSource] = useState<"link" | "file">("link");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<LocalFile | null>(null);
  const [title, setTitle] = useState("");

  const videoId = parseVideoId(url);
  const { title: videoTitle, loading } = useVideoTitle(source === "link" ? videoId : null);
  // O título automático aparece como sugestão; o digitado sempre ganha.
  const fallback = source === "file" && file ? fileTitle(file.name) : (videoTitle ?? DEFAULT_VIDEO_TITLE);
  const finalTitle = title.trim() || fallback;

  let link: LiveLink | null = null;
  if (source === "link" && videoId) link = { videoId, title: finalTitle };
  if (source === "file" && file) link = { file, title: finalTitle };

  const project = () => {
    if (!link) return;
    void playLink(link);
    onDone();
  };

  return (
    <div className="space-y-4">
      <Segmented
        options={[
          { id: "link", label: "Link do YouTube" },
          { id: "file", label: "Arquivo do computador" },
        ]}
        value={source}
        onChange={setSource}
      />

      {source === "link" ? (
        <LinkField url={url} onChange={setUrl} onEnter={project} autoFocus />
      ) : (
        <FileField file={file} onChange={setFile} />
      )}

      <div>
        <label className="mb-1 flex items-center gap-2 text-xs text-ink-400" htmlFor="link-title">
          Título (opcional)
          {loading && <Loader2 className="size-3 animate-spin" />}
        </label>
        <Input
          id="link-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={source === "file" && !file ? "Nome do arquivo" : fallback}
        />
      </div>

      <InsertPosition />

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button className="sm:flex-1" disabled={!link} onClick={project}>
          <Play className="size-4" />
          Projetar agora
        </Button>
        <Button
          variant="secondary"
          className="sm:flex-1"
          disabled={!link}
          onClick={() => {
            if (!link) return;
            addVideoToSetlist(link);
            onDone();
          }}
        >
          <ListPlus className="size-4" />
          Na programação
        </Button>
      </div>
    </div>
  );
}
