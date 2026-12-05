import type { ComputedRef, InjectionKey } from "vue";

import type { SideBarAction, SideBarLink } from "./SideBar.types";

export interface SideBarContext {
  uid: string;
  current: ComputedRef<string | undefined>;
  /** Icons only, children in flyouts. */
  rail: ComputedRef<boolean>;
  phone: ComputedRef<boolean>;
  isOpen: (key: string) => boolean;
  toggle: (key: string) => void;
  navigate: (link: SideBarLink) => void;
  act: (action: SideBarAction, link: SideBarLink) => void;
}

export const sideBarKey: InjectionKey<SideBarContext> = Symbol("side-bar");
