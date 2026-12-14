// The one inplace value being edited on the page (03.09: one at a time).

export interface OpenInplace {
  /** Save when valid, otherwise cancel. */
  finish: () => Promise<void>;
}

let current: OpenInplace | undefined;

export function currentInplace(): OpenInplace | undefined {
  return current;
}

export function setCurrentInplace(next: OpenInplace | undefined): void {
  current = next;
}
