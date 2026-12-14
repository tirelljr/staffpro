# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

import base64
from unittest.mock import patch

import frappe
from frappe.utils.user import add_role

from erpnext.setup.doctype.employee.test_employee import make_employee

from hrms.hr.agent_filesystem import (
	delete_file,
	get_my_filesystem,
	list_agents,
	list_files,
	upload_file,
)
from hrms.payroll.paystub import download_paystub, get_my_paystubs, paystub_note
from hrms.hr.doctype.document_category.document_category import seed_document_categories
from hrms.tests.utils import HRMSTestSuite

PDF_BYTES = b"%PDF-1.1\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF"


class TestAgentDocument(HRMSTestSuite):
	def setUp(self):
		frappe.set_user("Administrator")
		self.company = "_Test Company"
		seed_document_categories()

	def tearDown(self):
		frappe.set_user("Administrator")
		for name in frappe.get_all(
			"Agent Document",
			filters={"file_name": ["like", "filesystem-test%"]},
			pluck="name",
		):
			frappe.delete_doc("Agent Document", name, ignore_permissions=True, force=True)

	def test_seed_includes_default_categories(self):
		names = set(frappe.get_all("Document Category", pluck="name"))
		self.assertIn("Social Security", names)
		self.assertIn("Paystubs", names)
		self.assertIn("Job Letter", names)
		self.assertIn("Identification", names)
		self.assertIn("Bank Salary Declaration", names)
		self.assertIn("Writeups", names)

	def test_agent_uploads_are_private_and_scoped(self):
		owner = self._make_agent("filesystem.owner@example.com")
		other = self._make_agent("filesystem.other@example.com")

		frappe.set_user(owner.user_id)
		uploaded = upload_file(
			employee=owner.name,
			category="Identification",
			filename="filesystem-test-id.pdf",
			content=base64.b64encode(PDF_BYTES).decode(),
		)
		self.assertTrue(uploaded["file_url"])
		self.assertTrue(uploaded["can_delete"])

		file_doc = frappe.db.get_value(
			"File",
			{"attached_to_doctype": "Agent Document", "attached_to_name": uploaded["name"]},
			["is_private", "folder"],
			as_dict=True,
		)
		self.assertTrue(file_doc.is_private)
		self.assertIn("Identification", file_doc.folder)
		self.assertIn(owner.name, file_doc.folder)

		own_files = list_files(owner.name, "Identification")
		self.assertTrue(any(row["name"] == uploaded["name"] for row in own_files))
		mine = get_my_filesystem()
		self.assertEqual(mine["employee"], owner.name)
		identification = next(row for row in mine["categories"] if row["name"] == "Identification")
		self.assertTrue(any(row["name"] == uploaded["name"] for row in identification["files"]))

		self.assertRaises(frappe.PermissionError, list_files, other.name, "Identification")
		self.assertRaises(frappe.PermissionError, list_agents)
		self.assertRaises(
			frappe.PermissionError,
			upload_file,
			employee=other.name,
			category="Identification",
			filename="filesystem-test-other.pdf",
			content=base64.b64encode(PDF_BYTES).decode(),
		)

		frappe.set_user("Administrator")
		hr_upload = upload_file(
			employee=owner.name,
			category="Writeups",
			filename="filesystem-test-writeup.pdf",
			content=base64.b64encode(PDF_BYTES).decode(),
		)
		agents = list_agents(search=owner.employee_name)
		match = next(row for row in agents if row.name == owner.name)
		self.assertGreaterEqual(match.file_count, 2)

		frappe.set_user(owner.user_id)
		self.assertRaises(frappe.PermissionError, delete_file, hr_upload["name"])
		delete_file(uploaded["name"])
		self.assertFalse(frappe.db.exists("Agent Document", uploaded["name"]))
		self.assertTrue(frappe.db.exists("Agent Document", hr_upload["name"]))

	def test_agent_can_download_past_paystub_pdf(self):
		owner = self._make_agent("filesystem.paystub@example.com")
		other = self._make_agent("filesystem.paystub.other@example.com")
		slip = self._insert_slip(owner)
		try:
			frappe.set_user(owner.user_id)
			listed = get_my_paystubs()
			self.assertTrue(any(row["name"] == slip.name for row in listed["rows"]))
			mine = get_my_filesystem()
			paystubs = next(row for row in mine["categories"] if row["name"] == "Paystubs")
			self.assertTrue(any(row.get("salary_slip") == slip.name for row in paystubs["files"]))
			self.assertRaises(
				frappe.ValidationError,
				upload_file,
				employee=owner.name,
				category="Paystubs",
				filename="filesystem-test-fake-paystub.pdf",
				content=base64.b64encode(PDF_BYTES).decode(),
			)

			with patch("hrms.payroll.paystub.paystub_pdf", return_value=PDF_BYTES):
				download_paystub(slip.name)
			self.assertEqual(frappe.response.get("type"), "pdf")
			self.assertTrue(frappe.response.get("filecontent"))

			stored = frappe.db.get_value(
				"Agent Document",
				{"employee": owner.name, "notes": paystub_note(slip.name)},
				"name",
			)
			self.assertTrue(stored)
			self.assertRaises(frappe.PermissionError, delete_file, stored)

			frappe.set_user(other.user_id)
			other_list = get_my_paystubs()
			self.assertFalse(any(row["name"] == slip.name for row in other_list["rows"]))
			self.assertRaises(frappe.PermissionError, download_paystub, slip.name)
		finally:
			frappe.set_user("Administrator")
			for name in frappe.get_all(
				"Agent Document",
				filters={"employee": owner.name, "category": "Paystubs"},
				pluck="name",
			):
				frappe.delete_doc("Agent Document", name, ignore_permissions=True, force=True)
			if frappe.db.exists("Salary Slip", slip.name):
				frappe.delete_doc("Salary Slip", slip.name, ignore_permissions=True, force=True)

	def _insert_slip(self, employee):
		structure = frappe.db.get_value("Salary Structure", {}, "name") or "_Test Salary Structure"
		currency = frappe.db.get_value("Company", self.company, "default_currency") or "USD"
		slip = frappe.new_doc("Salary Slip")
		slip.employee = employee.name
		slip.employee_name = employee.employee_name
		slip.company = self.company
		slip.posting_date = "2026-09-14"
		slip.start_date = "2026-09-01"
		slip.end_date = "2026-09-14"
		slip.salary_structure = structure
		slip.payroll_frequency = "Fortnightly"
		slip.total_working_days = 10
		slip.payment_days = 10
		slip.currency = currency
		slip.exchange_rate = 1
		slip.gross_pay = 800
		slip.net_pay = 750
		slip.year_to_date = 750
		slip.docstatus = 1
		slip.db_insert()
		frappe.db.set_value("Salary Slip", slip.name, "docstatus", 1, update_modified=False)
		return slip

	def _make_agent(self, email):
		employee_name = make_employee(email, company=self.company)
		employee = frappe.get_doc("Employee", employee_name)
		add_role(employee.user_id, "Employee")
		return employee
