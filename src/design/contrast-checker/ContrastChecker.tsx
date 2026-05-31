import { useState } from "react";
import { ArrowLeftRight, Check, Wand2, X } from "lucide-react";
import { ColorPicker } from "../shared/ColorPicker";
import {
  type ColorBlindness,
  type Rgb,
  nearestPassing,
  parseColor,
  simulateColorBlind,
  toCss,
  toHex,
  wcag,
} from "../shared/color";

const CB_TYPES: { type: ColorBlindness; label: string }[] = [
  { type: "protanopia", label: "Protan" },
  { type: "deuteranopia", label: "Deutan" },
  { type: "tritanopia", label: "Tritan" },
];

/// Badge di esito di un livello WCAG (AA/AAA): verde con spunta se passa, rosso
/// con croce se fallisce.
function Level({ label, pass }: { label: string; pass: boolean }) {
  return (
    <div
      className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm ${
        pass
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
          : "border-red-500/40 bg-red-500/10 text-red-300"
      }`}
    >
      {pass ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
      {label}
    </div>
  );
}

const INITIAL_FG: Rgb = { r: 153, g: 153, b: 153, a: 1 }; // #999 — fallisce AA, mostra il fix
const INITIAL_BG: Rgb = { r: 255, g: 255, b: 255, a: 1 };

/// Verifica il contrasto WCAG fra testo e sfondo: rapporto + livelli AA/AAA per
/// testo normale e grande, con anteprima dal vivo, picker visivo e un
/// suggerimento "fix" quando il testo non raggiunge AA. Calcolo in
/// `shared/color.ts`.
export function ContrastChecker() {
  const [fg, setFg] = useState<Rgb>(INITIAL_FG);
  const [bg, setBg] = useState<Rgb>(INITIAL_BG);
  const [fgText, setFgText] = useState(toHex(INITIAL_FG));
  const [bgText, setBgText] = useState(toHex(INITIAL_BG));
  // quale dei due colori guida il picker
  const [editing, setEditing] = useState<"fg" | "bg">("fg");

  const verdict = wcag(fg, bg);
  const suggestion = verdict.aaNormal ? null : nearestPassing(fg, bg, 4.5);

  const setColor =
    editing === "fg"
      ? (c: Rgb) => {
          setFg(c);
          setFgText(toHex(c));
        }
      : (c: Rgb) => {
          setBg(c);
          setBgText(toHex(c));
        };

  function swap() {
    setFg(bg);
    setBg(fg);
    setFgText(bgText);
    setBgText(fgText);
  }

  const field = (
    which: "fg" | "bg",
    label: string,
    text: string,
    setText: (v: string) => void,
    setRgb: (c: Rgb) => void,
    rgb: Rgb,
  ) => {
    const valid = parseColor(text) !== null;
    return (
      <button
        type="button"
        onClick={() => setEditing(which)}
        className={`flex flex-1 flex-col gap-1.5 rounded-lg border p-2 text-left transition-colors ${
          editing === which ? "border-accent/50 bg-accent/5" : "border-transparent"
        }`}
      >
        <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          {label}
        </span>
        <div className="flex items-center gap-2">
          <span
            className="h-8 w-8 shrink-0 rounded-md border border-zinc-700/60"
            style={{ backgroundColor: toCss(rgb) }}
          />
          <input
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              const p = parseColor(e.target.value);
              if (p) setRgb(p);
            }}
            onClick={(e) => e.stopPropagation()}
            spellCheck={false}
            className={`min-w-0 flex-1 rounded-md border bg-zinc-900/60 px-3 py-2 font-mono text-sm text-zinc-200 focus:outline-none ${
              valid ? "border-zinc-700/60 focus:border-accent/50" : "border-red-500/50"
            }`}
          />
        </div>
      </button>
    );
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex flex-col items-center gap-2 sm:flex-row">
        {field("fg", "Text", fgText, setFgText, setFg, fg)}
        <button
          type="button"
          onClick={swap}
          title="Swap text and background"
          className="btn-press shrink-0 rounded-md border border-zinc-700/60 bg-zinc-800/60 p-2 text-zinc-300 hover:bg-zinc-800/80"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>
        {field("bg", "Background", bgText, setBgText, setBg, bg)}
      </div>

      {/* un solo picker, guida il colore selezionato (Text o Background) */}
      <ColorPicker value={editing === "fg" ? fg : bg} onChange={setColor} alpha={false} />

      {/* anteprima: testo normale e grande sul colore di sfondo */}
      <div
        className="flex flex-col gap-2 rounded-lg border border-zinc-700/60 p-5"
        style={{ backgroundColor: toCss(bg), color: toCss(fg) }}
      >
        <span className="text-base">Normal text — the quick brown fox</span>
        <span className="text-2xl font-semibold">Large text — 24px bold</span>
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-semibold text-zinc-100">
          {verdict.ratio}:1
        </span>
        <span className="text-sm text-zinc-500">contrast ratio</span>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="w-24 text-sm text-zinc-400">Normal text</span>
          <Level label="AA" pass={verdict.aaNormal} />
          <Level label="AAA" pass={verdict.aaaNormal} />
        </div>
        <div className="flex items-center gap-2">
          <span className="w-24 text-sm text-zinc-400">Large text</span>
          <Level label="AA" pass={verdict.aaLarge} />
          <Level label="AAA" pass={verdict.aaaLarge} />
        </div>
      </div>

      {/* suggerimento: il testo più vicino che raggiunge AA */}
      {suggestion && (
        <button
          type="button"
          onClick={() => {
            setFg(suggestion);
            setFgText(toHex(suggestion));
            setEditing("fg");
          }}
          className="btn-press flex items-center gap-2 rounded-lg border border-accent/40 bg-accent/5 px-3 py-2 text-left text-sm text-zinc-300 hover:bg-accent/10"
        >
          <Wand2 className="h-4 w-4 shrink-0 text-accent" />
          <span>
            Suggested text color{" "}
            <code className="font-mono text-zinc-100">{toHex(suggestion)}</code>{" "}
            reaches AA ({wcag(suggestion, bg).ratio}:1)
          </span>
          <span
            className="ml-auto h-6 w-6 shrink-0 rounded border border-zinc-700/60"
            style={{ backgroundColor: toCss(suggestion) }}
          />
        </button>
      )}

      {/* anteprima daltonismo: come appare la coppia testo/sfondo per i 3 tipi
          di dicromazia (i colori sono simulati con le matrici di color.ts). */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          Color blindness preview
        </span>
        <div className="grid grid-cols-3 gap-2">
          {CB_TYPES.map(({ type, label }) => {
            const sfg = simulateColorBlind(fg, type);
            const sbg = simulateColorBlind(bg, type);
            return (
              <div
                key={type}
                className="flex flex-col items-center gap-1 rounded-lg border border-zinc-700/60 p-2"
                style={{ backgroundColor: toCss(sbg), color: toCss(sfg) }}
              >
                <span className="text-sm font-semibold">Aa</span>
                <span className="text-[10px] uppercase tracking-wide opacity-80">
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
