import { useEffect, useState } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import { Store } from "@tauri-apps/plugin-store";
import type { Section } from "../components/Sidebar";
import type { SectionItem } from "./types";

const STORE = "settings.json";

/// Chiavi store per-sezione (ordine + preferiti). Tools conserva le chiavi
/// STORICHE (`toolOrder`/`toolFavorites`) così le preferenze già salvate
/// dall'utente non vanno perse col passaggio al guscio condiviso. Le nuove
/// sezioni usano `<section>Order`/`<section>Favorites`.
function storeKeys(section: Section): { order: string; fav: string } {
  if (section === "tools") return { order: "toolOrder", fav: "toolFavorites" };
  return { order: `${section}Order`, fav: `${section}Favorites` };
}

/// Calcola il nuovo ordine globale spostando `activeId` sopra `overId`, ma
/// CONFINANDO il movimento al gruppo `scopeIds` (es. solo i preferiti). Resta un
/// unico `order` globale: riordino la sotto-lista del gruppo, poi la re-inietto
/// nelle posizioni che il gruppo occupa nell'ordine globale, lasciando intatte
/// le posizioni dell'altro gruppo. Funzione pura → testabile a parte dall'hook.
export function reorderWithinScope(
  prev: string[],
  activeId: string,
  overId: string,
  scopeIds: string[],
): string[] {
  const scoped = prev.filter((id) => scopeIds.includes(id));
  const from = scoped.indexOf(activeId);
  const to = scoped.indexOf(overId);
  if (from < 0 || to < 0 || from === to) return prev;
  const movedScoped = arrayMove(scoped, from, to);
  let i = 0;
  return prev.map((id) => (scopeIds.includes(id) ? movedScoped[i++] : id));
}

/// Preferenze di una macro-sezione (ordine + preferiti) persistite su
/// settings.json. Guscio UNICO riusato da ogni sezione (Tools, Design, …): la
/// sezione passa il proprio `registry` e la propria `section`; le chiavi store e
/// la riconciliazione contro il registry sono gestite qui. Tutto lato frontend,
/// nessun comando Rust.
export function useSectionPrefs(section: Section, registry: SectionItem[]) {
  const keys = storeKeys(section);

  /// Riconcilia l'ordine salvato col registry attuale: tiene gli id salvati che
  /// esistono ancora (nell'ordine salvato) e accoda le voci nuove del registry
  /// non ancora presenti. Così aggiungere una voce la fa comparire in fondo
  /// senza rompere l'ordine personalizzato, e rimuoverne una non lascia orfani.
  function reconcileOrder(savedOrder: string[]): string[] {
    const ids = registry.map((t) => t.id);
    const kept = savedOrder.filter((id) => ids.includes(id));
    const missing = ids.filter((id) => !kept.includes(id));
    return [...kept, ...missing];
  }

  // ordine come lista di id; default = ordine del registry finché non carica.
  const [order, setOrder] = useState<string[]>(() => registry.map((t) => t.id));
  const [favorites, setFavorites] = useState<string[]>([]);
  // evita di scrivere sullo store durante il caricamento iniziale
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const store = await Store.load(STORE);
      const savedOrder = (await store.get<string[]>(keys.order)) ?? [];
      const savedFav = (await store.get<string[]>(keys.fav)) ?? [];
      const ids = registry.map((t) => t.id);
      setOrder(reconcileOrder(savedOrder));
      setFavorites(savedFav.filter((id) => ids.includes(id)));
      setLoaded(true);
    })();
    // section/registry sono stabili per montaggio della sezione; eseguo una volta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function persist(key: string, value: string[]) {
    const store = await Store.load(STORE);
    await store.set(key, value);
    await store.save();
  }

  /// Sposta una voce prima/dopo un'altra (drag&drop) e salva il nuovo ordine.
  /// `scopeIds` sono gli id del gruppo in cui avviene il drag (preferiti o
  /// non-preferiti): il riordino è CONFINATO a quel gruppo, così i due gruppi
  /// hanno ordini indipendenti. Logica pura in `reorderWithinScope`.
  function reorder(activeId: string, overId: string, scopeIds: string[]) {
    setOrder((prev) => {
      const next = reorderWithinScope(prev, activeId, overId, scopeIds);
      if (next === prev) return prev;
      if (loaded) void persist(keys.order, next);
      return next;
    });
  }

  /// Aggiunge/toglie una voce dai preferiti e salva.
  function toggleFavorite(id: string) {
    setFavorites((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      if (loaded) void persist(keys.fav, next);
      return next;
    });
  }

  // le voci del registry nell'ordine personalizzato
  const orderedItems: SectionItem[] = order
    .map((id) => registry.find((t) => t.id === id))
    .filter((t): t is SectionItem => t !== undefined);

  return { orderedItems, favorites, reorder, toggleFavorite };
}
