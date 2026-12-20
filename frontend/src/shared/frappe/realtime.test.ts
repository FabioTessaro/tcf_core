import type { Socket } from "socket.io-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope } from "vue";

import {
  disconnectRealtime,
  realtimeSite,
  realtimeTransport,
  subscribe,
  subscribeDocument,
  useRealtime,
} from "./realtime";
import type { BootData } from "./session";

const signedIn: BootData = {
  session: { user: "u@example.com", full_name: "U", roles: [], user_type: "System User" },
  app_boot: { tcf_core: { site: "tcf.local" } },
};

class FakeSocket {
  handlers = new Map<string, Set<(message: unknown) => void>>();
  emitted: unknown[][] = [];
  on(event: string, handler: (message: unknown) => void): this {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)?.add(handler);
    return this;
  }
  off(event: string, handler: (message: unknown) => void): this {
    this.handlers.get(event)?.delete(handler);
    return this;
  }
  emit(...args: unknown[]): this {
    this.emitted.push(args);
    return this;
  }
  receive(event: string, message?: unknown): void {
    for (const handler of this.handlers.get(event) ?? []) handler(message);
  }
  disconnect(): this {
    return this;
  }
}

let fake: FakeSocket;
let urls: string[];

beforeEach(() => {
  fake = new FakeSocket();
  urls = [];
  vi.spyOn(realtimeTransport, "connect").mockImplementation((url: string) => {
    urls.push(url);
    return fake as unknown as Socket;
  });
});

afterEach(() => {
  disconnectRealtime();
  vi.restoreAllMocks();
});

describe("realtime (CT-RT-005)", () => {
  it("joins the site's namespace once, on the first subscription", () => {
    expect(realtimeSite(signedIn)).toBe("tcf.local");
    subscribe("tcf_core:files:scan-finished", () => undefined, signedIn);
    subscribe("tcf_core:files:rejected", () => undefined, signedIn);
    expect(urls).toEqual([`${window.location.origin}/tcf.local`]);
  });

  it("opens no socket for a guest", () => {
    const stop = subscribe("tcf_core:files:scan-finished", () => undefined, {});
    stop();
    expect(urls).toEqual([]);
  });

  it("delivers messages until the subscription stops (CT-RT-004)", () => {
    const seen: unknown[] = [];
    const stop = subscribe<{ file: string }>(
      "tcf_core:files:scan-finished",
      (m) => seen.push(m),
      signedIn,
    );
    fake.receive("tcf_core:files:scan-finished", { file: "f1", trace_id: "t" });
    stop();
    fake.receive("tcf_core:files:scan-finished", { file: "f2", trace_id: "t" });
    expect(seen).toEqual([{ file: "f1", trace_id: "t" }]);
  });

  it("joins a document's room once and leaves it with its last subscription (CT-RT-003)", () => {
    const first = subscribeDocument("ToDo", "T1", "app:todos:updated", () => undefined, signedIn);
    const second = subscribeDocument("ToDo", "T1", "app:todos:updated", () => undefined, signedIn);
    expect(fake.emitted).toEqual([["doc_subscribe", "ToDo", "T1"]]);
    first();
    first();
    expect(fake.emitted).toHaveLength(1);
    second();
    expect(fake.emitted).toEqual([
      ["doc_subscribe", "ToDo", "T1"],
      ["doc_unsubscribe", "ToDo", "T1"],
    ]);
  });

  it("joins its rooms again after a reconnection", () => {
    subscribeDocument("ToDo", "T1", "app:todos:updated", () => undefined, signedIn);
    fake.receive("connect");
    expect(fake.emitted).toEqual([
      ["doc_subscribe", "ToDo", "T1"],
      ["doc_subscribe", "ToDo", "T1"],
    ]);
  });

  it("useRealtime stops when its scope ends", () => {
    subscribe("app:x:warm", () => undefined, signedIn); // the page's socket
    const seen: unknown[] = [];
    const scope = effectScope();
    scope.run(() => useRealtime("app:x:y", (m) => seen.push(m)));
    fake.receive("app:x:y", { n: 1 });
    scope.stop();
    fake.receive("app:x:y", { n: 2 });
    expect(seen).toEqual([{ n: 1 }]);
  });
});
