import { itemTitle } from "@/lib/setlist";
import { useApp } from "@/store/useApp";

/** Onde entram os próximos itens da programação; vale também para o "+" dos hinos e da Bíblia. */
export function InsertPosition() {
  const setlist = useApp((state) => state.setlist);
  const hymns = useApp((state) => state.hymns);
  const bible = useApp((state) => state.bible);
  const insertBefore = useApp((state) => state.insertBefore);
  const setInsertBefore = useApp((state) => state.setInsertBefore);

  if (setlist.length === 0) return null;
  const value = setlist.some((item) => item.uid === insertBefore) ? insertBefore! : "";

  return (
    <label className="flex items-center gap-2 text-xs text-ink-400">
      <span className="shrink-0">Adicionar</span>
      <select
        value={value}
        onChange={(event) => setInsertBefore(event.target.value || null)}
        className="h-8 min-w-0 flex-1 rounded-lg border border-ink-700 bg-ink-800 px-2 text-xs text-ink-200 focus-visible:border-brand-600 focus-visible:outline-none"
      >
        <option value="">no final</option>
        {setlist.map((item, index) => (
          <option key={item.uid} value={item.uid}>
            antes de {index + 1}. {itemTitle(item, hymns, bible)}
          </option>
        ))}
      </select>
    </label>
  );
}
