import { useState } from "react";
import { Copy, Link2, Link2Off } from "lucide-react";
import { useCopy } from "../../hooks/useCopy";
import { ToolButton } from "../../tools/shared/ToolButton";

type Corner = "tl" | "tr" | "br" | "bl";
const CORNERS: { key: Corner; label: string }[] = [
  { key: "tl", label: "Top-left" },
  { key: "tr", label: "Top-right" },
  { key: "br", label: "Bottom-right" },
  { key: "bl", label: "Bottom-left" },
];

/// Costruttore di border-radius: quattro angoli regolabili (con opzione "linked"
/// che li muove insieme), anteprima dal vivo e CSS copiabile. Frontend puro:
/// niente logica condivisa, solo composizione della stringa CSS.
export function BorderRadius() {
  const copy = useCopy();
  const [r, setR] = useState<Record<Corner, number>>({
    tl: 16,
    tr: 16,
    br: 16,
    bl: 16,
  });
  const [linked, setLinked] = useState(true);

  function setCorner(key: Corner, value: number) {
    setR((prev) =>
      linked
        ? { tl: value, tr: value, br: value, bl: value }
        : { ...prev, [key]: value },
    );
  }

  // forma corta se tutti uguali, altrimenti i 4 valori in ordine CSS
  const allEqual = r.tl === r.tr && r.tr === r.br && r.br === r.bl;
  const radius = allEqual
    ? `${r.tl}px`
    : `${r.tl}px ${r.tr}px ${r.br}px ${r.bl}px`;
  const out = `border-radius: ${radius};`;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      {/* anteprima */}
      <div className="flex items-center justify-center rounded-lg border border-zinc-700/60 bg-zinc-900/40 p-8">
        <div
          className="h-40 w-56 border border-accent/40 bg-accent/15"
          style={{ borderRadius: radius }}
        />
      </div>

      <label className="flex w-fit cursor-pointer select-none items-center gap-1.5 text-sm text-zinc-400">
        <input
          type="checkbox"
          checked={linked}
          onChange={(e) => setLinked(e.target.checked)}
          className="h-4 w-4 accent-accent"
        />
        {linked ? <Link2 className="h-3.5 w-3.5" /> : <Link2Off className="h-3.5 w-3.5" />}
        Link corners
      </label>

      <div className="grid grid-cols-2 gap-3">
        {CORNERS.map(({ key, label }) => (
          <div key={key} className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-sm text-zinc-400">
              <span>{label}</span>
              <span className="font-mono text-zinc-300">{r[key]}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={r[key]}
              onChange={(e) => setCorner(key, Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 break-all rounded-md border border-zinc-700/60 bg-zinc-900/60 px-3 py-2 font-mono text-sm text-zinc-200">
          {out}
        </code>
        <ToolButton icon={Copy} onClick={() => copy(out, "CSS copied")} className="shrink-0" />
      </div>
    </div>
  );
}
