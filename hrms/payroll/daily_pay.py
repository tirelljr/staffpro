# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

"""Daily pay, social security, and tax estimates on time tracking."""

from __future__ import annotations

from datetime import date, datetime, time, timedelta

import frappe
from frappe.utils import cint, flt, get_datetime, get_first_day_of_week, getdate

from hrms.payroll.social_security import calculate_contribution, get_active_contribution_table

HOURS_PER_PERIOD = {
	"Daily": 8.0,
	"Weekly": 40.0,
	"Fortnightly": 80.0,
	"Bimonthly": 86.67,
	"Monthly": 173.33,
}

STANDARD_DAY_HOURS = 8.0
STANDARD_LUNCH_HOURS = 1.0

PAYROLL_FIELDS = ("hour_rate", "daily_pay", "ss_deduction", "tax_deduction", "net_daily_pay", "hours_paid")


def attendance_has_payroll_fields() -> bool:
	return frappe.db.has_column("Attendance", "daily_pay") and frappe.db.has_column("Attendance", "hour_rate")


def attendance_columns(*names) -> list[str]:
	return [name for name in names if name == "name" or frappe.db.has_column("Attendance", name)]


def pay_from_row(row) -> float:
	data = row if isinstance(row, dict) else {}
	pay = flt(data.get("daily_pay"))
	if pay:
		return pay
	hours = flt(data.get("working_hours"))
	rate = flt(data.get("hour_rate"))
	if not rate and data.get("employee") and data.get("attendance_date"):
		rate = get_hour_rate(data.get("employee"), data.get("attendance_date"))
	return flt(rate * hours, 2)


def week_bounds(day) -> tuple[date, date]:
	start = getdate(get_first_day_of_week(day))
	from frappe.utils import add_days

	return start, add_days(start, 6)


def get_assignment(employee: str, on_date):
	if not employee or not on_date:
		return None
	rows = frappe.get_all(
		"Salary Structure Assignment",
		filters={"employee": employee, "docstatus": 1, "from_date": ("<=", getdate(on_date))},
		fields=["name", "salary_structure", "base", "income_tax_slab", "company"],
		order_by="from_date desc",
		limit=1,
	)
	return rows[0] if rows else None


def get_hour_rate(employee: str, on_date) -> float:
	if not employee:
		return 0.0
	cache = frappe.flags.setdefault("hour_rate_cache", {})
	key = (employee, str(getdate(on_date) if on_date else ""))
	if key in cache:
		return cache[key]

	agent_hourly = flt(frappe.db.get_value("Employee", employee, "ctc"))
	if agent_hourly:
		cache[key] = flt(agent_hourly, 6)
		return cache[key]

	assignment = get_assignment(employee, on_date)
	hour_rate = 0.0
	frequency = "Weekly"
	base = 0.0
	if assignment:
		base = flt(assignment.base)
		if assignment.salary_structure and frappe.db.exists("Salary Structure", assignment.salary_structure):
			structure = frappe.get_cached_doc("Salary Structure", assignment.salary_structure)
			hour_rate = flt(structure.hour_rate)
			frequency = structure.payroll_frequency or frequency

	if hour_rate:
		cache[key] = flt(hour_rate, 6)
		return cache[key]

	period_hours = HOURS_PER_PERIOD.get(frequency, 40.0)
	if base and period_hours:
		cache[key] = flt(base / period_hours, 6)
		return cache[key]

	rate = (
		_hour_rate_from_salary_slip(employee)
		or _hour_rate_from_past_attendance(employee)
		or _hour_rate_from_company_structure(employee)
	)
	cache[key] = flt(rate, 6)
	return cache[key]


def _hour_rate_from_past_attendance(employee: str) -> float:
	if not employee or not attendance_has_payroll_fields():
		return 0.0
	rows = frappe.get_all(
		"Attendance",
		filters={"employee": employee, "docstatus": ("<", 2), "hour_rate": (">", 0)},
		fields=["hour_rate"],
		order_by="attendance_date desc",
		limit=1,
	)
	return flt(rows[0].hour_rate, 6) if rows else 0.0


def _hour_rate_from_company_structure(employee: str) -> float:
	company = frappe.db.get_value("Employee", employee, "company") if employee else None
	if not company or not frappe.db.table_exists("Salary Structure"):
		return 0.0
	rows = frappe.get_all(
		"Salary Structure",
		filters={"company": company, "docstatus": 1, "is_active": "Yes"},
		fields=["hour_rate", "is_default"],
		order_by="is_default desc, modified desc",
		limit=20,
	)
	for row in rows:
		if flt(row.hour_rate):
			return flt(row.hour_rate, 6)
	return 0.0


