# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

"""Short desk actions: add an agent, a department, a job opening, assign people, approve requests, run payroll."""

from __future__ import annotations

import frappe
from frappe import _
from frappe.utils import cint, flt, getdate, today


def _company() -> str:
	company = frappe.defaults.get_user_default("Company") or frappe.db.get_single_value(
		"Global Defaults", "default_company"
	)
	if not company:
		company = frappe.db.get_value("Company", {}, "name")
	if not company:
		frappe.throw(_("Set up a company before adding records."))
	return company


def _split_name(full_name: str) -> tuple[str, str]:
	parts = [part for part in (full_name or "").strip().split() if part]
	if not parts:
		frappe.throw(_("Enter a full name."))
	return parts[0], " ".join(parts[1:])


def _root_department(company: str) -> str | None:
	root = frappe.db.get_value(
		"Department",
		{"company": company, "is_group": 1, "parent_department": ("in", ("", None))},
		"name",
	)
	if root:
		return root
	return frappe.db.get_value("Department", {"company": company, "is_group": 1}, "name")


@frappe.whitelist()
def create_agent(
	full_name: str,
	username: str,
	password: str,
	employee_number: str | None = None,
) -> dict:
	"""Create an agent and a portal login. Gender and date of birth can be filled in later."""
	frappe.has_permission("Employee", "create", throw=True)
	from hrms.overrides.employee_master import (
		_checked_password,
		_store_login_password,
		clean_username,
		sync_employee_username,
	)

	first_name, last_name = _split_name(full_name)
	login = clean_username(username)
	checked = _checked_password(password)
	company = _company()
	number = (employee_number or "").strip()
	naming = frappe.db.get_single_value("HR Settings", "emp_created_by")
	if naming == "Employee Number" and not number:
		number = frappe.model.naming.make_autoname("EMP-.#####")

	employee = frappe.new_doc("Employee")
	employee.flags.ignore_mandatory = True
	employee.update(
		{
			"first_name": first_name,
			"last_name": last_name,
			"employee_name": " ".join(part for part in (first_name, last_name) if part),
			"company": company,
			"status": "Active",
			"date_of_joining": today(),
			"employee_number": number or None,
		}
	)
	employee.insert()
	employee.user_id = login
	sync_employee_username(employee)
	employee.db_set("user_id", employee.user_id)
	if employee.user_id:
		from hrms.overrides.employee_master import grant_portal_roles

		grant_portal_roles(employee.user_id)
		_store_login_password(employee.user_id, checked)
	return {"name": employee.name, "employee_name": employee.employee_name}


@frappe.whitelist()
def create_department(department_name: str, department_code: str | None = None) -> dict:
	"""Add a department with a name and an optional code."""
	frappe.has_permission("Department", "create", throw=True)
	name = (department_name or "").strip()
	if not name:
		frappe.throw(_("Enter a department name."))
	company = _company()
	doc = frappe.new_doc("Department")
	doc.department_name = name
	doc.company = company
	doc.is_group = 0
	parent = _root_department(company)
	if parent:
		doc.parent_department = parent
	if frappe.get_meta("Department").has_field("department_code"):
		doc.department_code = (department_code or "").strip()
	doc.insert()
	return {"name": doc.name, "department_name": doc.department_name}


@frappe.whitelist()
def create_job_opening(job_title: str, department: str | None = None) -> dict:
	"""Open a job with a title and a department. The rest of the form can be filled later."""
	frappe.has_permission("Job Opening", "create", throw=True)
	title = (job_title or "").strip()
	if not title:
		frappe.throw(_("Enter a job title."))
	company = _company()
	if title and not frappe.db.exists("Designation", title):
		frappe.get_doc({"doctype": "Designation", "designation_name": title}).insert(ignore_permissions=True)
	opening = frappe.new_doc("Job Opening")
	opening.flags.ignore_mandatory = True
	opening.job_title = title
	opening.designation = title
	opening.company = company
	opening.status = "Open"
	if department:
		opening.department = department
	if opening.meta.has_field("planned_vacancies") and not opening.planned_vacancies:
		opening.planned_vacancies = 1
	opening.insert()
	return {"name": opening.name}


