// La lista va ricaricata subito se la finestra è visibile, una volta sola alla
// riapertura se era nascosta nel tray.

import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  isVisible: vi.fn(),
  clipsChanged: (_id: number | null) => {},
  windowShown: () => {},
}));

vi.mock("@tauri-apps/api/window", () => ({
  getCurrentWindow: () => ({ isVisible: h.isVisible }),
}));
vi.mock("../lib/api", () => ({
  api: {
    listClips: vi.fn().mockResolvedValue([]),
    searchClips: vi.fn().mockResolvedValue([]),
    listTags: vi.fn().mockResolvedValue([]),
  },
  onClipsChanged: vi.fn(async (cb: (id: number | null) => void) => {
    h.clipsChanged = cb;
    return () => {};
  }),
  onWindowShown: vi.fn(async (cb: () => void) => {
    h.windowShown = cb;
    return () => {};
  }),
}));

import { api } from "../lib/api";
import { useClipboardData } from "./useClipboardData";

async function mountHook() {
  const view = renderHook(() => useClipboardData(""));
  await waitFor(() => expect(api.listTags).toHaveBeenCalledTimes(1));
  vi.mocked(api.listClips).mockClear();
  return view;
}

describe("useClipboardData", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    h.isVisible.mockResolvedValue(true);
  });

  it("a finestra visibile ricarica subito e segnala la clip", async () => {
    const { result } = await mountHook();
    await act(async () => h.clipsChanged(7));
    expect(api.listClips).toHaveBeenCalledTimes(1);
    expect(result.current.copiedId).toBe(7);
  });

  it("a finestra nascosta non ricarica, e recupera una volta sola alla riapertura", async () => {
    h.isVisible.mockResolvedValue(false);
    await mountHook();
    await act(async () => {
      h.clipsChanged(1);
      h.clipsChanged(2);
    });
    expect(api.listClips).not.toHaveBeenCalled();

    await act(async () => h.windowShown());
    await act(async () => h.windowShown());
    expect(api.listClips).toHaveBeenCalledTimes(1);
  });

  it("riaprire senza novità non ricarica", async () => {
    await mountHook();
    await act(async () => h.windowShown());
    expect(api.listClips).not.toHaveBeenCalled();
  });
});
