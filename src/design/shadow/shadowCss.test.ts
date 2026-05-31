import { describe, it, expect } from "vitest";
import { shadowCss, type ShadowLayer } from "./shadowCss";

const layer = (over: Partial<ShadowLayer> = {}): ShadowLayer => ({
  x: 0,
  y: 4,
  blur: 12,
  spread: 0,
  color: { r: 0, g: 0, b: 0, a: 0.3 },
  inset: false,
  ...over,
});

describe("shadowCss", () => {
  it("un layer → box-shadow con rgba", () => {
    expect(shadowCss([layer()])).toBe(
      "box-shadow: 0px 4px 12px 0px rgba(0, 0, 0, 0.3);",
    );
  });

  it("inset prefissa 'inset'", () => {
    expect(shadowCss([layer({ inset: true })])).toContain("inset 0px 4px");
  });

  it("più layer separati da virgola, in ordine", () => {
    const out = shadowCss([layer({ y: 1 }), layer({ y: 8 })]);
    expect(out).toBe(
      "box-shadow: 0px 1px 12px 0px rgba(0, 0, 0, 0.3), 0px 8px 12px 0px rgba(0, 0, 0, 0.3);",
    );
  });
});