def _department_rows() -> list[dict]:
	company = _company()
	fields = ["name", "department_name"]
	meta = frappe.get_meta("Department")
	if meta.has_field("department_code"):
		fields.append("department_code")
	if meta.has_field("disabled"):
		fields.append("disabled")
	rows = frappe.get_all(
		"Department",
		filters={"company": company, "is_group": 0},
		fields=fields,
		order_by="department_name asc",
	)
	return rows


def _manager_names(department: str) -> list[dict]:
	from hrms.hr.department_managers import managers_of

	return managers_of(department)


def _agent_label(employee: str) -> str:
	return frappe.db.get_value("Employee", employee, "employee_name") or employee


@frappe.whitelist()
def department_board() -> dict:
	"""Departments with agent and manager chips for the assignment screen."""
	frappe.has_permission("Department", "read", throw=True)
	departments = []
	for row in _department_rows():
		if cint(row.get("disabled")):
			continue
		agents = frappe.get_all(
			"Employee",
			filters={"department": row.name, "status": "Active"},
			fields=["name", "employee_name"],
			order_by="employee_name asc",
		)
		departments.append(
			{
				"name": row.name,
				"department_name": row.department_name,
				"department_code": row.get("department_code") or "",
				"employees": agents,
				"managers": _manager_names(row.name),
			}
		)
	managers: dict[str, dict] = {}
	for department in departments:
		for manager in department["managers"]:
			key = manager.get("employee") or manager.get("user")
			bucket = managers.setdefault(
				key,
				{
					"employee": manager.get("employee") or "",
					"user": manager.get("user") or "",
					"full_name": manager["full_name"],
					"departments": [],
				},
			)
			bucket["departments"].append(
				{"name": department["name"], "department_name": department["department_name"]}
			)
	unassigned = [
		row
		for row in frappe.get_all(
			"Employee",
			filters={"company": _company(), "status": "Active"},
			fields=["name", "employee_name", "department"],
			order_by="employee_name asc",
			limit=2000,
		)
		if not row.department
	]
	return {
		"departments": departments,
		"managers": list(managers.values()),
		"unassigned": unassigned,
	}


@frappe.whitelist()
def department_assign_options(department: str, kind: str) -> dict:
	"""Available and selected people for one department assignment."""
	frappe.has_permission("Department", "read", department, throw=True)
	kind = (kind or "employees").strip()
	if kind == "managers":
		selected = _manager_names(department)
		selected_employees = {row["employee"] for row in selected if row.get("employee")}
		others = frappe.get_all(
			"Employee",
			filters={"company": _company(), "status": "Active"},
			fields=["name", "employee_name"],
			order_by="employee_name asc",
			limit=500,
		)
		available = [
			{"name": row.name, "employee_name": row.employee_name or row.name}
			for row in others
			if row.name not in selected_employees
		]
		return {
			"kind": "managers",
			"available": available,
			"selected": [
				{"name": row["employee"], "employee_name": row["full_name"]}
				for row in selected
				if row.get("employee")
			],
		}

	selected = frappe.get_all(
		"Employee",
		filters={"department": department, "status": "Active"},
		fields=["name", "employee_name"],
		order_by="employee_name asc",
	)
	selected_names = {row.name for row in selected}
	others = frappe.get_all(
		"Employee",
		filters={"company": _company(), "status": "Active", "name": ("not in", list(selected_names) or [""])},
		fields=["name", "employee_name", "department"],
		order_by="employee_name asc",
		limit=500,
	)
	return {"kind": "employees", "available": others, "selected": selected}


@frappe.whitelist()
def assign_department_employees(department: str, employees: str | list | None = None) -> dict:
	"""Move the chosen agents into this department and clear it from everyone else who was in it."""
	frappe.has_permission("Department", "write", department, throw=True)
	frappe.has_permission("Employee", "write", throw=True)
	chosen = _as_list(employees)
	current = set(
		frappe.get_all("Employee", filters={"department": department, "status": "Active"}, pluck="name")
	)
	for name in chosen:
		if name in current:
			continue
		_set_employee_department(name, department)
	for name in current - set(chosen):
		_set_employee_department(name, "")
	return {"ok": True, "count": len(chosen)}


