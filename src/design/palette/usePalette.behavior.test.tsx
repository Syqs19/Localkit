import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";

// store Tauri in-memory: get ritorna ciò che set ha scritto, così possiamo
// verificare anche la persistenza.
const store: Record<string, unknown> = {};
vi.mock("@tauri-apps/plugin-store", () => ({
  Store: {
    load: vi.fn().mockResolvedValue({
      get: vi.fn((k: string) => Promise.resolve(store[k])),
      set: vi.fn((k: string, v: unknown) => {
        store[k] = v;
        return Promise.resolve();
      }),
      save: vi.fn(() => Promise.resolve()),
    }),
  },
}));

import { usePalette } from "./usePalette";

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
});

describe("usePalette — accumulo colori (riproduce il bug 'solo 1 colore')", () => {
  it("addColor chiamato N volte di fila accumula tutti i colori", async () => {
    const { result } = renderHook(() => usePalette());
    // attende il caricamento iniziale (loaded = true → active definita)
    await waitFor(() => expect(result.current.active).toBeDefined());

    // simula "Add all": 4 colori distinti aggiunti in rapida successione
    act(() => {
      result.current.addColor("#111111");
      result.current.addColor("#222222");
      result.current.addColor("#333333");
      result.current.addColor("#444444");
    });

    expect(result.current.active!.colors).toEqual([
      "#111111",
      "#222222",
      "#333333",
      "#444444",
    ]);
  });

  it("non aggiunge duplicati esatti", async () => {
    const { result } = renderHook(() => usePalette());
    await waitFor(() => expect(result.current.active).toBeDefined());
    act(() => {
      result.current.addColor("#abcdef");
      result.current.addColor("#abcdef");
    });
    expect(result.current.active!.colors).toEqual(["#abcdef"]);
  });
});
