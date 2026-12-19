import { http, HttpResponse } from "msw";

// The auth endpoints of core (BE-API-022): every call succeeds; tests that
// need a failure override one with authFailure.
const api = "/api/method/tcf_core.auth.api";

export const authHandlers = [
  http.post(`${api}.login`, () => HttpResponse.json({ message: null })),
  http.post(`${api}.logout`, () => HttpResponse.json({ message: null })),
  http.post(`${api}.request_password_reset`, () => HttpResponse.json({ message: null })),
  http.post(`${api}.check_reset_key`, () =>
    HttpResponse.json({ message: { email: "member@example.com" } }),
  ),
  http.post(`${api}.set_password`, () => HttpResponse.json({ message: null })),
];

/** METHOD of the auth API answers with the error envelope of CODE. */
export function authFailure(
  method: "login" | "logout" | "request_password_reset" | "check_reset_key" | "set_password",
  code: string,
  status: number,
  extra: { params?: Record<string, unknown>; fields?: unknown[] } = {},
) {
  return http.post(`${api}.${method}`, () =>
    HttpResponse.json(
      {
        error: {
          code,
          params: extra.params ?? {},
          message: "server text",
          fields: extra.fields ?? [],
          trace_id: "t-1",
        },
      },
      { status },
    ),
  );
}
