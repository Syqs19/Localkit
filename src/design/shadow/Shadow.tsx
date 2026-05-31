import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ToolButton } from "../../tools/shared/ToolButton";
import { CopyButton } from "../../tools/shared/CopyButton";
import { Toggle } from "../../tools/shared/Toggle";
import { useToolState } from "../../sections/useToolState";
import { ColorPicker } from "../shared/ColorPicker";
import { type Rgb, toCss } from "../shared/color";
import { type ShadowLayer, shadowCss } from "./shadowCss";

const newLayer = (): ShadowLayer => ({
  x: 0,
  y: 4,
  blur: 12,
  spread: 0,
  color: { r: 0, g: 0, b: 0, a: 0.3 },
  inset: false,
});

const SLIDERS: { key: "x" | "y" | "blur" | "spread"; label: string; min: number; max: number }[] = [
  { key: "x", label: "X", min: -50, max: 50 },
  { key: "y", label: "Y", min: -50, max: 50 },
  { key: "blur", label: "Blur", min: 0, max: 100 },
  { key: "spread", label: "Spread", min: -50, max: 50 },
];

const black = (a: number) => ({ r: 0, g: 0, b: 0, a });

// preset di elevazione (ispirati alle ombre Tailwind): punti di partenza rapidi.
const PRESETS: { label: string; layers: ShadowLayer[] }[] = [
  { label: "sm", layers: [{ x: 0, y: 1, blur: 2, spread: 0, color: black(0.15), inset: false }] },
  {
    label: "md",
    layers: [
      { x: 0, y: 4, blur: 6, spread: -1, color: black(0.2), inset: false },
      { x: 0, y: 2, blur: 4, spread: -2, color: black(0.15), inset: false },
    ],
  },
  {
    label: "lg",
    layers: [
      { x: 0, y: 10, blur: 15, spread: -3, color: black(0.2), inset: false },
      { x: 0, y: 4, blur: 6, spread: -4, color: black(0.15), inset: false },
    ],
  },
  { label: "xl", layers: [{ x: 0, y: 20, blur: 25, spread: -5, color: black(0.25), inset: false }] },
  { label: "inner", layers: [{ x: 0, y: 2, blur: 4, spread: 0, color: black(0.25), inset: true }] },
];

/// Costruttore di box-shadow multi-layer: ogni layer ha offset/blur/spread,
/// colore (col ColorPicker condiviso) e inset. Anteprima dal vivo e CSS
/// copiabile. Composizione della stringa in `shadowCss.ts` (testata).
export function Shadow() {
  const [layers, setLayers] = useToolState<ShadowLayer[]>("toolState.shadow", [
    newLayer(),
  ]);
  const [sel, setSel] = useState(0);

  const css = shadowCss(layers);
  const cssValue = css.replace(/^box-shadow:\s*/, "").replace(/;$/, "");

  function patch(i: number, over: Partial<ShadowLayer>) {
    setLayers((prev) => prev.map((l, j) => (j === i ? { ...l, ...over } : l)));
  }
  function addLayer() {
    setLayers((prev) => [...prev, newLayer()]);
    setSel(layers.length);
  }
  function removeLayer(i: number) {
    if (layers.length <= 1) return;
    setLayers((prev) => prev.filter((_, j) => j !== i));
    setSel((s) => (s >= i && s > 0 ? s - 1 : s));
  }
  function applyPreset(p: ShadowLayer[]) {
    setLayers(p.map((l) => ({ ...l, color: { ...l.color } })));
    setSel(0);
  }

  // `sel` può eccedere dopo un preset più corto: clamp difensivo.
  const cur = layers[Math.min(sel, layers.length - 1)];

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      {/* preset di elevazione */}
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => applyPreset(p.layers)}
            className="rounded-md bg-zinc-800/60 px-2.5 py-1 text-sm text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* anteprima */}
      <div className="flex items-center justify-center rounded-lg border border-zinc-700/60 bg-zinc-900/40 p-10">
        <div
          className="h-32 w-48 rounded-xl bg-zinc-200"
          style={{ boxShadow: cssValue }}
        />
      </div>

      {/* layer list */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Layers
          </span>
          <ToolButton icon={Plus} onClick={addLayer}>
            Add layer
          </ToolButton>
        </div>
        {layers.map((l, i) => (
          <div
            key={i}
            onClick={() => setSel(i)}
            className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-1.5 ${
              sel === i ? "border-accent/50 bg-accent/5" : "border-zinc-700/60"
            }`}
          >
            <span
              className="h-6 w-6 shrink-0 rounded border border-zinc-700/60"
              style={{ backgroundColor: toCss(l.color) }}
            />
            <span className="font-mono text-xs text-zinc-400">
              {l.inset ? "inset " : ""}
              {l.x} {l.y} {l.blur} {l.spread}
            </span>
            <button
              type="button"
              title="Remove layer"
              onClick={(e) => {
                e.stopPropagation();
                removeLayer(i);
              }}
              disabled={layers.length <= 1}
              className="ml-auto shrink-0 rounded p-1 text-zinc-600 transition-colors hover:text-red-400 disabled:opacity-30 disabled:hover:text-zinc-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* editor del layer selezionato */}
      <div className="flex flex-col gap-3 rounded-lg border border-zinc-700/60 p-3">
        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
          {SLIDERS.map(({ key, label, min, max }) => (
            <label key={key} className="flex flex-col gap-1 text-xs text-zinc-500">
              <span className="flex justify-between">
                {label}
                <span className="font-mono text-zinc-300">{cur[key]}px</span>
              </span>
              <input
                type="range"
                min={min}
                max={max}
                value={cur[key]}
                onChange={(e) => patch(sel, { [key]: Number(e.target.value) })}
                className="w-full accent-accent"
              />
            </label>
          ))}
        </div>
        <Toggle
          checked={cur.inset}
          onChange={(v) => patch(sel, { inset: v })}
          label="Inset"
        />
        <ColorPicker value={cur.color} onChange={(c: Rgb) => patch(sel, { color: c })} />
      </div>

      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 break-all rounded-md border border-zinc-700/60 bg-zinc-900/60 px-3 py-2 font-mono text-sm text-zinc-200">
          {css}
        </code>
        <CopyButton text={css} successMsg="CSS copied" className="shrink-0" />
      </div>
    </div>
  );
}
