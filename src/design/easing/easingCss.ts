/// Punti di controllo di una cubic-bezier CSS: (x1,y1,x2,y2). x è clampato a
/// 0–1 (vincolo CSS); y è libero (può sovra/sotto-elongare).
export interface Bezier {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const clampX = (n: number) => Math.min(1, Math.max(0, n));
const r = (n: number) => Math.round(n * 100) / 100;

/// Stringa CSS `cubic-bezier(x1, y1, x2, y2)` con x clampato a [0,1] e valori a
/// 2 decimali. Logica pura → testabile.
export function easingCss(b: Bezier): string {
  return `cubic-bezier(${r(clampX(b.x1))}, ${r(b.y1)}, ${r(clampX(b.x2))}, ${r(b.y2)})`;
}

/// Preset comuni (gli stessi valori dietro `ease`, `ease-in`, … di CSS).
export const EASING_PRESETS: { label: string; value: Bezier }[] = [
  { label: "ease", value: { x1: 0.25, y1: 0.1, x2: 0.25, y2: 1 } },
  { label: "ease-in", value: { x1: 0.42, y1: 0, x2: 1, y2: 1 } },
  { label: "ease-out", value: { x1: 0, y1: 0, x2: 0.58, y2: 1 } },
  { label: "ease-in-out", value: { x1: 0.42, y1: 0, x2: 0.58, y2: 1 } },
];
