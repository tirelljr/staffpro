# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

"""Short desk forms, optional gender and date of birth, and the shorter menus."""

import frappe
from frappe.custom.doctype.custom_field.custom_field import create_custom_fields


def execute():
	_optional_employee_fields()
	_custom_fields()
	from hrms.hr.staff_pro_sidebars import sync_staff_pro_sidebars

	sync_staff_pro_sidebars()
	frappe.db.commit()


def _optional_employee_fields():
	for fieldname in ("gender", "date_of_birth"):
		if not frappe.db.exists("DocField", {"parent": "Employee", "fieldname": fieldname}):
			continue
		frappe.make_property_setter(
			{
				"doctype": "Employee",
				"doctype_or_field": "DocField",
				"fieldname": fieldname,
				"property": "reqd",
				"value": "0",
				"property_type": "Check",
			},
			is_system_generated=False,
		)


def _custom_fields():
	create_custom_fields(
		{
			"Department": [
				{
					"fieldname": "department_code",
					"label": "Code",
					"fieldtype": "Data",
					"insert_after": "department_name",
					"unique": 0,
				}
			],
			"Employee": [
				{
					"fieldname": "overtime_rule",
					"label": "Overtime Rule",
					"fieldtype": "Link",
					"options": "Overtime Rule",
					"insert_after": "overtime_threshold_hours",
				},
				{
					"fieldname": "overtime_pay_multiplier",
					"label": "Overtime Rate",
					"fieldtype": "Float",
					"insert_after": "overtime_rule",
					"non_negative": 1,
				},
			],
		},
		update=True,
	)
