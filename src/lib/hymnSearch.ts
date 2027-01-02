import { normalize } from "@/lib/utils";
import type { Hymn } from "@/lib/types";

/** Busca por título ou número; sem termo, devolve tudo em ordem alfabética. */
export function searchHymns(hymns: Hymn[], term: string): Hymn[] {
  const query = normalize(term).trim();
  // Sem busca: ordem alfabética pelo título, o número é só um detalhe.
  if (!query) return [...hymns].sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));

  const number = /^\d+$/.test(query) ? Number(query) : null;
  const parts = query.split(/\s+/);

  return hymns
    .filter((hymn) => {
      if (number != null && hymn.number === number) return true;
      return parts.every((part) => hymn.search.includes(part));
    })
    .sort((a, b) => {
      // Número exato primeiro, depois quem começa com o termo buscado, depois alfabética.
      if (number != null) {
        const exact = (hymn: Hymn) => (hymn.number === number ? 0 : 1);
        if (exact(a) !== exact(b)) return exact(a) - exact(b);
      }
      const starts = (hymn: Hymn) => (hymn.search.startsWith(query) ? 0 : 1);
      if (starts(a) !== starts(b)) return starts(a) - starts(b);
      return a.title.localeCompare(b.title, "pt-BR");
    });
}
