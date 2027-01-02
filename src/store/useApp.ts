import { create } from "zustand";
import {
  type Appearance,
  applyAppearance,
  DEFAULT_APPEARANCE,
  defaultsFor,
  normalizeAppearance,
  type Theme,
  THEME_COLORS,
} from "@/lib/appearance";
import { clampPassage, findBook } from "@/lib/bible";
import { type BibleVersionId, DEFAULT_BIBLE_VERSION, isBibleVersion } from "@/lib/bibleVersions";
import { DEFAULT_LAYOUT, type Layout, normalizeLayout } from "@/lib/layout";
import { DEFAULT_PASSAGE_STYLE, type PassageStyle } from "@/lib/passageStyle";
import { openDisplayWindow } from "@/lib/screens";
import { pruneFiles } from "@/lib/files";
import { loadBible, loadHymnal, loadVideoMap, local } from "@/lib/storage";
import { parseVideoId } from "@/lib/youtube";
import { canEditHymns, useAuth } from "@/store/useAuth";
import type {
  BibleBook,
  DrawResult,
  Hymn,
  HymnCollection,
  Hymnal,
  LiveCountdown,
  LiveDraw,
  LiveLink,
  PassageRef,
  PlayerState,
  SetlistItem,
  SetlistTemplate,
  VideoMap,
} from "@/lib/types";

/** Volume a restaurar ao tirar do mudo. */
let volumeBeforeMute = 1;

const emptyPlayer: PlayerState = {
  ready: false,
  activated: false,
  playing: false,
  buffering: false,
  ended: false,
  currentTime: 0,
  duration: 0,
  error: null,
  updatedAt: 0,
};

type State = {
  hymns: Hymn[];
  /** Coleções de hinos (HASD, Menos Um…), na ordem do filtro. */
  collections: HymnCollection[];
  /** Filtro da busca de hinos: id da coleção, ou null para todas. */
  hymnCollection: string | null;
  loading: boolean;
  error: string | null;

  videos: VideoMap;

  bible: BibleBook[];
  bibleVersion: BibleVersionId;
  bibleLoading: boolean;

  setlist: SetlistItem[];
  /** Itens novos entram antes deste item do roteiro; null = no final. */
  insertBefore: string | null;
  /** Uid do item do roteiro em cartaz na projeção agora (hino ou passagem). */
  activeUid: string | null;
  /** Hino selecionado no painel (busca/roteiro) — só o que está em cartaz de verdade. */
  hymnId: number | null;
  /** Uid do item do roteiro correspondente ao hino selecionado, se veio de lá. */
  hymnUid: string | null;
  /** Hino em cartaz na projeção agora; só muda com uma ação explícita (Tocar, duplo clique, próximo/anterior). */
  liveHymnId: number | null;
  /** Vídeo do hino em cartaz, fixado ao entrar no ar: mudar o cadastro (ou entrar na conta) não troca o que toca. */
  liveVideoId: string | null;
  /** Mídia avulsa (link colado ou arquivo) em cartaz; excludente com o hino e a passagem. */
  liveLink: LiveLink | null;
  /** Passagem em cartaz na projeção; excludente com o vídeo do hino. */
  passage: PassageRef | null;
  /** Aparência da passagem na projeção (fonte, fundo, cor da letra). */
  passageStyle: PassageStyle;
  /** Cores globais do app e da projeção. */
  appearance: Appearance;
  /** Colunas da tela de controle (ordem, quais aparecem e largura). */
  layout: Layout;
  /** Sorteio em cartaz na projeção. */
  draw: LiveDraw | null;
  /** Cronômetro regressivo em cartaz na projeção. */
  countdown: LiveCountdown | null;

  /** O que o operador quer que aconteça na projeção. */
  playing: boolean;
  blank: boolean;
  volume: number;
  seek: { time: number; nonce: number } | null;

  /** O que a janela de projeção informa de volta. */
  player: PlayerState;
  displayOpen: boolean;
  /** Referência à janela de projeção aberta por nós; null se nunca abrimos ou se já fechou. */
  displayWindow: Window | null;
  screenKey: string | null;
  /**
   * Tocar no próprio aparelho: a projeção fica embutida na aba "Ao vivo" em vez
   * de abrir outra janela. Padrão no celular/tablet, onde não há segunda tela.
   */
  inlinePlayer: boolean;
  /** Apagar a tela sozinho quando o vídeo termina. */
  blankOnEnd: boolean;
};

