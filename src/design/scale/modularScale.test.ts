import { describe, it, expect } from "vitest";
import { modularScale, exportScale } from "./modularScale";

describe("modularScale", () => {
  it("genera base, base·ratio, base·ratio²…", () => {
    expect(modularScale(16, 1.25, 4)).toEqual([16, 20, 25, 31.25]);
  });

  it("ratio 1 → tutti uguali alla base", () => {
    expect(modularScale(8, 1, 3)).toEqual([8, 8, 8]);
  });

  it("count 0 → array vuoto", () => {
    expect(modularScale(16, 1.5, 0)).toEqual([]);
  });
});

describe("exportScale", () => {
  it("CSS custom properties con unità e prefisso", () => {
    expect(exportScale([16, 20], "px", "space", "css")).toBe(
      ":root {\n  --space-1: 16px;\n  --space-2: 20px;\n}",
    );
  });

  it("Tailwind frammento", () => {
    const out = exportScale([1, 1.25], "rem", "text", "tailwind");
    expect(out).toContain("'text-1': '1rem'");
    expect(out).toContain("'text-2': '1.25rem'");
  });
});
