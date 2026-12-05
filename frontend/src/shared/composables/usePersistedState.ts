// Remembered layout state (06.05, 06.07, 07.07): splitter sizes, a side
// bar's width and mode, which panels are open. Each value is read from the
// first source that has it, then the caller's default; changes are written
// to every source.
//
// Today the only source is local storage (keyed portal:layout:<scope>:<key>).
// The planned order is a server-side user preference, then local storage,
// then the default: a session layer registers the preference source in front
// with registerPersistenceSource and sets the user scope with
// setPersistenceScope, without touching the components (docs/adr/0003).
import { getCurrentScope, onScopeDispose, ref, watch, type Ref } from "vue";

import { storageKeys } from "@shared/constants";

/** Where remembered state lives: a user preference, local storage. */
export interface PersistenceSource {
  /** The stored value, undefined when the source has none. */
  read: (key: string) => unknown;
  write: (key: string, value: unknown) => void;
  remove?: (key: string) => void;
}

export interface PersistedStateOptions<T> {
  /** Accept a stored value (stale shapes from older versions are dropped). */
  validate?: (value: unknown) => value is T;
}

/** Local storage, as JSON; quietly nothing where it is blocked or full. */
export const localPersistence: PersistenceSource = {
  read(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? undefined : (JSON.parse(raw) as unknown);
    } catch {
      return undefined;
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private mode or quota: the state is simply not remembered.
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      // As above.
    }
  },
};

let sources: PersistenceSource[] = [localPersistence];
let scope = "";

/**
 * Add a source; FIRST (default) puts it in front of the others, as a user
 * preference goes in front of local storage. Returns the removal.
 */
export function registerPersistenceSource(
  source: PersistenceSource,
  { first = true }: { first?: boolean } = {},
): () => void {
  sources = first ? [source, ...sources] : [...sources, source];
  return () => {
    sources = sources.filter((item) => item !== source);
  };
}

/** Keep each user's state apart (the signed-in user's id); empty for none. */
export function setPersistenceScope(value: string): void {
  scope = value;
}

/** Back to local storage only and no scope (tests). */
export function resetPersistence(): void {
  sources = [localPersistence];
  scope = "";
}

/** The full key of KEY in the current scope. */
export function persistedKey(key: string): string {
  return [storageKeys.layout, scope, key].filter(Boolean).join(":");
}

/** Read KEY from the first source that has an acceptable value. */
export function readPersisted<T>(
  key: string,
  validate?: (value: unknown) => value is T,
): T | undefined {
  const full = persistedKey(key);
  for (const source of sources) {
    const value = source.read(full);
    if (value !== undefined && (!validate || validate(value))) return value as T;
  }
  return undefined;
}

export function writePersisted(key: string, value: unknown): void {
  const full = persistedKey(key);
  for (const source of sources) {
    if (value === undefined) source.remove?.(full);
    else source.write(full, value);
  }
}

/**
 * A ref remembered under KEY; FALLBACK when nothing is stored. Without a key
 * (the component was given none) it is a plain ref: nothing is remembered.
 */
export function usePersistedState<T>(
  key: string | undefined,
  fallback: T,
  options: PersistedStateOptions<T> = {},
): Ref<T> {
  const state = ref(
    key === undefined ? fallback : (readPersisted(key, options.validate) ?? fallback),
  ) as Ref<T>;
  if (key === undefined) return state;
  const stop = watch(state, (value) => writePersisted(key, value), { deep: true });
  if (getCurrentScope()) onScopeDispose(stop);
  return state;
}
