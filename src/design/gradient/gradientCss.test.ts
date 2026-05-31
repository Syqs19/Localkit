import { describe, it, expect } from "vitest";
import { gradientCss } from "./gradientCss";
import type { Rgb } from "../shared/color";

const blue: Rgb = { r: 59, g: 130, b: 246, a: 1 };
const green: Rgb = { r: 16, g: 185, b: 129, a: 1 };

describe("gradientCss", () => {
  it("linear: angolo + stop ordinati per posizione", () => {
    const css = gradientCss("linear", 90, [
      { color: green, pos: 100 },
      { color: blue, pos: 0 },
    ]);
    expect(css).toBe("linear-gradient(90deg, #3b82f6 0%, #10b981 100%)");
  });

  it("radial: ignora l'angolo", () => {
    const css = gradientCss("radial", 45, [
      { color: blue, pos: 0 },
      { color: green, pos: 100 },
    ]);
    expect(css).toBe("radial-gradient(circle, #3b82f6 0%, #10b981 100%)");
  });

  it("emette l'alpha quando < 1 (#rrggbbaa)", () => {
    const css = gradientCss("linear", 0, [
      { color: { ...blue, a: 0.5 }, pos: 0 },
      { color: green, pos: 100 },
    ]);
    expect(css).toContain("#3b82f680 0%");
  });
});