def _hour_rate_from_salary_slip(employee: str) -> float:
	if not employee or not frappe.db.table_exists("Salary Slip"):
		return 0.0
	slips = frappe.get_all(
		"Salary Slip",
		filters={"employee": employee, "docstatus": ("<", 2)},
		fields=["hour_rate", "gross_pay", "net_pay", "total_working_hours"],
		order_by="end_date desc",
		limit=1,
	)
	if not slips:
		return 0.0
	slip = slips[0]
	if flt(slip.hour_rate):
		return flt(slip.hour_rate, 6)
	hours = flt(slip.total_working_hours)
	pay = flt(slip.gross_pay) or flt(slip.net_pay)
	if hours and pay:
		return flt(pay / hours, 6)
	return 0.0


def _weekly_ss(employee: str, company: str | None, week_pay: float, week_start, week_end) -> float:
	if week_pay <= 0:
		return 0.0

	table = get_active_contribution_table(company, week_end)
	bands = None
	injury_employee = 0.0
	injury_employer = 2.60
	if table:
		bands = table.get("bands") or None
		injury_employee = flt(table.get("injury_only_employee_amount"))
		injury_employer = flt(table.get("injury_only_employer_amount"))

	emp_fields = ["date_of_birth"]
	if frappe.get_meta("Employee").has_field("receiving_ss_benefit"):
		emp_fields.append("receiving_ss_benefit")
	emp = frappe.db.get_value("Employee", employee, emp_fields, as_dict=True) or {}
	result = calculate_contribution(
		week_pay,
		"Weekly",
		week_start,
		week_end,
		date_of_birth=emp.get("date_of_birth"),
		receiving_ss_benefit=bool(emp.get("receiving_ss_benefit")),
		bands=bands,
		injury_only_employee_amount=injury_employee,
		injury_only_employer_amount=injury_employer,
	)
	return flt(result.get("employee_amount"), 2)


def _weekly_tax(employee: str, company: str | None, on_date, week_pay: float) -> float:
	from hrms.regional.belize.utils import employee_pays_income_tax

	if week_pay <= 0 or not employee_pays_income_tax(employee):
		return 0.0
	assignment = get_assignment(employee, on_date)
	slab_name = assignment.income_tax_slab if assignment else None
	if not slab_name:
		return 0.0

	from hrms.payroll.doctype.income_tax_slab.income_tax_slab import calculate_tax_by_tax_slab

	tax_slab = frappe.get_cached_doc("Income Tax Slab", slab_name)
	annual = flt(week_pay) * 52.0
	annual_tax, _other = calculate_tax_by_tax_slab(annual, tax_slab)
	return flt(flt(annual_tax) / 52.0, 2)


def week_attendance_rows(employee: str, on_date) -> list[dict]:
	start, end = week_bounds(on_date)
	fields = attendance_columns(
		"name", "attendance_date", "working_hours", "daily_pay", "hour_rate", "company"
	)
	return frappe.get_all(
		"Attendance",
		filters={
			"employee": employee,
			"attendance_date": ["between", [start, end]],
			"docstatus": ["<", 2],
		},
		fields=fields,
		order_by="attendance_date asc",
	)


def apply_daily_pay_to_doc(doc) -> None:
	"""Set hour rate and daily pay on a single Attendance doc."""
	ensure_working_hours_from_times(doc)
	if not attendance_has_payroll_fields():
		return
	if not doc.employee or not doc.attendance_date:
		return

	doc.hour_rate = get_hour_rate(doc.employee, doc.attendance_date)
	status = doc.status or ""

	# Leave uses hours-based pay only (no holiday statutory gift).
	if status in ("On Leave", "Half Day"):
		doc.daily_pay = flt(flt(doc.hour_rate) * flt(doc.working_hours), 2)
		return

	holiday = get_public_holiday_pay_context(doc.employee, doc.attendance_date)
	if holiday:
		hours = flt(doc.working_hours)
		has_clock = bool(getattr(doc, "in_time", None) or getattr(doc, "out_time", None))
		# Premium only when the employee actually clocked; otherwise statutory 8 × rate.
		worked = status != "Absent" and hours > 0 and has_clock
		if not worked:
			if hours <= 0:
				doc.working_hours = STANDARD_DAY_HOURS
			doc.daily_pay = calculate_holiday_daily_pay(doc.hour_rate, 0, holiday["premium_multiplier"])
			return
		doc.daily_pay = calculate_holiday_daily_pay(doc.hour_rate, hours, holiday["premium_multiplier"])
		return

	if status == "Absent":
		doc.daily_pay = 0
		doc.ss_deduction = 0
		doc.tax_deduction = 0
		doc.net_daily_pay = 0
		return

	doc.daily_pay = flt(flt(doc.hour_rate) * flt(doc.working_hours), 2)


