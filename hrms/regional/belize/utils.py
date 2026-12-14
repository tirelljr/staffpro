# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

from frappe.utils import flt

BELIZE_TAX_EXEMPT_LIMIT = 26000
BELIZE_STANDARD_TAX_DEDUCTION = 100
BELIZE_TAX_RATE = 0.25

BELIZE_PERSONAL_RELIEF_TIERS = (
	(27000, 24600),
	(29000, 22600),
	(float("inf"), 19600),
)


class _PayeSlab:
	tax_relief_limit = BELIZE_TAX_EXEMPT_LIMIT


def get_belize_personal_relief(annual_taxable_earning: float) -> float:
	amount = flt(annual_taxable_earning)
	for upper_bound, relief in BELIZE_PERSONAL_RELIEF_TIERS:
		if amount <= upper_bound:
			return relief
	return 19600


def calculate_tax_by_tax_slab(annual_taxable_earning, tax_slab, eval_globals=None, eval_locals=None):
	"""Belize PAYE: flat 25% on chargeable income with tiered personal relief.

	The $100 credit is $400 of income at 25%. For earnings over $29,000 the
	$19,600 relief plus that credit is the $20,000 basic deduction.
	"""
	annual_taxable_earning = flt(annual_taxable_earning)
	exempt_limit = flt(getattr(tax_slab, "tax_relief_limit", None) or BELIZE_TAX_EXEMPT_LIMIT)

	if annual_taxable_earning <= exempt_limit:
		return 0, 0

	relief = get_belize_personal_relief(annual_taxable_earning)
	chargeable_income = max(0, annual_taxable_earning - relief)
	tax_before_deduction = chargeable_income * BELIZE_TAX_RATE
	tax_payable = max(0, tax_before_deduction - BELIZE_STANDARD_TAX_DEDUCTION)
	return flt(tax_payable, 2), 0


def pays_income_tax_value(value) -> bool:
	"""Blank stays on. Only an explicit No turns income tax off."""
	if value in (None, ""):
		return True
	return str(value).strip().lower() in {"yes", "1", "true"}


def employee_pays_income_tax(employee: str | None) -> bool:
	if not employee:
		return True
	import frappe

	if not frappe.db.has_column("Employee", "pays_income_tax"):
		return True
	return pays_income_tax_value(frappe.db.get_value("Employee", employee, "pays_income_tax"))


def period_income_tax(gross_pay, payroll_frequency, start_date=None, end_date=None) -> float:
	"""PAYE withheld on one paycheck. Fortnightly gross is one of 26 periods."""
	from hrms.payroll.social_security import contribution_weeks, weekly_earnings_from_gross

	weekly = weekly_earnings_from_gross(gross_pay, payroll_frequency)
	if weekly <= 0:
		return 0.0
	annual_tax, _other = calculate_tax_by_tax_slab(
		flt(weekly) * 52.0,
		_PayeSlab(),
	)
	weeks = contribution_weeks(payroll_frequency, start_date, end_date)
	return flt(flt(annual_tax) / 52.0 * weeks, 2)


INCOME_TAX_COMPONENT = "Income Tax"


def apply_income_tax(salary_slip) -> None:
	"""Write Belize PAYE onto the slip so net pay, the sheet, and the paystub match."""
	import frappe

	if frappe.flags.in_test and not frappe.flags.get("apply_income_tax"):
		return
	if not getattr(salary_slip, "employee", None):
		return

	if employee_pays_income_tax(salary_slip.employee):
		tax = period_income_tax(
			getattr(salary_slip, "gross_pay", 0),
			getattr(salary_slip, "payroll_frequency", None),
			getattr(salary_slip, "start_date", None),
			getattr(salary_slip, "end_date", None),
		)
	else:
		tax = 0
	if hasattr(salary_slip, "current_month_income_tax"):
		salary_slip.current_month_income_tax = tax
	if hasattr(salary_slip, "total_income_tax"):
		salary_slip.total_income_tax = tax
	_inject_income_tax(salary_slip, tax)


def _inject_income_tax(salary_slip, amount: float) -> None:
	import frappe
	from frappe.utils import flt

	from hrms.payroll.doctype.salary_slip.salary_slip import get_salary_component_data

	if not frappe.db.exists("Salary Component", INCOME_TAX_COMPONENT):
		frappe.get_doc(
			{
				"doctype": "Salary Component",
				"salary_component": INCOME_TAX_COMPONENT,
				"salary_component_abbr": "IT",
				"type": "Deduction",
				"depends_on_payment_days": 0,
				"is_income_tax_component": 1,
				"remove_if_zero_valued": 1,
			}
		).insert(ignore_permissions=True)

	component = get_salary_component_data(INCOME_TAX_COMPONENT)
	if not component:
		return
	component = frappe._dict(component)
	component.depends_on_payment_days = 0
	salary_slip.update_component_row(
		component,
		flt(amount, 2),
		"deductions",
		remove_if_zero_valued=not flt(amount),
	)
	for row in salary_slip.get("deductions") or []:
		if row.salary_component == INCOME_TAX_COMPONENT:
			row.depends_on_payment_days = 0
			row.amount = flt(amount, 2)


def apply_regional_deductions(salary_slip):
	"""Belize statutory deductions are applied via apply_social_security_deductions."""
	pass