@frappe.whitelist()
def assign_department_managers(department: str, employees: str | list | None = None) -> dict:
	"""Replace this department's managers with the chosen employees."""
	frappe.has_permission("Department", "write", department, throw=True)
	frappe.has_permission("Employee", "write", throw=True)
	from hrms.hr.department_managers import set_manages

	chosen = set(_as_list(employees))
	current = {row["employee"] for row in _manager_names(department) if row.get("employee")}
	for name in chosen - current:
		set_manages(name, department, True)
	for name in current - chosen:
		set_manages(name, department, False)
	return {"ok": True, "count": len(chosen)}


def _set_employee_department(employee: str, department: str) -> None:
	"""Move an agent. Managers save through the form so their departments stay in sync."""
	if frappe.db.get_value("Employee", employee, "is_manager"):
		doc = frappe.get_doc("Employee", employee)
		doc.department = department
		doc.save()
		return
	frappe.db.set_value("Employee", employee, "department", department)


def _as_list(value) -> list[str]:
	if isinstance(value, str):
		value = frappe.parse_json(value)
	return [item for item in (value or []) if item]


@frappe.whitelist()
def overtime_rules() -> dict:
	"""Named overtime rules and the agents on each one."""
	if not frappe.db.exists("DocType", "Overtime Rule"):
		return {"rules": [], "unassigned": []}
	frappe.has_permission("Overtime Rule", "read", throw=True)
	rules = frappe.get_all(
		"Overtime Rule",
		filters={"disabled": 0} if frappe.get_meta("Overtime Rule").has_field("disabled") else {},
		fields=["name", "rule_name", "threshold_hours", "rate"],
		order_by="rule_name asc",
	)
	assigned: set[str] = set()
	for rule in rules:
		people = []
		if frappe.get_meta("Employee").has_field("overtime_rule"):
			people = frappe.get_all(
				"Employee",
				filters={"overtime_rule": rule.name, "status": "Active"},
				fields=["name", "employee_name"],
				order_by="employee_name asc",
			)
		rule["employees"] = people
		assigned.update(row.name for row in people)
	unassigned = []
	if frappe.get_meta("Employee").has_field("overtime_rule"):
		unassigned = [
			row
			for row in frappe.get_all(
				"Employee",
				filters={"company": _company(), "status": "Active"},
				fields=["name", "employee_name", "overtime_rule"],
				order_by="employee_name asc",
				limit=2000,
			)
			if not row.overtime_rule and row.name not in assigned
		]
	return {"rules": rules, "unassigned": unassigned}


@frappe.whitelist()
def create_overtime_rule(rule_name: str, threshold_hours: float | str = 90, rate: float | str = 1.5) -> dict:
	frappe.has_permission("Overtime Rule", "create", throw=True)
	name = (rule_name or "").strip()
	if not name:
		frappe.throw(_("Enter a rule name."))
	hours = flt(threshold_hours)
	if hours <= 0:
		frappe.throw(_("Enter how many hours before overtime starts."))
	multiplier = flt(rate) or 1.5
	doc = frappe.get_doc(
		{
			"doctype": "Overtime Rule",
			"rule_name": name,
			"threshold_hours": hours,
			"rate": multiplier,
		}
	)
	doc.insert()
	return {"name": doc.name}


@frappe.whitelist()
def overtime_assign_options(rule: str | None = None) -> dict:
	frappe.has_permission("Employee", "read", throw=True)
	rule = (rule or "").strip()
	if rule and rule != "none":
		frappe.has_permission("Overtime Rule", "read", rule, throw=True)
		selected = frappe.get_all(
			"Employee",
			filters={"overtime_rule": rule, "status": "Active"},
			fields=["name", "employee_name"],
			order_by="employee_name asc",
		)
	else:
		selected = [
			row
			for row in frappe.get_all(
				"Employee",
				filters={"company": _company(), "status": "Active"},
				fields=["name", "employee_name", "overtime_rule"],
				order_by="employee_name asc",
				limit=2000,
			)
			if not row.overtime_rule
		]
	selected_names = {row.name for row in selected}
	others = frappe.get_all(
		"Employee",
		filters={"company": _company(), "status": "Active"},
		fields=["name", "employee_name"],
		order_by="employee_name asc",
		limit=500,
	)
	available = [row for row in others if row.name not in selected_names]
	return {"available": available, "selected": selected}


