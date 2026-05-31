import { useEffect, useRef, useState } from "react";
import { Copy, ImageUp } from "lucide-react";
import { useCopy } from "../../hooks/useCopy";
import { useNotify } from "../../components/Toaster";
import { ToolButton } from "../../tools/shared/ToolButton";
import { type Rgb, toHex, toRgbString } from "../shared/color";
import { type Point, measure } from "./measure";

const ZOOM = 8; // ingrandimento della lente
const LENS = 120; // lato della lente in px schermo

/// Pixel Perfect (in-app, no overlay desktop): carica/incolla uno screenshot e
/// ispezionalo — pipetta colore del pixel sotto il cursore, lente
/// d'ingrandimento, righello (trascina per misurare un box in pixel) e
/// coordinate. Tutto su un <canvas> (getImageData), zero backend. La sola
/// logica pura (misura) è in `measure.ts` (testata).
export function PixelPerfect() {
  const copy = useCopy();
  const notify = useNotify();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lensRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [hasImage, setHasImage] = useState(false);
  // pixel sotto il cursore (coord-immagine) + colore
  const [cursor, setCursor] = useState<Point | null>(null);
  const [color, setColor] = useState<Rgb | null>(null);
  // righello: punto iniziale (in coord-immagine) durante il trascinamento
  const [dragStart, setDragStart] = useState<Point | null>(null);
  const [dragEnd, setDragEnd] = useState<Point | null>(null);

  /// Disegna un'immagine sul canvas alla sua risoluzione nativa.
  function loadImage(img: HTMLImageElement) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, 0, 0);
    imgRef.current = img;
    setHasImage(true);
  }

  function fromFile(file: File) {
    if (!file.type.startsWith("image/")) {
      notify("Not an image file", "error");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      loadImage(img);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => notify("Couldn't load the image", "error");
    img.src = url;
  }

  // incolla (Ctrl+V) un'immagine dagli appunti
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) =>
        i.type.startsWith("image/"),
      );
      const file = item?.getAsFile();
      if (file) {
        e.preventDefault();
        fromFile(file);
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /// Converte un evento pointer in coordinate-immagine (pixel sorgente),
  /// tenendo conto dello scaling CSS del canvas.
  function toImageCoords(e: React.PointerEvent): Point | null {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width;
    const sy = canvas.height / rect.height;
    return {
      x: Math.floor((e.clientX - rect.left) * sx),
      y: Math.floor((e.clientY - rect.top) * sy),
    };
  }

  function readColor(p: Point): Rgb | null {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return null;
    const d = ctx.getImageData(p.x, p.y, 1, 1).data;
    return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
  }

  /// Ridisegna la lente: una porzione del canvas ingrandita ZOOM× attorno a `p`.
  function drawLens(p: Point) {
    const lens = lensRef.current;
    const src = canvasRef.current;
    if (!lens || !src) return;
    const ctx = lens.getContext("2d");
    if (!ctx) return;
    const span = LENS / ZOOM; // pixel sorgente visibili nella lente
    ctx.imageSmoothingEnabled = false; // pixel netti, non sfocati
    ctx.clearRect(0, 0, LENS, LENS);
    ctx.drawImage(
      src,
      p.x - span / 2,
      p.y - span / 2,
      span,
      span,
      0,
      0,
      LENS,
      LENS,
    );
    // mirino al centro
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.strokeRect(LENS / 2 - ZOOM / 2, LENS / 2 - ZOOM / 2, ZOOM, ZOOM);
  }

  function onMove(e: React.PointerEvent) {
    const p = toImageCoords(e);
    if (!p) return;
    setCursor(p);
    setColor(readColor(p));
    drawLens(p);
    if (dragStart) setDragEnd(p);
  }

  const m = dragStart && dragEnd ? measure(dragStart, dragEnd) : null;

  if (!hasImage) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 py-10">
        <p className="text-center text-sm text-zinc-400">
          Paste a screenshot (Ctrl+V) or load an image to inspect it pixel by
          pixel.
        </p>
        <label className="cursor-pointer">
          <span className="btn-press inline-flex items-center gap-1.5 rounded-md border border-accent/40 px-3 py-2 text-sm font-medium text-accent hover:bg-accent/10">
            <ImageUp className="h-4 w-4" /> Load image
          </span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && fromFile(e.target.files[0])}
          />
        </label>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="mx-auto flex max-w-3xl flex-col gap-3">
      {/* barra info: coordinate + colore */}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-mono text-zinc-400">
          {cursor ? `${cursor.x}, ${cursor.y}` : "—"}
        </span>
        {color && (
          <>
            <span
              className="h-6 w-6 rounded border border-zinc-700/60"
              style={{ backgroundColor: toHex({ ...color, a: 1 }) }}
            />
            <code className="font-mono text-zinc-200">{toHex({ ...color, a: 1 })}</code>
            <ToolButton
              icon={Copy}
              onClick={() => copy(toHex({ ...color, a: 1 }), "Color copied")}
            />
            <ToolButton
              onClick={() => copy(toRgbString({ ...color, a: 1 }), "Color copied")}
            >
              RGB
            </ToolButton>
          </>
        )}
        {m && (
          <span className="ml-auto font-mono text-accent">
            {m.w} × {m.h} px · {m.dist} px
          </span>
        )}
        <label className="cursor-pointer">
          <span className="text-xs text-zinc-500 hover:text-accent">Load another</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && fromFile(e.target.files[0])}
          />
        </label>
      </div>

      {/* canvas + lente */}
      <div className="relative overflow-auto rounded-lg border border-zinc-700/60 bg-zinc-900/40">
        <canvas
          ref={canvasRef}
          className="block max-w-full cursor-crosshair"
          onPointerMove={onMove}
          onPointerDown={(e) => {
            const p = toImageCoords(e);
            if (p) {
              setDragStart(p);
              setDragEnd(p);
            }
          }}
          onPointerUp={() => {
            // un click senza trascinamento azzera la misura
            if (m && m.w === 0 && m.h === 0) {
              setDragStart(null);
              setDragEnd(null);
            } else {
              setDragStart(null);
            }
          }}
          onPointerLeave={() => {
            setCursor(null);
            setColor(null);
          }}
        />
        {/* lente, ancorata in alto a destra */}
        <canvas
          ref={lensRef}
          width={LENS}
          height={LENS}
          className="pointer-events-none absolute right-2 top-2 rounded-md border border-zinc-600 shadow-lg"
        />
      </div>
      <p className="text-xs text-zinc-500">
        Move the cursor to pick a color · drag to measure a box.
      </p>
    </div>
  );
}
