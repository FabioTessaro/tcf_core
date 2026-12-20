// Socket connection and subscriptions (guide 104, contract 34).
//
//   const stop = subscribe<ScanFinished>("tcf_core:files:scan-finished", (m) => reload(m.file));
//   useRealtime("hr:leave-requests:updated", reload);               // until unmounted
//   useDocumentRealtime("Leave Request", id, "hr:leave-requests:updated", reload);
//
// Every subscription goes through here (CT-RT-005) and ends: `subscribe` returns its
// stop function, and the `use…` helpers stop when their component or scope ends. One
// socket per page, to the site's socket.io namespace, opened on the first subscription
// of a signed-in user; guests get none. Events come to the user's own room, or to the
// room of a document the page has joined (CT-RT-003). A message carries identifiers
// and the trace id (CT-RT-004): read the rest through the API, which checks permissions.
import { io, type Socket } from "socket.io-client";
import { getCurrentScope, onScopeDispose } from "vue";

import { boot, isLoggedIn, type BootData } from "./session";

/** `<app>:<feature>:<event>` (CT-RT-002). */
export type EventName = `${string}:${string}:${string}`;

/** Every message has the trace id of the action that sent it. */
export interface RealtimeMessage {
  trace_id?: string;
}

export type Handler<T> = (message: T & RealtimeMessage) => void;

/** How the socket is opened; tests replace it. */
export const realtimeTransport = {
  connect(url: string): Socket {
    return io(url, { withCredentials: true, transports: ["websocket", "polling"] });
  },
};

let socket: Socket | undefined;
/** Rooms of documents this page has joined, with how many subscriptions use each. */
const rooms = new Map<string, { doctype: string; name: string; count: number }>();

/** The site whose socket.io namespace the page joins: core's part of the boot data. */
export function realtimeSite(data: BootData = boot): string | undefined {
  const site = data.app_boot?.tcf_core?.site;
  return typeof site === "string" && site !== "" ? site : undefined;
}

function connection(data: BootData = boot): Socket | undefined {
  if (socket) return socket;
  const site = realtimeSite(data);
  if (!isLoggedIn(data) || !site) return undefined;
  socket = realtimeTransport.connect(`${window.location.origin}/${site}`);
  // After a reconnection the server has forgotten the page's rooms: join them again.
  socket.on("connect", () => {
    for (const room of rooms.values()) socket?.emit("doc_subscribe", room.doctype, room.name);
  });
  return socket;
}

/** Call HANDLER for each EVENT until the returned function is called. */
export function subscribe<T = Record<string, unknown>>(
  event: EventName,
  handler: Handler<T>,
  data: BootData = boot,
): () => void {
  const current = connection(data);
  if (!current) return () => undefined;
  const listener = (message: T & RealtimeMessage): void => {
    handler(message);
  };
  current.on(event, listener);
  return () => {
    current.off(event, listener);
  };
}

/** Join the room of the document DOCTYPE NAME and call HANDLER for each EVENT sent to it
 * (or to the user) until the returned function is called; the room is left when its last
 * subscription stops. */
export function subscribeDocument<T = Record<string, unknown>>(
  doctype: string,
  name: string,
  event: EventName,
  handler: Handler<T>,
  data: BootData = boot,
): () => void {
  const current = connection(data);
  if (!current) return () => undefined;
  const key = `${doctype}\u0000${name}`;
  const room = rooms.get(key) ?? { doctype, name, count: 0 };
  if (room.count === 0) current.emit("doc_subscribe", doctype, name);
  room.count += 1;
  rooms.set(key, room);
  const stop = subscribe(event, handler, data);
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    stop();
    room.count -= 1;
    if (room.count === 0) {
      rooms.delete(key);
      current.emit("doc_unsubscribe", doctype, name);
    }
  };
}

function untilScopeEnds(stop: () => void): () => void {
  if (getCurrentScope()) onScopeDispose(stop);
  return stop;
}

/** `subscribe` until the current component or effect scope ends (CT-RT-005). */
export function useRealtime<T = Record<string, unknown>>(
  event: EventName,
  handler: Handler<T>,
): () => void {
  return untilScopeEnds(subscribe(event, handler));
}

/** `subscribeDocument` until the current component or effect scope ends (CT-RT-005). */
export function useDocumentRealtime<T = Record<string, unknown>>(
  doctype: string,
  name: string,
  event: EventName,
  handler: Handler<T>,
): () => void {
  return untilScopeEnds(subscribeDocument(doctype, name, event, handler));
}

/** Close the socket and forget the rooms: tests, and a signed-out page. */
export function disconnectRealtime(): void {
  socket?.disconnect();
  socket = undefined;
  rooms.clear();
}
