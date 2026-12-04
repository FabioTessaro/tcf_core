// Dynamic dialogs (08.04.2): opened from code, shown one at a time through
// the app's one DialogHost (overlays), first in, first out. The dialog
// component is any component built on Dialog; it hands its result back by
// emitting "close" with a value. ×, Escape and the scrim close without one:
// the caller gets undefined, which means cancel. Focus returns to the control
// focused when the dialog was asked for, or to a chosen target.
import {
  computed,
  inject,
  markRaw,
  provide,
  shallowReactive,
  type Component,
  type ComputedRef,
  type InjectionKey,
} from "vue";

export interface DialogRequestOptions {
  /** Props of the dialog component. */
  props?: Record<string, unknown>;
  /** Where focus goes on close (default: the control focused when opened). */
  returnFocus?: HTMLElement | null;
}

export interface DialogRequest {
  id: number;
  component: Component;
  props: Record<string, unknown>;
  returnFocus: HTMLElement | null;
  settle: (value: unknown) => void;
}

const queue = shallowReactive<DialogRequest[]>([]);
let counter = 0;

/** Ask for a dialog; resolves with its result, or undefined when dismissed. */
export function openDialog<R = unknown>(
  component: Component,
  options: DialogRequestOptions = {},
): Promise<R | undefined> {
  return new Promise((resolve) => {
    counter += 1;
    const request: DialogRequest = {
      id: counter,
      component: markRaw(component),
      props: options.props ?? {},
      returnFocus:
        options.returnFocus ??
        (document.activeElement instanceof HTMLElement ? document.activeElement : null),
      settle: (value) => {
        const index = queue.indexOf(request);
        if (index === -1) return;
        queue.splice(index, 1);
        resolve(value as R | undefined);
      },
    };
    queue.push(request);
  });
}

/** For DialogHost: the dialog on screen (the head of the queue). */
export function useDialogQueue(): { current: ComputedRef<DialogRequest | undefined> } {
  return { current: computed(() => queue[0]) };
}

/** Close every queued dialog without a result (tests, sign-out). */
export function resetDialogs(): void {
  for (const request of [...queue]) request.settle(undefined);
}

export function useDialog(): { open: typeof openDialog } {
  return { open: openDialog };
}

// The host tells the dialog it shows where focus returns.
const returnFocusKey: InjectionKey<() => HTMLElement | null> = Symbol("dialog-return-focus");

export function provideDialogReturnFocus(target: () => HTMLElement | null): void {
  provide(returnFocusKey, target);
}

export function useDialogReturnFocus(): (() => HTMLElement | null) | undefined {
  return inject(returnFocusKey, undefined);
}
