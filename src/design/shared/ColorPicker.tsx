import { useEffect, useRef, useState } from "react";
import { Pipette } from "lucide-react";
import { type Hsv, type Rgb, hsvToRgb, rgbToHsv, toCss, toHex } from "./color";

/// Disponibile solo se il webview espone la EyeDropper API (Chromium/WebView2).
/// Niente backend: se non c'è, il bottone pipetta semplicemente non compare.
const HAS_EYEDROPPER =
  typeof window !== "undefined" && "EyeDropper" in window;

/// Coordinata 0–1 del pointer dentro un elemento, clampata ai bordi.
function relativePos(e: React.PointerEvent, el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
  return { x, y };
}

/// Color picker visivo CONDIVISO dei design tool (Color Converter, Palette,
/// Contrast Checker): area saturazione/valore + slider tonalità (+ alpha
/// opzionale) + pipetta da schermo se supportata. Componente controllato: il
/// colore vive nel chiamante (`value`/`onChange`). Tiene uno stato HSV locale
/// così trascinare in zone grigie/nere (dove l'hue è indeterminato) non fa
/// "saltare" il puntatore; si risincronizza solo quando `value` cambia da fuori.
export function ColorPicker({
  value,
  onChange,
  alpha = true,
}: {
  value: Rgb;
  onChange: (rgb: Rgb) => void;
  alpha?: boolean;
}) {
  const [hsv, setHsv] = useState<Hsv>(() => rgbToHsv(value));
  const svRef = useRef<HTMLDivElement>(null);

  // risincronizza l'HSV locale quando il colore arriva da fuori (input testo,
  // random, eyedropper…). Confronto sull'HEX per ignorare il rumore di
  // arrotondamento del round-trip HSV→RGB→HSV.
  useEffect(() => {
    const local = hsvToRgb(hsv, value.a);
    if (toHex(local) !== toHex(value)) setHsv(rgbToHsv(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function emit(next: Hsv, a = value.a) {
    setHsv(next);
    onChange(hsvToRgb(next, a));
  }

  function onSvPointer(e: React.PointerEvent) {
    if (!svRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = relativePos(e, svRef.current);
    emit({ ...hsv, s: x, v: 1 - y });
  }

  // colore "puro" del hue corrente (per lo sfondo dell'area S/V)
  const hueColor = toCss(hsvToRgb({ h: hsv.h, s: 1, v: 1 }));
  const current = hsvToRgb(hsv, value.a);

  return (
    <div className="flex flex-col gap-3">
      {/* area Saturazione (X) / Valore (Y) */}
      <div
        ref={svRef}
        onPointerDown={onSvPointer}
        onPointerMove={(e) => {
          if (e.buttons === 1) onSvPointer(e);
        }}
        className="relative h-40 w-full cursor-crosshair rounded-lg border border-zinc-700/60"
        style={{
          backgroundColor: hueColor,
          // bianco→trasparente in orizzontale (saturazione), trasparente→nero
          // in verticale (valore): il classico quadrato S/V.
          backgroundImage:
            "linear-gradient(to right, #fff, transparent), linear-gradient(to top, #000, transparent)",
        }}
      >
        <span
          className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
          style={{
            left: `${hsv.s * 100}%`,
            top: `${(1 - hsv.v) * 100}%`,
            backgroundColor: toCss({ ...current, a: 1 }),
          }}
        />
      </div>

      {/* slider tonalità (hue) */}
      <input
        type="range"
        min={0}
        max={360}
        step={1}
        value={Math.round(hsv.h)}
        onChange={(e) => emit({ ...hsv, h: Number(e.target.value) })}
        aria-label="Hue"
        className="hue-slider h-3 w-full cursor-pointer appearance-none rounded-full"
      />

      {/* slider alpha (opzionale) su scacchiera + sfumatura del colore */}
      {alpha && (
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(value.a * 100)}
          onChange={(e) => emit(hsv, Number(e.target.value) / 100)}
          aria-label="Alpha"
          className="h-3 w-full cursor-pointer appearance-none rounded-full"
          style={{
            backgroundImage: `linear-gradient(to right, transparent, ${toCss({ ...current, a: 1 })}), repeating-conic-gradient(#3f3f46 0% 25%, transparent 0% 50%)`,
            backgroundSize: "auto, 12px 12px",
          }}
        />
      )}

      {HAS_EYEDROPPER && (
        <button
          type="button"
          onClick={async () => {
            try {
              // @ts-expect-error EyeDropper non è ancora nei lib DOM di TS
              const result = await new window.EyeDropper().open();
              const picked = rgbToHsv(parseHexLoose(result.sRGBHex));
              emit(picked, 1);
            } catch {
              // l'utente ha annullato (ESC): nessuna azione
            }
          }}
          className="btn-press inline-flex w-fit items-center gap-1.5 rounded-md border border-zinc-700/60 bg-zinc-800/60 px-2.5 py-1 text-sm text-zinc-300 hover:bg-zinc-800/80"
        >
          <Pipette className="h-3.5 w-3.5" /> Pick from screen
        </button>
      )}
    </div>
  );
}

/// L'EyeDropper restituisce sempre "#rrggbb"; parser minimale dedicato per non
/// dipendere dal parseColor completo qui (e perché il formato è garantito).
function parseHexLoose(hex: string): Rgb {
  const h = hex.replace("#", "");
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
    a: 1,
  };
}
