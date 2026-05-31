import {
  Blend,
  Contrast,
  Palette as PaletteIcon,
  Rainbow,
} from "lucide-react";
import type { SectionItem } from "../sections/types";
import { ColorConverter } from "./color-converter/ColorConverter";
import { ContrastChecker } from "./contrast-checker/ContrastChecker";
import { Palette } from "./palette/Palette";
import { Gradient } from "./gradient/Gradient";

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
];