def get_public_holiday_pay_context(employee: str, on_date) -> dict | None:
	"""Return pay context when `on_date` is a public holiday (not weekly off), else None."""
	if not employee or not on_date:
		return None
	try:
		from hrms.utils.holiday_list import get_holiday_list_for_employee

		holiday_list = get_holiday_list_for_employee(employee, raise_exception=False, as_on=on_date)
	except Exception:
		holiday_list = None
	if not holiday_list:
		return None

	on_date = getdate(on_date)
	is_public = frappe.db.exists(
		"Holiday",
		{"parent": holiday_list, "holiday_date": on_date, "weekly_off": 0},
	)
	if not is_public:
		return None

	tah = 0
	dt = 0
	meta = frappe.get_meta("Holiday List")
	if meta.has_field("pay_time_and_a_half"):
		tah = cint(frappe.db.get_value("Holiday List", holiday_list, "pay_time_and_a_half"))
	if meta.has_field("pay_double_time"):
		dt = cint(frappe.db.get_value("Holiday List", holiday_list, "pay_double_time"))
	# Prefer double time if both somehow set (validate should prevent this).
	if dt:
		premium = 1.0
		tah = 0
	elif tah:
		premium = 0.5
	else:
		premium = 0.0

	return {
		"holiday_list": holiday_list,
		"premium_multiplier": premium,
		"pay_time_and_a_half": bool(tah),
		"pay_double_time": bool(dt),
	}


def calculate_holiday_daily_pay(rate: float, hours: float, premium_multiplier: float) -> float:
	"""Holiday-plus-premium: 8h regular + premium on hours worked (or 8h if unworked)."""
	rate = flt(rate)
	hours = flt(hours)
	premium_multiplier = flt(premium_multiplier)
	base = STANDARD_DAY_HOURS * rate
	if hours <= 0:
		return flt(base, 2)
	if premium_multiplier <= 0:
		return flt(max(STANDARD_DAY_HOURS, hours) * rate, 2)
	return flt(base + (hours * premium_multiplier * rate), 2)


def ensure_paid_holiday_attendance(
	from_date,
	to_date,
	employee: str | None = None,
	department: str | None = None,
) -> list[str]:
	"""Create Present / 8h attendance for public holidays with no existing row."""
	from frappe.utils import add_days

	from_date = getdate(from_date)
	to_date = getdate(to_date)
	if not from_date or not to_date or to_date < from_date:
		return []

	# Require an employee or department filter to avoid mass-creating for every Active employee.
	if not employee and not department:
		return []

	employees = _employees_for_holiday_ensure(employee, department)
	service_dates = _employee_service_dates(employees)
	created = []
	for emp in employees:
		day, last = employment_window(emp, from_date, to_date, service_dates)
		if not day:
			continue
		while day <= last:
			ctx = get_public_holiday_pay_context(emp, day)
			if not ctx:
				day = add_days(day, 1)
				continue
			existing = frappe.db.exists(
				"Attendance",
				{"employee": emp, "attendance_date": day, "docstatus": ("<", 2)},
			)
			if existing:
				day = add_days(day, 1)
				continue
			doc = frappe.get_doc(
				{
					"doctype": "Attendance",
					"employee": emp,
					"attendance_date": day,
					"status": "Present",
					# 0 hours → apply_daily_pay treats as unworked statutory holiday (8 × rate).
					"working_hours": 0,
					"hours_paid": 0,
				}
			)
			try:
				doc.insert(ignore_permissions=True)
			except frappe.ValidationError:
				# One invalid day must not abort payroll/hours for everyone.
				frappe.clear_messages()
				day = add_days(day, 1)
				continue
			created.append(doc.name)
			day = add_days(day, 1)
	return created


def _employees_for_holiday_ensure(employee: str | None, department: str | None) -> list[str]:
	if employee:
		return [employee]
	filters = {"status": "Active"}
	if department:
		filters["department"] = department
	return frappe.get_all("Employee", filters=filters, pluck="name", order_by="name asc")


def _employee_service_dates(employees: list[str]) -> dict:
	employees = [name for name in (employees or []) if name]
	if not employees:
		return {}
	rows = frappe.get_all(
		"Employee",
		filters={"name": ("in", employees)},
		fields=["name", "date_of_joining", "relieving_date"],
		ignore_permissions=True,
	)
	return {row.name: row for row in rows}


def employment_window(employee: str, start_date, end_date, service_dates: dict | None = None):
	"""Clamp a date range to the days the agent was employed. None, None if none."""
	if not employee or not start_date or not end_date:
		return None, None
	start_date = getdate(start_date)
	end_date = getdate(end_date)
	info = (service_dates or {}).get(employee)
	if info is None:
		info = (
			frappe.db.get_value(
				"Employee",
				employee,
				["date_of_joining", "relieving_date"],
				as_dict=True,
			)
			or {}
		)
	joining = info.get("date_of_joining")
	relieving = info.get("relieving_date")
	if joining:
		joining = getdate(joining)
		if start_date < joining:
			start_date = joining
	if relieving:
		relieving = getdate(relieving)
		if end_date > relieving:
			end_date = relieving
	if start_date > end_date:
		return None, None
	return start_date, end_date


def _employee_employed_on(employee: str, day, service_dates: dict | None = None) -> bool:
	"""False when the day is before the agent joined or after they left."""
	start, _end = employment_window(employee, day, day, service_dates)
	return bool(start)


