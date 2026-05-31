import { type Rgb, toRgbString } from "../shared/color";

/// Un layer di box-shadow.
export interface ShadowLayer {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: Rgb;
  inset: boolean;
}

/// Compone la stringa CSS `box-shadow` da uno o più layer. I layer sono separati
/// da virgola nell'ordine dato (il primo è quello in cima). Logica pura → testabile.
export function shadowCss(layers: ShadowLayer[]): string {
  const parts = layers.map(
    (l) =>
      `${l.inset ? "inset " : ""}${l.x}px ${l.y}px ${l.blur}px ${l.spread}px ${toRgbString(l.color)}`,
  );
  return `box-shadow: ${parts.join(", ")};`;
}
