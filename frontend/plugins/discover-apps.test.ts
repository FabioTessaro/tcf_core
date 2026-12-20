// The portal registry (FE-COMP-002): each app's manifest, locale files and,
// when it has a catalog, its generated error messages (CT-GEN-001).
/* eslint-disable security/detect-non-literal-fs-filename -- a test's own temporary folders */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { registrySource } from "./discover-apps.ts";

const made: string[] = [];
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function app(name: string, files: string[]) {
  const frontend = mkdtempSync(path.join(tmpdir(), `${name}-`));
  made.push(frontend);
  for (const file of files) {
    mkdirSync(path.dirname(path.join(frontend, file)), { recursive: true });
    writeFileSync(path.join(frontend, file), file.endsWith(".json") ? "{}" : "");
  }
  return { name, frontend, real: frontend };
}

describe("registrySource", () => {
  it("imports each app's manifest and locale files", () => {
    const source = registrySource([
      app("hr", ["manifest.ts", "locales/en.json", "features/leave/locales/it.json"]),
    ]);
    expect(source).toContain("manifest.ts");
    expect(source).toMatch(/lang: "en"/);
    expect(source).toMatch(/lang: "it"/);
  });

  it("adds an app's generated error messages, by language", () => {
    const source = registrySource([app("hr", ["manifest.ts", "generated/error-messages.ts"])]);
    expect(source).toContain("generated/error-messages.ts");
    expect(source).toMatch(/Object\.entries\(errors0\)/);
  });

  it("leaves out error messages an app does not have", () => {
    const source = registrySource([app("hr", ["manifest.ts"])]);
    expect(source).not.toContain("error-messages");
  });
});
