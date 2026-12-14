import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";

import { renderTemplate } from "@tests/utils/render";

import { InputText } from "../InputText";

import Fluid from "./Fluid.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("Fluid (03.06)", () => {
  it("makes the fields inside fill their container, unless one says otherwise", () => {
    const wrapper = renderTemplate(
      `
          <Fluid>
            <InputText aria-label="A" />
            <InputText aria-label="B" :fluid="false" />
          </Fluid>`,
      { Fluid, InputText },
    );
    const boxes = wrapper.findAll(".field-box");
    expect(boxes.at(0)?.attributes("data-fluid")).toBeDefined();
    expect(boxes.at(1)?.attributes("data-fluid")).toBeUndefined();
  });
});