def filter_attendance_to_employment(rows: list) -> list:
	"""Drop attendance rows from before joining or after relieving."""
	if not rows:
		return rows
	employees = []
	for row in rows:
		emp = row.get("employee") if isinstance(row, dict) else getattr(row, "employee", None)
		if emp:
			employees.append(emp)
	service = _employee_service_dates(employees)
	kept = []
	for row in rows:
		emp = row.get("employee") if isinstance(row, dict) else getattr(row, "employee", None)
		day = row.get("attendance_date") if isinstance(row, dict) else getattr(row, "attendance_date", None)
		if emp and day and not _employee_employed_on(emp, day, service):
			continue
		kept.append(row)
	return kept


def allocate_week_deductions(employee: str, on_date, overlay: dict | None = None) -> None:
	"""Spread this week's SS and tax across the employee's attendance rows."""
	if not attendance_has_payroll_fields() or not employee or not on_date:
		return
	if frappe.flags.in_daily_pay_alloc:
		return

	frappe.flags.in_daily_pay_alloc = True
	try:
		start, end = week_bounds(on_date)
		rows = week_attendance_rows(employee, on_date)
		overlay = overlay or {}
		company = None
		week_pay = 0.0
		for row in rows:
			if row.name in overlay:
				row.update(overlay[row.name])
			week_pay += flt(row.get("daily_pay"))
			company = company or row.get("company")

		if not company:
			company = frappe.db.get_value("Employee", employee, "company")

		week_ss = _weekly_ss(employee, company, week_pay, start, end)
		week_tax = _weekly_tax(employee, company, on_date, week_pay)

		for row in rows:
			pay = flt(row.get("daily_pay"))
			share = (pay / week_pay) if week_pay else 0.0
			ss_amount = flt(week_ss * share, 2)
			tax_amount = flt(week_tax * share, 2)
			values = {
				"ss_deduction": ss_amount,
				"tax_deduction": tax_amount,
				"net_daily_pay": flt(pay - ss_amount - tax_amount, 2),
			}
			if overlay.get(row.name):
				continue
			frappe.db.set_value("Attendance", row.name, values, update_modified=False)
	finally:
		frappe.flags.in_daily_pay_alloc = False


def refresh_attendance_payroll(doc) -> dict:
	"""Apply pay + this day's share of weekly SS/tax onto `doc`."""
	apply_daily_pay_to_doc(doc)
	if not attendance_has_payroll_fields():
		return {
			"hour_rate": flt(getattr(doc, "hour_rate", 0)),
			"daily_pay": 0.0,
			"ss_deduction": 0.0,
			"tax_deduction": 0.0,
			"net_daily_pay": 0.0,
		}

	# Unpaid absent (non-holiday) — no SS/tax share.
	if (doc.status or "") == "Absent" and not flt(doc.daily_pay):
		return {
			"hour_rate": flt(getattr(doc, "hour_rate", 0)),
			"daily_pay": 0.0,
			"ss_deduction": 0.0,
			"tax_deduction": 0.0,
			"net_daily_pay": 0.0,
		}

	start, end = week_bounds(doc.attendance_date)
	rows = week_attendance_rows(doc.employee, doc.attendance_date)
	week_pay = 0.0
	company = doc.company
	for row in rows:
		pay = flt(doc.daily_pay) if row.name == doc.name else flt(row.get("daily_pay"))
		week_pay += pay
		company = company or row.get("company")

	if not any(row.name == doc.name for row in rows):
		week_pay += flt(doc.daily_pay)

	week_ss = _weekly_ss(doc.employee, company, week_pay, start, end)
	week_tax = _weekly_tax(doc.employee, company, doc.attendance_date, week_pay)
	pay = flt(doc.daily_pay)
	share = (pay / week_pay) if week_pay else 0.0
	doc.ss_deduction = flt(week_ss * share, 2)
	doc.tax_deduction = flt(week_tax * share, 2)
	doc.net_daily_pay = flt(pay - flt(doc.ss_deduction) - flt(doc.tax_deduction), 2)
	return {
		"hour_rate": flt(doc.hour_rate),
		"daily_pay": pay,
		"ss_deduction": flt(doc.ss_deduction),
		"tax_deduction": flt(doc.tax_deduction),
		"net_daily_pay": flt(doc.net_daily_pay),
	}


def on_attendance_validate(doc, method=None):
	refresh_attendance_payroll(doc)


def on_attendance_update(doc, method=None):
	if frappe.flags.in_daily_pay_alloc:
		return
	if not attendance_has_payroll_fields():
		return
	allocate_week_deductions(
		doc.employee,
		doc.attendance_date,
		overlay={
			doc.name: {
				"daily_pay": flt(doc.daily_pay),
				"company": doc.company,
			}
		},
	)


def _log_type(log) -> str:
	value = getattr(log, "log_type", None) if not isinstance(log, dict) else log.get("log_type")
	return (value or "IN").upper()