@frappe.whitelist()
def assign_overtime_rule(rule: str | None, employees: str | list | None = None) -> dict:
	"""Put the chosen agents on this rule. Pass rule 'none' to clear it."""
	frappe.has_permission("Employee", "write", throw=True)
	chosen = _as_list(employees)
	meta = frappe.get_meta("Employee")
	if not meta.has_field("overtime_rule"):
		frappe.throw(_("Overtime rules are not set up yet. Reload after migrate."))
	rule_name = (rule or "").strip()
	clearing = not rule_name or rule_name == "none"
	if not clearing:
		frappe.has_permission("Overtime Rule", "read", rule_name, throw=True)
		rule_doc = frappe.get_doc("Overtime Rule", rule_name)
		hours = flt(rule_doc.threshold_hours)
		rate = flt(rule_doc.rate) or 1.5
	else:
		hours = 0
		rate = 0

	current = set()
	if not clearing:
		current = set(
			frappe.get_all("Employee", filters={"overtime_rule": rule_name, "status": "Active"}, pluck="name")
		)
	for name in chosen:
		values = {"overtime_rule": None if clearing else rule_name}
		if meta.has_field("overtime_threshold_hours"):
			values["overtime_threshold_hours"] = hours if not clearing else 0
		if meta.has_field("overtime_pay_multiplier"):
			values["overtime_pay_multiplier"] = rate if not clearing else 0
		frappe.db.set_value("Employee", name, values)
	if not clearing:
		for name in current - set(chosen):
			values = {"overtime_rule": None}
			if meta.has_field("overtime_threshold_hours"):
				values["overtime_threshold_hours"] = 0
			if meta.has_field("overtime_pay_multiplier"):
				values["overtime_pay_multiplier"] = 0
			frappe.db.set_value("Employee", name, values)
	return {"ok": True, "count": len(chosen)}


@frappe.whitelist()
def pending_approvals() -> dict:
	"""Open time off, schedule corrections, and shift swaps waiting for a decision."""
	rows = []
	if frappe.has_permission("Leave Application", "read"):
		leaves = frappe.get_all(
			"Leave Application",
			filters={"docstatus": 0},
			fields=["name", "employee", "employee_name", "leave_type", "from_date", "to_date", "status"],
			order_by="from_date asc",
			limit=200,
		)
		for row in leaves:
			rows.append(
				{
					"doctype": "Leave Application",
					"name": row.name,
					"kind": _("Time off"),
					"employee": row.employee,
					"employee_name": row.employee_name or _agent_label(row.employee),
					"detail": row.leave_type or "",
					"from_date": str(row.from_date or ""),
					"to_date": str(row.to_date or ""),
				}
			)
	if frappe.has_permission("Attendance Request", "read"):
		corrections = frappe.get_all(
			"Attendance Request",
			filters={"docstatus": 0},
			fields=["name", "employee", "employee_name", "from_date", "to_date", "reason"],
			order_by="from_date asc",
			limit=200,
		)
		for row in corrections:
			rows.append(
				{
					"doctype": "Attendance Request",
					"name": row.name,
					"kind": _("Schedule correction"),
					"employee": row.employee,
					"employee_name": row.employee_name or _agent_label(row.employee),
					"detail": row.reason or "",
					"from_date": str(row.from_date or ""),
					"to_date": str(row.to_date or ""),
				}
			)
	if frappe.has_permission("Shift Request", "read"):
		swaps = frappe.get_all(
			"Shift Request",
			filters={"docstatus": 0, "status": "Draft"},
			fields=["name", "employee", "employee_name", "shift_type", "from_date", "to_date"],
			order_by="from_date asc",
			limit=200,
		)
		for row in swaps:
			rows.append(
				{
					"doctype": "Shift Request",
					"name": row.name,
					"kind": _("Shift swap"),
					"employee": row.employee,
					"employee_name": row.employee_name or _agent_label(row.employee),
					"detail": row.shift_type or "",
					"from_date": str(row.from_date or ""),
					"to_date": str(row.to_date or ""),
				}
			)
	return {"rows": rows}