type Actions = {
  boot: () => Promise<void>;
  hymn: (id: number | null) => Hymn | null;
  videoOf: (id: number | null) => string | null;
  book: (abbrev: string) => BibleBook | null;
  /** `persist: false` só carrega (abertura do app), sem contar como mudança de preferência. */
  setBibleVersion: (version: BibleVersionId, persist?: boolean) => Promise<void>;

  openHymn: (id: number, uid?: string | null) => void;
  /** Põe no ar o hino selecionado agora (sem tocar); usado por Tocar/duplo clique/próximo. */
  commitLive: () => void;
  stepHymn: (delta: number) => void;
  /** Põe um vídeo avulso no ar, parado (como commitLive faz com o hino). */
  commitLink: (link: LiveLink, uid?: string | null) => void;
  /** Põe um vídeo avulso no ar e já toca, abrindo a projeção se preciso. */
  playLink: (link: LiveLink, uid?: string | null) => Promise<void>;
  closeLink: () => void;
  addVideoToSetlist: (link: LiveLink) => void;

  openPassage: (ref: PassageRef, uid?: string | null) => void;
  closePassage: () => void;
  movePassageVerses: (delta: number) => void;
  setPassageStyle: (patch: Partial<PassageStyle>) => void;
  setAppearance: (patch: Partial<Appearance>) => void;
  /** Troca o tema; fundo e fonte do app voltam para os do tema escolhido. */
  setTheme: (theme: Theme) => void;
  resetAppearance: () => void;
  setLayout: (layout: Layout) => void;
  resetLayout: () => void;
  showDraw: (draw: DrawResult) => Promise<void>;
  closeDraw: () => void;
  showCountdown: (countdown: LiveCountdown) => Promise<void>;
  closeCountdown: () => void;

  play: () => Promise<void>;
  pause: () => void;
  toggle: () => void;
  resumeLink: () => Promise<void>;
  seekTo: (time: number) => void;
  /** Avança/volta a partir da posição atual (J/L, Shift+setas). */
  seekBy: (seconds: number) => void;
  setVolume: (volume: number) => void;
  /** Zera o volume ou volta ao de antes (tecla M). */
  toggleMute: () => void;
  setBlank: (blank: boolean) => void;

  setVideo: (hymnId: number, input: string) => boolean;
  clearVideo: (hymnId: number) => void;

  setInsertBefore: (uid: string | null) => void;
  /** Troca o título e/ou o que o item abre, sem mexer no que está no ar. */
  updateSetlistItem: (item: SetlistItem) => void;
  addToSetlist: (id: number) => void;
  addPassageToSetlist: (ref: PassageRef) => void;
  addLabelToSetlist: (text: string) => void;
  renameSetlistLabel: (uid: string, text: string) => void;
  loadSetlistTemplate: (template: SetlistTemplate) => void;
  removeFromSetlist: (uid: string) => void;
  reorderSetlist: (items: SetlistItem[]) => void;
  clearSetlist: () => void;

  setPlayer: (state: PlayerState) => void;
  setDisplayOpen: (open: boolean) => void;
  /** Abre a janela de projeção (ou reaproveita a já aberta). false se o navegador bloqueou. */
  openDisplay: () => Promise<boolean>;
  closeDisplay: () => void;
  setScreenKey: (key: string | null) => void;
  setInlinePlayer: (inline: boolean) => void;
  setBlankOnEnd: (blankOnEnd: boolean) => void;
  setHymnCollection: (collection: string | null) => void;
  /** Relê do navegador as preferências (ex: depois de chegarem da conta no login). */
  reloadPreferences: () => Promise<void>;
  /** Muda quando as preferências são recarregadas; remonta o que lê do navegador só ao abrir. */
  preferencesVersion: number;
};

