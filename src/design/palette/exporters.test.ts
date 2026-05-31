import { describe, it, expect } from "vitest";
import { exportPalette } from "./exporters";

const COLORS = ["#3b82f6", "#10b981"];

describe("exportPalette", () => {
  it("CSS variables", () => {
    expect(exportPalette(COLORS, "css")).toBe(
      ":root {\n  --color-1: #3b82f6;\n  --color-2: #10b981;\n}",
    );
  });

  it("JSON (chiavi color-N, valido)", () => {
    const out = exportPalette(COLORS, "json");
    expect(JSON.parse(out)).toEqual({ "color-1": "#3b82f6", "color-2": "#10b981" });
  });

  it("Tailwind (frammento con le chiavi color-N)", () => {
    const out = exportPalette(COLORS, "tailwind");
    expect(out).toContain("'color-1': '#3b82f6'");
    expect(out).toContain("'color-2': '#10b981'");
  });

  it("palette vuota → struttura valida vuota", () => {
    expect(exportPalette([], "css")).toBe(":root {\n\n}");
    expect(JSON.parse(exportPalette([], "json"))).toEqual({});
  });
});
