import { useState } from "react";
import { Shuffle } from "lucide-react";
import { ToolButton } from "../../tools/shared/ToolButton";
import { CopyButton } from "../../tools/shared/CopyButton";
import { ColorPicker } from "../shared/ColorPicker";
import {
  type Rgb,
  nameOf,
  parseColor,
  randomColor,
  toHex,
  toRgbString,
  toHslString,
  toOklchString,
} from "../shared/color";

const INITIAL: Rgb = { r: 59, g: 130, b: 246, a: 1 }; // #3b82f6

/// Converte un colore da qualsiasi formato (HEX / RGB / HSL / OKLCH / nome CSS)
/// in tutti gli altri, con picker visivo, anteprima e copia per ogni
/// rappresentazione. Il colore corrente (`rgb`) è la fonte di verità; l'input
/// testuale e il picker lo guidano entrambi. Matematica in `shared/color.ts`.
export function ColorConverter() {
  const [rgb, setRgb] = useState<Rgb>(INITIAL);
  // testo grezzo del campo: separato da `rgb` così digitare non viene
  // sovrascritto. Diventa "invalido" (bordo rosso) finché non è un colore noto.
  const [text, setText] = useState<string>(toHex(INITIAL));

  function onText(value: string) {
    setText(value);
    const parsed = parseColor(value);
    if (parsed) setRgb(parsed);
  }

  // quando il colore cambia dal picker/random, riallineo il testo all'HEX
  function setColor(next: Rgb) {
    setRgb(next);
    setText(toHex(next));
  }

  const textValid = parseColor(text) !== null;
  const cssName = nameOf(rgb);
  const rows = [
    ...(cssName ? [{ label: "Name", value: cssName }] : []),
    { label: "HEX", value: toHex(rgb) },
    { label: "RGB", value: toRgbString(rgb) },
    { label: "HSL", value: toHslString(rgb) },
    { label: "OKLCH", value: toOklchString(rgb) },
  ];

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => onText(e.target.value)}
          placeholder="#3b82f6 · rgb(…) · hsl(…) · oklch(…) · tomato"
          spellCheck={false}
          className={`min-w-0 flex-1 rounded-lg border bg-zinc-900/60 px-3 py-2 font-mono text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none ${
            textValid ? "border-zinc-700/60 focus:border-accent/50" : "border-red-500/50"
          }`}
        />
        <ToolButton
          icon={Shuffle}
          onClick={() => setColor(randomColor())}
          title="Random color"
          className="shrink-0"
        />
      </div>

      <ColorPicker value={rgb} onChange={setColor} />

      <div className="flex flex-col gap-2">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-2">
            <span className="w-14 shrink-0 text-xs font-medium uppercase tracking-wide text-zinc-500">
              {row.label}
            </span>
            <code className="min-w-0 flex-1 truncate rounded-md border border-zinc-700/60 bg-zinc-900/60 px-3 py-2 font-mono text-sm text-zinc-200">
              {row.value}
            </code>
            <CopyButton
              text={row.value}
              successMsg={`${row.label} copied`}
              className="shrink-0"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
