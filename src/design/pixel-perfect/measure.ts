/// Un punto in coordinate-immagine (pixel sorgente, non pixel-schermo).
export interface Point {
  x: number;
  y: number;
}

/// Misura di un rettangolo tracciato fra due punti: larghezza, altezza,
/// distanza diagonale (tutto in pixel-immagine, arrotondato). Logica pura →
/// testabile, indipendente dal canvas/DOM.
export interface Measure {
  w: number;
  h: number;
  dist: number;
}

export function measure(a: Point, b: Point): Measure {
  const w = Math.abs(b.x - a.x);
  const h = Math.abs(b.y - a.y);
  return {
    w: Math.round(w),
    h: Math.round(h),
    dist: Math.round(Math.hypot(w, h)),
  };
}
