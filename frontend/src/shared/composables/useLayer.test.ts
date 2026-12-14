/* eslint-disable vue/one-component-per-file -- the harness: a layer provider and its consumers */
import { describe, expect, it } from "vitest";
import { defineComponent, h, ref } from "vue";

import { render } from "@tests/utils/render";

import { layerOf, provideLayer, useLayerTarget } from "./useLayer";

describe("useLayer (08)", () => {
  it("overlays opened inside a layer render into it; elsewhere into <body>", () => {
    const layer = document.createElement("div");
    let inside: unknown;
    let outside: unknown;
    const Child = defineComponent({
      setup() {
        inside = useLayerTarget().value;
        return () => h("span");
      },
    });
    const Parent = defineComponent({
      setup() {
        provideLayer(ref(layer));
        return () => h(Child);
      },
    });
    const Alone = defineComponent({
      setup() {
        outside = useLayerTarget().value;
        return () => h("span");
      },
    });
    render(Parent).unmount();
    render(Alone).unmount();
    expect(inside).toBe(layer);
    expect(outside).toBe("body");
  });

  it("finds the layer of an element", () => {
    const layer = document.createElement("div");
    layer.dataset.layer = "";
    const button = document.createElement("button");
    layer.append(button);
    expect(layerOf(button)).toBe(layer);
    expect(layerOf(document.createElement("p"))).toBe("body");
  });
});
