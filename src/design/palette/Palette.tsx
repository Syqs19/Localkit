import { useState } from "react";
import { Copy, Plus, Shuffle, Trash2, X } from "lucide-react";
import { useCopy } from "../../hooks/useCopy";
import { ToolButton } from "../../tools/shared/ToolButton";
import { tabBtnClass } from "../../tools/shared/ui";
import { ColorPicker } from "../shared/ColorPicker";
import { type Rgb, parseColor, randomColor, scale, toHex } from "../shared/color";
import { usePalette } from "./usePalette";
import { type ExportFormat, exportPalette } from "./exporters";

const INITIAL: Rgb = { r: 59, g: 130, b: 246, a: 1 }; // #3b82f6
const FORMATS: { id: ExportFormat; label: string }[] = [
  { id: "css", label: "CSS" },
  { id: "json", label: "JSON" },
  { id: "tailwind", label: "Tailwind" },
];

/// Gestore di palette di colori locali: più palette nominate (crea/rinomina/
/// elimina), componi un colore (picker o testo, anche nomi CSS), aggiungilo,
/// generane una scala, ed esportala come CSS vars / JSON / Tailwind. Persistita
/// in settings.json via `usePalette` (migra dal vecchio formato a palette singola).
export function Palette() {
  const copy = useCopy();
  const {
    palettes,
    active,
    activeId,
    setActiveId,
    addColor,
    removeColor,
    addPalette,
    renamePalette,
    removePalette,
  } = usePalette();
  const [rgb, setRgb] = useState<Rgb>(INITIAL);
  const [text, setText] = useState<string>(toHex(INITIAL));
  const [format, setFormat] = useState<ExportFormat>("css");

  function onText(value: string) {
    setText(value);
    const parsed = parseColor(value);
    if (parsed) setRgb(parsed);
  }
  function setColor(next: Rgb) {
    setRgb(next);
    setText(toHex(next));
  }

  const textValid = parseColor(text) !== null;
  const currentHex = toHex({ ...rgb, a: 1 });
  const shades = scale(rgb, 9);
  const colors = active?.colors ?? [];
  const exported = exportPalette(colors, format);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      {/* selettore palette: tab per ogni palette + "nuova" */}
      <div className="flex flex-wrap items-center gap-1.5">
        {palettes.map((p) => (
          <div
            key={p.id}
            className={`flex items-center gap-1 rounded-md ${
              p.id === activeId ? "bg-accent/15" : "bg-zinc-800/60"
            }`}
          >
            <input
              value={p.name}
              onChange={(e) => renamePalette(p.id, e.target.value)}
              onFocus={() => setActiveId(p.id)}
              size={Math.max(4, p.name.length)}
              className={`bg-transparent px-2 py-1 text-sm focus:outline-none ${
                p.id === activeId ? "text-accent" : "text-zinc-400"
              }`}
            />
            {palettes.length > 1 && (
              <button
                onClick={() => removePalette(p.id)}
                title="Delete palette"
                className="pr-1.5 text-zinc-600 hover:text-red-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
        <ToolButton icon={Plus} onClick={addPalette} title="New palette" />
      </div>

      {/* compositore: input + picker + Add */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => onText(e.target.value)}
            placeholder="#3b82f6 · rgb(…) · hsl(…) · tomato"
            spellCheck={false}
            className={`min-w-0 flex-1 rounded-md border bg-zinc-900/60 px-3 py-2 font-mono text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none ${
              textValid ? "border-zinc-700/60 focus:border-accent/50" : "border-red-500/50"
            }`}
          />
          <ToolButton
            icon={Shuffle}
            onClick={() => setColor(randomColor())}
            title="Random color"
            className="shrink-0"
          />
          <ToolButton
            variant="accent"
            icon={Plus}
            onClick={() => addColor(currentHex)}
            className="shrink-0"
          >
            Add
          </ToolButton>
        </div>
        <ColorPicker value={rgb} onChange={setColor} alpha={false} />
      </div>

      {/* scala di tinte/sfumature del colore corrente */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Scale & shades
          </span>
          <ToolButton
            variant="accent"
            icon={Plus}
            onClick={() => shades.forEach((c) => addColor(c))}
          >
            Add all
          </ToolButton>
        </div>
        {/* ogni step è cliccabile per aggiungere QUEL tono alla palette */}
        <div className="flex h-10 overflow-hidden rounded-md border border-zinc-700/60">
          {shades.map((hex) => (
            <button
              key={hex}
              type="button"
              title={`Add ${hex} to palette`}
              onClick={() => addColor(hex)}
              className="h-full flex-1 transition-transform hover:scale-y-110"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>

      {/* palette attiva */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          {active?.name ?? "Palette"}
        </span>
        {colors.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-500">
            This palette is empty. Add a color above.
          </p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3">
            {colors.map((hex) => (
              <div
                key={hex}
                className="group relative flex flex-col overflow-hidden rounded-lg border border-zinc-700/60"
              >
                <button
                  type="button"
                  onClick={() => copy(hex, "Color copied")}
                  title="Copy"
                  className="h-16 w-full"
                  style={{ backgroundColor: hex }}
                />
                <div className="flex items-center justify-between gap-1 bg-zinc-900/60 px-2 py-1.5">
                  <code className="truncate font-mono text-xs text-zinc-300">
                    {hex}
                  </code>
                  <button
                    type="button"
                    title="Remove"
                    onClick={() => removeColor(hex)}
                    className="shrink-0 rounded p-1 text-zinc-600 transition-colors hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* export della palette attiva */}
      {colors.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Export
            </span>
            <div className="flex gap-1">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFormat(f.id)}
                  className={`${tabBtnClass(format === f.id)} rounded-md px-2.5 py-1 text-sm`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-start gap-2">
            <pre className="min-w-0 flex-1 overflow-x-auto rounded-md border border-zinc-700/60 bg-zinc-900/60 p-3 font-mono text-xs text-zinc-200">
              {exported}
            </pre>
            <ToolButton
              icon={Copy}
              onClick={() => copy(exported, "Palette copied")}
              className="shrink-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
