"""Add the Paystubs folder for every agent and refresh the Pay menu."""

import frappe

from hrms.hr.staff_pro_sidebars import sync_staff_pro_sidebars
from hrms.payroll.paystub import ensure_paystub_folders


def execute():
	ensure_paystub_folders()
	try:
		sync_staff_pro_sidebars()
	except Exception:
		frappe.log_error(title="Paystubs sidebar sync")
