/// Il descrittore di un tool è ora la forma condivisa fra tutte le macro-sezioni
/// (vedi `sections/types.ts`). Manteniamo qui l'alias storico `ToolDescriptor` come
/// re-export, così i tool esistenti non cambiano import.
export type { SectionItem, SectionItem as ToolDescriptor } from "../sections/types";
