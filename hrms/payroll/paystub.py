# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

"""Employee paystub PDF, matching the Staff Pro statement layout."""

from __future__ import annotations

import base64
import re
from html import escape

import frappe
from frappe import _
from frappe.utils import flt, getdate
from frappe.utils.pdf import get_pdf

PAYSTUB_CATEGORY = "Paystubs"

_FOOTNOTES = (
	"The EE amount is withheld from your wages. Staff Pro BPO separately pays the ER amount "
	"in addition to your wages; the ER amount does not reduce your gross pay or net pay.",
	"The EE, ER, withholding, and Social Security amounts shown are for this two-week pay period only.",
	"This paystub was generated from payroll source data.",
)
_FOOTER = "Staff Pro BPO | Payroll Department Confidential Pay Statement"


def paystub_note(slip_name: str) -> str:
	return f"Paystub {slip_name}"


def format_pay_period(start, end) -> str:
	start_day = getdate(start) if start else None
	end_day = getdate(end) if end else None
	if not start_day and not end_day:
		return ""
	if not end_day:
		end_day = start_day
	if not start_day:
		start_day = end_day
	start_month = start_day.strftime("%b")
	if start_month == "Sep":
		start_month = "Sept"
	return f"{start_month} {start_day.day} to {end_day.strftime('%B')} {end_day.day} {end_day.year}"


def paystub_filename(employee_name: str, start, end) -> str:
	safe = re.sub(r"[^A-Za-z0-9]+", "_", employee_name or "agent").strip("_") or "agent"
	start_label = getdate(start).isoformat() if start else "period"
	end_label = getdate(end).isoformat() if end else start_label
	return f"{safe}_paystub_{start_label}_to_{end_label}.pdf"


def money(amount) -> str:
	return f"${flt(amount, 2):,.2f}"


def hours_label(amount) -> str:
	return f"{flt(amount, 2):.2f}"


def render_paystub_html(stub: dict) -> str:
	"""Fixed statement layout. Only the name, dates, and amounts come from the stub."""
	employee = escape(stub.get("employee_name") or "")
	period = escape(stub.get("pay_period") or "")
	rows = (
		("Regular Hours", hours_label(stub.get("regular_hours")), False),
		("Overtime / 1.5x Holiday Hours", hours_label(stub.get("premium_hours")), False),
		("Hourly Rate", money(stub.get("hourly_rate")), False),
		("Overtime / 1.5x Holiday Rate", money(stub.get("premium_rate")), False),
		("Overtime / 1.5x Holiday Pay", money(stub.get("premium_pay")), False),
		("2x Holiday Hours", hours_label(stub.get("double_hours")), False),
		("2x Holiday Rate", money(stub.get("double_rate")), False),
		("2x Holiday Pay", money(stub.get("double_pay")), False),
		("Bonus", money(stub.get("bonus")), False),
		("Gross Pay", money(stub.get("gross_pay")), True),
	)
	deductions = (
		("Income Tax Withholding", money(stub.get("income_tax")), False),
		("Employee Social Security (EE)", money(stub.get("employee_ss")), False),
		("Total Employee Deductions", money(stub.get("total_deductions")), True),
		("Net Pay", money(stub.get("net_pay")), True),
	)
	employer = (
		("Employer Social Security (ER) - Employer Paid", money(stub.get("employer_ss")), False),
		("Total Social Security Contribution (EE + ER)", money(stub.get("total_ss")), True),
	)
	notes = "".join(f"<p>{escape(line)}</p>" for line in _FOOTNOTES)
	return f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
