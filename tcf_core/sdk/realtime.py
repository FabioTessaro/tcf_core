"""Realtime events for every app (guide 202 `sdk.realtime`, contract 34).

    from tcf_core.sdk import realtime

    class LeaveRequestUpdated(BaseModel):
        request: str

    realtime.publish("hr", "leave-requests", "updated", LeaveRequestUpdated(request=doc.name),
                     doctype=doc.doctype, docname=doc.name)

The event is `<app>:<feature>:<event>` (CT-RT-002), sent to one user or to the room of one
document, never to everyone (CT-RT-003). The payload is a pydantic model; the sdk adds the
trace id of the request or job that published it (CT-RT-004). Send identifiers and let the
client fetch the rest through the API, which checks permissions: a payload MUST NOT carry what
its recipients could not read. Events are sent once the transaction commits, so a rolled-back
change announces nothing. The portal subscribes through `shared/frappe/realtime.ts`
(CT-RT-005).
"""

from __future__ import annotations

import re
from typing import Any

import frappe
from pydantic import BaseModel

from tcf_core.sdk.logging import trace_id

__all__ = ["event_name", "publish"]

_SEGMENT = re.compile(r"^[a-z][a-z0-9_-]*$")


def event_name(app: str, feature: str, event: str) -> str:
    """`<app>:<feature>:<event>` (CT-RT-002); each segment lowercase, digits, `_` or `-`."""
    for segment in (app, feature, event):
        if not _SEGMENT.match(segment):
            raise ValueError(f"{segment!r} is not an event name segment (CT-RT-002)")
    return f"{app}:{feature}:{event}"


def publish(
    app: str,
    feature: str,
    event: str,
    payload: BaseModel,
    *,
    user: str | None = None,
    doctype: str | None = None,
    docname: str | None = None,
    after_commit: bool = True,
) -> None:
    """Send EVENT of APP's FEATURE with PAYLOAD to USER, or to the room of the document
    DOCTYPE DOCNAME (CT-RT-001…004)."""
    name = event_name(app, feature, event)
    if not isinstance(payload, BaseModel):
        raise TypeError("a realtime payload is a pydantic model (CT-RT-004)")
    room: dict[str, Any]
    if user and not (doctype or docname):
        room = {"user": user}
    elif doctype and docname and not user:
        room = {"doctype": doctype, "docname": docname}
    else:
        raise ValueError("an event goes to one user or to one document's room (CT-RT-003)")
    message = {**payload.model_dump(mode="json"), "trace_id": trace_id()}
    frappe.publish_realtime(name, message, after_commit=after_commit, **room)
