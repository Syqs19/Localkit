/// Modulo colore condiviso della sezione Design: UNICA fonte di verità per
/// parsing e conversione fra HEX/RGB/HSL/HSV/OKLCH, per il contrasto WCAG, e per
/// scale/shades. Tutti i design tool (Color Converter, Contrast Checker,
/// Palette, ColorPicker) leggono da qui, così la matematica dei colori non è
/// duplicata né diverge.
///
/// Rappresentazione interna: RGB con canali 0–255 interi + alpha 0–1.

import { CSS_NAMED_COLORS } from "./cssColors";

export interface Rgb {
  r: number; // 0–255
  g: number; // 0–255
  b: number; // 0–255
  a: number; // 0–1
}

/// HSV (Hue 0–360, Saturation/Value 0–1) — la rappresentazione usata dal color
/// picker visivo (area S/V + slider hue).
export interface Hsv {
  h: number;
  s: number;
  v: number;
}

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));
const round = (n: number) => Math.round(n);

// ---------- parsing ----------

/// Parsa un colore da HEX (#rgb/#rgba/#rrggbb/#rrggbbaa), rgb()/rgba(),
/// hsl()/hsla(), oklch() o un nome CSS (es. "tomato"). Ritorna null se non
/// riconosciuto. Tollerante a spazi e a separatori `,` o spazio (sintassi CSS
/// moderna).
export function parseColor(input: string): Rgb | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;
  return (
    parseNamed(s) ??
    parseHex(s) ??
    parseRgb(s) ??
    parseHsl(s) ??
    parseOklch(s) ??
    null
  );
}

function parseNamed(s: string): Rgb | null {
  const hex = CSS_NAMED_COLORS[s];
  return hex ? parseHex(hex) : null;
}

// mappa inversa HEX(#rrggbb minuscolo) → nome CSS, costruita una sola volta.
// Per HEX con più nomi (es. aqua/cyan) vince il primo nella tabella.
let HEX_TO_NAME: Record<string, string> | null = null;
function hexToNameMap(): Record<string, string> {
  if (!HEX_TO_NAME) {
    HEX_TO_NAME = {};
    for (const [name, hex] of Object.entries(CSS_NAMED_COLORS)) {
      const key = hex.slice(0, 7); // ignora eventuale alpha (#rrggbb)
      if (!(key in HEX_TO_NAME)) HEX_TO_NAME[key] = name;
    }
  }
  return HEX_TO_NAME;
}

/// Nome CSS del colore se combacia esattamente con uno standard (ignora alpha),
/// altrimenti null. Es. {255,99,71} → "tomato".
export function nameOf(rgb: Rgb): string | null {
  return hexToNameMap()[toHex({ ...rgb, a: 1 })] ?? null;
}

function parseHex(s: string): Rgb | null {
  const m = /^#?([0-9a-f]{3,8})$/i.exec(s);
  if (!m) return null;
  const h = m[1];
  const expand = (c: string) => parseInt(c + c, 16);
  if (h.length === 3 || h.length === 4) {
    return {
      r: expand(h[0]),
      g: expand(h[1]),
      b: expand(h[2]),
      a: h.length === 4 ? expand(h[3]) / 255 : 1,
    };
  }
  if (h.length === 6 || h.length === 8) {
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
    };
  }
  return null;
}

