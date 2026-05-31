import { useEffect, useRef, useState } from "react";
import { Store } from "@tauri-apps/plugin-store";

const STORE = "settings.json";

/// Stato di un tool persistito su settings.json: come `useState`, ma idrata il
/// valore iniziale dallo store (se presente) e ci risalva a ogni cambiamento.
/// Così un tool ricorda l'ultimo stato fra cambi di tab e riavvii. La chiave
/// dovrebbe essere unica e namespacizzata (es. "toolState.shadow").
///
/// La persistenza avviene in un effect (un solo `store.save()` per cambiamento,
/// niente race) e solo DOPO l'idratazione, per non sovrascrivere il salvato col
/// default durante il primo render.
export function useToolState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const hydrated = useRef(false);

  // idratazione una tantum dallo store
  useEffect(() => {
    let alive = true;
    void (async () => {
      const store = await Store.load(STORE);
      const saved = await store.get<T>(key);
      if (alive && saved !== undefined && saved !== null) setValue(saved);
      hydrated.current = true;
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // salva a ogni cambiamento, ma solo dopo l'idratazione
  useEffect(() => {
    if (!hydrated.current) return;
    void (async () => {
      const store = await Store.load(STORE);
      await store.set(key, value);
      await store.save();
    })();
  }, [key, value]);

  return [value, setValue] as const;
}
