import { useState } from "react";
import { Copy } from "lucide-react";
import { useCopy } from "../../hooks/useCopy";
import { ToolButton } from "../../tools/shared/ToolButton";
import { tabBtnClass } from "../../tools/shared/ui";
import { type ScaleExport, exportScale, modularScale } from "./modularScale";

// ratio comuni nel design (musical/modular scales)
const RATIOS: { label: string; value: number }[] = [
  { label: "Minor third 1.2", value: 1.2 },
  { label: "Major third 1.25", value: 1.25 },
  { label: "Perfect fourth 1.333", value: 1.333 },
  { label: "Golden 1.618", value: 1.618 },
];

/// Generatore di scala modulare (spacing o type scale): da una base e un ratio
/// genera N step, con anteprima e export CSS vars / Tailwind. Logica pura in
/// `scale.ts` (modularScale/exportScale).
export function Scale() {
  const copy = useCopy();
  const [base, setBase] = useState(16);
  const [ratio, setRatio] = useState(1.25);
  const [count, setCount] = useState(8);
  const [unit, setUnit] = useState<"px" | "rem">("px");
  const [prefix, setPrefix] = useState("step");
  const [format, setFormat] = useState<ScaleExport>("css");

  const values = modularScale(base, ratio, count);
  const exported = exportScale(values, unit, prefix, format);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      {/* controlli */}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-zinc-500">
          Base
          <input
            type="number"
            min={1}
            value={base}
            onChange={(e) => setBase(Math.max(1, Number(e.target.value) || 1))}
            className="w-20 rounded-md border border-zinc-700/60 bg-zinc-900/60 px-2 py-1 text-sm text-zinc-200 focus:border-accent/50 focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-500">
          Steps
          <input
            type="number"
            min={1}
            max={20}
            value={count}
            onChange={(e) => setCount(Math.min(20, Math.max(1, Number(e.target.value) || 1)))}
            className="w-20 rounded-md border border-zinc-700/60 bg-zinc-900/60 px-2 py-1 text-sm text-zinc-200 focus:border-accent/50 focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-zinc-500">
          Prefix
          <input
            type="text"
            value={prefix}
            onChange={(e) => setPrefix(e.target.value.replace(/[^a-z0-9-]/gi, "") || "step")}
            className="w-24 rounded-md border border-zinc-700/60 bg-zinc-900/60 px-2 py-1 font-mono text-sm text-zinc-200 focus:border-accent/50 focus:outline-none"
          />
        </label>
        <div className="flex gap-1">
          {(["px", "rem"] as const).map((u) => (
            <button
              key={u}
              onClick={() => setUnit(u)}
              className={`${tabBtnClass(unit === u)} rounded-md px-2.5 py-1 text-sm`}
            >
              {u}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {RATIOS.map((r) => (
          <button
            key={r.value}
            onClick={() => setRatio(r.value)}
            className={`${tabBtnClass(ratio === r.value)} rounded-md px-2.5 py-1 text-xs`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* anteprima: barre proporzionali ai valori */}
      <div className="flex flex-col gap-1.5 rounded-lg border border-zinc-700/60 bg-zinc-900/40 p-3">
        {values.map((v, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-8 shrink-0 text-right font-mono text-xs text-zinc-500">
              {i + 1}
            </span>
            <span className="h-3 rounded bg-accent/50" style={{ width: `${v}px` }} />
            <span className="font-mono text-xs text-zinc-400">
              {v}
              {unit}
            </span>
          </div>
        ))}
      </div>

      {/* export */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          Export
        </span>
        <div className="flex gap-1">
          {(["css", "tailwind"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFormat(f)}
              className={`${tabBtnClass(format === f)} rounded-md px-2.5 py-1 text-sm capitalize`}
            >
              {f === "css" ? "CSS" : "Tailwind"}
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
          onClick={() => copy(exported, "Scale copied")}
          className="shrink-0"
        />
      </div>
    </div>
  );
}