def _log_time(log):
	return getattr(log, "time", None) if not isinstance(log, dict) else log.get("time")


def _log_name(log) -> str | None:
	return getattr(log, "name", None) if not isinstance(log, dict) else log.get("name")


def _log_shift(log) -> str | None:
	return getattr(log, "shift", None) if not isinstance(log, dict) else log.get("shift")


def _as_datetime(value) -> datetime | None:
	"""Normalize clock values from MariaDB/Frappe (datetime, time, timedelta, or string)."""
	if value is None or value == "":
		return None
	if isinstance(value, datetime):
		if value.tzinfo is not None:
			value = value.replace(tzinfo=None)
		return value.replace(microsecond=0)
	if isinstance(value, timedelta):
		return datetime.combine(date.today(), (datetime.min + value).time())
	if isinstance(value, time):
		return datetime.combine(date.today(), value)
	if isinstance(value, date):
		return datetime.combine(value, time())
	parsed = get_datetime(value)
	if parsed is None:
		return None
	if isinstance(parsed, timedelta):
		return datetime.combine(date.today(), (datetime.min + parsed).time())
	if isinstance(parsed, datetime):
		if parsed.tzinfo is not None:
			parsed = parsed.replace(tzinfo=None)
		return parsed.replace(microsecond=0)
	return None


def _hours_between(start, end) -> float:
	"""Worked hours from an IN clock to an OUT clock (out - in). Overnight shifts wrap +1 day."""
	start_dt = _as_datetime(start)
	end_dt = _as_datetime(end)
	if not start_dt or not end_dt:
		return 0.0
	if end_dt < start_dt:
		end_dt += timedelta(days=1)
	hours = (end_dt - start_dt).total_seconds() / 3600.0
	return flt(hours, 2) if hours > 0 else 0.0


def shift_window_on_day(day, start_time, end_time) -> tuple[datetime | None, datetime | None]:
	"""Scheduled shift start and end on `day`. Overnight shifts end the next day."""
	start = _combine_shift_time(day, start_time)
	end = _combine_shift_time(day, end_time)
	if start and end and end <= start:
		end += timedelta(days=1)
	return start, end


def _combine_shift_time(day, value) -> datetime | None:
	parsed = _as_datetime(value)
	if not parsed:
		return None
	return datetime.combine(getdate(day), parsed.time())


def shift_window_from_logs(logs, day, shift_name: str | None = None) -> tuple[datetime | None, datetime | None]:
	"""Prefer the punch's stored shift window, then the Shift Type clock times."""
	for log in logs or []:
		start = _log_value(log, "shift_start")
		end = _log_value(log, "shift_end")
		if start and end:
			start_dt = _as_datetime(start)
			end_dt = _as_datetime(end)
			if start_dt and end_dt and end_dt <= start_dt:
				end_dt += timedelta(days=1)
			return start_dt, end_dt

	shift_name = shift_name or next((_log_shift(log) for log in (logs or []) if _log_shift(log)), None)
	if not shift_name or not frappe.db.exists("Shift Type", shift_name):
		return None, None
	start_time, end_time = frappe.db.get_value("Shift Type", shift_name, ["start_time", "end_time"])
	return shift_window_on_day(day, start_time, end_time)


def scheduled_work_window(
	employee: str | None,
	day,
	logs=None,
	shift_name: str | None = None,
) -> tuple[datetime | None, datetime | None]:
	"""Shift Type window, or a floor worker's 8–5 style schedule when they have no shift."""
	employee = employee or next(
		(_log_value(log, "employee") for log in (logs or []) if _log_value(log, "employee")),
		None,
	)
	if employee:
		try:
			from hrms.hr.floor_workers import effective_times, is_floor_worker

			if is_floor_worker(employee):
				times = frappe.get_cached_value(
					"Employee",
					employee,
					["floor_worker_start_time", "floor_worker_end_time"],
					as_dict=True,
				)
				start_time, end_time = effective_times(times or {})
				start, end = shift_window_on_day(day, start_time, end_time)
				if start and end:
					return start, end
		except Exception:
			frappe.log_error(title="Floor worker schedule window failed")

	start, end = shift_window_from_logs(logs, day, shift_name)
	if start and end:
		return start, end
	if employee and not shift_name:
		shift_name = frappe.db.get_value("Employee", employee, "default_shift")
		if shift_name and frappe.db.exists("Shift Type", shift_name):
			start_time, end_time = frappe.db.get_value("Shift Type", shift_name, ["start_time", "end_time"])
			return shift_window_on_day(day, start_time, end_time)
	return None, None


