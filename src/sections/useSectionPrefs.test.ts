import { describe, it, expect } from "vitest";
import { reorderWithinScope } from "./useSectionPrefs";

/// Ordine globale di esempio: f1/f2/f3 sono i "preferiti", o1/o2/o3 gli altri,
/// volutamente INTERLEAVED nell'ordine globale per provare che il riordino di un
/// gruppo non tocca le posizioni dell'altro.
const ORDER = ["f1", "o1", "f2", "o2", "f3", "o3"];
const FAV = ["f1", "f2", "f3"];
const OTHER = ["o1", "o2", "o3"];

describe("reorderWithinScope", () => {
  it("riordina dentro il gruppo preferiti senza spostare gli altri", () => {
    // sposto f3 sopra f1 → l'ordine dei fav diventa f3,f1,f2; gli o* restano
    // esattamente nelle stesse posizioni globali.
    const next = reorderWithinScope(ORDER, "f3", "f1", FAV);
    expect(next).toEqual(["f3", "o1", "f1", "o2", "f2", "o3"]);
    // gli "other" non si sono mossi dalle loro posizioni (indici 1,3,5)
    expect([next[1], next[3], next[5]]).toEqual(["o1", "o2", "o3"]);
  });

  it("riordina dentro il gruppo non-preferiti senza spostare i fav", () => {
    const next = reorderWithinScope(ORDER, "o1", "o3", OTHER);
    expect(next).toEqual(["f1", "o2", "f2", "o3", "f3", "o1"]);
    expect([next[0], next[2], next[4]]).toEqual(["f1", "f2", "f3"]);
  });

  it("è un no-op (ritorna lo stesso array) se active === over", () => {
    expect(reorderWithinScope(ORDER, "f2", "f2", FAV)).toBe(ORDER);
  });

  it("è un no-op se active o over non sono nello scope", () => {
    // o1 non appartiene al gruppo dei preferiti → nessun movimento
    expect(reorderWithinScope(ORDER, "o1", "f1", FAV)).toBe(ORDER);
  });
});
