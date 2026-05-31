/// Genera una scala modulare: `count` valori a partire da `base` moltiplicati
/// per `ratio` a ogni step (base, base·ratio, base·ratio², …). Arrotondati a 2
/// decimali. Usata per spacing o type scale. Logica pura → testabile.
export function modularScale(base: number, ratio: number, count: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    out.push(Math.round(base * Math.pow(ratio, i) * 100) / 100);
  }
  return out;
}

export type ScaleExport = "css" | "tailwind";

/// Esporta la scala come CSS custom properties o frammento Tailwind. `unit` è
/// l'unità mostrata (px/rem); le chiavi sono `--<prefix>-<n>` 1-based.
export function exportScale(
  values: number[],
  unit: string,
  prefix: string,
  format: ScaleExport,
): string {
  if (format === "css") {
    const vars = values
      .map((v, i) => `  --${prefix}-${i + 1}: ${v}${unit};`)
      .join("\n");
    return `:root {\n${vars}\n}`;
  }
  const entries = values
    .map((v, i) => `      '${prefix}-${i + 1}': '${v}${unit}',`)
    .join("\n");
  return `// tailwind.config.js → theme.extend.${prefix}\n${prefix}: {\n${entries}\n}`;
}
