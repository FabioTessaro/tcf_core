// Keyboard movement through a list of options with one focus stop (05.19,
// 05.20, 05.22): the control keeps focus and points at the active option with
// aria-activedescendant. Arrows move (skipping disabled options), Home and
// End jump, Page Up and Down move a page, and typing jumps to the next option
// whose label starts with the typed text (typed within 500 ms it adds up).
import { ref, type Ref } from "vue";

export interface ListboxOptions {
  count: () => number;
  disabled?: (index: number) => boolean;
  label: (index: number) => string;
  /** Rows per Page Up / Down (default 8). */
  page?: number;
}

export interface Listbox {
  /** The active option, -1 for none. */
  active: Ref<number>;
  set: (index: number) => void;
  first: () => void;
  last: () => void;
  move: (delta: number) => void;
  /** Handle a navigation key; true when it was one. */
  onKey: (event: KeyboardEvent) => boolean;
  /** Jump by typed text; true when the key was a character. */
  typeahead: (key: string) => boolean;
}

export function useListbox(options: ListboxOptions): Listbox {
  const active = ref(-1);
  let typed = "";
  let typedAt = 0;

  const enabled = (index: number) => !options.disabled?.(index);

  function set(index: number): void {
    active.value = index;
  }

  function seek(from: number, step: 1 | -1): number {
    const count = options.count();
    for (let index = from; index >= 0 && index < count; index += step) {
      if (enabled(index)) return index;
    }
    return -1;
  }

  const first = () => set(seek(0, 1));
  const last = () => set(seek(options.count() - 1, -1));

  function move(delta: number): void {
    const count = options.count();
    if (!count) return;
    if (active.value < 0) {
      if (delta > 0) first();
      else last();
      return;
    }
    const target = Math.min(count - 1, Math.max(0, active.value + delta));
    const step = delta > 0 ? 1 : -1;
    const found = seek(target, step);
    set(found >= 0 ? found : seek(target, step === 1 ? -1 : 1));
  }

  function typeahead(key: string): boolean {
    if (key.length !== 1 || key === " ") return false;
    const now = Date.now();
    typed = now - typedAt > 500 ? key.toLowerCase() : typed + key.toLowerCase();
    typedAt = now;
    const count = options.count();
    // A repeated single letter cycles; a longer text matches from the current.
    const start = typed.length === 1 ? active.value + 1 : Math.max(active.value, 0);
    for (let offset = 0; offset < count; offset += 1) {
      const index = (start + offset) % count;
      if (enabled(index) && options.label(index).toLowerCase().startsWith(typed)) {
        set(index);
        return true;
      }
    }
    return true;
  }

  function onKey(event: KeyboardEvent): boolean {
    const page = options.page ?? 8;
    switch (event.key) {
      case "ArrowDown":
        move(1);
        break;
      case "ArrowUp":
        move(-1);
        break;
      case "Home":
        first();
        break;
      case "End":
        last();
        break;
      case "PageDown":
        move(page);
        break;
      case "PageUp":
        move(-page);
        break;
      default:
        return false;
    }
    event.preventDefault();
    return true;
  }

  return { active, set, first, last, move, onKey, typeahead };
}