/// Estrae i componenti numerici dentro le parentesi di una funzione CSS,
/// accettando sia `,` sia spazi come separatori e `/ alpha` opzionale.
function fnArgs(s: string, name: string): string[] | null {
  const m = new RegExp(`^${name}a?\\((.*)\\)$`).exec(s);
  if (!m) return null;
  return m[1]
    .replace(/\//g, " ") // l'alpha CSS moderno usa "/"; lo trattiamo come separatore
    .split(/[\s,]+/)
    .filter(Boolean);
}

/// Legge un valore che può essere percentuale ("50%") o numero, scalandolo a
/// `full` quando è percentuale.
function pctOr(value: string, full: number): number {
  return value.endsWith("%")
    ? (parseFloat(value) / 100) * full
    : parseFloat(value);
}

function parseRgb(s: string): Rgb | null {
  const args = fnArgs(s, "rgb");
  if (!args || args.length < 3) return null;
  return {
    r: clamp(round(pctOr(args[0], 255)), 0, 255),
    g: clamp(round(pctOr(args[1], 255)), 0, 255),
    b: clamp(round(pctOr(args[2], 255)), 0, 255),
    a: args[3] !== undefined ? clamp(pctOr(args[3], 1), 0, 1) : 1,
  };
}

function parseHsl(s: string): Rgb | null {
  const args = fnArgs(s, "hsl");
  if (!args || args.length < 3) return null;
  const h = parseFloat(args[0]); // gradi
  const sat = parseFloat(args[1]) / 100;
  const l = parseFloat(args[2]) / 100;
  const a = args[3] !== undefined ? clamp(pctOr(args[3], 1), 0, 1) : 1;
  return { ...hslToRgb(h, sat, l), a };
}

function parseOklch(s: string): Rgb | null {
  const args = fnArgs(s, "oklch");
  if (!args || args.length < 3) return null;
  const l = pctOr(args[0], 1); // L può essere 0–1 o percentuale
  const c = parseFloat(args[1]);
  const h = parseFloat(args[2]);
  const a = args[3] !== undefined ? clamp(pctOr(args[3], 1), 0, 1) : 1;
  return { ...oklchToRgb(l, c, h), a };
}

// ---------- HSL ----------

function hslToRgb(h: number, s: number, l: number): Omit<Rgb, "a"> {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return {
    r: round((r + m) * 255),
    g: round((g + m) * 255),
    b: round((b + m) * 255),
  };
}

function rgbToHsl(r: number, g: number, b: number) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0,
    s = 0;
  const d = max - min;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, l };
}

// ---------- OKLCH ↔ sRGB (matrici di Björn Ottosson) ----------

function srgbToLinear(c: number): number {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return clamp(round(v * 255), 0, 255);
}

function rgbToOklch(r: number, g: number, b: number) {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const aa = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const C = Math.sqrt(aa * aa + bb * bb);
  let h = (Math.atan2(bb, aa) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L, c: C, h };
}

function oklchToRgb(L: number, C: number, h: number): Omit<Rgb, "a"> {
  const hr = (h * Math.PI) / 180;
  const aa = C * Math.cos(hr);
  const bb = C * Math.sin(hr);
  const l_ = L + 0.3963377774 * aa + 0.2158037573 * bb;
  const m_ = L - 0.1055613458 * aa - 0.0638541728 * bb;
  const s_ = L - 0.0894841775 * aa - 1.291485548 * bb;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  const lr = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const lb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return { r: linearToSrgb(lr), g: linearToSrgb(lg), b: linearToSrgb(lb) };
}

// ---------- formattazione ----------

const hex2 = (n: number) => clamp(round(n), 0, 255).toString(16).padStart(2, "0");

export function toHex({ r, g, b, a }: Rgb): string {
  const base = `#${hex2(r)}${hex2(g)}${hex2(b)}`;
  return a < 1 ? base + hex2(a * 255) : base;
}

export function toRgbString({ r, g, b, a }: Rgb): string {
  return a < 1
    ? `rgba(${round(r)}, ${round(g)}, ${round(b)}, ${+a.toFixed(2)})`
    : `rgb(${round(r)}, ${round(g)}, ${round(b)})`;
}

export function toHslString({ r, g, b, a }: Rgb): string {
  const { h, s, l } = rgbToHsl(r, g, b);
  const H = round(h);
  const S = round(s * 100);
  const L = round(l * 100);
  return a < 1
    ? `hsla(${H}, ${S}%, ${L}%, ${+a.toFixed(2)})`
    : `hsl(${H}, ${S}%, ${L}%)`;
}

