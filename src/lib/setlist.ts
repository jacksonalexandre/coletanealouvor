import { passageReference } from "@/lib/bible";
import type { BibleBook, Hymn, SetlistItem } from "@/lib/types";

/** Título do que o item abre, sem contar o que o operador escreveu por cima. */
export function originalTitle(item: SetlistItem, hymns: Hymn[], bible: BibleBook[]): string {
  if (item.type === "hymn") return hymns.find((hymn) => hymn.id === item.hymnId)?.title ?? "Hino removido";
  if (item.type === "passage") return bible.length ? passageReference(bible, item) : "Passagem";
  return item.type === "label" ? item.text : item.title;
}

/** Título que aparece na programação. */
export function itemTitle(item: SetlistItem, hymns: Hymn[], bible: BibleBook[]): string {
  if (item.type === "label") return item.text;
  return item.title ?? originalTitle(item, hymns, bible);
}
