import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SAFEWORD } from "../../data/taxonomy";
import { button, click, mount, textOf, unmount } from "../../test-render";
import { CardStage } from "./CardStage";

// o palco ouve as setas do teclado; sem navegador, um `window` mínimo basta
beforeEach(() => {
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
});

afterEach(() => {
  unmount();
  vi.unstubAllGlobals();
});

describe("Palco da carta — palavra de segurança", () => {
  it("anuncia a palavra no lugar da carta e o botão segue para ela", () => {
    const onNext = vi.fn();
    const root = mount(
      createElement(CardStage, {
        card: { id: "d1", mode: "dare", text: "Texto da carta", level: "hot", cats: ["kink"] },
        mode: "dare",
        players: ["Ana", "Bia"],
        position: 0,
        total: 1,
        safewordPending: true,
        onNext,
        onPrevious() {},
        onReshuffle() {},
      })
    );

    expect(textOf(root.findByProps({ role: "alert" }))).toContain(SAFEWORD);
    expect(textOf(root)).not.toContain("Texto da carta");

    click(button(root, "Combinado"));
    expect(onNext).toHaveBeenCalledOnce();
  });
});
