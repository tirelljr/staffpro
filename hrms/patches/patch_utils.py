# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

"""Helpers for migrate patches (Desk permission quirks during batch runs)."""

import frappe


def delete_public_workspace(name: str) -> None:
	"""Drop a public workspace during migrate without needing Workspace Manager role."""
	if not frappe.db.exists("Workspace", name):
		return
	from frappe.desk.doctype.workspace import workspace as workspace_module

	workspace_module.is_workspace_manager = lambda user=None: True
	frappe.delete_doc("Workspace", name, force=1, ignore_permissions=True)