/** Cache antigo (antes das coleções) não traz "collection": tudo era do HASD. */
function hymnalState(hymnal: Hymnal) {
  return {
    hymns: hymnal.hymns.map((hymn) => (hymn.collection ? hymn : { ...hymn, collection: "hasd" })),
    collections: hymnal.collections ?? [],
  };
}

const uid = () => Math.random().toString(36).slice(2, 10);

/** Acrescenta itens no ponto escolhido pelo operador, ou no final. */
function insertItems(state: State, items: SetlistItem[]) {
  const setlist = [...state.setlist];
  const at = setlist.findIndex((item) => item.uid === state.insertBefore);
  setlist.splice(at < 0 ? setlist.length : at, 0, ...items);
  local.set("setlist", setlist);
  return { setlist };
}

/** Só a mídia do item, sem os campos do roteiro. */
const linkOf = ({ uid: _uid, type: _type, ...link }: Extract<SetlistItem, { type: "video" }>) => link as LiveLink;

const isLocalFile = (file: unknown) => {
  const value = file as Partial<Record<"id" | "name" | "kind", unknown>> | null | undefined;
  return (
    typeof value?.id === "string" &&
    typeof value.name === "string" &&
    ["video", "audio", "image"].includes(value.kind as string)
  );
};

/** Imagem não toca: entra no ar direto, sem play. */
const isPlayable = (link: LiveLink | null) => link?.file?.kind !== "image";

/** Formato antigo do roteiro guardava só hinos, sem o campo "type". */
function normalizeSetlist(raw: unknown): SetlistItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item): SetlistItem[] => {
    if (!item || typeof item !== "object" || typeof item.uid !== "string") return [];
    if (item.type === "hymn" && typeof item.hymnId === "number") return [item as SetlistItem];
    if (item.type === "label" && typeof item.text === "string") return [item as SetlistItem];
    if (item.type === "video" && typeof item.title === "string" && (typeof item.videoId === "string" || isLocalFile(item.file))) {
      return [item as SetlistItem];
    }
    if (
      item.type === "passage" &&
      typeof item.book === "string" &&
      typeof item.chapter === "number" &&
      typeof item.verseStart === "number" &&
      typeof item.verseEnd === "number"
    ) {
      return [item as SetlistItem];
    }
    if (item.type == null && typeof item.hymnId === "number") {
      return [{ uid: item.uid, type: "hymn", hymnId: item.hymnId }];
    }
    return [];
  });
}

/** Celular/tablet: toque como entrada principal, sem mouse. */
function isTouchDevice() {
  return typeof matchMedia !== "undefined" && matchMedia("(hover: none) and (pointer: coarse)").matches;
}

// Aplica as cores antes do primeiro render, para não piscar o tema padrão.
const initialAppearance = normalizeAppearance(local.get<unknown>("appearance", DEFAULT_APPEARANCE));
if (typeof document !== "undefined") applyAppearance(initialAppearance);

