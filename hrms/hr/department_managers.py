# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

"""Department managers are employees with Is Manager checked.

They manage their own department, plus any other departments listed on the
employee. That list is what the departments screen shows.
"""

from __future__ import annotations

import frappe
from frappe import _
from frappe.utils import cint


def managed_department_names(doc) -> set[str]:
	"""Departments this employee manages. Empty when they are not a manager."""
	if not doc or not cint(getattr(doc, "is_manager", 0)):
		return set()
	names = set()
	if doc.get("department"):
		names.add(doc.department)
	for row in doc.get("managed_departments") or []:
		if row.get("department"):
			names.add(row.department)
	return names


def prepare_manager_departments(doc) -> None:
	"""Drop extra departments when Is Manager is off, and skip the home department."""
	if not doc.meta.has_field("is_manager"):
		return
	if not cint(doc.is_manager):
		doc.set("managed_departments", [])
		return

	seen: set[str] = set()
	kept: list[str] = []
	for row in doc.get("managed_departments") or []:
		department = (row.department or "").strip()
		if not department or department == doc.department or department in seen:
			continue
		company = frappe.db.get_value("Department", department, "company")
		if doc.company and company and company != doc.company:
			frappe.throw(
				_("{0} is not a department of {1}.").format(
					frappe.bold(department), frappe.bold(doc.company)
				)
			)
		seen.add(department)
		kept.append(department)

	doc.set("managed_departments", [])
	for department in kept:
		doc.append("managed_departments", {"department": department})


def sync_manager_assignments(doc, method=None) -> None:
	"""Keep each department's leave approvers in step with Is Manager."""
	if not doc.meta.has_field("is_manager"):
		return
	before = doc.get_doc_before_save()
	old_user = before.get("user_id") if before else None
	new_user = doc.get("user_id")
	old_departments = managed_department_names(before)
	new_departments = managed_department_names(doc)

	if old_user and old_user != new_user:
		for department in old_departments:
			_set_leave_approver(department, old_user, present=False)
		old_departments = set()

	if not new_user:
		return
	for department in old_departments - new_departments:
		_set_leave_approver(department, new_user, present=False)
	for department in new_departments - old_departments:
		_set_leave_approver(department, new_user, present=True)


def clear_manager_assignments(doc, method=None) -> None:
	user = doc.get("user_id")
	if not user:
		return
	for department in managed_department_names(doc):
		_set_leave_approver(department, user, present=False)


def managers_of(department: str) -> list[dict]:
	"""Active employees who manage this department."""
	if not department or not frappe.get_meta("Employee").has_field("is_manager"):
		return _leave_approver_people(department)

	names = set(
		frappe.get_all(
			"Employee",
			filters={"department": department, "is_manager": 1, "status": "Active"},
			pluck="name",
		)
	)
	if frappe.db.table_exists("Managed Department"):
		extra = frappe.get_all(
			"Managed Department",
			filters={"department": department, "parenttype": "Employee"},
			pluck="parent",
		)
		if extra:
			names.update(
				frappe.get_all(
					"Employee",
					filters={"name": ("in", extra), "is_manager": 1, "status": "Active"},
					pluck="name",
				)
			)

	people = []
	for name in sorted(names):
		employee_name, user_id = frappe.db.get_value("Employee", name, ["employee_name", "user_id"])
		people.append(
			{
				"employee": name,
				"user": user_id or "",
				"full_name": employee_name or name,
			}
		)
	return people


def set_manages(employee: str, department: str, manages: bool) -> None:
	"""Mark or clear this employee as a manager of one department."""
	doc = frappe.get_doc("Employee", employee)
	if not doc.meta.has_field("is_manager"):
		return
	if manages:
		doc.is_manager = 1
		already = {row.department for row in doc.get("managed_departments") or []}
		if department and department != doc.department and department not in already:
			doc.append("managed_departments", {"department": department})
	else:
		if department == doc.department:
			doc.is_manager = 0
		doc.set(
			"managed_departments",
			[row for row in doc.get("managed_departments") or [] if row.department != department],
		)
	doc.save()


def backfill_managers_from_leave_approvers() -> None:
	"""Turn existing department leave approvers into Is Manager on their employee."""
	if not frappe.db.table_exists("Department Approver"):
		return
	if not frappe.get_meta("Employee").has_field("is_manager"):
		return
	rows = frappe.get_all(
		"Department Approver",
		filters={"parenttype": "Department", "parentfield": "leave_approvers"},
		fields=["parent", "approver"],
	)
	for row in rows:
		if not row.parent or not row.approver:
			continue
		employee = frappe.db.get_value(
			"Employee", {"user_id": row.approver, "status": "Active"}, "name"
		)
		if employee:
			set_manages(employee, row.parent, True)


def _leave_approver_people(department: str) -> list[dict]:
	if not department or not frappe.get_meta("Department").has_field("leave_approvers"):
		return []
	rows = frappe.get_all(
		"Department Approver",
		filters={"parent": department, "parentfield": "leave_approvers"},
		fields=["approver"],
		order_by="idx asc",
	)
	people = []
	for row in rows:
		user = row.approver
		if not user:
			continue
		employee = frappe.db.get_value("Employee", {"user_id": user, "status": "Active"}, "name")
		full_name = frappe.db.get_value("User", user, "full_name") or user
		people.append({"employee": employee or "", "user": user, "full_name": full_name})
	return people


def _set_leave_approver(department: str, user: str, present: bool) -> None:
	if not department or not user or not frappe.db.exists("Department", department):
		return
	if not frappe.get_meta("Department").has_field("leave_approvers"):
		return
	already = frappe.db.exists(
		"Department Approver",
		{"parent": department, "parentfield": "leave_approvers", "approver": user},
	)
	if present == bool(already):
		return
	if present and not _ensure_leave_approver(user):
		return
	doc = frappe.get_doc("Department", department)
	if present:
		doc.append("leave_approvers", {"approver": user})
	else:
		doc.set("leave_approvers", [row for row in doc.leave_approvers if row.approver != user])
	doc.flags.ignore_permissions = True
	doc.save()


def _ensure_leave_approver(user: str) -> bool:
	if not user or user in ("Administrator", "Guest"):
		return False
	if not frappe.db.get_value("User", user, "enabled"):
		return False
	user_doc = frappe.get_doc("User", user)
	if "Leave Approver" not in {row.role for row in user_doc.roles}:
		user_doc.flags.ignore_permissions = True
		user_doc.add_roles("Leave Approver")
	return True
