import { useEffect, useState } from "react";
import { Store } from "@tauri-apps/plugin-store";

const STORE = "settings.json";
const KEY = "designPalettes"; // nuovo formato: liste multiple con nome
const LEGACY_KEY = "designPalette"; // vecchio formato: string[] (una palette)

/// Una palette nominata: id stabile (per la key React + selezione) + nome
/// modificabile + colori in HEX.
export interface NamedPalette {
  id: string;
  name: string;
  colors: string[];
}

/// Costruisce lo stato iniziale dal salvataggio: se esiste già il nuovo formato
/// lo usa; altrimenti **migra** il vecchio `string[]` in una palette "Default";
/// altrimenti parte con una palette vuota. Funzione pura → testabile.
export function migrate(
  saved: NamedPalette[] | undefined,
  legacy: string[] | undefined,
): NamedPalette[] {
  if (saved && saved.length > 0) return saved;
  if (legacy && legacy.length > 0) {
    return [{ id: "p1", name: "Default", colors: legacy }];
  }
  return [{ id: "p1", name: "Default", colors: [] }];
}

/// Prossimo id palette: max(id numerico esistente) + 1, così è deterministico
/// (niente Math.random) e non collide.
function nextId(palettes: NamedPalette[]): string {
  const max = palettes.reduce((m, p) => {
    const n = Number(p.id.replace(/\D/g, ""));
    return Number.isFinite(n) && n > m ? n : m;
  }, 0);
  return `p${max + 1}`;
}

/// Palette di colori dell'utente, persistite su settings.json. Supporta più
/// palette nominate (selettore attivo) e migra in automatico dal vecchio formato
/// a palette singola. Una palette è una lista di stringhe HEX; il formato dei
/// colori è responsabilità del chiamante (usa `design/shared/color.ts`).
export function usePalette() {
  const [palettes, setPalettes] = useState<NamedPalette[]>([]);
  const [activeId, setActiveId] = useState<string>("p1");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const store = await Store.load(STORE);
      const saved = await store.get<NamedPalette[]>(KEY);
      const legacy = await store.get<string[]>(LEGACY_KEY);
      const initial = migrate(saved, legacy);
      setPalettes(initial);
      setActiveId(initial[0].id);
      setLoaded(true);
    })();
  }, []);

  // Persistenza reattiva: salva lo stato OGNI volta che `palettes` cambia, ma
  // solo dopo il caricamento iniziale. Così "Add all" (9 setPalettes in fila)
  // produce un solo salvataggio dello stato finale, invece di 9 `store.save()`
  // concorrenti che andrebbero in race sul disco.
  useEffect(() => {
    if (!loaded) return;
    void (async () => {
      const store = await Store.load(STORE);
      await store.set(KEY, palettes);
      await store.save();
    })();
  }, [palettes, loaded]);

  /// Applica una trasformazione allo stato corrente. Usa l'updater funzionale di
  /// React (`prev`), NON la `palettes` catturata nella closure: così più
  /// aggiornamenti in rapida successione (es. "Add all", che chiama addColor N
  /// volte di fila) partono ognuno dallo stato più recente e si accumulano. La
  /// persistenza è gestita dall'effect qui sopra.
  function update(fn: (prev: NamedPalette[]) => NamedPalette[]) {
    setPalettes(fn);
  }

  const active = palettes.find((p) => p.id === activeId) ?? palettes[0];

  function addColor(hex: string) {
    update((prev) =>
      prev.map((p) =>
        p.id === activeId && !p.colors.includes(hex)
          ? { ...p, colors: [...p.colors, hex] }
          : p,
      ),
    );
  }

  function removeColor(hex: string) {
    update((prev) =>
      prev.map((p) =>
        p.id === activeId
          ? { ...p, colors: p.colors.filter((c) => c !== hex) }
          : p,
      ),
    );
  }

  function addPalette() {
    // azione da bottone singolo (non in loop): leggo `palettes` dalla closure
    // per calcolare id/nome e attivare la nuova palette, evitando side-effect
    // dentro l'updater di setState.
    const id = nextId(palettes);
    update((prev) => [
      ...prev,
      { id, name: `Palette ${prev.length + 1}`, colors: [] },
    ]);
    setActiveId(id);
  }

  function renamePalette(id: string, name: string) {
    update((prev) => prev.map((p) => (p.id === id ? { ...p, name } : p)));
  }

  function removePalette(id: string) {
    if (palettes.length <= 1) return; // ne resta sempre almeno una
    update((prev) => prev.filter((p) => p.id !== id));
    if (activeId === id) {
      const fallback = palettes.find((p) => p.id !== id);
      if (fallback) setActiveId(fallback.id);
    }
  }

  return {
    palettes,
    active,
    activeId,
    setActiveId,
    addColor,
    removeColor,
    addPalette,
    renamePalette,
    removePalette,
  };
}
