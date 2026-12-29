import { createElement } from "react";
import { act } from "react-test-renderer";
import { afterEach, expect, it, vi } from "vitest";

import { button, click, field, mount, unmount } from "../../test-render";
import { AddCardPanel } from "./AddCardPanel";

afterEach(unmount);

it("os chips ligam e desligam as categorias da carta nova", () => {
  const onAdd = vi.fn();
  const root = mount(createElement(AddCardPanel, { onAdd }));
  act(() => field(root, "Texto da carta").props.onChange({ target: { value: "Carta de teste" } }));

  click(button(root, "Romance"));
  click(button(root, "Sensual"));

  expect(button(root, "Romance").props["aria-pressed"]).toBe(true);
  expect(button(root, "Sensual").props["aria-pressed"]).toBe(false);
  click(button(root, "Salvar carta"));
  expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ cats: ["romantic"] }));
});
