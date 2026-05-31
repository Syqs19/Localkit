import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ToolButton } from "../../tools/shared/ToolButton";
import { CopyButton } from "../../tools/shared/CopyButton";
import { tabBtnClass } from "../../tools/shared/ui";
import { useToolState } from "../../sections/useToolState";
import { ColorPicker } from "../shared/ColorPicker";
import { type Rgb, toCss, toHex } from "../shared/color";
import { type GradientType, type Stop, gradientCss } from "./gradientCss";

const INITIAL: Stop[] = [
  { color: { r: 59, g: 130, b: 246, a: 1 }, pos: 0 },
  { color: { r: 16, g: 185, b: 129, a: 1 }, pos: 100 },
];

const rgb = (r: number, g: number, b: number): Stop["color"] => ({ r, g, b, a: 1 });

// gradienti pronti come punto di partenza
const PRESETS: { label: string; angle: number; stops: Stop[] }[] = [
  { label: "Sunset", angle: 90, stops: [{ color: rgb(250, 112, 154), pos: 0 }, { color: rgb(254, 225, 64), pos: 100 }] },
  { label: "Ocean", angle: 90, stops: [{ color: rgb(33, 147, 176), pos: 0 }, { color: rgb(109, 213, 237), pos: 100 }] },
  { label: "Purple", angle: 135, stops: [{ color: rgb(131, 58, 180), pos: 0 }, { color: rgb(253, 29, 29), pos: 50 }, { color: rgb(252, 176, 69), pos: 100 }] },
  { label: "Mint", angle: 90, stops: [{ color: rgb(0, 176, 155), pos: 0 }, { color: rgb(150, 201, 61), pos: 100 }] },
  { label: "Slate", angle: 180, stops: [{ color: rgb(48, 56, 65), pos: 0 }, { color: rgb(100, 115, 130), pos: 100 }] },
];

/// Costruttore di gradienti CSS: due o più color stop (colore + posizione),
/// tipo linear (con angolo) o radial, anteprima dal vivo e output copiabile.
/// Riusa il ColorPicker condiviso; la stringa CSS è generata in `gradient.ts`.
export function Gradient() {
  const [type, setType] = useState<GradientType>("linear");
  const [angle, setAngle] = useState(90);
  const [stops, setStops] = useToolState<Stop[]>("toolState.gradient", INITIAL);
  const [sel, setSel] = useState(0);

  const css = gradientCss(type, angle, stops);
  const out = `background: ${css};`;

  function setStopColor(color: Rgb) {
    const idx = Math.min(sel, stops.length - 1);
    setStops((prev) => prev.map((s, i) => (i === idx ? { ...s, color } : s)));
  }
  function setStopPos(i: number, pos: number) {
    setStops((prev) => prev.map((s, j) => (j === i ? { ...s, pos } : s)));
  }
  function addStop() {
    setStops((prev) => [...prev, { color: { r: 255, g: 255, b: 255, a: 1 }, pos: 50 }]);
    setSel(stops.length);
  }
  function removeStop(i: number) {
    if (stops.length <= 2) return; // servono almeno 2 stop
    setStops((prev) => prev.filter((_, j) => j !== i));
    setSel((s) => (s >= i && s > 0 ? s - 1 : s));
  }
  function applyPreset(p: (typeof PRESETS)[number]) {
    setType("linear");
    setAngle(p.angle);
    setStops(p.stops.map((s) => ({ ...s, color: { ...s.color } })));
    setSel(0);
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      {/* preset di gradienti */}
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => applyPreset(p)}
            className="rounded-md bg-zinc-800/60 px-2.5 py-1 text-sm text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
            style={{
              backgroundImage: gradientCss("linear", p.angle, p.stops),
              color: "#fff",
              textShadow: "0 1px 2px rgba(0,0,0,0.5)",
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* anteprima */}
      <div
        className="h-32 w-full rounded-lg border border-zinc-700/60"
        style={{ background: css }}
      />

      {/* tipo + angolo */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1">
          {(["linear", "radial"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`${tabBtnClass(type === t)} rounded-md px-2.5 py-1 text-sm capitalize`}
            >
              {t}
            </button>
          ))}
        </div>
        {type === "linear" && (
          <label className="flex items-center gap-2 text-sm text-zinc-400">
            Angle
            <input
              type="range"
              min={0}
              max={360}
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
              className="w-32 accent-accent"
            />
            <span className="w-10 font-mono text-zinc-300">{angle}°</span>
          </label>
        )}
      </div>

      {/* lista degli stop */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Stops
          </span>
          <ToolButton icon={Plus} onClick={addStop}>
            Add stop
          </ToolButton>
        </div>
        {stops.map((s, i) => (
          <div
            key={i}
            onClick={() => setSel(i)}
            className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2 ${
              sel === i ? "border-accent/50 bg-accent/5" : "border-zinc-700/60"
            }`}
          >
            <span
              className="h-7 w-7 shrink-0 rounded border border-zinc-700/60"
              style={{ backgroundColor: toCss(s.color) }}
            />
            <code className="font-mono text-sm text-zinc-300">{toHex(s.color)}</code>
            <input
              type="range"
              min={0}
              max={100}
              value={s.pos}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setStopPos(i, Number(e.target.value))}
              className="ml-auto w-32 accent-accent"
            />
            <span className="w-10 text-right font-mono text-sm text-zinc-400">
              {Math.round(s.pos)}%
            </span>
            <button
              type="button"
              title="Remove stop"
              onClick={(e) => {
                e.stopPropagation();
                removeStop(i);
              }}
              disabled={stops.length <= 2}
              className="shrink-0 rounded p-1 text-zinc-600 transition-colors hover:text-red-400 disabled:opacity-30 disabled:hover:text-zinc-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* picker per lo stop selezionato */}
      <ColorPicker
        value={stops[Math.min(sel, stops.length - 1)].color}
        onChange={setStopColor}
      />

      {/* output CSS */}
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 break-all rounded-md border border-zinc-700/60 bg-zinc-900/60 px-3 py-2 font-mono text-sm text-zinc-200">
          {out}
        </code>
        <CopyButton text={out} successMsg="CSS copied" className="shrink-0" />
      </div>
    </div>
  );
}