def unpaid_lunch_hours(raw_hours, shift_start=None, shift_end=None) -> float:
	"""Unpaid lunch for a single IN/OUT that never punched the break.

	A 8:00–17:00 schedule is 9 hours on the clock and 8 paid hours. If the shift
	window is missing or already 8 hours, a 9-hour single pair still drops 1 hour.
	"""
	hours = flt(raw_hours, 2)
	lunch = 0.0
	if shift_start and shift_end:
		lunch = flt(max(_hours_between(shift_start, shift_end) - STANDARD_DAY_HOURS, 0.0), 2)
	if lunch <= 0 and hours > STANDARD_DAY_HOURS:
		lunch = flt(min(hours - STANDARD_DAY_HOURS, STANDARD_LUNCH_HOURS), 2)
	return lunch


def credited_hours_for_pairs(pairs, raw_hours, shift_start, shift_end) -> float:
	"""Single IN/OUT on a day longer than 8 hours drops unpaid lunch.

	A 6:45–3:45 shift is 9 hours on the clock and 8 paid hours. Arriving at 7:00 and
	leaving at 4:00 still covers that 8 hours. A punched lunch is already excluded
	from pair hours and is not deducted again.
	"""
	all_pairs = list(pairs or [])
	completed = [pair for pair in all_pairs if not pair.get("open")]
	hours = flt(raw_hours, 2)
	if len(all_pairs) != 1 or len(completed) != 1:
		return hours
	lunch = unpaid_lunch_hours(hours, shift_start, shift_end)
	if lunch <= 0:
		return hours
	return flt(max(hours - lunch, 0.0), 2)


def apply_single_pair_lunch(
	result: dict,
	logs,
	day,
	shift_name: str | None = None,
	employee: str | None = None,
) -> float:
	"""Write credited hours back onto a one-pair day. Multi-pair days stay unchanged."""
	start, end = scheduled_work_window(employee, day, logs, shift_name)
	credited = credited_hours_for_pairs(result.get("pairs"), result.get("working_hours"), start, end)
	completed = [pair for pair in result.get("pairs") or [] if not pair.get("open")]
	if len(completed) == 1:
		completed[0]["hours"] = credited
		result["pair_hours"] = credited
	result["working_hours"] = credited
	return credited


def punch_is_late(in_time, shift_start, shift_name: str | None) -> int | None:
	"""1 when the first IN is after shift start plus the shift's grace period."""
	from hrms.hr.late_entry import late_entry_grace_for_shift, system_late_entry_defaults

	if not in_time or not shift_start:
		return None
	enabled, grace = (
		late_entry_grace_for_shift(shift_name)
		if shift_name
		else system_late_entry_defaults()
	)
	if not enabled:
		return 0
	deadline = _as_datetime(shift_start) + timedelta(minutes=cint(grace))
	return 1 if _as_datetime(in_time) > deadline else 0


def _log_value(log, field):
	return getattr(log, field, None) if not isinstance(log, dict) else log.get(field)


def ensure_working_hours_from_times(doc) -> float:
	"""Fill working_hours from in/out when it was left at 0."""
	if (getattr(doc, "status", None) or "") in ("Absent", "On Leave"):
		return flt(getattr(doc, "working_hours", 0))
	hours = flt(getattr(doc, "working_hours", 0))
	if hours:
		return hours
	hours = _hours_between(getattr(doc, "in_time", None), getattr(doc, "out_time", None))
	if hours:
		start = end = None
		if getattr(doc, "shift", None) and getattr(doc, "attendance_date", None):
			start, end = scheduled_work_window(
				getattr(doc, "employee", None),
				doc.attendance_date,
				shift_name=doc.shift,
			)
		hours = credited_hours_for_pairs([{"hours": hours, "open": False}], hours, start, end)
		doc.working_hours = hours
	return hours


def pair_checkin_logs(logs: list) -> dict:
	"""Pair consecutive IN/OUT punches. Break time between OUT and the next IN is unpaid.

	Returns:
	  pairs: list of {in_time, out_time, hours, in_log, out_log, open}
	  in_time / out_time: first IN and last OUT (or None while still clocked in)
	  pair_hours: sum of completed pair durations
	  working_hours: pair_hours (lunch/break gaps are excluded)
	"""
	ordered = sorted(
		[log for log in (logs or []) if _log_time(log)],
		key=lambda row: (_as_datetime(_log_time(row)) or datetime.min, _log_name(row) or ""),
	)
	pairs: list[dict] = []
	pending_in = None

	for log in ordered:
		log_type = _log_type(log)
		when = _log_time(log)
		if log_type == "IN":
			if pending_in is None:
				pending_in = log
			# Extra IN without OUT is ignored; keep earliest open IN.
			continue
		if log_type == "OUT" and pending_in is not None:
			in_when = _log_time(pending_in)
			hours = _hours_between(in_when, when)
			pairs.append(
				{
					"in_time": in_when,
					"out_time": when,
					"hours": hours,
					"in_log": _log_name(pending_in),
					"out_log": _log_name(log),
					"open": False,
				}
			)
			pending_in = None

	if pending_in is not None:
		pairs.append(
			{
				"in_time": _log_time(pending_in),
				"out_time": None,
				"hours": 0.0,
				"in_log": _log_name(pending_in),
				"out_log": None,
				"open": True,
			}
		)

	completed = [pair for pair in pairs if not pair["open"]]
	pair_hours = flt(sum(flt(pair["hours"]) for pair in completed), 2)
	working_hours = pair_hours

	ins = [row for row in ordered if _log_type(row) == "IN" and _log_time(row)]
	outs = [row for row in ordered if _log_type(row) == "OUT" and _log_time(row)]
	in_time = _log_time(ins[0]) if ins else None
	# Keep out_time blank while still clocked in (open trailing IN).
	out_time = None if any(pair["open"] for pair in pairs) else (_log_time(outs[-1]) if outs else None)

	return {
		"pairs": pairs,
		"in_time": in_time,
		"out_time": out_time,
		"pair_hours": pair_hours,
		"working_hours": working_hours,
	}


