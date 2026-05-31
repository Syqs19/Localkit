/// Esportatori della palette: da una lista di HEX a un formato incollabile nel
/// codice. Logica pura → testabile. `name` è usato per i commenti/chiavi dove
/// ha senso. Le chiavi colore sono `color-1`, `color-2`, … (1-based).
export type ExportFormat = "css" | "json" | "tailwind";

export function exportPalette(
  colors: string[],
  format: ExportFormat,
): string {
  if (format === "json") {
    const obj: Record<string, string> = {};
    colors.forEach((c, i) => (obj[`color-${i + 1}`] = c));
    return JSON.stringify(obj, null, 2);
  }
  if (format === "css") {
    const vars = colors.map((c, i) => `  --color-${i + 1}: ${c};`).join("\n");
    return `:root {\n${vars}\n}`;
  }
  // tailwind: frammento per theme.extend.colors
  const entries = colors.map((c, i) => `      'color-${i + 1}': '${c}',`).join("\n");
  return `// tailwind.config.js → theme.extend.colors\ncolors: {\n${entries}\n}`;
}
