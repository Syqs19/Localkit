import { type Rgb, toHex } from "../shared/color";

/// Uno stop del gradiente: colore + posizione percentuale (0–100).
export interface Stop {
  color: Rgb;
  pos: number;
}

export type GradientType = "linear" | "radial";

/// Costruisce la stringa CSS di un gradiente dagli stop (ordinati per posizione).
/// `linear` usa l'angolo in gradi; `radial` ignora l'angolo. Restituisce solo la
/// funzione `…-gradient(…)` (senza `background:`), così il chiamante decide il
/// contesto. Gli stop sono emessi come `#rrggbb[aa] pos%`.
export function gradientCss(
  type: GradientType,
  angle: number,
  stops: Stop[],
): string {
  const parts = [...stops]
    .sort((a, b) => a.pos - b.pos)
    .map((s) => `${toHex(s.color)} ${Math.round(s.pos)}%`)
    .join(", ");
  return type === "linear"
    ? `linear-gradient(${Math.round(angle)}deg, ${parts})`
    : `radial-gradient(circle, ${parts})`;
}
