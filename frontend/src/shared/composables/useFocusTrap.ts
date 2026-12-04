// Focus trap (03.07): keeps keyboard focus inside a modal layer while it is
// open. Only the top layer traps (a sheet over a dialog takes over until it
// closes); the page behind is inert, so neither Tab nor a screen reader
// reaches it. Tab cycles last → first and first → last; Escape asks the top
// layer to close; on deactivation focus returns to the control that opened
// the layer.
//
// Initial focus, "where the work is": an element marked autofocus or
// data-autofocus, else the first field, else the first focusable element
// that is not a dismiss control (data-dismiss: a ×), else that control,
// else the layer itself. Layers set aria-modal themselves.
import { getCurrentScope, onScopeDispose, readonly, ref, type Ref } from "vue";

export interface FocusTrapOptions {
  /** Called on Escape while this layer is the top one. */
  onEscape?: () => void;
  /** The element to focus first, instead of the default order. */
  initialFocus?: () => HTMLElement | null | undefined;
  /** Return focus to the element focused before activation (default true). */
  returnFocus?: boolean;
}

interface Trap {
  layer: HTMLElement;
  options: FocusTrapOptions;
  returnTo: HTMLElement | null;
}

const focusable = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  "audio[controls]",
  "video[controls]",
  "summary",
  "[contenteditable='true']",
  "[tabindex]",
].join(",");

const fields = "input:not([type='hidden']), select, textarea, [contenteditable='true']";

const stack: Trap[] = [];
// Elements this module made inert, so pre-existing inert stays as it was.
const madeInert = new Set<HTMLElement>();

function visible(element: HTMLElement): boolean {
  if (element.closest("[hidden], [inert]")) return false;
  const style = getComputedStyle(element);
  return style.display !== "none" && style.visibility !== "hidden";
}

/** The elements of LAYER reachable with Tab, in order. */
export function tabbables(layer: HTMLElement): HTMLElement[] {
  return [...layer.querySelectorAll<HTMLElement>(focusable)].filter(
    (element) => element.tabIndex >= 0 && visible(element),
  );
}

function initialTarget(trap: Trap): HTMLElement {
  const { layer, options } = trap;
  const chosen = options.initialFocus?.();
  if (chosen) return chosen;
  const all = tabbables(layer);
  const marked = layer.querySelector<HTMLElement>("[autofocus], [data-autofocus]");
  const field = all.find((element) => element.matches(fields));
  // Not a dismiss control (×), nor a scrolling body made focusable only so
  // the keyboard can scroll it (data-scroller).
  const work = all.find(
    (element) => !element.hasAttribute("data-dismiss") && !element.hasAttribute("data-scroller"),
  );
  const target = marked ?? field ?? work ?? all[0];
  if (target) return target;
  if (!layer.hasAttribute("tabindex")) layer.setAttribute("tabindex", "-1");
  return layer;
}

// The page behind the top layer: every child of <body> except the one
// holding the layer (layers are teleported to <body>), live regions and
// elements marked data-inert-exempt.
function applyInert(): void {
  const top = stack.at(-1);
  const keep = new Set<Element>();
  if (top) {
    let node: Element | null = top.layer;
    while (node && node.parentElement && node.parentElement !== document.body)
      node = node.parentElement;
    if (node) keep.add(node);
  }
  for (const element of madeInert) {
    if (!top || keep.has(element)) {
      element.removeAttribute("inert");
      madeInert.delete(element);
    }
  }
  if (!top) return;
  for (const child of document.body.children) {
    if (!(child instanceof HTMLElement) || keep.has(child) || child.hasAttribute("inert")) continue;
    // Live regions, and the toast region (data-inert-exempt: notices stay
    // reachable while a dialog is open).
    if (
      child.hasAttribute("aria-live") ||
      child.hasAttribute("data-inert-exempt") ||
      child.tagName === "SCRIPT"
    )
      continue;
    child.setAttribute("inert", "");
    madeInert.add(child);
  }
}

function onKeydown(event: KeyboardEvent): void {
  const top = stack.at(-1);
  if (!top) return;
  if (event.key === "Escape" && top.options.onEscape) {
    event.preventDefault();
    top.options.onEscape();
    return;
  }
  if (event.key !== "Tab") return;
  const all = tabbables(top.layer);
  const first = all[0];
  const last = all.at(-1);
  const active = document.activeElement as HTMLElement | null;
  if (!first || !last) {
    event.preventDefault();
    return;
  }
  const inside = active && top.layer.contains(active);
  if (event.shiftKey && (!inside || active === first || active === top.layer)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (!inside || active === last)) {
    event.preventDefault();
    first.focus();
  }
}

// Focus that lands outside the top layer (a click on nothing, script) goes back.
function onFocusin(event: FocusEvent): void {
  const top = stack.at(-1);
  if (!top || !(event.target instanceof Node) || top.layer.contains(event.target)) return;
  initialTarget(top).focus();
}

function listen(on: boolean): void {
  if (on) {
    document.addEventListener("keydown", onKeydown, true);
    document.addEventListener("focusin", onFocusin, true);
  } else {
    document.removeEventListener("keydown", onKeydown, true);
    document.removeEventListener("focusin", onFocusin, true);
  }
}

export function useFocusTrap(
  target: Ref<HTMLElement | null | undefined>,
  options: FocusTrapOptions = {},
): { active: Readonly<Ref<boolean>>; activate: () => void; deactivate: () => void } {
  const active = ref(false);
  let trap: Trap | undefined;

  function activate(): void {
    const layer = target.value;
    if (!layer || trap) return;
    trap = { layer, options, returnTo: document.activeElement as HTMLElement | null };
    if (!stack.length) listen(true);
    stack.push(trap);
    applyInert();
    initialTarget(trap).focus();
    active.value = true;
  }

  function deactivate(): void {
    if (!trap) return;
    const index = stack.indexOf(trap);
    const wasTop = index === stack.length - 1;
    stack.splice(index, 1);
    applyInert();
    if (!stack.length) listen(false);
    if (wasTop && options.returnFocus !== false && trap.returnTo?.isConnected)
      trap.returnTo.focus();
    trap = undefined;
    active.value = false;
  }

  if (getCurrentScope()) onScopeDispose(deactivate);
  return { active: readonly(active), activate, deactivate };
}
