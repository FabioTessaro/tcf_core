"""sdk.jobs: background work carries its request's trace id, user and audit context
(BE-ASYNC-001)."""

from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.audit import service
from tcf_core.sdk import jobs
from tcf_core.sdk.logging import set_trace_id, trace_id

SEEN: dict[str, object] = {}


def remember(value: str) -> str:
    """A job: notes what it sees."""
    SEEN.update(
        value=value,
        trace_id=trace_id(),
        event=service.record("t_job_ran", category="action"),
    )
    return value


class TestJobs(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_be_async_001_enqueue_passes_the_context(self) -> None:
        set_trace_id("t-trace-0001")
        with patch.object(frappe, "enqueue") as enqueue:
            jobs.enqueue("tcf_core.sdk.test_jobs.remember", job_id="tcf_core:t:1", value="x")
        kwargs = enqueue.call_args.kwargs
        self.assertEqual(enqueue.call_args.args, ("tcf_core.sdk.jobs.run",))
        self.assertEqual(kwargs["job_method"], "tcf_core.sdk.test_jobs.remember")
        self.assertEqual(kwargs["job_kwargs"], {"value": "x"})
        self.assertEqual(kwargs["job_context"]["trace_id"], "t-trace-0001")
        self.assertEqual(kwargs["job_context"]["user"], frappe.session.user)
        self.assertTrue(kwargs["enqueue_after_commit"])
        self.assertEqual((kwargs["job_id"], kwargs["deduplicate"]), ("tcf_core:t:1", True))

    def test_be_async_001_the_job_runs_with_the_context(self) -> None:
        set_trace_id("t-trace-other")
        context = {"trace_id": "t-trace-0002", "user": "Administrator", "impersonated_by": "x@y"}
        result = jobs.run("tcf_core.sdk.test_jobs.remember", context, {"value": "y"})
        self.assertEqual((result, SEEN["trace_id"]), ("y", "t-trace-0002"))
        event = frappe.db.get_value(
            "Audit Event", str(SEEN["event"]), ["trace_id", "impersonated_by"], as_dict=True
        )
        self.assertEqual((event.trace_id, event.impersonated_by), ("t-trace-0002", "x@y"))
        self.assertIsNone(getattr(frappe.local, "job_context", None))