def _hours_from_logs(logs: list[dict]) -> tuple:
	"""Compatibility wrapper: first IN, last OUT (blank if open), pair-sum hours."""
	result = pair_checkin_logs(logs)
	return result["in_time"], result["out_time"], result["working_hours"]


def get_day_checkins(employee: str, day) -> list[dict]:
	day = getdate(day)
	return frappe.get_all(
		"Employee Checkin",
		filters={"employee": employee, "time": ["between", [f"{day} 00:00:00", f"{day} 23:59:59"]]},
		fields=["name", "log_type", "time", "shift", "shift_start", "shift_end", "attendance"],
		order_by="time asc",
	)


def _row_hours_for_scale(row) -> float:
	hours = flt(row.get("working_hours") if isinstance(row, dict) else getattr(row, "working_hours", 0))
	if hours:
		return hours
	return flt(ensure_working_hours_from_times(row))


def _scaled_hours_for_week(employee: str, week_start, target: float) -> dict[str, float]:
	"""Map attendance name to hours so the week sums to the typed payroll total."""
	start, end = week_bounds(week_start)
	fields = ["name", "working_hours", "status", "attendance_date", "daily_pay"]
	if frappe.db.has_column("Attendance", "in_time"):
		fields.extend(["in_time", "out_time"])
	stored = frappe.get_all(
		"Attendance",
		filters={
			"employee": employee,
			"attendance_date": ["between", [start, end]],
			"docstatus": ["<", 2],
		},
		fields=fields,
		order_by="attendance_date asc, name asc",
	)
	weights = [(row.name, max(_row_hours_for_scale(row), 0.0)) for row in stored]
	total = flt(sum(weight for _name, weight in weights), 2)
	target = flt(target, 2)
	scaled: dict[str, float] = {}
	if not weights:
		return scaled
	if total <= 0:
		for name, _weight in weights:
			scaled[name] = 0.0
		scaled[weights[-1][0]] = target
		return scaled

	running = 0.0
	last_name = None
	for name, weight in weights:
		if weight <= 0:
			scaled[name] = 0.0
			continue
		last_name = name
		scaled[name] = flt(weight * target / total, 2)
		running = flt(running + scaled[name], 2)
	if last_name is not None:
		scaled[last_name] = flt(scaled[last_name] + (target - running), 2)
	return scaled


def apply_approved_week_hours(employee: str, rows: list) -> list:
	"""Replace in-memory working hours with a typed week total when one is saved.

	Clock rows stay in the database. Payroll math uses the scaled hours.
	"""
	if not employee or not rows or not frappe.db.table_exists("Approved Week Hours"):
		return rows

	starts = []
	for row in rows:
		day = row.get("attendance_date") if isinstance(row, dict) else getattr(row, "attendance_date", None)
		if day:
			starts.append(week_bounds(day)[0])
	if not starts:
		return rows

	overrides = {
		getdate(rec.week_start): flt(rec.hours)
		for rec in frappe.get_all(
			"Approved Week Hours",
			filters={"employee": employee, "week_start": ["in", list(set(starts))]},
			fields=["week_start", "hours"],
			ignore_permissions=True,
		)
	}
	if not overrides:
		return rows

	scaled_by_week = {
		start: _scaled_hours_for_week(employee, start, target) for start, target in overrides.items()
	}
	for row in rows:
		day = row.get("attendance_date") if isinstance(row, dict) else getattr(row, "attendance_date", None)
		name = row.get("name") if isinstance(row, dict) else getattr(row, "name", None)
		if not day or not name:
			continue
		scaled = scaled_by_week.get(week_bounds(day)[0])
		if not scaled or name not in scaled:
			continue
		if isinstance(row, dict):
			row["working_hours"] = scaled[name]
			row["_week_override"] = 1
		else:
			row.working_hours = scaled[name]
			row._week_override = 1
	return rows


