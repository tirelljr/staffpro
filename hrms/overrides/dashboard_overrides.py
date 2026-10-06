# Copyright (c) 2022, Frappe Technologies Pvt. Ltd. and Contributors
# License: GNU General Public License v3. See license.txt

import json

from frappe import _

# Opening a Client runs the Customer connection count. ERPNext filters
# Quotation with quotation_to, and Frappe v16 rejects that field when the
# desk role has no Quotation read permission.
CUSTOMER_DASHBOARD_BLOCKED = frozenset(
	{
		"Opportunity",
		"Quotation",
		"Sales Order",
		"Delivery Note",
		"Subscription",
		"Issue",
		"Maintenance Visit",
		"Installation Note",
		"Warranty Claim",
		"Project",
		"Pricing Rule",
		"Dunning",
		"Payment Request",
	}
)


def get_dashboard_for_employee(data):
	data["transactions"].extend(
		[
			{"label": _("Requests"), "items": ["HR Request"]},
			{"label": _("Attendance"), "items": ["Attendance", "Attendance Request", "Employee Checkin"]},
			{
				"label": _("Leave"),
				"items": [
					"Leave Application",
					"Leave Allocation",
					"Leave Policy Assignment",
				],
			},
			{
				"label": _("Lifecycle"),
				"items": [
					"Employee Onboarding",
					"Employee Transfer",
					"Employee Promotion",
					"Employee Grievance",
				],
			},
			{
				"label": _("Employee Exit"),
				"items": [
					"Employee Separation",
					"Exit Interview",
					"Full and Final Statement",
					"Salary Withholding",
				],
			},
			{"label": _("Shift"), "items": ["Shift Request", "Shift Assignment"]},
			{
				"label": _("Payroll"),
				"items": [
					"Salary Structure Assignment",
					"Salary Slip",
					"Additional Salary",
					"Employee Incentive",
					"Retention Bonus",
					"Bank Account",
					"Overtime Slip",
					"Arrear",
					"Payroll Correction",
				],
			},
			{
				"label": _("Training"),
				"items": ["Training Event", "Training Result", "Training Feedback", "Employee Skill Map"],
			},
			{"label": _("Contract"), "items": ["Contract"]},
		]
	)

	data["non_standard_fieldnames"].update(
		{
			"Bank Account": "party",
			"Contract": "party_name",
			"Employee Grievance": "raised_by",
		}
	)

	if not data.get("dynamic_links"):
		data["dynamic_links"] = {}
	data["dynamic_links"]["party_name"] = ["Employee", "party_type"]
	data.update(
		{
			"heatmap": True,
			"heatmap_message": _("This is based on the attendance of this Employee"),
			"fieldname": "employee",
			"method": "hrms.overrides.employee_master.get_timeline_data",
		}
	)
	return data


def get_dashboard_for_holiday_list(data):
	data["non_standard_fieldnames"].update({"Leave Period": "optional_holiday_list"})

	data["transactions"].append({"items": ["Leave Period", "Shift Type"]})

	return data


def get_dashboard_for_timesheet(data):
	data["transactions"].append({"label": _("Payroll"), "items": ["Salary Slip"]})

	return data


def get_dashboard_for_project(data):
	data["transactions"].append(
		{"label": _("Claims"), "items": ["Expense Claim"]},
	)

	return data


def get_dashboard_for_bank_account(data):
	for section in data["transactions"]:
		if section.get("label") == "Transactions":
			section["items"].append("Payroll Entry")
			break

	return data


def get_dashboard_for_customer(data):
	"""Drop selling links that query Quotation.quotation_to."""
	data = data or {}
	non_standard = dict(data.get("non_standard_fieldnames") or {})
	for doctype in ("Quotation", "Opportunity"):
		non_standard.pop(doctype, None)
	data["non_standard_fieldnames"] = non_standard

	dynamic = dict(data.get("dynamic_links") or {})
	dynamic.pop("party_name", None)
	data["dynamic_links"] = dynamic

	transactions = []
	for section in data.get("transactions") or []:
		items = [
			item
			for item in (section.get("items") or [])
			if item not in CUSTOMER_DASHBOARD_BLOCKED
		]
		if not items:
			continue
		section = dict(section)
		section["items"] = items
		transactions.append(section)
	data["transactions"] = transactions
	return data


def get_open_count(doctype, name, items=None):
	"""Customer connection counts must not filter Quotation.quotation_to."""
	from frappe.desk.notifications import get_open_count as frappe_get_open_count

	if doctype == "Customer":
		items = without_blocked_customer_links(items)
	return frappe_get_open_count(doctype, name, items)


def without_blocked_customer_links(items):
	if not items:
		return items
	if isinstance(items, str):
		items = json.loads(items)
	if not isinstance(items, list):
		return items
	return [item for item in items if item not in CUSTOMER_DASHBOARD_BLOCKED]
