"""The audit archive: events copied append-only to the audit-archive class (SEC-AUD-005)."""

import json
from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.audit import jobs, service
from tcf_core.audit.constants import MAIN_STREAM
from tcf_core.files import service as files
from tcf_core.files import store
from tcf_core.files.tests.utils import requires_store
from tcf_core.sdk.testing import captured_log


class TestArchive(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def setUp(self) -> None:
        frappe.set_user("Administrator")
        # The job commits each batch; inside a test that would keep the test's data.
        patcher = patch.object(frappe.db, "commit")
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_sec_aud_005_events_are_copied_once_in_order(self) -> None:
        requires_store(self)
        jobs.archive_events()  # what earlier tests left
        name = service.record("t_archived", category="action")
        seq = frappe.db.get_value("Audit Event", name, "seq")
        copied = jobs.archive_events()
        self.assertEqual(copied[MAIN_STREAM], 1)
        self.assertEqual(frappe.db.get_value("Audit Stream", MAIN_STREAM, "archived_seq"), seq)
        key = f"{frappe.local.site}/{MAIN_STREAM}/{seq:012d}-{seq:012d}.jsonl"
        line = json.loads(store.read(store.bucket("audit-archive"), key))
        self.assertEqual((line["name"], line["seq"]), (name, seq))
        self.assertEqual(jobs.archive_events()[MAIN_STREAM], 0)

    def test_sec_aud_005_an_archived_object_is_never_replaced(self) -> None:
        requires_store(self)
        key = f"{frappe.local.site}/t-archive/{frappe.generate_hash(length=10)}.jsonl"
        self.assertTrue(files.archive(key, b"one\n"))
        self.assertTrue(files.archive(key, b"one\n"))  # a retried run
        with self.assertRaises(RuntimeError):
            files.archive(key, b"two\n")

    def test_without_an_object_store_nothing_is_archived(self) -> None:
        service.record("t_not_archived", category="action")
        before = frappe.db.get_value("Audit Stream", MAIN_STREAM, "archived_seq")
        with (
            patch.object(store, "configured", return_value=False),
            captured_log("tcf_core.audit") as lines,
        ):
            jobs.archive_events()
        self.assertEqual(frappe.db.get_value("Audit Stream", MAIN_STREAM, "archived_seq"), before)
        self.assertIn("audit_archive_unavailable", [line["event"] for line in lines])
