"""sdk.realtime: names, rooms and payloads of realtime events (CT-RT-001…004)."""

from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase
from pydantic import BaseModel

from tcf_core.sdk import realtime
from tcf_core.sdk.logging import set_trace_id


class Updated(BaseModel):
    request: str


class TestRealtime(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_ct_rt_002_names_are_app_feature_event(self) -> None:
        self.assertEqual(
            realtime.event_name("hr", "leave-requests", "updated"), "hr:leave-requests:updated"
        )
        with self.assertRaises(ValueError):
            realtime.event_name("hr", "Leave Requests", "updated")

    def test_ct_rt_003_an_event_goes_to_a_user_or_a_document(self) -> None:
        with patch.object(frappe, "publish_realtime") as publish:
            realtime.publish("hr", "leave-requests", "updated", Updated(request="L1"), user="u@x")
            realtime.publish(
                "hr",
                "leave-requests",
                "updated",
                Updated(request="L1"),
                doctype="Leave Request",
                docname="L1",
            )
            with self.assertRaises(ValueError):
                realtime.publish("hr", "leave-requests", "updated", Updated(request="L1"))
            with self.assertRaises(ValueError):
                realtime.publish(
                    "hr",
                    "leave-requests",
                    "updated",
                    Updated(request="L1"),
                    user="u@x",
                    doctype="Leave Request",
                    docname="L1",
                )
        rooms = [call.kwargs for call in publish.call_args_list]
        self.assertEqual(rooms[0]["user"], "u@x")
        self.assertEqual((rooms[1]["doctype"], rooms[1]["docname"]), ("Leave Request", "L1"))
        self.assertTrue(all(room["after_commit"] for room in rooms))

    def test_ct_rt_004_the_payload_is_a_model_with_the_trace_id(self) -> None:
        set_trace_id("t-trace-rt01")
        with patch.object(frappe, "publish_realtime") as publish:
            realtime.publish("hr", "leave-requests", "updated", Updated(request="L1"), user="u@x")
            with self.assertRaises(TypeError):
                realtime.publish("hr", "leave-requests", "updated", {"request": "L1"}, user="u@x")  # type: ignore[arg-type]
        name, message = publish.call_args.args
        self.assertEqual(name, "hr:leave-requests:updated")
        self.assertEqual(message, {"request": "L1", "trace_id": "t-trace-rt01"})
