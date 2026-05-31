import {
  Blend,
  Box,
  Contrast,
  Crosshair,
  Palette as PaletteIcon,
  Rainbow,
  Ruler,
  Spline,
  Squircle,
} from "lucide-react";
import type { SectionItem } from "../sections/types";
import { ColorConverter } from "./color-converter/ColorConverter";
import { ContrastChecker } from "./contrast-checker/ContrastChecker";
import { Palette } from "./palette/Palette";
import { Gradient } from "./gradient/Gradient";
import { BorderRadius } from "./border-radius/BorderRadius";
import { Scale } from "./scale/Scale";
import { Shadow } from "./shadow/Shadow";
import { Easing } from "./easing/Easing";
import { PixelPerfect } from "./pixel-perfect/PixelPerfect";

/// Registry della sezione Design: UNICA fonte di verità per l'elenco dei design
/// tool. Stessa forma e stesso guscio (SectionDashboard/useSectionPrefs) della
/// sezione Tools — qui cambia solo il contenuto. Per aggiungere un tool:
/// crea src/design/<nome>/<Nome>.tsx e aggiungi UNA voce tipata qui sotto.
export const designRegistry: SectionItem[] = [
  {
    id: "color-converter",
    label: "Color Converter",
    description: "Convert a color between HEX, RGB, HSL and OKLCH.",
    icon: Blend,
    component: ColorConverter,
    keywords: ["color", "colour", "hex", "rgb", "hsl", "oklch", "convert", "css"],
  },
  {
    id: "contrast-checker",
    label: "Contrast Checker",
    description: "Check text/background contrast against WCAG AA and AAA.",
    icon: Contrast,
    component: ContrastChecker,
    keywords: ["contrast", "wcag", "a11y", "accessibility", "ratio", "aa", "aaa", "color"],
  },
  {
    id: "palette",
    label: "Palette",
    description: "Build and save a local palette of colors.",
    icon: PaletteIcon,
    component: Palette,
    keywords: ["palette", "colors", "colours", "swatch", "save", "collection"],
  },
  {
    id: "gradient",
    label: "Gradient",
    description: "Build a CSS gradient with multiple color stops.",
    icon: Rainbow,
    component: Gradient,
    keywords: ["gradient", "linear", "radial", "css", "background", "color", "stops"],
  },
  {
    id: "shadow",
    label: "Box Shadow",
    description: "Build a multi-layer CSS box-shadow visually.",
    icon: Box,
    component: Shadow,
    keywords: ["shadow", "box-shadow", "css", "elevation", "drop", "inset", "layer"],
  },
  {
    id: "easing",
    label: "Easing",
    description: "Edit a cubic-bezier easing curve with a live preview.",
    icon: Spline,
    component: Easing,
    keywords: ["easing", "cubic-bezier", "animation", "transition", "curve", "timing"],
  },
  {
    id: "border-radius",
    label: "Border Radius",
    description: "Adjust each corner radius and copy the CSS.",
    icon: Squircle,
    component: BorderRadius,
    keywords: ["border-radius", "radius", "corner", "rounded", "css", "shape"],
  },
  {
    id: "scale",
    label: "Modular Scale",
    description: "Generate a spacing or type scale from a base and ratio.",
    icon: Ruler,
    component: Scale,
    keywords: ["scale", "spacing", "type", "typography", "modular", "ratio", "rhythm", "tailwind"],
  },
  {
    id: "pixel-perfect",
    label: "Pixel Perfect",
    description: "Inspect a screenshot: pick colors, magnify, measure pixels.",
    icon: Crosshair,
    component: PixelPerfect,
    keywords: ["pixel", "screenshot", "ruler", "measure", "magnifier", "loupe", "eyedropper", "color", "inspect"],
  },
];
