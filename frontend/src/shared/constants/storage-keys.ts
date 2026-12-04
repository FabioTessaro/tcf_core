// Keys of the values the portal keeps in the browser's storage. One place, so
// two features never share a key by accident.
export const storageKeys = {
  /** Theme preference: light, dark or system (theme store). */
  theme: "portal:theme",
  /** Density preference: compact, default or comfortable (density store). */
  density: "portal:density",
} as const;