@frappe.whitelist()
def decide_request(doctype: str, name: str, decision: str) -> dict:
	"""Approve or reject one pending request using the same submit rules as the form."""
	decision = (decision or "").strip().lower()
	if decision not in ("approve", "reject"):
		frappe.throw(_("Choose approve or reject."))
	if doctype not in ("Leave Application", "Attendance Request", "Shift Request"):
		frappe.throw(_("This request cannot be decided here."))
	doc = frappe.get_doc(doctype, name)
	doc.check_permission("write")
	if doc.docstatus != 0:
		frappe.throw(_("This request is already decided."))

	if doctype == "Attendance Request":
		if decision == "approve":
			doc.check_permission("submit")
			doc.submit()
		else:
			doc.check_permission("delete")
			frappe.delete_doc(doctype, name, ignore_permissions=False)
		return {"ok": True}

	status = "Approved" if decision == "approve" else "Rejected"
	doc.status = status
	doc.flags.ignore_permissions = False
	doc.save()
	doc.check_permission("submit")
	doc.submit()
	return {"ok": True, "status": status}


@frappe.whitelist()
def run_payroll(from_date: str, to_date: str) -> dict:
	"""Create the payroll for a period, fill agents, and submit slips. Open the entry if a step fails."""
	frappe.has_permission("Payroll Entry", "create", throw=True)
	start = getdate(from_date)
	end = getdate(to_date)
	if end < start:
		frappe.throw(_("The end date cannot be before the start date."))

	company = _company()
	entry = frappe.new_doc("Payroll Entry")
	entry.company = company
	entry.posting_date = today()
	entry.payroll_frequency = "Fortnightly"
	entry.start_date = start
	entry.end_date = end
	entry.salary_slip_based_on_timesheet = 0
	entry.deduct_social_security = 1
	entry.currency = frappe.db.get_value("Company", company, "default_currency")
	entry.exchange_rate = 1

	try:
		frappe.flags.skip_payroll_enqueue = True
		entry.insert()
		entry.fill_employee_details()
		entry.save()
		if getattr(entry, "overtime_step", None) == "Create":
			entry.create_overtime_slips()
			entry.reload()
		if getattr(entry, "overtime_step", None) == "Submit":
			entry.submit_overtime_slips()
			entry.reload()
		entry.submit()
		entry.reload()
		if not cint(entry.salary_slips_submitted):
			entry.submit_salary_slips()
	except Exception as exc:
		error = str(exc) or _("Payroll needs attention. Open the run to finish it.")
		frappe.db.rollback()
		entry = frappe.new_doc("Payroll Entry")
		entry.company = company
		entry.posting_date = today()
		entry.payroll_frequency = "Fortnightly"
		entry.start_date = start
		entry.end_date = end
		entry.salary_slip_based_on_timesheet = 0
		entry.deduct_social_security = 1
		entry.currency = frappe.db.get_value("Company", company, "default_currency")
		entry.exchange_rate = 1
		try:
			entry.insert()
		except Exception:
			frappe.log_error(frappe.get_traceback(), "Payroll draft after failed run")
			return {"failed": True, "error": error}
		try:
			entry.fill_employee_details()
			entry.save()
		except Exception:
			frappe.log_error(frappe.get_traceback(), "Payroll fill after failed run")
		if entry.meta.has_field("error_message"):
			entry.db_set("error_message", error[:1400])
		return {"payroll_entry": entry.name, "failed": True, "error": error}

	return {
		"payroll_entry": entry.name,
		"failed": False,
		"message": _("Payroll for {0} to {1} is submitted.").format(
			frappe.format(start, {"fieldtype": "Date"}),
			frappe.format(end, {"fieldtype": "Date"}),
		),
	}