body {{ font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 12px; margin: 0; }}
.sheet {{ padding: 28px 36px 24px; }}
.brand {{ font-size: 22px; font-weight: 700; letter-spacing: 0.01em; }}
.dept {{ margin-top: 2px; font-size: 13px; }}
h1 {{ margin: 22px 0 14px; font-size: 16px; font-weight: 700; }}
.meta {{ width: 100%; margin: 0 0 8px; border-collapse: collapse; }}
.meta td {{ padding: 3px 0; vertical-align: top; }}
.meta .label {{ width: 110px; font-weight: 700; }}
h2 {{ margin: 18px 0 6px; padding-bottom: 4px; border-bottom: 1px solid #111; font-size: 13px; }}
table.lines {{ width: 100%; border-collapse: collapse; }}
table.lines td {{ padding: 4px 0; }}
table.lines td.amt {{ text-align: right; }}
table.lines tr.total td {{ font-weight: 700; border-top: 1px solid #111; padding-top: 6px; }}
.notes {{ margin-top: 16px; font-size: 10px; line-height: 1.45; color: #222; }}
.notes p {{ margin: 0 0 6px; }}
.footer {{ margin-top: 22px; padding-top: 8px; border-top: 1px solid #111; font-size: 10px; }}
</style>
</head>
<body>
<div class="sheet">
	<div class="brand">Staff Pro BPO</div>
	<div class="dept">Payroll Department</div>
	<h1>Employee Pay Stub</h1>
	<table class="meta">
		<tr><td class="label">Employee:</td><td>{employee}</td></tr>
		<tr><td class="label">Pay Period:</td><td>{period}</td></tr>
	</table>
	<h2>Earnings</h2>
	{line_table(rows)}
	<h2>Deductions</h2>
	{line_table(deductions)}
	<h2>Employer-Paid Social Security</h2>
	{line_table(employer)}
	<div class="notes">{notes}</div>
	<div class="footer">{escape(_FOOTER)}</div>
</div>
</body>
</html>"""


def line_table(rows: tuple) -> str:
	body = []
	for label, value, is_total in rows:
		klass = ' class="total"' if is_total else ""
		body.append(
			f"<tr{klass}><td>{escape(label)}</td><td class=\"amt\">{escape(value)}</td></tr>"
		)
	return f'<table class="lines">{"".join(body)}</table>'


def _entry_for_slip(slip):
	cache = getattr(frappe.local, "paystub_entries", None)
	if cache is None:
		cache = {}
		frappe.local.paystub_entries = cache
	key = getattr(slip, "payroll_entry", None) or ""
	if key and key in cache:
		return cache[key]
	if key and frappe.db.exists("Payroll Entry", key):
		entry = frappe.get_doc("Payroll Entry", key)
		cache[key] = entry
		return entry
	return frappe._dict(
		name=slip.name,
		start_date=slip.start_date,
		end_date=slip.end_date,
		company=slip.company,
		employees=[frappe._dict(employee=slip.employee, employee_name=slip.employee_name)],
	)


def statement_hours(total_hours, holiday_half, holiday_double, threshold=90) -> dict:
	"""Cap regular hours at the overtime threshold.

	Hours above that cap are overtime. A 1.5x holiday is added to that same
	line. A 2x holiday stays on its own line at double time.
	"""
	total = flt(total_hours)
	half = flt(holiday_half)
	double = flt(holiday_double)
	if total <= 0 and (half or double):
		total = half + double
	cap = flt(threshold)
	if cap <= 0:
		cap = total
	regular = min(total, cap)
	overtime = max(total - cap, 0)
	return {
		"regular_hours": flt(regular, 2),
		"overtime_hours": flt(overtime, 2),
		"premium_hours": flt(overtime + half, 2),
		"double_hours": flt(double, 2),
	}


def _fast_entry_maps(entry) -> dict:
	"""Hours and holiday split for one pay period, without a per-day holiday lookup."""
	if not entry.start_date or not entry.end_date:
		return {
			"working": {},
			"overtime": {},
			"ordinary": {},
			"holiday_pay": {},
			"holiday_split": {},
			"rates": {},
		}

	from hrms.payroll.daily_pay import apply_approved_week_hours, filter_attendance_to_employment

	employees = [row.employee for row in (entry.employees or []) if getattr(row, "employee", None)]
	filters = {
		"docstatus": ["<", 2],
		"attendance_date": ["between", [entry.start_date, entry.end_date]],
	}
	if employees:
		filters["employee"] = ["in", employees]
	elif getattr(entry, "company", None):
		filters["company"] = entry.company

	rows = filter_attendance_to_employment(
		frappe.get_all(
			"Attendance",
			filters=filters,
			fields=["name", "employee", "attendance_date", "working_hours", "daily_pay", "status"],
			ignore_permissions=True,
		)
	)
	grouped: dict[str, list] = {}
	for row in rows:
		if row.employee:
			grouped.setdefault(row.employee, []).append(row)
	for employee, emp_rows in grouped.items():
		apply_approved_week_hours(employee, emp_rows)

	holiday_rows = frappe.get_all(
		"Holiday",
		filters={
			"weekly_off": 0,
			"holiday_date": ["between", [entry.start_date, entry.end_date]],
		},
		fields=["parent", "holiday_date"],
		ignore_permissions=True,
	)
	dates_by_list: dict[str, set] = {}
	for holiday in holiday_rows:
		dates_by_list.setdefault(holiday.parent, set()).add(getdate(holiday.holiday_date))

	pay_flags: dict[str, tuple[int, int]] = {}
	meta = frappe.get_meta("Holiday List")
	for parent in dates_by_list:
		tah = cint_field(meta, parent, "pay_time_and_a_half")
		double = cint_field(meta, parent, "pay_double_time")
		pay_flags[parent] = (tah, double)

	list_by_employee: dict[str, str] = {}
	emp_names = list(grouped)
	if emp_names and frappe.get_meta("Employee").has_field("holiday_list"):
		for emp in frappe.get_all(
			"Employee",
			filters={"name": ["in", emp_names]},
			fields=["name", "holiday_list"],
			ignore_permissions=True,
		):
			if emp.holiday_list:
				list_by_employee[emp.name] = emp.holiday_list
	default_list = next(iter(dates_by_list), None)

	working: dict[str, float] = {}
	holiday_pay: dict[str, float] = {}
	splits: dict[str, list[float]] = {}
	for row in rows:
		holiday_list = list_by_employee.get(row.employee) or default_list
		is_holiday = bool(holiday_list) and getdate(row.attendance_date) in dates_by_list.get(holiday_list, set())
		if (row.status or "") == "Absent" and not is_holiday:
			continue
		worked = flt(row.working_hours)
		if worked <= 0 and flt(row.daily_pay) > 0 and not row.get("_week_override"):
			worked = 8.0
		if worked <= 0:
			continue
		working[row.employee] = working.get(row.employee, 0.0) + worked
		if not is_holiday:
			continue
		tah, double = pay_flags.get(holiday_list, (1, 0))
		bucket = splits.setdefault(row.employee, [0.0, 0.0])
		if double and not tah:
			bucket[1] += worked
		else:
			bucket[0] += worked
		holiday_pay[row.employee] = holiday_pay.get(row.employee, 0.0) + flt(row.daily_pay)

	return {
		"working": working,
		"overtime": {},
		"ordinary": {},
		"holiday_pay": holiday_pay,
		"holiday_split": {emp: (flt(half, 2), flt(double, 2)) for emp, (half, double) in splits.items()},
		"rates": {},
	}


def cint_field(meta, parent: str, fieldname: str) -> int:
	from frappe.utils import cint

	if not meta.has_field(fieldname):
		return 0
	return cint(frappe.db.get_value("Holiday List", parent, fieldname))


def _maps_for_entry(entry) -> dict:
	"""Attendance hours, holiday split, and rates for one payroll entry. Cached for this request."""
	cache = getattr(frappe.local, "paystub_entry_maps", None)
	if cache is None:
		cache = {}
		frappe.local.paystub_entry_maps = cache
	key = getattr(entry, "name", None) or id(entry)
	if key in cache:
		return cache[key]
	cache[key] = _fast_entry_maps(entry)
	return cache[key]


def _income_tax(slip) -> float:
	tax = flt(getattr(slip, "current_month_income_tax", 0))
	if tax:
		return flt(tax, 2)
	for row in slip.get("deductions") or []:
		component = (row.salary_component or "").lower()
		if "tax" in component and "social" not in component:
			tax += flt(row.amount)
	return flt(tax, 2)


def _bonus_amount(slip) -> float:
	from hrms.payroll.doctype.payroll_entry.payroll_entry import _bonus_by_salary_slip

	try:
		bonus = flt(_bonus_by_salary_slip([slip.name]).get(slip.name))
	except Exception:
		bonus = 0
	if bonus:
		return flt(bonus, 2)
	for row in slip.get("earnings") or []:
		component = (row.salary_component or "").lower()
		if "bonus" in component or "incentive" in component:
			bonus += flt(row.amount)
	return flt(bonus, 2)


def build_paystub(slip, entry=None, maps=None) -> dict:
	"""Hours from attendance for this pay period. Social Security is the period EE and ER amounts."""
	if isinstance(slip, str):
		slip = frappe.get_doc("Salary Slip", slip)

	regular_hours = flt(getattr(slip, "total_working_hours", 0))
	premium_holiday = 0.0
	double_hours = 0.0
	hourly_rate = flt(getattr(slip, "hour_rate", 0))
	entry = None
	try:
		from hrms.payroll.doctype.payroll_entry.payroll_entry import (
			_excel_hourly_rate,
			_excel_hours_for_employee,
		)

		if entry is None:
			entry = _entry_for_slip(slip)
		if maps is None:
			maps = _maps_for_entry(entry)
		_overtime_hours, regular_hours = _excel_hours_for_employee(
			slip.employee,
			getattr(slip, "total_working_hours", 0),
			maps["working"],
			maps["overtime"],
		)
		premium_holiday, double_hours = maps["holiday_split"].get(slip.employee) or (0.0, 0.0)
		hourly_rate = _excel_hourly_rate(slip, maps["rates"].get(slip.employee))
	except Exception:
		frappe.log_error(title=f"Paystub hours for {slip.name}")

	threshold = 90
	try:
		from hrms.hr.doctype.overtime_slip.overtime_slip import get_employee_overtime_threshold

		if slip.employee:
			threshold = get_employee_overtime_threshold(slip.employee)
	except Exception:
		frappe.log_error(title=f"Paystub overtime threshold for {slip.name}")

	lines = statement_hours(regular_hours, premium_holiday, double_hours, threshold)
	regular_line = lines["regular_hours"]
	premium_hours = lines["premium_hours"]
	double_hours = lines["double_hours"]
	hourly_rate = flt(hourly_rate, 2)
	premium_rate = flt(hourly_rate * 1.5, 2)
	double_rate = flt(hourly_rate * 2, 2)
	bonus = _bonus_amount(slip)
	# Each line is hours times its rate. Regular stops at the overtime cap.
	premium_pay = flt(premium_hours * premium_rate, 2)
	double_pay = flt(double_hours * double_rate, 2)
	gross = flt(regular_line * hourly_rate + premium_pay + double_pay + bonus, 2)
	from hrms.regional.belize.utils import employee_pays_income_tax

	pays_tax = employee_pays_income_tax(getattr(slip, "employee", None))
	tax = _income_tax(slip) if pays_tax else 0
	employee_ss = flt(getattr(slip, "ss_employee_amount", 0), 2)
	employer_ss = flt(getattr(slip, "ss_employer_amount", 0), 2)
	if entry and gross > 0:
		try:
			from hrms.payroll.doctype.payroll_entry.payroll_entry import _excel_statutory

			statutory_ee, statutory_er, _band, _insurable, statutory_tax = _excel_statutory(
				entry, slip.employee, gross, slip
			)
			employee_ss = flt(statutory_ee, 2)
			employer_ss = flt(statutory_er, 2)
			if pays_tax and not tax:
				tax = flt(statutory_tax, 2)
			if not pays_tax:
				tax = 0
		except Exception:
			frappe.log_error(title=f"Paystub social security for {slip.name}")
	total_deductions = flt(tax + employee_ss, 2)
	net = flt(max(gross - total_deductions, 0), 2)

	return {
		"salary_slip": slip.name,
		"employee": slip.employee,
		"employee_name": slip.employee_name or slip.employee,
		"start_date": slip.start_date,
		"end_date": slip.end_date,
		"pay_period": format_pay_period(slip.start_date, slip.end_date),
		"regular_hours": regular_line,
		"premium_hours": premium_hours,
		"hourly_rate": hourly_rate,
		"premium_rate": premium_rate,
		"premium_pay": premium_pay,
		"double_hours": flt(double_hours, 2),
		"double_rate": double_rate,
		"double_pay": double_pay,
		"bonus": bonus,
		"gross_pay": gross,
		"income_tax": tax,
		"employee_ss": employee_ss,
		"employer_ss": employer_ss,
		"total_deductions": total_deductions,
		"total_ss": flt(employee_ss + employer_ss, 2),
		"net_pay": net,
	}


def paystub_pdf(slip) -> bytes:
	if isinstance(slip, str):
		slip = frappe.get_doc("Salary Slip", slip)
	return get_pdf(render_paystub_html(build_paystub(slip)))


def ensure_paystub_folder(employee: str) -> str | None:
	if not employee or not frappe.db.exists("Employee", employee):
		return None
	from hrms.hr.agent_filesystem import ensure_category_folder
	from hrms.hr.doctype.document_category.document_category import seed_document_categories

	seed_document_categories()
	if not frappe.db.exists("Document Category", PAYSTUB_CATEGORY):
		return None
	return ensure_category_folder(employee, PAYSTUB_CATEGORY)


def ensure_paystub_folders() -> None:
	if not frappe.db.table_exists("Employee") or not frappe.db.table_exists("Document Category"):
		return
	for employee in frappe.get_all("Employee", pluck="name"):
		try:
			ensure_paystub_folder(employee)
		except Exception:
			frappe.log_error(title=f"Paystub folder for {employee}")


def ensure_employee_paystub_folder(doc, method=None) -> None:
	employee = getattr(doc, "name", None)
	if not employee:
		return
	try:
		ensure_paystub_folder(employee)
	except Exception:
		frappe.log_error(title=f"Paystub folder for {employee}")


def file_paystub(slip, pdf_bytes: bytes | None = None) -> dict | None:
	"""Store one PDF in the agent's Paystubs folder, replacing a previous copy of the same slip."""
	if isinstance(slip, str):
		slip = frappe.get_doc("Salary Slip", slip)
	if cint_docstatus(slip) == 2 or not slip.employee:
		return None
	pdf_bytes = pdf_bytes if pdf_bytes is not None else paystub_pdf(slip)
	from hrms.hr.agent_filesystem import upload_file

	ensure_paystub_folder(slip.employee)
	notes = paystub_note(slip.name)
	previous = frappe.get_all(
		"Agent Document",
		filters={"employee": slip.employee, "notes": notes},
		pluck="name",
	)
	frappe.flags.filing_paystub = True
	try:
		saved = upload_file(
			employee=slip.employee,
			category=PAYSTUB_CATEGORY,
			filename=paystub_filename(slip.employee_name, slip.start_date, slip.end_date),
			content=base64.b64encode(pdf_bytes).decode(),
			notes=notes,
		)
	finally:
		frappe.flags.filing_paystub = False
	kept = (saved or {}).get("name")
	for name in previous:
		if name != kept:
			frappe.delete_doc("Agent Document", name, ignore_permissions=True, force=True)
	return saved


def cint_docstatus(slip) -> int:
	from frappe.utils import cint

	return cint(getattr(slip, "docstatus", 0))


def file_paystubs_for_payroll_entry(payroll_entry: str | None) -> None:
	if frappe.in_test and not getattr(frappe.flags, "file_paystubs_in_test", False):
		return
	if not payroll_entry or not frappe.db.exists("Payroll Entry", payroll_entry):
		return
	names = frappe.get_all(
		"Salary Slip",
		filters={"payroll_entry": payroll_entry, "docstatus": ["<", 2]},
		pluck="name",
	)
	for name in names:
		try:
			file_paystub(name)
		except Exception:
			frappe.log_error(title=f"Paystub filing failed for {name}")


def _portal_only_user() -> bool:
	"""Agents on the portal have Employee access, not a payroll desk role."""
	roles = set(frappe.get_roles())
	return roles <= {"All", "Guest", "Desk User", "Employee", "Employee Self Service"}


def _assert_can_download(slip) -> None:
	from hrms.hr.doctype.agent_document.agent_document import get_session_employee, is_hr_user
	from hrms.hr.role_access import can_see

	if get_session_employee() == getattr(slip, "employee", None):
		return
	if _portal_only_user():
		frappe.throw(_("You cannot download this paystub."), frappe.PermissionError)
	if (can_see("see_agent_salary") or is_hr_user()) and frappe.has_permission("Salary Slip", "read", slip):
		return
	frappe.throw(_("You cannot download this paystub."), frappe.PermissionError)


@frappe.whitelist()
def download_paystub(name: str | None = None):
	name = name or frappe.form_dict.get("name")
	if not name or not frappe.db.exists("Salary Slip", name):
		frappe.throw(_("Paystub {0} was not found.").format(name or ""))
	slip = frappe.get_doc("Salary Slip", name)
	_assert_can_download(slip)
	pdf_bytes = paystub_pdf(slip)
	try:
		file_paystub(slip, pdf_bytes=pdf_bytes)
	except Exception:
		frappe.log_error(title=f"Paystub filing failed for {slip.name}")
	frappe.response["filename"] = paystub_filename(slip.employee_name, slip.start_date, slip.end_date)
	frappe.response["filecontent"] = pdf_bytes
	frappe.response["type"] = "pdf"


def _apply_period_pay(row: dict, slip, stub: dict) -> None:
	"""Base pay on the hours worked in this pay period, not on empty payment days."""
	regular = flt(stub.get("regular_hours"))
	holiday = flt(flt(stub.get("premium_hours")) + flt(stub.get("double_hours")))
	rate = flt(stub.get("hourly_rate"))
	slip_gross = flt(slip.get("gross_pay") if isinstance(slip, dict) else getattr(slip, "gross_pay", 0))
	row["regular_hours"] = flt(regular, 2)
	row["holiday_hours"] = flt(holiday, 2)
	if slip_gross <= 0 and regular <= 0 and holiday <= 0 and flt(stub.get("gross_pay")) <= 0:
		row["base_salary"] = 0
		row["bonus"] = 0
		row["gross_pay"] = 0
		row["net_pay"] = 0
		return
	if rate and regular:
		row["base_salary"] = flt(regular * rate, 2)
	if flt(stub.get("gross_pay")) or flt(stub.get("net_pay")):
		row["gross_pay"] = flt(stub.get("gross_pay"))
		row["net_pay"] = flt(stub.get("net_pay"))


@frappe.whitelist()
def get_my_paystubs() -> dict:
	"""Submitted paystubs for the signed-in agent, newest first."""
	from hrms.hr.doctype.agent_document.agent_document import get_session_employee

	employee = get_session_employee()
	if not employee:
		frappe.throw(_("No active agent is linked to your user."), frappe.PermissionError)
	slips = frappe.get_all(
		"Salary Slip",
		filters={"employee": employee, "docstatus": 1},
		fields=[
			"name",
			"employee_name",
			"start_date",
			"end_date",
			"gross_pay",
			"net_pay",
			"currency",
			"year_to_date",
		],
		order_by="end_date desc, start_date desc",
		limit_page_length=0,
		ignore_permissions=True,
	)
	rows = []
	for slip in slips:
		rows.append(
			{
				"name": slip.name,
				"start_date": str(slip.start_date or ""),
				"end_date": str(slip.end_date or ""),
				"gross_pay": slip.gross_pay,
				"net_pay": slip.net_pay,
				"currency": slip.currency,
				"year_to_date": slip.year_to_date,
				"file_name": paystub_filename(slip.employee_name, slip.start_date, slip.end_date),
			}
		)
	latest = rows[0] if rows else {}
	return {
		"rows": rows,
		"year_to_date": latest.get("year_to_date"),
		"currency": latest.get("currency"),
	}


@frappe.whitelist()
def get_paystub_list() -> dict:
	"""Past and current salary slips for the Paystubs page."""
	from hrms.hr.role_access import can_see

	if not can_see("see_agent_salary"):
		frappe.throw(_("You cannot view paystubs."), frappe.PermissionError)

	from hrms.hr.desk_dashboard import _build_payroll_board_row, _earning_splits_for_slips

	company = frappe.defaults.get_user_default("Company")
	currency = frappe.db.get_value("Company", company, "default_currency") if company else None
	salary_slip = frappe.qb.DocType("Salary Slip")
	employee = frappe.qb.DocType("Employee")
	select_fields = [
		salary_slip.name,
		salary_slip.employee,
		salary_slip.employee_name,
		salary_slip.start_date,
		salary_slip.end_date,
		salary_slip.gross_pay,
		salary_slip.net_pay,
		salary_slip.currency,
		salary_slip.status,
		salary_slip.docstatus,
		salary_slip.department,
		salary_slip.company,
		employee.designation,
		employee.department.as_("employee_department"),
		employee.image,
	]
	for fieldname in (
		"hour_rate",
		"total_working_hours",
		"payment_days",
		"payment_status",
		"ss_employee_amount",
		"ss_employer_amount",
		"payroll_entry",
		"payroll_frequency",
		"salary_structure",
		"current_month_income_tax",
		"journal_entry",
	):
		if frappe.db.has_column("Salary Slip", fieldname):
			select_fields.append(getattr(salary_slip, fieldname))

	query = (
		frappe.qb.from_(salary_slip)
		.left_join(employee)
		.on(salary_slip.employee == employee.name)
		.select(*select_fields)
		.where(salary_slip.docstatus != 2)
	)
	if company:
		query = query.where(salary_slip.company == company)
	slips = query.orderby(salary_slip.end_date, order=frappe.qb.desc).orderby(salary_slip.employee_name).run(
		as_dict=True
	)
	splits = _earning_splits_for_slips([slip.name for slip in slips])
	show_ss = can_see("see_social_security")
	rows = []
	prepared: dict[str, tuple] = {}
	for slip in slips:
		row = _build_payroll_board_row(slip, splits.get(slip.name) or {}, slip.currency or currency)
		entry_key = slip.payroll_entry or slip.name
		try:
			if entry_key not in prepared:
				entry = _entry_for_slip(slip)
				prepared[entry_key] = (entry, _maps_for_entry(entry) if entry else None)
			entry, maps = prepared[entry_key]
			stub = build_paystub(slip, entry=entry, maps=maps)
		except Exception:
			frappe.log_error(title=f"Paystub row for {slip.name}")
			stub = {}
		_apply_period_pay(row, slip, stub)
		row["employee_ss"] = flt(stub.get("employee_ss"), 2) if show_ss else None
		row["employer_ss"] = flt(stub.get("employer_ss"), 2) if show_ss else None
		if show_ss:
			row["ss_contribution"] = row["employee_ss"]
		else:
			row["ss_contribution"] = None
		row["start_date"] = str(row.get("start_date") or "")
		row["end_date"] = str(row.get("end_date") or "")
		row["pay_date"] = str(row.get("pay_date") or "")
		rows.append(row)
	return {"rows": rows, "currency": currency, "show_ss": show_ss}
