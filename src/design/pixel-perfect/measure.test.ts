import { describe, it, expect } from "vitest";
import { measure } from "./measure";

describe("measure", () => {
  it("larghezza/altezza/diagonale di un box", () => {
    expect(measure({ x: 10, y: 20 }, { x: 130, y: 68 })).toEqual({
      w: 120,
      h: 48,
      dist: Math.round(Math.hypot(120, 48)),
    });
  });

  it("è simmetrica (l'ordine dei punti non conta)", () => {
    const a = measure({ x: 0, y: 0 }, { x: 30, y: 40 });
    const b = measure({ x: 30, y: 40 }, { x: 0, y: 0 });
    expect(a).toEqual(b);
    expect(a).toEqual({ w: 30, h: 40, dist: 50 }); // 3-4-5
  });

  it("linea orizzontale → h=0, dist=w", () => {
    expect(measure({ x: 5, y: 7 }, { x: 105, y: 7 })).toEqual({
      w: 100,
      h: 0,
      dist: 100,
    });
  });
});
