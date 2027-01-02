import type { Appearance } from "@/lib/appearance";
import type { PassageStyle } from "@/lib/passageStyle";

export type Hymn = {
  /** Identificador estável; o número se repete nas variações A/B e entre coleções. */
  id: number;
  /** Número no hinário; vídeo de canal nem sempre tem. */
  number: number | null;
  title: string;
  /** Título sem acento e em minúsculas, para a busca. */
  search: string;
  /** Coleção de origem (ex: "hasd", "menos-um"); o mesmo hino pode estar em várias. */
  collection: string;
  /** Complemento que distingue versões repetidas (ex: "PLAYBACK", "CD JOVEM"). */
  detail?: string;
  /** Id do hino do HASD que este repete; some da lista "Todos", fica na própria coleção. */
  duplicateOf?: number;
};

/** Origem dos hinos: o hinário (HASD) ou um canal do YouTube (ex: Menos Um). */
export type HymnCollection = {
  id: string;
  sigla: string;
  name: string;
};

export type Hymnal = {
  generatedAt: string;
  language: string;
  hymns: Hymn[];
  collections?: HymnCollection[];
};

/** Mapa id do hino -> id do vídeo no YouTube. */
export type VideoMap = Record<string, string>;

/** Um livro da Bíblia, com o texto de cada capítulo dividido em versículos. */
export type BibleBook = {
  abbrev: string;
  name: string;
  /** Nome sem acento e em minúsculas, para a busca. */
  search: string;
  testament: "at" | "nt";
  /** chapters[capítulo - 1][versículo - 1] */
  chapters: string[][];
};

export type Bible = {
  generatedAt: string;
  version: string;
  books: BibleBook[];
};

/** Recorte de versículos escolhido para projetar (ex: João 3:16-18). */
export type PassageRef = {
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd: number;
};

/** Um item do roteiro do culto: um hino, uma passagem bíblica ou uma etapa da programação. */
export type SetlistItem =
  | {
      /** Identificador local do item; o mesmo hino pode entrar duas vezes. */
      uid: string;
      type: "hymn";
      hymnId: number;
      /** Título escolhido pelo operador; sem ele, vale o do hino. */
      title?: string;
    }
  | ({
      uid: string;
      type: "passage";
      /** Título escolhido pelo operador; sem ele, vale a referência. */
      title?: string;
    } & PassageRef)
  | {
      uid: string;
      type: "label";
      text: string;
    }
  | ({
      uid: string;
      type: "video";
    } & LiveLink);

/** Mídia avulsa (fora do hinário): vídeo do YouTube ou arquivo do computador. */
export type LiveLink = { title: string } & (
  | { videoId: string; file?: undefined }
  | { file: LocalFile; videoId?: undefined }
);

/** Arquivo do computador; o conteúdo fica em IndexedDB (lib/files), aqui só a referência. */
export type LocalFile = {
  id: string;
  name: string;
  kind: "video" | "audio" | "image";
};

/** Modelo pronto de programação (culto de sábado, escola sabatina) para montar o roteiro. */
export type SetlistTemplate = {
  id: string;
  name: string;
  items: string[];
};

/** O que o controle manda para a janela de projeção. */
export type LiveState = {
  videoId: string | null;
  /** Arquivo do computador em cartaz; excludente com o vídeo do YouTube. */
  file: LocalFile | null;
  title: string;
  /** Tela preta por cima do vídeo, sem parar a reprodução. */
  blank: boolean;
  /** Reprodução desejada pelo operador. */
  playing: boolean;
  volume: number;
  /** Pedido de busca na linha do tempo; o nonce faz repetir o mesmo segundo. */
  seek: { time: number; nonce: number } | null;
  /** Passagem bíblica em cartaz; substitui o vídeo na tela enquanto ativa. */
  passage: { reference: string; verses: { number: number; text: string }[] } | null;
  /** Aparência da passagem na projeção (fonte, fundo, cor da letra). */
  passageStyle: PassageStyle;
  /** Cores globais; a projeção usa o fundo e o destaque. */
  appearance: Appearance;
  /** Resultado de sorteio em cartaz; fica por cima do vídeo/passagem. */
  draw: LiveDraw | null;
  /** Contagem regressiva em cartaz; fica por cima do vídeo/passagem. */
  countdown: LiveCountdown | null;
  updatedAt: number;
};

/** Cronômetro regressivo até um horário; cada janela calcula o restante pelo próprio relógio. */
export type LiveCountdown = {
  /** Horário final, em ms desde a época. */
  endsAt: number;
  /** Texto opcional acima do contador (ex: "O culto começa em"). */
  label: string;
};

/** Resultado de um sorteio; o intervalo/lista alimenta a animação de roleta na projeção. */
export type DrawResult = { value: string } & (
  | { kind: "number"; min: number; max: number }
  | { kind: "name"; names: string[] }
);

export type LiveDraw = DrawResult & {
  /** Muda a cada sorteio, para a projeção animar de novo mesmo se o valor repetir. */
  nonce: number;
};

/** O que a janela de projeção responde sobre o player. */
export type PlayerState = {
  /** O player do YouTube carregou. */
  ready: boolean;
  /** O operador já liberou o som com um clique na janela de projeção. */
  activated: boolean;
  playing: boolean;
  buffering: boolean;
  ended: boolean;
  currentTime: number;
  duration: number;
  error: string | null;
  updatedAt: number;
};
