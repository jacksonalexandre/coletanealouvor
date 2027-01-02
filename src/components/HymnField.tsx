import { useDeferredValue, useMemo, useState } from "react";
import { Search as SearchIcon, VideoOff } from "lucide-react";
import { HymnMeta } from "@/components/HymnMeta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchHymns } from "@/lib/hymnSearch";
import { useApp } from "@/store/useApp";

const MAX_RESULTS = 30;

/** Escolha de um hino pela busca (título ou número), para a edição de um item da programação. */
export function HymnField({ hymnId, onChange }: { hymnId: number | null; onChange: (id: number) => void }) {
  const hymns = useApp((state) => state.hymns);
  const videos = useApp((state) => state.videos);
  const selected = useApp((state) => state.hymn(hymnId));
  const [searching, setSearching] = useState(!selected);
  const [term, setTerm] = useState("");
  const deferred = useDeferredValue(term);

  const results = useMemo(
    // Repetido do HASD fica de fora, como na lista "Todos".
    () => (deferred.trim() ? searchHymns(hymns.filter((hymn) => hymn.duplicateOf == null), deferred) : []),
    [hymns, deferred],
  );

  const choose = (id: number) => {
    onChange(id);
    setSearching(false);
    setTerm("");
  };

  if (selected && !searching) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-800 py-1.5 pr-1.5 pl-3">
        <div className="min-w-0 flex-1 text-sm text-ink-200">
          {selected.title}
          <HymnMeta hymn={selected} />
          {!videos[String(selected.id)] && <p className="text-xs text-amber-400">Este hino não tem vídeo.</p>}
        </div>
        <Button variant="ghost" size="sm" className="shrink-0" onClick={() => setSearching(true)}>
          Trocar
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
        <Input
          autoFocus
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && results[0] && choose(results[0].id)}
          placeholder="Buscar hino por título ou número"
          aria-label="Buscar hino"
          className="pl-9"
          autoComplete="off"
        />
      </div>
      {deferred.trim() !== "" && (
        <ul className="max-h-60 overflow-y-auto rounded-lg border border-ink-700">
          {results.slice(0, MAX_RESULTS).map((hymn) => (
            <li key={hymn.id}>
              <button
                type="button"
                onClick={() => choose(hymn.id)}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-ink-200 hover:bg-ink-800 focus-visible:bg-ink-800 focus-visible:outline-none"
              >
                <span className="min-w-0 flex-1">
                  {hymn.title}
                  <HymnMeta hymn={hymn} />
                </span>
                {!videos[String(hymn.id)] && <VideoOff className="size-3.5 shrink-0 text-amber-500/60" />}
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="px-3 py-4 text-center text-sm text-ink-400">Nenhum hino encontrado.</li>}
          {results.length > MAX_RESULTS && (
            <li className="px-3 py-2 text-xs text-ink-400">Mostrando {MAX_RESULTS} de {results.length}. Digite mais para filtrar.</li>
          )}
        </ul>
      )}
    </div>
  );
}
