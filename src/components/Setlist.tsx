import { Fragment, useState } from "react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  BetweenHorizontalStart,
  BookOpen,
  Film,
  GripVertical,
  Image,
  ListPlus,
  Music,
  Pencil,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { HymnMeta } from "@/components/HymnMeta";
import { InsertPosition } from "@/components/InsertPosition";
import { FileButton } from "@/components/MediaFields";
import { SetlistItemEditor } from "@/components/SetlistItemEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { passageReference } from "@/lib/bible";
import { fileTitle, useFileMissing } from "@/lib/files";
import { SETLIST_TEMPLATES } from "@/lib/templates";
import { cn } from "@/lib/utils";
import { DEFAULT_VIDEO_TITLE, fetchVideoTitle, looksLikeYouTube, parseVideoId } from "@/lib/youtube";
import { useApp } from "@/store/useApp";
import type { SetlistItem } from "@/lib/types";

/** Roteiro do culto: programação e hinos, em uma lista só, arrastável. */
export function Setlist() {
  const setlist = useApp((state) => state.setlist);
  const activeUid = useApp((state) => state.activeUid);
  const reorder = useApp((state) => state.reorderSetlist);
  const clear = useApp((state) => state.clearSetlist);
  const loadTemplate = useApp((state) => state.loadSetlistTemplate);
  const addLabel = useApp((state) => state.addLabelToSetlist);
  const addVideo = useApp((state) => state.addVideoToSetlist);

  const insertBefore = useApp((state) => state.insertBefore);
  const setInsertBefore = useApp((state) => state.setInsertBefore);

  const [labelInput, setLabelInput] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [editingUid, setEditingUid] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = setlist.findIndex((item) => item.uid === active.id);
    const to = setlist.findIndex((item) => item.uid === over.id);
    reorder(arrayMove(setlist, from, to));
  };

  const submitLabel = async () => {
    if (!labelInput.trim()) return;
    // Link do YouTube colado no campo vira um vídeo na programação, não uma etapa.
    const videoId = looksLikeYouTube(labelInput) ? parseVideoId(labelInput) : null;
    setLabelInput("");
    if (videoId) addVideo({ videoId, title: (await fetchVideoTitle(videoId)) ?? DEFAULT_VIDEO_TITLE });
    else addLabel(labelInput);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex flex-col gap-2 px-3 py-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold tracking-wider text-ink-400 uppercase">
            Programação · {setlist.length}
          </h2>
          {setlist.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clear}>
              Limpar
            </Button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SETLIST_TEMPLATES.map((template) => (
            <button
              key={template.id}
              onClick={() => loadTemplate(template)}
              className="rounded-full border border-ink-700 px-2.5 py-1 text-[11px] text-ink-300 hover:border-brand-600/60 hover:text-ink-100"
              title={`Acrescentar a programação de ${template.name} ao roteiro`}
            >
              + {template.name}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5">
          <Input
            value={labelInput}
            onChange={(event) => setLabelInput(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && void submitLabel()}
            placeholder="Etapa ou link do YouTube"
            className="h-8 text-xs"
          />
          <Button
            variant="secondary"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={() => void submitLabel()}
            disabled={!labelInput.trim()}
            aria-label="Adicionar etapa ao roteiro"
          >
            <ListPlus className="size-4" />
          </Button>
          <FileButton
            variant="secondary"
            size="icon"
            className="h-8 w-8 shrink-0"
            title="Adicionar arquivo do computador (vídeo, áudio ou imagem)"
            aria-label="Adicionar arquivo do computador"
            onPicked={(file) => addVideo({ file, title: fileTitle(file.name) })}
            onError={setFileError}
          />
        </div>
        {fileError && <p className="text-xs text-amber-400">{fileError}</p>}

        <InsertPosition />
      </header>

      {setlist.length === 0 ? (
        <p className="px-4 py-6 text-sm text-ink-400">
          Adicione hinos pelo <span className="text-ink-200">+</span> da busca, carregue um modelo de
          programação ou digite uma etapa acima para montar a ordem do culto.
        </p>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={onDragEnd}
          >
            <SortableContext
              items={setlist.map((item) => item.uid)}
              strategy={verticalListSortingStrategy}
            >
              {setlist.map((item, index) => (
                <Fragment key={item.uid}>
                  {item.uid === insertBefore && <InsertMarker onClear={() => setInsertBefore(null)} />}
                  <Row
                    item={item}
                    index={index}
                    active={item.uid === activeUid}
                    onEdit={() => setEditingUid(item.uid)}
                  />
                </Fragment>
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}

      <SetlistItemEditor
        item={setlist.find((item) => item.uid === editingUid) ?? null}
        onClose={() => setEditingUid(null)}
      />
    </div>
  );
}

/** Linha que mostra onde entram os próximos itens. */
function InsertMarker({ onClear }: { onClear: () => void }) {
  return (
    <div className="mb-1 flex items-center gap-2 px-1 text-[11px] text-brand-400">
      <span className="h-px flex-1 bg-brand-600/60" />
      Novos itens entram aqui
      <button onClick={onClear} title="Voltar a adicionar no final" aria-label="Voltar a adicionar no final" className="rounded p-1 hover:bg-ink-700">
        <X className="size-3" />
      </button>
      <span className="h-px flex-1 bg-brand-600/60" />
    </div>
  );
}

/**
 * Ações da linha: aparecem por cima dela ao passar o mouse, sem roubar espaço do
 * título; no toque, ficam sempre visíveis, ao lado.
 */
const ROW_ACTIONS =
  "absolute right-1 flex rounded-lg bg-ink-800 opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:static pointer-coarse:bg-transparent pointer-coarse:opacity-100";

function Row({
  item,
  index,
  active,
  onEdit,
}: {
  item: SetlistItem;
  index: number;
  active: boolean;
  onEdit: () => void;
}) {
  const setInsertBefore = useApp((state) => state.setInsertBefore);
  const remove = useApp((state) => state.removeFromSetlist);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.uid,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group relative mb-1 flex items-center gap-1 rounded-lg px-1 py-1.5",
        active ? "bg-brand-600/15 ring-1 ring-brand-600/50" : "hover:bg-ink-800",
        isDragging && "opacity-60",
      )}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none px-1 py-2 text-ink-400 active:cursor-grabbing"
        aria-label="Reordenar"
      >
        <GripVertical className="size-4" />
      </button>
      <span className="w-5 text-center text-xs text-ink-400">{index + 1}</span>
      {item.type === "hymn" && <HymnRow item={item} active={active} />}
      {item.type === "passage" && <PassageRow item={item} active={active} />}
      {item.type === "label" && <LabelRow item={item} />}
      {item.type === "video" && <VideoRow item={item} active={active} />}
      <div className={ROW_ACTIONS}>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setInsertBefore(item.uid)}
          title="Adicionar os próximos itens antes deste"
          aria-label="Adicionar os próximos itens antes deste"
        >
          <BetweenHorizontalStart className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onEdit}
          title="Editar título e o que abre"
          aria-label="Editar item"
        >
          <Pencil className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => remove(item.uid)}
          aria-label="Remover do roteiro"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </div>
  );
}

