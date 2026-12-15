// GENERATED — do not edit; source: tcf_core/launcher/schemas.py; generator: tcf_core.sdk.schemas_export

/** The apps the user may open, and the ids of their recent ones. */
export interface AppList {
  apps: AppOut[];
  recent: string[];
}

/** An app the user may open from the launcher. */
export interface AppOut {
  id: string;
  title: string;
  icon: string;
  route: string;
}

/** The user opened this app from the launcher. */
export interface OpenedIn {
  id: string;
}
