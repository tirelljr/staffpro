# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

"""Is Manager on Employee, and drop Employee Group from navigation."""

import frappe
from frappe.custom.doctype.custom_field.custom_field import create_custom_fields

from hrms.hr.department_managers import backfill_managers_from_leave_approvers
from hrms.hr.staff_pro_sidebars import sync_staff_pro_sidebars
from hrms.setup import get_custom_fields


def execute():
	create_custom_fields(get_custom_fields(), ignore_validate=True)
	frappe.clear_cache(doctype="Employee")

	for doctype in (
		"Workspace Link",
		"Workspace Shortcut",
		"Workspace Sidebar Item",
		"Sidebar Item",
		"Desktop Icon",
	):
		if frappe.db.table_exists(doctype) and frappe.db.has_column(doctype, "link_to"):
			frappe.db.delete(doctype, {"link_to": "Employee Group"})

	if frappe.db.table_exists("Managed Department"):
		backfill_managers_from_leave_approvers()

	sync_staff_pro_sidebars()