function HymnRow({
  item,
  active,
}: {
  item: Extract<SetlistItem, { type: "hymn" }>;
  active: boolean;
}) {
  const hymn = useApp((state) => state.hymn(item.hymnId));
  const openHymn = useApp((state) => state.openHymn);
  const play = useApp((state) => state.play);

  return (
    <button
      onClick={() => openHymn(item.hymnId, item.uid)}
      onDoubleClick={() => {
        openHymn(item.hymnId, item.uid);
        void play();
      }}
      title="Duplo clique: abre a projeção e já toca"
      className={cn("min-w-0 flex-1 truncate text-left text-sm", active ? "text-ink-100" : "text-ink-200")}
    >
      {item.title ?? hymn?.title ?? "Hino removido"}
      {/* Com título próprio, o nome do hino continua visível ao lado. */}
      {item.title && hymn && <span className="ml-2 text-xs text-ink-400">{hymn.title}</span>}
      {hymn && <HymnMeta hymn={hymn} />}
    </button>
  );
}

function PassageRow({
  item,
  active,
}: {
  item: Extract<SetlistItem, { type: "passage" }>;
  active: boolean;
}) {
  const bible = useApp((state) => state.bible);
  const openPassage = useApp((state) => state.openPassage);
  const { uid: itemUid, type: _type, title, ...ref } = item;
  void _type;
  const reference = bible.length ? passageReference(bible, ref) : "Passagem";

  return (
    <button
      onDoubleClick={() => openPassage(ref, itemUid)}
      title="Duplo clique: projeta a passagem"
      className={cn("min-w-0 flex-1 truncate text-left text-sm", active ? "text-ink-100" : "text-ink-200")}
    >
      <BookOpen className="mr-2 inline size-3.5 shrink-0 text-brand-400" />
      {title ?? reference}
      {title && <span className="ml-2 text-xs text-ink-400">{reference}</span>}
    </button>
  );
}

/** Link do YouTube ou arquivo do computador; duplo clique projeta e toca. */
function VideoRow({ item, active }: { item: Extract<SetlistItem, { type: "video" }>; active: boolean }) {
  const playLink = useApp((state) => state.playLink);
  const { uid: itemUid, type: _type, ...link } = item;
  void _type;
  const missing = useFileMissing(item.file?.id ?? null);
  const Icon = item.file?.kind === "audio" ? Music : item.file?.kind === "image" ? Image : Film;

  return (
    <button
      onDoubleClick={() => void playLink(link, itemUid)}
      title={
        missing
          ? "O arquivo não está neste aparelho: edite o item e escolha de novo"
          : "Duplo clique: abre a projeção e já toca"
      }
      className={cn("min-w-0 flex-1 truncate text-left text-sm", active ? "text-ink-100" : "text-ink-200")}
    >
      {missing ? (
        <TriangleAlert className="mr-2 inline size-3.5 shrink-0 text-amber-400" />
      ) : (
        <Icon className="mr-2 inline size-3.5 shrink-0 text-brand-400" />
      )}
      {item.title}
    </button>
  );
}

/** Etapa da programação sem hino (ex: "Oração inicial"); o texto pode ser editado no lugar. */
function LabelRow({ item }: { item: Extract<SetlistItem, { type: "label" }> }) {
  const rename = useApp((state) => state.renameSetlistLabel);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(item.text);

  const commit = () => {
    setEditing(false);
    if (value.trim() && value.trim() !== item.text) rename(item.uid, value);
    else setValue(item.text);
  };

  if (editing) {
    return (
      <input
        autoFocus
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") {
            setValue(item.text);
            setEditing(false);
          }
        }}
        className="min-w-0 flex-1 rounded bg-ink-800 px-1 text-sm text-ink-100 outline-none ring-1 ring-brand-600/50"
      />
    );
  }

  return (
    <button
      onClick={() => setEditing(true)}
      className="min-w-0 flex-1 truncate text-left text-sm text-ink-400 italic"
      title="Clique para editar"
    >
      {item.text}
    </button>
  );
}