def payroll_hours_for_period(employee: str, start_date, end_date) -> float:
	"""Hours payroll should pay between two dates, honoring week overrides and manual days."""
	if not employee or not start_date or not end_date:
		return 0.0
	start_date, end_date = employment_window(employee, start_date, end_date)
	if not start_date:
		return 0.0
	fields = ["name", "employee", "attendance_date", "working_hours", "status", "daily_pay"]
	if frappe.db.has_column("Attendance", "in_time"):
		fields.extend(["in_time", "out_time"])
	rows = filter_attendance_to_employment(
		frappe.get_all(
			"Attendance",
			filters={
				"employee": employee,
				"attendance_date": ["between", [start_date, end_date]],
				"docstatus": ["<", 2],
			},
			fields=fields,
			order_by="attendance_date asc, name asc",
		)
	)
	apply_approved_week_hours(employee, rows)
	total = 0.0
	for row in rows:
		if (row.get("status") or "") == "Absent":
			continue
		total += flt(row.working_hours) or flt(ensure_working_hours_from_times(row))
	return flt(total, 2)


def resync_attendance_from_day_logs(employee: str, day, attendance_name: str | None = None) -> str | None:
	"""Recompute Attendance times/hours from the day's checkins (completed pair sum)."""
	day = getdate(day)
	if not _employee_employed_on(employee, day):
		return attendance_name
	logs = get_day_checkins(employee, day)
	result = pair_checkin_logs(logs)
	existing = attendance_name or frappe.db.get_value(
		"Attendance",
		{"employee": employee, "attendance_date": day, "docstatus": ("<", 2)},
		"name",
	)
	shift = next((_log_shift(log) for log in logs if _log_shift(log)), None)
	if existing and not shift:
		shift = frappe.db.get_value("Attendance", existing, "shift")
	apply_single_pair_lunch(result, logs, day, shift, employee=employee)
	window_start, _window_end = scheduled_work_window(employee, day, logs, shift)
	late_entry = punch_is_late(result.get("in_time"), window_start, shift)

	frappe.flags.in_daily_pay_sync = True
	try:
		if not logs:
			if existing:
				doc = frappe.get_doc("Attendance", existing)
				if doc.docstatus == 1:
					doc.cancel()
				elif doc.docstatus == 0:
					doc.delete()
			return None

		if existing:
			doc = frappe.get_doc("Attendance", existing)
			if doc.docstatus == 2:
				return existing
			keep_manual_hours = bool(doc.meta.has_field("manual_hours") and cint(doc.get("manual_hours")))
			updates = {
				"in_time": result["in_time"],
				"out_time": result["out_time"],
				"status": "Present" if doc.status not in ("On Leave", "Half Day") else doc.status,
			}
			if not keep_manual_hours:
				updates["working_hours"] = result["working_hours"]
			if late_entry is not None:
				updates["late_entry"] = late_entry
			if shift and not doc.shift:
				updates["shift"] = shift
			if doc.docstatus == 1:
				frappe.db.set_value("Attendance", existing, updates, update_modified=False)
				doc.reload()
				refresh_attendance_payroll(doc)
				frappe.db.set_value(
					"Attendance",
					existing,
					{
						"hour_rate": doc.hour_rate,
						"daily_pay": doc.daily_pay,
						"ss_deduction": doc.ss_deduction,
						"tax_deduction": doc.tax_deduction,
						"net_daily_pay": doc.net_daily_pay,
					},
					update_modified=False,
				)
				allocate_week_deductions(doc.employee, doc.attendance_date)
			else:
				doc.update(updates)
				doc.save(ignore_permissions=True)
			for log in logs:
				if not log.get("attendance"):
					frappe.db.set_value(
						"Employee Checkin", log.name, "attendance", existing, update_modified=False
					)
			return existing

		doc = frappe.get_doc(
			{
				"doctype": "Attendance",
				"employee": employee,
				"attendance_date": day,
				"status": "Present",
				"in_time": result["in_time"],
				"out_time": result["out_time"],
				"working_hours": result["working_hours"],
				"shift": shift,
				"late_entry": late_entry or 0,
				"hours_paid": 0,
			}
		)
		doc.insert(ignore_permissions=True)
		for log in logs:
			frappe.db.set_value("Employee Checkin", log.name, "attendance", doc.name, update_modified=False)
		return doc.name
	finally:
		frappe.flags.in_daily_pay_sync = False


def sync_attendance_from_checkin(checkin) -> str | None:
	"""Create or update today's attendance when an agent punches, then recalc pay."""
	if not checkin or not checkin.employee or not checkin.time:
		return None
	if frappe.flags.in_daily_pay_sync:
		return getattr(checkin, "attendance", None)

	day = getdate(checkin.time)
	existing = checkin.attendance or frappe.db.get_value(
		"Attendance",
		{"employee": checkin.employee, "attendance_date": day, "docstatus": ("<", 2)},
		"name",
	)
	return resync_attendance_from_day_logs(checkin.employee, day, attendance_name=existing)


def on_employee_checkin(doc, method=None):
	if frappe.flags.in_test and not frappe.flags.get("apply_daily_pay"):
		return
	try:
		sync_attendance_from_checkin(doc)
	except Exception:
		frappe.log_error(title="Daily pay punch sync failed")