export const useApp = create<State & Actions>((set, get) => ({
  hymns: [],
  collections: [],
  hymnCollection: local.get<string | null>("hymnCollection", null),
  loading: true,
  error: null,

  videos: {},

  bible: [],
  bibleVersion: (() => {
    const stored = local.get("bibleVersion", DEFAULT_BIBLE_VERSION);
    return isBibleVersion(stored) ? stored : DEFAULT_BIBLE_VERSION;
  })(),
  bibleLoading: false,

  setlist: normalizeSetlist(local.get<unknown[]>("setlist", [])),
  insertBefore: null,
  activeUid: null,
  hymnId: null,
  hymnUid: null,
  liveHymnId: null,
  liveVideoId: null,
  liveLink: null,
  passage: null,
  passageStyle: local.get("passageStyle", DEFAULT_PASSAGE_STYLE),
  appearance: initialAppearance,
  layout: normalizeLayout(local.get<unknown>("layout", DEFAULT_LAYOUT)),
  draw: null,
  countdown: null,

  playing: false,
  blank: false,
  volume: local.get("volume", 1),
  seek: null,

  player: emptyPlayer,
  displayOpen: false,
  displayWindow: null,
  screenKey: local.get<string | null>("screenKey", null),
  inlinePlayer: local.get("inlinePlayer", isTouchDevice()),
  blankOnEnd: local.get("blankOnEnd", true),
  preferencesVersion: 0,

  async boot() {
    try {
      const [hymnal, videos] = await Promise.all([
        loadHymnal((fresh) => set(hymnalState(fresh))),
        loadVideoMap(),
      ]);
      set({ ...hymnalState(hymnal), videos, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : "Falha ao carregar o hinário",
      });
      return;
    }

    void pruneFiles(
      new Set(get().setlist.flatMap((item) => (item.type === "video" && item.file ? [item.file.id] : []))),
    );

    // A Bíblia é um recurso à parte: sem ela a busca de passagens some, mas o
    // hinário continua funcionando normalmente.
    await get().setBibleVersion(get().bibleVersion, false);
  },

  hymn(id) {
    if (id == null) return null;
    return get().hymns.find((hymn) => hymn.id === id) ?? null;
  },

  videoOf(id) {
    if (id == null) return null;
    return get().videos[String(id)] ?? null;
  },

  book(abbrev) {
    return findBook(get().bible, abbrev);
  },

  async setBibleVersion(version, persist = true) {
    if (persist) local.set("bibleVersion", version);
    set({ bibleVersion: version, bibleLoading: true });
    try {
      const bible = await loadBible(version, (fresh) => {
        if (get().bibleVersion === version) set({ bible: fresh.books });
      });
      if (get().bibleVersion === version) set({ bible: bible.books, bibleLoading: false });
    } catch {
      // Versão ainda não importada no Supabase (ou offline sem cache).
      if (get().bibleVersion === version) set({ bibleLoading: false });
    }
  },

  openHymn(id, itemUid = null) {
    // Só seleciona (busca/roteiro): olhar um hino não pode mexer no que já está no ar.
    // O ar só muda com commitLive (Tocar, duplo clique, próximo/anterior).
    set({ hymnId: id, hymnUid: itemUid });
  },

  commitLive() {
    // Põe no ar o hino selecionado agora; começa parado, o operador decide quando toca.
    set({
      liveHymnId: get().hymnId,
      liveVideoId: get().videoOf(get().hymnId),
      activeUid: get().hymnUid,
      liveLink: null,
      passage: null,
      draw: null,
      countdown: null,
      playing: false,
      blank: false,
      seek: null,
      player: { ...emptyPlayer, activated: get().player.activated },
    });
  },

  stepHymn(delta) {
    // Etapas da programação sem hino (ex: "Oração") não têm o que projetar, então
    // navegar pelo teclado pula direto para o próximo/anterior hino da lista, sempre no ar
    // (é um controle de show, não uma busca).
    // Vídeos avulsos contam como hinos: também têm o que tocar.
    const hymnItems = get().setlist.filter(
      (item): item is Extract<SetlistItem, { type: "hymn" | "video" }> =>
        item.type === "hymn" || item.type === "video",
    );
    if (hymnItems.length === 0) return;
    const { activeUid } = get();
    const current = hymnItems.findIndex((item) => item.uid === activeUid);
    const next = hymnItems[Math.min(Math.max(current + delta, 0), hymnItems.length - 1)];
    if (!next || next.uid === activeUid) return;
    if (next.type === "video") {
      get().commitLink(linkOf(next), next.uid);
      return;
    }
    get().openHymn(next.hymnId, next.uid);
    get().commitLive();
  },

  commitLink(link, itemUid = null) {
    // O hino selecionado sai da seleção: assim "Tocar" retoma o link, e clicar
    // num hino volta a ter o hino como alvo.
    set({
      liveLink: link,
      liveHymnId: null,
      liveVideoId: null,
      hymnId: null,
      hymnUid: null,
      activeUid: itemUid,
      passage: null,
      draw: null,
      countdown: null,
      playing: false,
      blank: false,
      seek: null,
      player: { ...emptyPlayer, activated: get().player.activated },
    });
  },

  async playLink(link, itemUid = null) {
    get().commitLink(link, itemUid);
    if (!get().displayOpen) await get().openDisplay();
    if (isPlayable(link)) set({ playing: true });
  },

  closeLink() {
    set({ liveLink: null, playing: false, activeUid: null });
  },

  addVideoToSetlist(link) {
    set(insertItems(get(), [{ uid: uid(), type: "video", ...link }]));
  },

  openPassage(ref, itemUid = null) {
    // Passagem substitui o vídeo na tela; o hino fica pausado até o operador voltar a ele.
    // Já é uma ação explícita de "botar no ar" (botão Projetar / duplo clique no roteiro).
    set({
      passage: clampPassage(get().bible, ref) ?? ref,
      activeUid: itemUid,
      liveHymnId: null,
      liveVideoId: null,
      liveLink: null,
      draw: null,
      countdown: null,
      playing: false,
      blank: false,
    });
  },

  closePassage() {
    set({ passage: null, activeUid: null });
  },

  movePassageVerses(delta) {
    const { passage, bible } = get();
    if (!passage) return;
    const chapter = findBook(bible, passage.book)?.chapters[passage.chapter - 1];
    if (!chapter) return;
    const span = passage.verseEnd - passage.verseStart;
    const verseStart = Math.min(Math.max(passage.verseStart + delta, 1), chapter.length - span);
    set({ passage: { ...passage, verseStart, verseEnd: verseStart + span } });
  },

  setPassageStyle(patch) {
    const passageStyle = { ...get().passageStyle, ...patch };
    local.set("passageStyle", passageStyle);
    set({ passageStyle });
  },

  setAppearance(patch) {
    const appearance = { ...get().appearance, ...patch };
    local.set("appearance", appearance);
    applyAppearance(appearance);
    set({ appearance });
  },

  setTheme(theme) {
    get().setAppearance({ theme, ...THEME_COLORS[theme] });
  },

  resetAppearance() {
    // Restaura as cores do tema atual, sem trocar de tema.
    const appearance = defaultsFor(get().appearance.theme);
    local.set("appearance", appearance);
    applyAppearance(appearance);
    set({ appearance });
  },

  async showDraw(draw) {
    set({ draw: { ...draw, nonce: Date.now() }, countdown: null, blank: false });
    // Sortear é um gesto do operador, então dá para abrir a projeção se estiver fechada.
    if (!get().displayOpen) await get().openDisplay();
  },

  closeDraw() {
    set({ draw: null });
  },

  async showCountdown(countdown) {
    set({ countdown, draw: null, blank: false });
    if (!get().displayOpen) await get().openDisplay();
  },

  closeCountdown() {
    set({ countdown: null });
  },

  async play() {
    if (!get().videoOf(get().hymnId)) return;
    get().commitLive();
    // Tocar sem projeção aberta não mostra nada; abrimos por conta do operador.
    if (!get().displayOpen) await get().openDisplay();
    set({ playing: true, blank: false });
  },

  pause() {
    set({ playing: false });
  },

  toggle() {
    if (get().playing) get().pause();
    // Link no ar e nenhum hino selecionado depois dele: retoma o link.
    else if (get().liveLink && get().hymnId == null) void get().resumeLink();
    else void get().play();
  },

  async resumeLink() {
    if (!get().displayOpen) await get().openDisplay();
    set({ playing: isPlayable(get().liveLink), blank: false });
  },

  seekTo(time) {
    set({ seek: { time: Math.max(0, time), nonce: Date.now() } });
  },

  seekBy(seconds) {
    const { seek, player, playing } = get();
    // Busca recém-pedida que o player ainda não confirmou: soma a partir dela (J J J).
    const base =
      seek && seek.nonce > player.updatedAt
        ? seek.time
        : player.currentTime + (playing && player.playing ? (Date.now() - player.updatedAt) / 1000 : 0);
    const target = base + seconds;
    get().seekTo(player.duration > 0 ? Math.min(target, player.duration - 0.5) : target);
  },

  setVolume(volume) {
    local.set("volume", volume);
    set({ volume });
  },

  toggleMute() {
    const { volume } = get();
    if (volume > 0) {
      volumeBeforeMute = volume;
      get().setVolume(0);
    } else get().setVolume(volumeBeforeMute || 1);
  },

  setBlank(blank) {
    set({ blank });
  },

  setVideo(hymnId, input) {
    if (!canEditHymns(useAuth.getState())) return false;
    const videoId = parseVideoId(input);
    if (!videoId) return false;
    const videos = { ...get().videos, [String(hymnId)]: videoId };
    local.set("videos", { ...local.get<VideoMap>("videos", {}), [String(hymnId)]: videoId });
    set({ videos });
    return true;
  },

  clearVideo(hymnId) {
    if (!canEditHymns(useAuth.getState())) return;
    const videos = { ...get().videos };
    delete videos[String(hymnId)];
    const stored = { ...local.get<VideoMap>("videos", {}) };
    delete stored[String(hymnId)];
    local.set("videos", stored);
    // Só para a projeção se o hino editado for o que está no ar; mexer no link de
    // outro hino não pode interromper o que já está tocando.
    set(hymnId === get().liveHymnId ? { videos, playing: false, liveVideoId: null } : { videos });
  },

  setInsertBefore(itemUid) {
    set({ insertBefore: itemUid });
  },

  updateSetlistItem(updated) {
    const setlist = get().setlist.map((item) => (item.uid === updated.uid ? updated : item));
    local.set("setlist", setlist);
    set({ setlist });
  },

  addToSetlist(id) {
    set(insertItems(get(), [{ uid: uid(), type: "hymn", hymnId: id }]));
  },

  addPassageToSetlist(ref) {
    set(insertItems(get(), [{ uid: uid(), type: "passage", ...ref }]));
  },

  addLabelToSetlist(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    set(insertItems(get(), [{ uid: uid(), type: "label", text: trimmed }]));
  },

  renameSetlistLabel(itemUid, text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const setlist = get().setlist.map((item): SetlistItem =>
      item.uid === itemUid && item.type === "label" ? { ...item, text: trimmed } : item,
    );
    local.set("setlist", setlist);
    set({ setlist });
  },

  /** Acrescenta as etapas do modelo (culto de sábado, escola sabatina, ...) ao roteiro atual. */
  loadSetlistTemplate(template) {
    const items: SetlistItem[] = template.items.map((text) => ({ uid: uid(), type: "label", text }));
    set(insertItems(get(), items));
  },

  removeFromSetlist(itemUid) {
    const index = get().setlist.findIndex((item) => item.uid === itemUid);
    const setlist = get().setlist.filter((item) => item.uid !== itemUid);
    local.set("setlist", setlist);
    // O ponto de inserção fica no mesmo lugar: passa para o item que veio ocupar a posição.
    if (get().insertBefore === itemUid) set({ insertBefore: setlist[index]?.uid ?? null });
    set({ setlist, activeUid: get().activeUid === itemUid ? null : get().activeUid });
  },

  reorderSetlist(items) {
    local.set("setlist", items);
    set({ setlist: items });
  },

  clearSetlist() {
    local.set("setlist", []);
    set({ setlist: [], activeUid: null, insertBefore: null });
  },

  setPlayer(state) {
    const { player, blankOnEnd, liveHymnId, liveLink, passage, draw, countdown } = get();
    // Só na hora em que termina: relatórios seguintes não podem reapagar uma tela que o operador acendeu.
    const justEnded = state.ended && !player.ended;
    // Sorteio, cronômetro e passagem ficam por cima do vídeo: o fim dele não os apaga.
    const videoOnScreen = (liveHymnId != null || !!liveLink) && !passage && !draw && !countdown;
    set({
      player: state,
      // O fim do vídeo volta o botão para "tocar".
      playing: state.ended ? false : get().playing,
      ...(justEnded && videoOnScreen && blankOnEnd ? { blank: true } : {}),
    });
  },

  setDisplayOpen(open) {
    // Só o sinalizador do canal; a referência da janela é responsabilidade de
    // openDisplay/closeDisplay (o canal pode soltar "fechou" sem a janela ter fechado
    // de verdade — remontagem em StrictMode, por exemplo).
    set({ displayOpen: open, player: open ? get().player : emptyPlayer });
  },

  async openDisplay() {
    // Tocando no aparelho, a projeção embutida já está montada; não há janela para abrir.
    if (get().inlinePlayer) return true;
    // A permissão de gerenciamento de janelas só é concedida dentro de um gesto
    // do usuário, por isso isto só deve rodar a partir de um clique/tecla real.
    const opened = await openDisplayWindow(get().screenKey);
    if (!opened) return false;
    set({ displayWindow: opened.window, displayOpen: true });
    return true;
  },

  closeDisplay() {
    get().displayWindow?.close();
    set({ displayWindow: null, displayOpen: false, player: emptyPlayer });
  },

  setScreenKey(key) {
    local.set("screenKey", key);
    set({ screenKey: key });
  },

  setLayout(layout) {
    const next = normalizeLayout(layout);
    local.set("layout", next);
    set({ layout: next });
  },

  resetLayout() {
    get().setLayout(DEFAULT_LAYOUT);
  },

  async reloadPreferences() {
    const appearance = normalizeAppearance(local.get<unknown>("appearance", DEFAULT_APPEARANCE));
    applyAppearance(appearance);
    set({
      appearance,
      passageStyle: local.get("passageStyle", DEFAULT_PASSAGE_STYLE),
      setlist: normalizeSetlist(local.get<unknown[]>("setlist", [])),
      hymnCollection: local.get<string | null>("hymnCollection", null),
      blankOnEnd: local.get("blankOnEnd", true),
      layout: normalizeLayout(local.get<unknown>("layout", DEFAULT_LAYOUT)),
      preferencesVersion: get().preferencesVersion + 1,
    });

    const stored = local.get("bibleVersion", DEFAULT_BIBLE_VERSION);
    const version = isBibleVersion(stored) ? stored : DEFAULT_BIBLE_VERSION;
    if (version !== get().bibleVersion) void get().setBibleVersion(version, false);

    // Vídeos cadastrados na mão vêm por cima do mapa do banco (já em cache).
    set({ videos: await loadVideoMap() });
  },

  setHymnCollection(collection) {
    local.set("hymnCollection", collection);
    set({ hymnCollection: collection });
  },

  setBlankOnEnd(blankOnEnd) {
    local.set("blankOnEnd", blankOnEnd);
    set({ blankOnEnd });
  },

  setInlinePlayer(inline) {
    local.set("inlinePlayer", inline);
    // Uma projeção só por vez: a janela separada fecha ao passar para o aparelho.
    if (inline) get().closeDisplay();
    set({ inlinePlayer: inline });
  },
}));
