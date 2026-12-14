// Where overlays render (08): teleported out of the page so no ancestor clips
// or stacks them. Inside a modal layer (dialog, drawer, sheet) everything
// outside that layer is inert (useFocusTrap), so a popover or tooltip opened
// from inside it renders into the layer instead of <body>. Modal layers
// provide their element; overlays ask for the target.
import { computed, inject, provide, type ComputedRef, type InjectionKey, type Ref } from "vue";

const layerKey: InjectionKey<Ref<HTMLElement | null | undefined>> = Symbol("layer");

/** Make ELEMENT the teleport target of the overlays opened inside it. */
export function provideLayer(element: Ref<HTMLElement | null | undefined>): void {
  provide(layerKey, element);
}

/** The element overlays opened here teleport into: the enclosing layer, or <body>. */
export function useLayerTarget(): ComputedRef<HTMLElement | "body"> {
  const layer = inject(layerKey, undefined);
  return computed(() => layer?.value ?? "body");
}

/** The layer holding ELEMENT (a [data-layer] ancestor), for code outside components. */
export function layerOf(element: Element): HTMLElement | "body" {
  return element.closest<HTMLElement>("[data-layer]") ?? "body";
}
