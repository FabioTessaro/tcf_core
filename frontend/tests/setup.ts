// Vitest setup of the portal (guide 401). Network access goes through MSW;
// an unhandled request fails the test (TST-FE-002). Component tests scan the
// rendered markup with axe (toHaveNoViolations, vitest-axe).
import { afterAll, afterEach, beforeAll, expect } from "vitest";
import * as axeMatchers from "vitest-axe/matchers";

import { server } from "./mocks/server";

expect.extend(axeMatchers);

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
