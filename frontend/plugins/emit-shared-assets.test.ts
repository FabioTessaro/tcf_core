// emit-shared-assets in the dev server (FE-ICON-002): it watches every app's
// icons.json and reloads the portal once the icon font is rebuilt, so a new icon
// shows without a restart.
import { EventEmitter } from "node:events";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

import { coreFrontend } from "./apps.ts";
import { emitSharedAssetsPlugin, iconLists } from "./emit-shared-assets.ts";

function server() {
  const watcher = Object.assign(new EventEmitter(), { add: vi.fn() });
  return {
    watcher,
    ws: { send: vi.fn() },
    config: { logger: { error: vi.fn() } },
  };
}

describe("emit-shared-assets in the dev server", () => {
  it("watches core's icons.json and every app's", () => {
    expect(iconLists()[0]).toBe(path.join(coreFrontend, "icons.json"));
    const dev = server();
    const plugin = emitSharedAssetsPlugin();
    (plugin.configureServer as (s: unknown) => void)(dev);
    expect(dev.watcher.add).toHaveBeenCalledWith(iconLists());
  });

  it("rebuilds and reloads the portal when an icons.json changes, not for other files", async () => {
    const dev = server();
    const rebuild = vi.fn(() => Promise.resolve());
    (emitSharedAssetsPlugin(rebuild).configureServer as (s: unknown) => void)(dev);
    dev.watcher.emit("change", path.join(coreFrontend, "package.json"));
    dev.watcher.emit("change", path.join(coreFrontend, "icons.json"));
    await vi.waitFor(() => expect(dev.ws.send).toHaveBeenCalledWith({ type: "full-reload" }));
    expect(rebuild).toHaveBeenCalledTimes(1);
    expect(dev.ws.send).toHaveBeenCalledTimes(1);
  });

  it("reports a bad icons.json and keeps the page", async () => {
    const dev = server();
    const rebuild = vi.fn(() => Promise.reject(new Error("not in Material Symbols: nope")));
    (emitSharedAssetsPlugin(rebuild).configureServer as (s: unknown) => void)(dev);
    dev.watcher.emit("change", path.join(coreFrontend, "icons.json"));
    await vi.waitFor(() => expect(dev.config.logger.error).toHaveBeenCalled());
    expect(dev.ws.send).not.toHaveBeenCalled();
  });
});
