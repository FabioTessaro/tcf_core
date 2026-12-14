// Light dismissal of non-modal layers (08.03, 08.06, speed dial): Escape
// closes the layer that holds focus (the innermost when nested), and a
// pointer press outside the layer and its trigger closes it. Modal layers
// close on Escape through useFocusTrap; this listener runs first (capture on
// window), so a popover inside a dialog closes before the dialog does.
import { getCurrentScope, onScopeDispose, type Ref } from "vue";

export interface DismissOptions {
  /** The control that opened the layer: presses on it toggle, not dismiss. */
  trigger?: Ref<Element | null | undefined>;
  /** Close on a press outside (default true). */
  outside?: boolean;
}

interface Entry {
  panel: Ref<HTMLElement | null | undefined>;
  onDismiss: (reason: "escape" | "outside") => void;
  options: DismissOptions;
}

const stack: Entry[] = [];

const holds = (entry: Entry, node: Node | null): boolean =>
  Boolean(
    node && (entry.panel.value?.contains(node) || entry.options.trigger?.value?.contains(node)),
  );

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== "Escape") return;
  const active = document.activeElement;
  const entry = [...stack].reverse().find((item) => holds(item, active));
  if (!entry) return;
  event.preventDefault();
  event.stopPropagation();
  entry.onDismiss("escape");
}

function onPointerdown(event: PointerEvent): void {
  const target = event.target instanceof Node ? event.target : null;
  // Newest first: a press inside a nested layer keeps its parents open too.
  for (const entry of [...stack].reverse()) {
    if (entry.options.outside === false) continue;
    if (holds(entry, target)) break;
    entry.onDismiss("outside");
  }
}

function listen(on: boolean): void {
  if (on) {
    window.addEventListener("keydown", onKeydown, true);
    document.addEventListener("pointerdown", onPointerdown, true);
  } else {
    window.removeEventListener("keydown", onKeydown, true);
    document.removeEventListener("pointerdown", onPointerdown, true);
  }
}

export function useDismiss(
  panel: Ref<HTMLElement | null | undefined>,
  onDismiss: (reason: "escape" | "outside") => void,
  options: DismissOptions = {},
): { activate: () => void; deactivate: () => void } {
  let entry: Entry | undefined;

  function activate(): void {
    if (entry) return;
    entry = { panel, onDismiss, options };
    if (!stack.length) listen(true);
    stack.push(entry);
  }

  function deactivate(): void {
    if (!entry) return;
    stack.splice(stack.indexOf(entry), 1);
    entry = undefined;
    if (!stack.length) listen(false);
  }

  if (getCurrentScope()) onScopeDispose(deactivate);
  return { activate, deactivate };
}