export function toOklchString({ r, g, b, a }: Rgb): string {
  const { l, c, h } = rgbToOklch(r, g, b);
  const L = +(l * 100).toFixed(1);
  const C = +c.toFixed(3);
  const H = +h.toFixed(1);
  return a < 1 ? `oklch(${L}% ${C} ${H} / ${+a.toFixed(2)})` : `oklch(${L}% ${C} ${H})`;
}

/// CSS pronto per il `background` di un'anteprima (sempre #rrggbb[aa]).
export function toCss(rgb: Rgb): string {
  return toHex(rgb);
}

// ---------- contrasto WCAG ----------

/// Luminanza relativa secondo WCAG 2.x (su componenti sRGB lineari).
export function relativeLuminance({ r, g, b }: Rgb): number {
  const R = srgbToLinear(r);
  const G = srgbToLinear(g);
  const B = srgbToLinear(b);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

/// Rapporto di contrasto WCAG fra due colori (1–21). L'alpha è ignorato: il
/// contrasto WCAG è definito su colori opachi (composito a parte, fuori scope).
export function contrastRatio(a: Rgb, b: Rgb): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

export interface WcagVerdict {
  ratio: number; // arrotondato a 2 decimali
  aaNormal: boolean; // ≥ 4.5
  aaLarge: boolean; // ≥ 3
  aaaNormal: boolean; // ≥ 7
  aaaLarge: boolean; // ≥ 4.5
}

/// Esprime il rapporto di contrasto nei livelli WCAG (testo normale e grande).
export function wcag(a: Rgb, b: Rgb): WcagVerdict {
  const ratio = contrastRatio(a, b);
  return {
    ratio: +ratio.toFixed(2),
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3,
    aaaNormal: ratio >= 7,
    aaaLarge: ratio >= 4.5,
  };
}

// ---------- HSV (per il color picker visivo) ----------

/// RGB → HSV. L'alpha non fa parte di HSV: il chiamante lo trasporta a parte.
export function rgbToHsv({ r, g, b }: Rgb): Hsv {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

/// HSV → RGB. `a` (default 1) viene trasportato nel risultato.
export function hsvToRgb({ h, s, v }: Hsv, a = 1): Rgb {
  h = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return {
    r: round((r + m) * 255),
    g: round((g + m) * 255),
    b: round((b + m) * 255),
    a,
  };
}

// ---------- utilità ----------

/// Colore casuale opaco. `rand` iniettabile per i test (default Math.random).
export function randomColor(rand: () => number = Math.random): Rgb {
  return {
    r: Math.floor(rand() * 256),
    g: Math.floor(rand() * 256),
    b: Math.floor(rand() * 256),
    a: 1,
  };
}

/// Mescola due colori (ignora alpha) con peso `t` (0 = a, 1 = b). Operazione in
/// sRGB lineare per una transizione percettivamente più corretta dei semplici
/// canali grezzi.
function mixLinear(a: Rgb, b: Rgb, t: number): Rgb {
  const lerp = (x: number, y: number) =>
    linearToSrgb(srgbToLinear(x) * (1 - t) + srgbToLinear(y) * t);
  return { r: lerp(a.r, b.r), g: lerp(a.g, b.g), b: lerp(a.b, b.b), a: 1 };
}

/// Scala di tinte/sfumature da un colore base: `steps` colori che vanno dal
/// quasi-bianco (tint) al quasi-nero (shade), con il colore base al centro. Usa
/// una miscela in spazio lineare con bianco/nero. Restituisce gli HEX, dal più
/// chiaro al più scuro. `steps` dispari (es. 9/11) tiene il base esattamente
/// al centro.
export function scale(base: Rgb, steps = 9): string[] {
  const white: Rgb = { r: 255, g: 255, b: 255, a: 1 };
  const black: Rgb = { r: 0, g: 0, b: 0, a: 1 };
  const half = (steps - 1) / 2;
  const out: string[] = [];
  for (let i = 0; i < steps; i++) {
    if (i < half) {
      // verso il bianco: t va da quasi-1 (chiaro) a 0 (base)
      out.push(toHex(mixLinear(base, white, (half - i) / (half + 1))));
    } else if (i > half) {
      // verso il nero
      out.push(toHex(mixLinear(base, black, (i - half) / (steps - half))));
    } else {
      out.push(toHex(base)); // centro = colore base
    }
  }
  return out;
}

/// Trova il colore più vicino a `fg` (variando solo la luminosità verso bianco o
/// nero) che raggiunge il `target` di contrasto contro `bg`. Usato dal Contrast
/// Checker per suggerire un fix quando il contrasto non passa. Ritorna null se
/// nemmeno bianco/nero puri bastano (caso raro con `bg` a luminanza media).
export function nearestPassing(
  fg: Rgb,
  bg: Rgb,
  target = 4.5,
): Rgb | null {
  if (contrastRatio(fg, bg) >= target) return fg;
  // provo a spingere fg sia verso il bianco sia verso il nero, scelgo la
  // direzione che raggiunge prima il target con meno scostamento.
  const candidate = (towards: Rgb): Rgb | null => {
    // ricerca binaria sul peso di mix (0 = fg invariato, 1 = estremo)
    let lo = 0,
      hi = 1,
      best: Rgb | null = null;
    for (let i = 0; i < 24; i++) {
      const t = (lo + hi) / 2;
      const c = mixLinear(fg, towards, t);
      if (contrastRatio(c, bg) >= target) {
        best = c;
        hi = t; // cerco il mix minore che ancora passa
      } else {
        lo = t;
      }
    }
    return best;
  };
  const white: Rgb = { r: 255, g: 255, b: 255, a: 1 };
  const black: Rgb = { r: 0, g: 0, b: 0, a: 1 };
  const lighter = candidate(white);
  const darker = candidate(black);
  if (!lighter) return darker;
  if (!darker) return lighter;
  // scelgo quello con contrasto appena sopra il target (cambio più lieve)
  return contrastRatio(lighter, bg) <= contrastRatio(darker, bg)
    ? lighter
    : darker;
}

// ---------- simulazione daltonismo (Viénot–Brettel–Mollon 1999) ----------

export type ColorBlindness = "protanopia" | "deuteranopia" | "tritanopia";

/// Matrici di simulazione applicate in sRGB **lineare** (3×3, righe = R'G'B').
/// Sono le matrici comunemente usate (Viénot et al. 1999) per i tre tipi di
/// dicromazia. Tritanopia è la meno accurata in letteratura ma sufficiente per
/// un'anteprima.
const CB_MATRIX: Record<ColorBlindness, number[][]> = {
  protanopia: [
    [0.567, 0.433, 0.0],
    [0.558, 0.442, 0.0],
    [0.0, 0.242, 0.758],
  ],
  deuteranopia: [
    [0.625, 0.375, 0.0],
    [0.7, 0.3, 0.0],
    [0.0, 0.3, 0.7],
  ],
  tritanopia: [
    [0.95, 0.05, 0.0],
    [0.0, 0.433, 0.567],
    [0.0, 0.475, 0.525],
  ],
};

/// Simula come `rgb` appare a chi ha il tipo di daltonismo dato. Trasforma in
/// sRGB lineare, applica la matrice, ritorna in sRGB. Alpha invariato.
export function simulateColorBlind(rgb: Rgb, type: ColorBlindness): Rgb {
  const m = CB_MATRIX[type];
  const lr = srgbToLinear(rgb.r);
  const lg = srgbToLinear(rgb.g);
  const lb = srgbToLinear(rgb.b);
  return {
    r: linearToSrgb(m[0][0] * lr + m[0][1] * lg + m[0][2] * lb),
    g: linearToSrgb(m[1][0] * lr + m[1][1] * lg + m[1][2] * lb),
    b: linearToSrgb(m[2][0] * lr + m[2][1] * lg + m[2][2] * lb),
    a: rgb.a,
  };
}
