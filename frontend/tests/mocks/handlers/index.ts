import type { RequestHandler } from "msw";

import { authHandlers } from "./auth";
import { launcherHandlers } from "./launcher";

// One module per feature area, added with the first API call.
export const handlers: RequestHandler[] = [...authHandlers, ...launcherHandlers];
