// Setup globale dei test (Vitest + React Testing Library).
//
// - jest-dom: aggiunge matcher comodi su DOM (toBeInTheDocument, ecc.).
// - cleanup: smonta i componenti renderizzati dopo ogni test (no leak fra test).
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
});

// jsdom non implementa alcune API del browser usate dai componenti. Le stubbiamo
// come no-op così i test non crashano (non testiamo lo scroll vero o l'OS).
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}

// jsdom non fa layout: tutto è alto 0 e la lista virtualizzata non monterebbe
// nessuna card. Contenitori alti 600, elementi alti 100: numeri plausibili.
Object.defineProperties(Element.prototype, {
  clientHeight: { configurable: true, get: () => 600 },
  clientWidth: { configurable: true, get: () => 800 },
});
Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
  configurable: true,
  get: () => 100,
});
if (!Element.prototype.scrollTo) {
  Element.prototype.scrollTo = () => {};
}
