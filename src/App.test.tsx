import { createElement } from "react";
import type { ReactTestInstance } from "react-test-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import App from "./App";
import { ALL_BASE_CARDS } from "./data/cards";
import { button, click, mount, stubDocument, textOf, unmount } from "./test-render";
import { MemoryStorage } from "./test-utils";

const CONFIRM = "Tenho 18 anos ou mais e estou de acordo";

/** Quantas cartas do baralho têm o texto na página. */
function cardsOnPage(root: ReactTestInstance): number {
  const page = textOf(root);
  return ALL_BASE_CARDS.filter((card) => page.includes(card.text)).length;
}

beforeEach(() => {
  vi.stubGlobal("localStorage", new MemoryStorage());
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {}, setTimeout: () => 0 });
  stubDocument();
});

afterEach(() => {
  unmount();
  vi.unstubAllGlobals();
});

describe("Aviso 18+", () => {
  it("não mostra carta antes da confirmação e não pergunta de novo na visita seguinte", () => {
    const first = mount(createElement(App));
    expect(textOf(first)).toContain("Só para maiores de 18 anos");
    expect(cardsOnPage(first)).toBe(0);

    click(button(first, CONFIRM));
    expect(cardsOnPage(first)).toBeGreaterThan(0);

    unmount();
    expect(cardsOnPage(mount(createElement(App)))).toBeGreaterThan(0);
  });

  it("sair não mostra carta nem conta como confirmação", () => {
    const root = mount(createElement(App));

    click(button(root, "Sair"));
    expect(textOf(root)).toContain("Pode fechar esta aba");
    expect(cardsOnPage(root)).toBe(0);

    click(button(root, "Voltar ao aviso"));
    expect(button(root, CONFIRM)).toBeDefined();

    unmount();
    expect(cardsOnPage(mount(createElement(App)))).toBe(0);
  });

  it("resetar tudo volta a pedir a confirmação, na hora e na visita seguinte", () => {
    const root = mount(createElement(App));
    click(button(root, CONFIRM));

    click(button(root, "Resetar tudo"));
    click(button(root, "Apagar mesmo assim"));
    expect(cardsOnPage(root)).toBe(0);
    expect(button(root, CONFIRM)).toBeDefined();

    unmount();
    expect(cardsOnPage(mount(createElement(App)))).toBe(0);
  });
});
