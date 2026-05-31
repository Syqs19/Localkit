import { useRef, useState } from "react";
import { Copy } from "lucide-react";
import { useCopy } from "../../hooks/useCopy";
import { ToolButton } from "../../tools/shared/ToolButton";
import { tabBtnClass } from "../../tools/shared/ui";
import { type Bezier, EASING_PRESETS, easingCss } from "./easingCss";

// area del grafico in px; y "logico" 0→1 mappato in alto, con margine per
// l'overshoot (y può uscire da [0,1]).
const W = 280;
const H = 280;
const PAD = 60; // spazio sopra/sotto per overshoot

// converte coordinate logiche (x 0–1, y 0–1) in px SVG (y invertito)
const toPx = (x: number, y: number) => ({
  px: x * W,
  py: PAD + (1 - y) * H,
});

/// Editor di curva cubic-bezier: due punti di controllo trascinabili su un
/// grafico, preset CSS, anteprima del movimento e stringa copiabile. Logica pura
/// (formato + preset) in `easingCss.ts`.
export function Easing() {
  const copy = useCopy();
  const [b, setB] = useState<Bezier>(EASING_PRESETS[0].value);
  const [playKey, setPlayKey] = useState(0);
  const svgRef = useRef<SVGSVGElement>(null);

  const css = easingCss(b);

  // trascinamento di un handle (p1 o p2): converte il pointer in coord logiche
  function drag(which: "p1" | "p2", e: React.PointerEvent) {
    if (!svgRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / W));
    // y: invertito; permetto overshoot oltre [0,1] grazie al PAD
    const y = 1 - (e.clientY - rect.top - PAD) / H;
    setB((prev) =>
      which === "p1" ? { ...prev, x1: x, y1: y } : { ...prev, x2: x, y2: y },
    );
  }

  const p0 = toPx(0, 0);
  const p3 = toPx(1, 1);
  const c1 = toPx(b.x1, b.y1);
  const c2 = toPx(b.x2, b.y2);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      {/* preset */}
      <div className="flex flex-wrap gap-1.5">
        {EASING_PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => setB(p.value)}
            className={`${tabBtnClass(easingCss(p.value) === css)} rounded-md px-2.5 py-1 text-sm`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        {/* grafico della curva */}
        <svg
          ref={svgRef}
          width={W}
          height={H + PAD * 2}
          className="shrink-0 self-center rounded-lg border border-zinc-700/60 bg-zinc-900/40 touch-none"
        >
          {/* griglia: riquadro 0–1 */}
          <rect x={0} y={PAD} width={W} height={H} fill="none" stroke="rgb(63 63 70)" strokeDasharray="3 3" />
          {/* linee dai capi ai punti di controllo */}
          <line x1={p0.px} y1={p0.py} x2={c1.px} y2={c1.py} stroke="rgb(113 113 122)" />
          <line x1={p3.px} y1={p3.py} x2={c2.px} y2={c2.py} stroke="rgb(113 113 122)" />
          {/* la curva */}
          <path
            d={`M ${p0.px} ${p0.py} C ${c1.px} ${c1.py} ${c2.px} ${c2.py} ${p3.px} ${p3.py}`}
            fill="none"
            stroke="rgb(var(--accent))"
            strokeWidth={2}
          />
          {/* handle trascinabili */}
          <circle
            cx={c1.px}
            cy={c1.py}
            r={7}
            fill="rgb(var(--accent))"
            className="cursor-grab active:cursor-grabbing"
            onPointerDown={(e) => drag("p1", e)}
            onPointerMove={(e) => e.buttons === 1 && drag("p1", e)}
          />
          <circle
            cx={c2.px}
            cy={c2.py}
            r={7}
            fill="rgb(var(--accent))"
            className="cursor-grab active:cursor-grabbing"
            onPointerDown={(e) => drag("p2", e)}
            onPointerMove={(e) => e.buttons === 1 && drag("p2", e)}
          />
        </svg>

        {/* anteprima del movimento */}
        <div className="flex flex-1 flex-col justify-center gap-3">
          <button
            onClick={() => setPlayKey((k) => k + 1)}
            className="text-xs text-zinc-500 hover:text-accent"
          >
            ▶ Replay
          </button>
          <div className="relative h-2 rounded-full bg-zinc-800">
            <span
              key={playKey}
              className="anim-easing-demo absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-accent"
              style={{ animationTimingFunction: css } as React.CSSProperties}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 break-all rounded-md border border-zinc-700/60 bg-zinc-900/60 px-3 py-2 font-mono text-sm text-zinc-200">
          {css}
        </code>
        <ToolButton icon={Copy} onClick={() => copy(css, "Easing copied")} className="shrink-0" />
      </div>
    </div>
  );
}
