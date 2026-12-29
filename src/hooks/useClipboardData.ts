import { useCallback, useEffect, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  api,
  onClipsChanged,
  onWindowShown,
  type Clip,
  type Tag,
} from "../lib/api";

/// Sorgente dati della Clipboard: possiede `clips` e `tags`, li ricarica dal
/// backend (lista o ricerca a seconda di `query`) e si sottoscrive una sola
/// volta all'evento `clips-changed` del watcher. Espone anche il feedback
/// "Copiato" (`copiedId` lampeggia ~900ms), legato agli stessi eventi.
///
/// Estratto da App.tsx senza cambiarne il comportamento: gli `useRef` che
/// tenevano `reload`/`flashCopied` "freschi" dentro l'effetto registrato una
/// volta vivono ora qui dentro, incapsulati.
export function useClipboardData(query: string) {
  const [clips, setClips] = useState<Clip[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);

  const reload = useCallback(async () => {
    const data = query.trim()
      ? await api.searchClips(query)
      : await api.listClips();
    setClips(data);
    setTags(await api.listTags());
  }, [query]);

  // ricarica al mount e quando cambia la ricerca
  useEffect(() => {
    reload();
  }, [reload]);

  // feedback "Copiato": id della clip appena copiata/risalita (lampeggia ~900ms)
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const copiedTimer = useRef<number | undefined>(undefined);
  const flashCopied = useCallback((id: number) => {
    setCopiedId(id);
    window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopiedId(null), 900);
  }, []);

  // si sottoscrive una sola volta agli eventi del watcher; usa i ref per
  // leggere reload/flash freschi senza ri-registrare il listener.
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  const flashRef = useRef(flashCopied);
  flashRef.current = flashCopied;
  //
  // Con la finestra nascosta nel tray non si ricarica: si segna solo che la
  // lista è vecchia e la si rilegge una volta alla riapertura. `stale` va messo
  // PRIMA di chiedere la visibilità, così una riapertura nel mezzo non lo perde.
  const stale = useRef(false);
  useEffect(() => {
    const refresh = () => {
      stale.current = false;
      reloadRef.current();
    };
    const unlisteners = [
      onClipsChanged(async (id) => {
        stale.current = true;
        // nel dubbio (errore) si ricarica, come se fosse visibile
        const visible = await getCurrentWindow().isVisible().catch(() => true);
        if (!visible) return;
        refresh();
        if (id != null) flashRef.current(id);
      }),
      onWindowShown(() => {
        if (stale.current) refresh();
      }),
    ];
    return () => unlisteners.forEach((p) => p.then((unlisten) => unlisten()));
  }, []);

  return { clips, tags, reload, copiedId, flashCopied };
}
