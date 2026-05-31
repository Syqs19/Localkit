import { describe, it, expect } from "vitest";
import { easingCss } from "./easingCss";

describe("easingCss", () => {
  it("formatta cubic-bezier con 2 decimali", () => {
    expect(easingCss({ x1: 0.25, y1: 0.1, x2: 0.25, y2: 1 })).toBe(
      "cubic-bezier(0.25, 0.1, 0.25, 1)",
    );
  });

  it("clampa x a [0,1], lascia y libero (overshoot)", () => {
    expect(easingCss({ x1: -0.5, y1: -0.3, x2: 1.4, y2: 1.6 })).toBe(
      "cubic-bezier(0, -0.3, 1, 1.6)",
    );
  });
});
