"""Add the Paying Tax yes/no field on the employee salary section."""

import frappe
from frappe.custom.doctype.custom_field.custom_field import create_custom_fields

from hrms.setup import get_custom_fields


def execute():
	fields = [
		field
		for field in get_custom_fields().get("Employee", [])
		if field.get("fieldname") == "pays_income_tax"
	]
	if fields:
		create_custom_fields({"Employee": fields}, ignore_validate=True)

	if frappe.get_meta("Employee").has_field("pays_income_tax"):
		frappe.db.sql(
			"""
			UPDATE `tabEmployee`
			SET pays_income_tax = 'Yes'
			WHERE pays_income_tax IS NULL OR pays_income_tax = ''
			"""
		)
