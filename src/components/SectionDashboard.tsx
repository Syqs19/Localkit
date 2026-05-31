import { useMemo, useState } from "react";
import { ChevronLeft, Search, Star, X } from "lucide-react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Section } from "./Sidebar";
import { useSectionPrefs } from "../sections/useSectionPrefs";
import type { SectionItem } from "../sections/types";
import { SectionCard } from "./SectionCard";

/// Wrapper sortable di una SectionCard: il drag parte dopo 8px (soglia del
/// sensor), così un click breve apre la voce invece di iniziare un riordino.
function SortableSectionCard({
  item,
  favorite,
  onOpen,
  onToggleFavorite,
}: {
  item: SectionItem;
  favorite: boolean;
  onOpen: () => void;
  onToggleFavorite: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id });
  // scarta role/tabIndex degli attributes di dnd-kit: SectionCard è già un
  // role="button" tabbabile con il suo onKeyDown, quindi metterli anche sul
  // wrapper darebbe due button annidati e due tab stop per la stessa card.
  // Gli aria-* di dnd-kit restano.
  const { role: _role, tabIndex: _tabIndex, ...a11y } = attributes;
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 20 : undefined,
    // senza questi, premere e trascinare la card avvia la selezione del testo
    // (label/descrizione) invece del riordino: il PointerSensor ha una soglia di
    // 8px e in quei px il browser inizia a selezionare. Li blocco sul wrapper drag.
    touchAction: "none",
    userSelect: "none",
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className="cursor-grab active:cursor-grabbing"
      {...a11y}
      {...listeners}
    >
      <SectionCard
        item={item}
        favorite={favorite}
        onOpen={onOpen}
        onToggleFavorite={onToggleFavorite}
      />
    </div>
  );
}

/// Testo su cui cercare una voce: nome + descrizione + keyword, minuscolo.
function haystack(item: SectionItem): string {
  return [item.label, item.description, ...(item.keywords ?? [])]
    .join(" ")
    .toLowerCase();
}

/// Una voce matcha la query se OGNI termine (separato da spazi) compare nel suo
/// testo di ricerca. Così "json convert" restringe, non allarga.
export function matchesQuery(item: SectionItem, query: string): boolean {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const hay = haystack(item);
  return terms.every((t) => hay.includes(t));
}

/// Dashboard GENERICA di una macro-sezione (Tools, Design, …): griglia di card
/// che aprono una voce a tutto schermo, con ricerca, preferiti e drag-to-reorder.
/// Guscio UNICO: ogni sezione lo monta con il proprio `registry`, la propria
/// `section` (chiavi di persistenza + accent) e il `title` mostrato in UI. Lo
/// stato "quale voce è aperta" vive QUI, così App.tsx non sa nulla delle singole
/// voci. Il riordino usa DndContext dedicati (uno per gruppo), isolati da quello
/// delle clip in App.
export function SectionDashboard({
  registry,
  section,
  title,
}: {
  registry: SectionItem[];
  section: Section;
  title: string;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const { orderedItems, favorites, reorder, toggleFavorite } = useSectionPrefs(
    section,
    registry,
  );
  // drag dopo 8px → un click breve resta un click (apre la voce)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const trimmed = query.trim();
  const searching = trimmed.length > 0;
  // risultati della ricerca (solo quando c'è una query); mantiene l'ordine personalizzato.
  const results = useMemo(
    () => (searching ? orderedItems.filter((t) => matchesQuery(t, trimmed)) : []),
    [searching, trimmed, orderedItems],
  );

  const openItem = openId
    ? orderedItems.find((t) => t.id === openId) ?? null
    : null;

  if (openItem) {
    const Item = openItem.component;
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-zinc-800/60 px-4 py-2">
          <button
            onClick={() => setOpenId(null)}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700/60 bg-zinc-800/60 px-2.5 py-1 text-sm text-zinc-300 transition-colors hover:bg-zinc-800/80 hover:text-zinc-100"
          >
            <ChevronLeft className="h-4 w-4" /> {title}
          </button>
          <span className="text-sm font-medium text-zinc-200">
            {openItem.label}
          </span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <Item />
        </div>
      </div>
    );
  }

  if (orderedItems.length === 0) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <p className="text-sm text-zinc-500">No {title.toLowerCase()} yet.</p>
      </div>
    );
  }

  const favItems = orderedItems.filter((t) => favorites.includes(t.id));
  // "All" mostra solo i NON preferiti: una voce nei Favorites non compare anche
  // qui (niente doppione).
  const otherItems = orderedItems.filter((t) => !favorites.includes(t.id));

  const gridClass =
    "grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3";
  const hasFav = favItems.length > 0;

  /// Griglia trascinabile di un gruppo (Favorites o Other), ognuna con il
  /// proprio DndContext: il riordino è confinato agli id del gruppo, così i due
  /// gruppi hanno ordini indipendenti e non si "incrociano".
  function sortableGrid(group: SectionItem[]) {
    const scopeIds = group.map((t) => t.id);
    return (
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={(e: DragEndEvent) => {
          const { active, over } = e;
          if (over && active.id !== over.id) {
            reorder(String(active.id), String(over.id), scopeIds);
          }
        }}
      >
        <SortableContext items={scopeIds} strategy={rectSortingStrategy}>
          <div className={gridClass}>
            {group.map((item) => (
              <SortableSectionCard
                key={item.id}
                item={item}
                favorite={favorites.includes(item.id)}
                onOpen={() => setOpenId(item.id)}
                onToggleFavorite={() => toggleFavorite(item.id)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    );
  }

  // barra di ricerca (filtra su nome/descrizione/keyword)
  const searchBar = (
    <div className="relative mb-4">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={`Search ${title.toLowerCase()}…`}
        className="w-full rounded-lg border border-zinc-700/60 bg-zinc-900/60 py-2 pl-9 pr-9 text-sm text-zinc-200 placeholder:text-zinc-500 focus:border-accent/50 focus:outline-none"
      />
      {searching && (
        <button
          onClick={() => setQuery("")}
          title="Clear"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-500 hover:text-zinc-200"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  // ricerca attiva: griglia piatta filtrata (niente sezioni/riordino — durante
  // una ricerca non avrebbero senso). Mostra anche i preferiti, qui mescolati.
  if (searching) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {searchBar}
        {results.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">
            No {title.toLowerCase()} match “{trimmed}”.
          </p>
        ) : (
          <div className={gridClass}>
            {results.map((item) => (
              <SectionCard
                key={item.id}
                item={item}
                favorite={favorites.includes(item.id)}
                onOpen={() => setOpenId(item.id)}
                onToggleFavorite={() => toggleFavorite(item.id)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
      {searchBar}
      {/* sezione Favorites: solo se c'è almeno un preferito. Riordinabile via
          drag, con ordine indipendente dagli "Other". */}
      {hasFav && (
        <div className="mb-6">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-zinc-500">
            <Star className="h-3.5 w-3.5 text-amber-400" fill="currentColor" />
            Favorites
          </div>
          {sortableGrid(favItems)}
        </div>
      )}

      {/* voci non preferite: riordinabili via drag, ordine indipendente.
          L'header diventa "Other" se ci sono già dei preferiti sopra. */}
      {otherItems.length > 0 && (
        <>
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">
            {hasFav ? `Other ${title.toLowerCase()}` : `All ${title.toLowerCase()}`}
          </div>
          {sortableGrid(otherItems)}
        </>
      )}
    </div>
  );
}
