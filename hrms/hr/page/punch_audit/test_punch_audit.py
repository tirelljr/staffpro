# Copyright (c) 2026, Frappe Technologies Pvt. Ltd. and Contributors
# License: GNU General Public License v3. See license.txt

from datetime import datetime, timedelta
from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase
from frappe.utils import add_days, getdate

from hrms.hr.doctype.employee_checkin.employee_checkin import punch_clock_method
from hrms.hr.page.punch_audit.punch_audit import get_punch_audit, resolve_gps_addresses


class TestPunchAudit(IntegrationTestCase):
	def setUp(self):
		self.company = frappe.db.get_value("Company", "_Test Company", "name") or frappe.db.get_value(
			"Company", {}, "name"
		)
		self.dept_a = self._department("Punch Audit Dept A")
		self.dept_b = self._department("Punch Audit Dept B")

	def tearDown(self):
		frappe.set_user("Administrator")
		frappe.flags.in_import = False

	def test_filters_by_date_department_and_employee(self):
		day = getdate()
		noon = datetime.combine(day, datetime.min.time()).replace(hour=12)
		earlier = datetime.combine(add_days(day, -4), datetime.min.time()).replace(hour=12)
		emp_a = self._employee("punch.audit.a@example.com", self.dept_a, "Audit", "Alpha")
		emp_b = self._employee("punch.audit.b@example.com", self.dept_b, "Audit", "Beta")

		today_log = self._punch(emp_a, noon, log_type="IN")
		self._punch(emp_a, noon + timedelta(minutes=5), log_type="OUT")
		other = self._punch(emp_b, noon + timedelta(minutes=10), log_type="IN")
		old_log = self._punch(emp_a, earlier, log_type="IN")

		payload = get_punch_audit(from_date=str(day), to_date=str(day))
		names = {row["name"] for row in payload["rows"]}
		self.assertIn(today_log.name, names)
		self.assertIn(other.name, names)
		self.assertNotIn(old_log.name, names)

		by_name = {row["name"]: row for row in payload["rows"]}
		self.assertEqual(by_name[today_log.name]["log_type"], "IN")
		self.assertEqual(by_name[today_log.name]["device_id"], "device1")
		self.assertTrue(by_name[today_log.name]["time_label"])

		dept_rows = get_punch_audit(from_date=str(day), to_date=str(day), department=self.dept_a)["rows"]
		dept_names = {row["name"] for row in dept_rows}
		self.assertIn(today_log.name, dept_names)
		self.assertNotIn(other.name, dept_names)
		self.assertNotIn(emp_b, {row["employee"] for row in dept_rows})

		one = get_punch_audit(from_date=str(day), to_date=str(day), employee=emp_a)["rows"]
		self.assertIn(today_log.name, {row["name"] for row in one})
		self.assertNotIn(old_log.name, {row["name"] for row in one})
		self.assertTrue(all(row["employee"] == emp_a for row in one))

	def test_clock_method_marks_source(self):
		emp = self._employee("punch.audit.method@example.com", self.dept_a, "Audit", "Method")
		base = datetime.combine(getdate(), datetime.min.time()).replace(hour=9)
		desk = self._punch(emp, base)
		self.assertEqual(desk.clock_method, "Desk")
		self.assertEqual(punch_clock_method(desk), "Desk")

		frappe.flags.in_import = True
		try:
			imported = self._punch(emp, base + timedelta(minutes=1))
		finally:
			frappe.flags.in_import = False
		self.assertEqual(imported.clock_method, "Import")

		kiosk = self._punch(emp, base + timedelta(minutes=2), staff_pro_live_clock=True)
		self.assertEqual(kiosk.clock_method, "Kiosk")

		auto = self._punch(emp, base + timedelta(minutes=3), staff_pro_auto_clock=True)
		self.assertEqual(auto.clock_method, "Auto")
		self.assertFalse(auto.client_ip)

	def test_resolve_gps_address(self):
		emp = self._employee("punch.audit.gps@example.com", self.dept_a, "Audit", "Gps")
		when = datetime.combine(getdate(), datetime.min.time()).replace(hour=11)
		log = self._punch(emp, when, latitude=17.158, longitude=-89.069)

		class _Response:
			def raise_for_status(self):
				return None

			def json(self):
				return {"display_name": "San Ignacio, Belize"}

		with patch("hrms.hr.page.punch_audit.punch_audit.requests.get", return_value=_Response()) as lookup:
			result = resolve_gps_addresses([log.name])
			again = resolve_gps_addresses([log.name])

		self.assertEqual(result["resolved"], 1)
		self.assertEqual(result["rows"][0]["gps_address"], "San Ignacio, Belize")
		self.assertEqual(frappe.db.get_value("Employee Checkin", log.name, "gps_address"), "San Ignacio, Belize")
		self.assertEqual(lookup.call_count, 1)
		self.assertEqual(again["resolved"], 0)

	def test_agents_cannot_open_punch_audit(self):
		emp = self._employee("punch.audit.agent@example.com", self.dept_a, "Audit", "Agent")
		user = frappe.db.get_value("Employee", emp, "user_id")
		if not user:
			user = self._agent_user("punch.audit.agent@example.com", emp)
		frappe.set_user(user)
		with self.assertRaises(frappe.PermissionError):
			get_punch_audit()

	def _department(self, name):
		existing = frappe.db.get_value("Department", {"department_name": name, "company": self.company}, "name")
		if existing:
			return existing
		return frappe.get_doc(
			{"doctype": "Department", "department_name": name, "company": self.company, "is_group": 0}
		).insert(ignore_permissions=True).name

	def _employee(self, email, department, first_name, last_name):
		existing = frappe.db.get_value("Employee", {"company_email": email}, "name")
		if existing:
			if department:
				frappe.db.set_value("Employee", existing, "department", department, update_modified=False)
			return existing
		doc = frappe.get_doc(
			{
				"doctype": "Employee",
				"first_name": first_name,
				"last_name": last_name,
				"company": self.company,
				"department": department,
				"gender": "Male",
				"date_of_birth": "1992-01-01",
				"date_of_joining": "2023-01-01",
				"status": "Active",
				"company_email": email,
				"employee_number": f"PA-{frappe.generate_hash(length=8)}",
			}
		)
		doc.flags.ignore_permissions = True
		doc.insert(ignore_permissions=True)
		return doc.name

	def _agent_user(self, email, employee):
		if frappe.db.exists("User", email):
			user = email
		else:
			user_doc = frappe.get_doc(
				{
					"doctype": "User",
					"email": email,
					"first_name": "Audit",
					"send_welcome_email": 0,
					"user_type": "Website User",
				}
			)
			user_doc.flags.ignore_permissions = True
			user_doc.insert(ignore_permissions=True)
			user = user_doc.name
		user_doc = frappe.get_doc("User", user)
		if not any(row.role == "Employee" for row in user_doc.roles):
			user_doc.add_roles("Employee")
		frappe.db.set_value("Employee", employee, "user_id", user, update_modified=False)
		return user

	def _punch(self, employee, when, log_type="IN", latitude=None, longitude=None, **flags):
		log = frappe.get_doc(
			{
				"doctype": "Employee Checkin",
				"employee": employee,
				"time": when,
				"device_id": "device1",
				"log_type": log_type,
				"latitude": latitude,
				"longitude": longitude,
			}
		)
		log.flags.ignore_geolocation = True
		log.flags.ignore_ip_restriction = True
		for key, value in flags.items():
			setattr(log.flags, key, value)
		log.insert(ignore_permissions=True)
		return log
