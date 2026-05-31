import { describe, it, expect } from "vitest";
import { migrate, type NamedPalette } from "./usePalette";

describe("migrate (palette persistence)", () => {
  it("usa il nuovo formato se presente", () => {
    const saved: NamedPalette[] = [{ id: "p1", name: "Brand", colors: ["#000000"] }];
    expect(migrate(saved, undefined)).toBe(saved);
  });

  it("migra il vecchio string[] in una palette 'Default'", () => {
    const out = migrate(undefined, ["#ff0000", "#00ff00"]);
    expect(out).toEqual([
      { id: "p1", name: "Default", colors: ["#ff0000", "#00ff00"] },
    ]);
  });

  it("parte con una palette vuota se non c'è nulla", () => {
    expect(migrate(undefined, undefined)).toEqual([
      { id: "p1", name: "Default", colors: [] },
    ]);
    // anche con liste vuote (nessun dato reale)
    expect(migrate([], [])).toEqual([
      { id: "p1", name: "Default", colors: [] },
    ]);
  });

  it("il nuovo formato ha priorità sul legacy", () => {
    const saved: NamedPalette[] = [{ id: "p2", name: "X", colors: ["#abcdef"] }];
    expect(migrate(saved, ["#000000"])).toBe(saved);
  });
});
