import { describe, it, expect } from "vitest";
import {
  parseColor,
  toHex,
  toRgbString,
  toHslString,
  toOklchString,
  contrastRatio,
  wcag,
  rgbToHsv,
  hsvToRgb,
  randomColor,
  scale,
  nearestPassing,
  simulateColorBlind,
  nameOf,
} from "./color";

describe("parseColor", () => {
  it("parsa HEX a 3 e 6 cifre", () => {
    expect(parseColor("#fff")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor("#3b82f6")).toEqual({ r: 59, g: 130, b: 246, a: 1 });
    expect(parseColor("3b82f6")).toEqual({ r: 59, g: 130, b: 246, a: 1 });
  });

  it("parsa HEX con alpha (#rrggbbaa)", () => {
    const c = parseColor("#3b82f680");
    expect(c).not.toBeNull();
    expect(c!.r).toBe(59);
    expect(c!.a).toBeCloseTo(128 / 255, 3);
  });

  it("parsa rgb() e rgba() con virgole o spazi", () => {
    expect(parseColor("rgb(59, 130, 246)")).toEqual({ r: 59, g: 130, b: 246, a: 1 });
    expect(parseColor("rgb(59 130 246)")).toEqual({ r: 59, g: 130, b: 246, a: 1 });
    const a = parseColor("rgba(0,0,0,0.5)");
    expect(a!.a).toBeCloseTo(0.5, 3);
  });

  it("parsa hsl() e torna a RGB", () => {
    // hsl(0,100%,50%) = rosso puro
    expect(parseColor("hsl(0, 100%, 50%)")).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    // hsl(120,100%,50%) = verde puro
    expect(parseColor("hsl(120 100% 50%)")).toEqual({ r: 0, g: 255, b: 0, a: 1 });
  });

  it("parsa oklch()", () => {
    const c = parseColor("oklch(62.8% 0.258 29.2)");
    expect(c).not.toBeNull();
    // dovrebbe avvicinarsi a un rosso acceso
    expect(c!.r).toBeGreaterThan(200);
    expect(c!.b).toBeLessThan(80);
  });

  it("parsa i nomi colore CSS (case-insensitive)", () => {
    expect(parseColor("tomato")).toEqual({ r: 255, g: 99, b: 71, a: 1 });
    expect(parseColor("Rebeccapurple")).toEqual({ r: 102, g: 51, b: 153, a: 1 });
    expect(parseColor("white")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
  });

  it("ritorna null su input non valido o vuoto", () => {
    expect(parseColor("")).toBeNull();
    expect(parseColor("nope")).toBeNull();
    expect(parseColor("#12")).toBeNull();
  });
});

describe("HSV", () => {
  it("rgbToHsv → hsvToRgb è un round-trip", () => {
    const c = parseColor("#3b82f6")!;
    const back = hsvToRgb(rgbToHsv(c), c.a);
    expect(Math.abs(back.r - c.r)).toBeLessThanOrEqual(1);
    expect(Math.abs(back.g - c.g)).toBeLessThanOrEqual(1);
    expect(Math.abs(back.b - c.b)).toBeLessThanOrEqual(1);
  });

  it("rosso puro → H=0, S=1, V=1", () => {
    const hsv = rgbToHsv({ r: 255, g: 0, b: 0, a: 1 });
    expect(hsv.h).toBeCloseTo(0, 5);
    expect(hsv.s).toBeCloseTo(1, 5);
    expect(hsv.v).toBeCloseTo(1, 5);
  });
});

describe("randomColor", () => {
  it("usa il generatore iniettato (deterministico nei test)", () => {
    const c = randomColor(() => 0.5);
    expect(c).toEqual({ r: 128, g: 128, b: 128, a: 1 });
  });
});

describe("scale", () => {
  it("produce `steps` colori col base al centro, chiaro→scuro", () => {
    const base = parseColor("#3b82f6")!;
    const s = scale(base, 9);
    expect(s).toHaveLength(9);
    // il centro è il colore base
    expect(s[4]).toBe(toHex(base));
    // il primo è più chiaro del base, l'ultimo più scuro (luminanza)
    const lum = (hex: string) => {
      const c = parseColor(hex)!;
      return c.r + c.g + c.b;
    };
    expect(lum(s[0])).toBeGreaterThan(lum(s[4]));
    expect(lum(s[8])).toBeLessThan(lum(s[4]));
  });
});

describe("nearestPassing", () => {
  it("ritorna fg invariato se già passa", () => {
    const fg = parseColor("#000")!;
    const bg = parseColor("#fff")!;
    expect(nearestPassing(fg, bg, 4.5)).toEqual(fg);
  });

  it("trova un colore che raggiunge il target di contrasto", () => {
    // grigio medio su bianco non passa AA; il fix deve passare
    const fg = parseColor("#999999")!;
    const bg = parseColor("#ffffff")!;
    const fixed = nearestPassing(fg, bg, 4.5);
    expect(fixed).not.toBeNull();
    expect(contrastRatio(fixed!, bg)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("nameOf", () => {
  it("riconosce un colore nominato CSS (ignora alpha)", () => {
    expect(nameOf({ r: 255, g: 99, b: 71, a: 1 })).toBe("tomato");
    expect(nameOf({ r: 255, g: 99, b: 71, a: 0.5 })).toBe("tomato");
    expect(nameOf({ r: 102, g: 51, b: 153, a: 1 })).toBe("rebeccapurple");
  });

  it("ritorna null se non combacia con nessun nome", () => {
    expect(nameOf({ r: 59, g: 130, b: 246, a: 1 })).toBeNull();
  });
});

describe("simulateColorBlind", () => {
  it("preserva i grigi (R=G=B resta invariato)", () => {
    // su un grigio le righe di ogni matrice sommano ~1 → resta grigio
    const grey = { r: 128, g: 128, b: 128, a: 1 };
    for (const t of ["protanopia", "deuteranopia", "tritanopia"] as const) {
      const out = simulateColorBlind(grey, t);
      expect(Math.abs(out.r - 128)).toBeLessThanOrEqual(2);
      expect(Math.abs(out.g - 128)).toBeLessThanOrEqual(2);
      expect(Math.abs(out.b - 128)).toBeLessThanOrEqual(2);
    }
  });

  it("preserva l'alpha e resta nei range validi", () => {
    const c = { r: 255, g: 0, b: 0, a: 0.5 };
    const out = simulateColorBlind(c, "protanopia");
    expect(out.a).toBe(0.5);
    for (const ch of [out.r, out.g, out.b]) {
      expect(ch).toBeGreaterThanOrEqual(0);
      expect(ch).toBeLessThanOrEqual(255);
    }
  });

  it("per il protan/deutan rende rosso e verde più simili (confusione R/G)", () => {
    const red = simulateColorBlind({ r: 255, g: 0, b: 0, a: 1 }, "deuteranopia");
    const green = simulateColorBlind({ r: 0, g: 255, b: 0, a: 1 }, "deuteranopia");
    // la distanza R↔G simulata è minore della distanza originale (255 per canale)
    const dist = Math.abs(red.r - green.r) + Math.abs(red.g - green.g);
    expect(dist).toBeLessThan(255 + 255);
  });
});

describe("conversioni round-trip", () => {
  it("HEX → RGB → HEX è stabile", () => {
    const c = parseColor("#3b82f6")!;
    expect(toHex(c)).toBe("#3b82f6");
  });

  it("RGB → HSL → RGB preserva i colori primari", () => {
    const red = parseColor("rgb(255,0,0)")!;
    const back = parseColor(toHslString(red))!;
    expect(toHex(back)).toBe("#ff0000");
  });

  it("RGB → OKLCH → RGB resta entro 1 livello per canale", () => {
    const c = parseColor("#3b82f6")!;
    const back = parseColor(toOklchString(c))!;
    expect(Math.abs(back.r - c.r)).toBeLessThanOrEqual(1);
    expect(Math.abs(back.g - c.g)).toBeLessThanOrEqual(1);
    expect(Math.abs(back.b - c.b)).toBeLessThanOrEqual(1);
  });

  it("toRgbString formatta rgb/rgba correttamente", () => {
    expect(toRgbString({ r: 59, g: 130, b: 246, a: 1 })).toBe("rgb(59, 130, 246)");
    expect(toRgbString({ r: 0, g: 0, b: 0, a: 0.5 })).toBe("rgba(0, 0, 0, 0.5)");
  });
});

describe("contrasto WCAG", () => {
  it("bianco su nero = 21:1 (massimo)", () => {
    const white = parseColor("#fff")!;
    const black = parseColor("#000")!;
    expect(contrastRatio(white, black)).toBeCloseTo(21, 1);
  });

  it("colore con se stesso = 1:1 (minimo)", () => {
    const c = parseColor("#3b82f6")!;
    expect(contrastRatio(c, c)).toBeCloseTo(1, 5);
  });

  it("wcag classifica i livelli AA/AAA", () => {
    const white = parseColor("#fff")!;
    const black = parseColor("#000")!;
    const v = wcag(white, black);
    expect(v.ratio).toBe(21);
    expect(v.aaNormal).toBe(true);
    expect(v.aaaNormal).toBe(true);

    // grigio chiaro su bianco: contrasto basso → fallisce AA normale
    const low = wcag(parseColor("#bbbbbb")!, white);
    expect(low.aaNormal).toBe(false);
  });
});
