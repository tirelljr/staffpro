# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

import frappe
from frappe import _
from frappe.query_builder import Criterion
from frappe.query_builder.functions import Sum
from frappe.utils import (
	add_days,
	add_to_date,
	cint,
	flt,
	formatdate,
	get_datetime,
	get_first_day,
	get_last_day,
	getdate,
	now_datetime,
)

from erpnext.accounts.utils import build_qb_match_conditions

PERIOD_DAYS = {
	"weekly": 7,
	"monthly": 30,
	"yearly": 365,
}

FALLBACK_LIMIT = 5
PAYROLL_LIMIT = 8
RELATIVE_FILTER_OPS = {"Timespan"}
SPARKLINE_POINTS = 6
KPI_PERIODS = {
	"day": {"interval": "Daily", "label": "Today"},
	"week": {"interval": "Weekly", "label": "This Week"},
	"month": {"interval": "Monthly", "label": "This Month"},
	"year": {"interval": "Yearly", "label": "This Year"},
}
DATE_FIELD_CANDIDATES = (
	"attendance_date",
	"posting_date",
	"offer_date",
	"date_of_joining",
	"relieving_date",
	"boarding_begins_on",
	"transfer_date",
	"promotion_date",
	"from_date",
	"start_date",
	"start_time",
	"end_date",
	"time",
	"holiday_date",
)
SNAPSHOT_DATE_FIELDS = {"date_of_joining"}
CHART_PERIODS = {
	"day": {"interval": "Daily", "label": "Today"},
	"week": {"interval": "Weekly", "label": "This Week"},
	"month": {"interval": "Monthly", "label": "This Month"},
	"custom": {"interval": "Daily", "label": "Custom"},
}
OVERLAP_START_FIELDS = {"from_date", "start_date", "start_time"}
OVERLAP_END_FIELDS = {"to_date", "end_date", "end_time"}


@frappe.whitelist()
def get_number_card_sparklines(card_names: str | list | None = None, points: int = SPARKLINE_POINTS) -> dict:
	"""Return period series for dashboard KPI mini-charts."""
	if isinstance(card_names, str):
		card_names = frappe.parse_json(card_names)
	if not card_names:
		return {}

	points = max(3, min(int(points or SPARKLINE_POINTS), 12))
	out = {}
	for name in card_names:
		if not name or not frappe.db.exists("Number Card", name):
			continue
		try:
			out[name] = _sparkline_for_card(name, points)
		except Exception:
			frappe.log_error(title=f"KPI sparkline failed: {name}")
			out[name] = {"values": [], "kind": "bars"}
	return out


@frappe.whitelist()
def get_number_card_period(card_name: str, period: str = "month") -> dict:
	"""Recalculate a dashboard KPI for day, week, month, or year."""
	period = _normalize_kpi_period(period)
	spec = KPI_PERIODS[period]
	if not card_name or not frappe.db.exists("Number Card", card_name):
		return {"supported": False, "period": period, "label": _(spec["label"])}

	doc = frappe.get_cached_doc("Number Card", card_name)

	if doc.type == "Custom" and (doc.method or "").endswith("get_upcoming_holidays"):
		start, end = _period_bounds(spec["interval"], 0)
		prev_start, prev_end = _period_bounds(spec["interval"], 1)
		current = _holiday_count(start, end)
		previous = _holiday_count(prev_start, prev_end)
		return _kpi_period_payload(doc, period, current, previous)

	if doc.type != "Document Type" or not doc.document_type:
		return {"supported": False, "period": period, "label": _(spec["label"])}

	prepared = _prepare_card_period_filters(doc, period)
	current = _aggregate_card_value(doc, prepared["current"])
	previous = _aggregate_card_value(doc, prepared["previous"])
	values = [
		_aggregate_card_value(doc, prepared["for_offset"](offset))
		for offset in range(SPARKLINE_POINTS - 1, -1, -1)
	]
	payload = _kpi_period_payload(doc, period, current, previous)
	payload["sparkline"] = {"values": values, "kind": "bars", "interval": spec["interval"]}
	return payload


@frappe.whitelist()
def get_dashboard_chart_period(
	chart_name: str,
	period: str = "month",
	from_date: str | None = None,
	to_date: str | None = None,
) -> dict:
	"""Return live dashboard chart data for today, this week, this month, or a custom range."""
	period = _normalize_chart_period(period)
	start, end = _chart_period_bounds(period, from_date, to_date)
	label = _chart_period_label(period, start, end)
	if not chart_name:
		return {"supported": False, "period": period, "label": label}

	try:
		doc = _resolve_dashboard_chart(chart_name)
	except Exception:
		return {"supported": False, "period": period, "label": label}

	if not doc:
		return {"supported": False, "period": period, "label": label}

	time_interval = _chart_time_interval(period, start, end, doc)
	filters = _prepare_chart_period_filters(doc, start, end, time_interval)
	data = _fetch_dashboard_chart_data(doc, filters, start, end, time_interval)
	data = _merge_live_floor_attendance(doc, data, start, end)
	return {
		"supported": True,
		"chart_name": doc.name,
		"period": period,
		"label": label,
		"from_date": str(start),
		"to_date": str(end),
		"time_interval": time_interval,
		"chart_type": doc.type,
		"custom_options": _chart_custom_options(doc),
		"data": data,
		"empty": _chart_is_empty(data),
	}


def _normalize_kpi_period(period: str) -> str:
	key = str(period or "month").strip().lower()
	aliases = {
		"today": "day",
		"this day": "day",
		"daily": "day",
		"this week": "week",
		"weekly": "week",
		"this month": "month",
		"monthly": "month",
		"this year": "year",
		"yearly": "year",
	}
	key = aliases.get(key, key)
	return key if key in KPI_PERIODS else "month"


def _kpi_period_payload(doc, period: str, current: float, previous: float) -> dict:
	spec = KPI_PERIODS[period]
	return {
		"supported": True,
		"period": period,
		"label": _(spec["label"]),
		"value": current,
		"previous": previous,
		"percent": _percent_change(current, previous),
		"formatted_value": _format_kpi_value(doc, current),
	}


def _percent_change(current: float, previous: float) -> float:
	if not previous:
		return 100.0 if current else 0.0
	return flt(((current - previous) / abs(previous)) * 100, 1)


def _format_kpi_value(doc, value) -> str:
	amount = flt(value)
	if (doc.function or "Count") == "Count":
		return frappe.format_value(cint(amount), {"fieldtype": "Int"})
	return frappe.format_value(amount, {"fieldtype": "Float", "precision": 2})


def _prepare_card_period_filters(doc, period: str) -> dict:
	spec = KPI_PERIODS[_normalize_kpi_period(period)]
	doctype = doc.document_type
	base, date_field, overlap = _split_card_filters(doc)

	def filters_for(offset: int):
		start, end = _period_bounds(spec["interval"], offset)
		rows = list(base)
		if overlap:
			start_field, end_field = overlap
			rows.append([doctype, start_field, "<=", str(end)])
			rows.append([doctype, end_field, ">=", str(start)])
		else:
			rows.append([doctype, date_field, "between", [str(start), str(end)]])
		return rows

	return {
		"current": filters_for(0),
		"previous": filters_for(1),
		"for_offset": filters_for,
		"date_field": date_field,
		"overlap": overlap,
	}


def _split_card_filters(doc):
	raw_filters = frappe.parse_json(doc.filters_json or "[]") or []
	if isinstance(raw_filters, dict):
		raw_filters = []
	dynamic_filters = _resolve_dynamic_filters(doc.dynamic_filters_json)
	base = []
	date_field = None
	overlap_start = None
	overlap_end = None

	for row in list(raw_filters) + list(dynamic_filters):
		if not isinstance(row, (list, tuple)) or len(row) < 4:
			continue
		_doctype, field, op, value = row[0], row[1], row[2], row[3]
		op_name = str(op or "")
		if op_name in RELATIVE_FILTER_OPS or _looks_like_timespan(value):
			date_field = field or date_field
			continue
		if op_name.lower() == "between":
			date_field = field or date_field
			continue
		if field in OVERLAP_START_FIELDS and op_name in {"<=", "<"}:
			overlap_start = field
			continue
		if field in OVERLAP_END_FIELDS and op_name in {">=", ">"}:
			overlap_end = field
			continue
		if field == "company" and (value is None or value == ""):
			continue
		base.append(list(row))

	overlap = (overlap_start, overlap_end) if overlap_start and overlap_end else None
	if not overlap and not date_field:
		date_field = _infer_date_field(doc.document_type)
	return base, date_field or "creation", overlap


def _infer_date_field(doctype: str) -> str:
	try:
		meta = frappe.get_meta(doctype)
	except Exception:
		return "creation"
	for name in DATE_FIELD_CANDIDATES:
		if meta.has_field(name):
			return name
	return "creation"


def _holiday_count(start, end) -> float:
	from erpnext import get_default_company
	from erpnext.setup.doctype.employee.employee import get_holiday_list_for_employee

	from hrms.utils.holiday_list import get_assigned_holiday_list

	employee = frappe.get_value("Employee", {"user_id": frappe.session.user}, "name")
	if employee:
		holiday_list = get_holiday_list_for_employee(employee, raise_exception=False, as_on=getdate())
	else:
		holiday_list = get_assigned_holiday_list(get_default_company(), as_on=getdate())
	if not holiday_list:
		return 0.0
	return flt(frappe.db.count("Holiday", {"parent": holiday_list, "holiday_date": ("between", (start, end))}))


@frappe.whitelist()
def get_upcoming_celebrations(
	period: str = "weekly", company: str | None = None, event_type: str | None = None
) -> dict:
	"""Return upcoming employee birthdays and work anniversaries for the desk dashboard."""
	company = company or frappe.defaults.get_user_default("Company")
	if not company:
		return {"events": [], "fallback": False}

	days = PERIOD_DAYS.get(period, PERIOD_DAYS["weekly"])
	today = getdate()
	end_date = add_days(today, days - 1)

	employees = _get_active_employees(company)
	all_events = _collect_employee_events(employees, today)

	if event_type and event_type != "all":
		all_events = [event for event in all_events if event["event_type"] == event_type]

	period_events = [event for event in all_events if today <= event["event_date"] <= end_date]
	if period_events:
		return {"events": period_events, "fallback": False}

	future_events = [event for event in all_events if event["event_date"] > end_date]
	return {
		"events": future_events[:FALLBACK_LIMIT],
		"fallback": bool(future_events),
	}


@frappe.whitelist()
def get_upcoming_payroll(period: str = "monthly", company: str | None = None) -> dict:
	"""Return agent payroll rows for the People dashboard panel."""
	company = company or frappe.defaults.get_user_default("Company")
	if not company:
		return {"rows": [], "period_label": "", "start_date": None, "end_date": None}

	start_date, end_date = _payroll_period_bounds(period)
	rows = _get_payroll_rows(company, start_date, end_date)
	return {
		"rows": rows[:PAYROLL_LIMIT],
		"period_label": _payroll_period_label(start_date, end_date),
		"start_date": start_date,
		"end_date": end_date,
	}


PAYROLL_BOARD_MONTHS = 6
PAYROLL_DEPT_LIMIT = 6
BONUS_EARNING_CATEGORIES = {"Bonus", "Incentive"}
OVERTIME_EARNING_CATEGORIES = {"Overtime"}


@frappe.whitelist()
def get_payroll_board(
	from_date: str | None = None,
	to_date: str | None = None,
	company: str | None = None,
	department: str | None = None,
	months: int | str | None = None,
) -> dict:
	"""Salary, overtime, and department totals for the Payroll dashboard."""
	from hrms.hr.role_access import can_see

	if not can_see("see_agent_salary"):
		frappe.throw(_("You cannot view payroll amounts."), frappe.PermissionError)
	company = company or frappe.defaults.get_user_default("Company")
	department = department or None
	currency = frappe.db.get_value("Company", company, "default_currency") if company else None
	periods = _payroll_board_periods(company) if company else []
	start_date, end_date = _payroll_board_dates(from_date, to_date, company, periods)
	prev_start, prev_end = _previous_pay_period(start_date, company, periods, end_date)
	trend_periods = _trend_pay_periods(periods, start_date, end_date, months)

	if not company:
		return _empty_payroll_board(start_date, end_date, currency, periods)

	fetch_start = start_date
	if trend_periods:
		fetch_start = min(fetch_start, getdate(trend_periods[0]["from_date"]))
	fetch_start = min(fetch_start, prev_start)
	slips = _fetch_board_slips(company, fetch_start, end_date, department)
	splits = _earning_splits_for_slips([slip.name for slip in slips])
	attendance_index = _attendance_pay_dates(company, fetch_start, end_date)
	bonus_index = _additional_salary_bonus_index(company, fetch_start, end_date)
	rows = [
		_build_payroll_board_row(
			slip,
			splits.get(slip.name) or {},
			currency,
			attendance_pay=_pay_in_range(attendance_index, slip.employee, slip.start_date, slip.end_date),
			extra_bonus=_bonus_in_range(bonus_index, slip.employee, slip.start_date, slip.end_date),
		)
		for slip in slips
	]

	current_rows = [row for row in rows if _row_overlaps_range(row, start_date, end_date)]
	previous_rows = [row for row in rows if _row_overlaps_range(row, prev_start, prev_end)]
	employees = _get_active_employees(company)
	if department:
		employees = [emp for emp in employees if emp.department == department]

	kpis = _payroll_board_kpis(current_rows, previous_rows, len(employees), currency)
	trend = _payroll_board_trend(rows, trend_periods, currency)
	departments = _payroll_board_departments(current_rows, currency, previous_rows)
	payload = {
		"from_date": str(start_date),
		"to_date": str(end_date),
		"period_label": _payroll_board_period_label(start_date, end_date),
		"change_label": _("from last period"),
		"currency": currency,
		"kpis": kpis,
		"trend": trend,
		"departments": departments,
		"rows": current_rows,
		"periods": periods,
		"filter_departments": _payroll_board_filter_departments(employees, current_rows),
	}
	if not can_see("see_social_security"):
		for row in payload["rows"]:
			row["ss_contribution"] = None
	return payload


@frappe.whitelist()
def get_upcoming_absences(period: str = "monthly", company: str | None = None) -> dict:
	"""Return upcoming leave applications for the HR dashboard panel."""
	company = company or frappe.defaults.get_user_default("Company")
	if not company:
		return {"rows": [], "period_label": "", "start_date": None, "end_date": None}

	start_date, end_date = _payroll_period_bounds(period)
	rows = _get_absence_rows(company, start_date, end_date)
	return {
		"rows": rows[:PAYROLL_LIMIT],
		"period_label": _payroll_period_label(start_date, end_date),
		"start_date": start_date,
		"end_date": end_date,
	}


ATTENDANCE_PRESENT_STATUSES = {"Present", "Half Day", "Work From Home"}


@frappe.whitelist()
def get_attendance_board(attendance_date: str | None = None, department: str | None = None) -> dict:
	"""Daily attendance roster for the People dashboard. Always the present day."""
	from hrms.hr.page.in_out_today.in_out_today import get_in_out_today

	day = getdate()
	department = department or None
	current = get_in_out_today(department=department, attendance_date=str(day))
	previous = get_in_out_today(department=department, attendance_date=str(add_days(day, -1)))
	rows = _attendance_board_rows(current.get("details") or [], day)
	prev_rows = _attendance_board_rows(previous.get("details") or [], add_days(day, -1))
	paid_leave = _paid_leave_request_count([row["employee"] for row in rows], day)
	prev_paid_leave = _paid_leave_request_count([row["employee"] for row in prev_rows], add_days(day, -1))
	return {
		"date": str(day),
		"date_label": day.strftime("%d %b, %Y").lstrip("0").replace(" 0", " "),
		"departments": current.get("departments") or [],
		"kpis": _attendance_board_kpis(rows, paid_leave, prev_rows, prev_paid_leave),
		"rows": rows,
	}


def _attendance_board_status(row: dict) -> str:
	clocked_in = bool(
		row.get("in_time")
		or row.get("status") == "IN"
		or (row.get("attendance_status") or "") in ATTENDANCE_PRESENT_STATUSES
	)
	if clocked_in and row.get("late"):
		return "late"
	if clocked_in:
		return "present"
	return "absent"


def _format_overtime_label(hours) -> str:
	value = flt(hours)
	if value <= 0:
		return "0h"
	if abs(value - round(value)) < 0.05:
		return f"{int(round(value))}h"
	return f"{flt(value, 1)}h"


def _attendance_board_rows(details: list[dict], day) -> list[dict]:
	if not details:
		return []

	employee_ids = [row["employee"] for row in details if row.get("employee")]
	extra = _employee_board_fields(employee_ids)
	day_stats = _day_checkin_stats_by_employee(employee_ids, day)
	date_label = getdate(day).strftime("%d/%m")
	rows = []
	for detail in details:
		employee = detail.get("employee")
		info = extra.get(employee) or {}
		stats = day_stats.get(employee) or {}
		worked = flt(stats.get("hours"))
		ot_hours = _daily_overtime_hours(worked)
		status = _attendance_board_status(detail)
		rows.append(
			{
				"employee": employee,
				"employee_name": detail.get("employee_name") or employee,
				"image": detail.get("image") or "",
				"designation": info.get("designation") or "",
				"department": detail.get("department") or "",
				"hours_worked": worked,
				"hours_worked_label": _format_overtime_label(worked),
				"status": status,
				"status_label": _(status.upper()),
				"date": str(getdate(day)),
				"date_label": date_label,
				"in_time": _format_board_clock(stats.get("first_in")) or detail.get("in_time") or "",
				"out_time": _format_board_clock(stats.get("last_out")) or detail.get("out_time") or "",
				"overtime_hours": ot_hours,
				"overtime_label": _format_overtime_label(ot_hours),
				"attendance": detail.get("attendance") or "",
			}
		)
	return rows


def _employee_board_fields(employee_ids: list[str]) -> dict:
	if not employee_ids:
		return {}
	rows = frappe.get_all("Employee", filters={"name": ["in", employee_ids]}, fields=["name", "designation"])
	return {row.name: row for row in rows}


def _format_board_clock(value) -> str:
	if not value:
		return ""
	text = str(value).strip()
	if text and any(token in text.upper() for token in ("AM", "PM")) and ":" in text:
		return text
	from hrms.hr.clock_format import format_clock

	return format_clock(value)


def _hours_worked_today_by_employee(employee_ids: list[str], day) -> dict[str, float]:
	"""Total hours worked on the given day, including an open clock-in through now."""
	return {
		employee: flt(stats.get("hours"))
		for employee, stats in _day_checkin_stats_by_employee(employee_ids, day).items()
	}



def _day_checkin_stats_by_employee(employee_ids: list[str], day) -> dict[str, dict]:
	"""Hours plus first IN and last recorded OUT for the calendar day."""
	if not employee_ids:
		return {}

	from hrms.payroll.daily_pay import (
		_as_datetime,
		_hours_between,
		_log_time,
		_log_type,
		apply_single_pair_lunch,
		pair_checkin_logs,
	)

	day = getdate(day)
	attendance_fields = ["employee", "in_time", "out_time", "shift"]
	if frappe.db.has_column("Attendance", "working_hours"):
		attendance_fields.append("working_hours")
	attendance_by_employee = {
		row.employee: row
		for row in frappe.get_all(
			"Attendance",
			filters={
				"employee": ["in", employee_ids],
				"attendance_date": day,
				"docstatus": ["<", 2],
			},
			fields=attendance_fields,
		)
	}

	start = get_datetime(day)
	end = get_datetime(add_days(day, 1))
	punches_by_employee: dict[str, list] = {}
	for punch in frappe.get_all(
		"Employee Checkin",
		fields=["name", "employee", "log_type", "time"],
		filters=[
			["employee", "in", employee_ids],
			["time", ">=", start],
			["time", "<", end],
		],
		order_by="time asc",
	):
		punches_by_employee.setdefault(punch.employee, []).append(punch)

	now = now_datetime()
	if getdate(now) == day:
		as_of = now
	elif getdate(now) < day:
		as_of = start
	else:
		as_of = end

	out = {}
	for employee in employee_ids:
		logs = punches_by_employee.get(employee) or []
		result = pair_checkin_logs(logs)
		attendance = attendance_by_employee.get(employee)
		open_pairs = [pair for pair in result.get("pairs") or [] if pair.get("open") and pair.get("in_time")]
		if not open_pairs:
			apply_single_pair_lunch(
				result,
				logs,
				day,
				getattr(attendance, "shift", None) if attendance else None,
				employee=employee,
			)
		live = flt(result.get("working_hours"))
		if open_pairs:
			for pair in open_pairs:
				live = flt(live + _hours_between(pair["in_time"], as_of), 2)
			hours = live
		elif logs:
			hours = live
		else:
			hours = flt((attendance or {}).get("working_hours"))

		first_in = _as_datetime(result.get("in_time"))
		out_times = [
			_as_datetime(_log_time(log))
			for log in logs
			if _log_type(log) == "OUT" and _log_time(log)
		]
		out_times = [when for when in out_times if when]
		last_out = max(out_times) if out_times else None

		attendance = attendance_by_employee.get(employee)
		if not first_in and attendance and attendance.in_time:
			first_in = _as_datetime(attendance.in_time)
		if not last_out and attendance and attendance.out_time:
			last_out = _as_datetime(attendance.out_time)

		out[employee] = {"hours": hours, "first_in": first_in, "last_out": last_out}
	return out


def _daily_overtime_hours(worked) -> float:
	"""Hours past 8 on the day. Payroll overtime still uses the 80-hour pay-period threshold."""
	from hrms.hr.doctype.overtime_slip.overtime_slip import REGULAR_DAY_HOURS

	return flt(max(flt(worked) - REGULAR_DAY_HOURS, 0.0), 2)


def _attendance_overtime_by_employee(employee_ids: list[str], day) -> dict[str, float]:
	if not employee_ids:
		return {}
	stats = _day_checkin_stats_by_employee(employee_ids, day)
	return {
		employee: _daily_overtime_hours((stats.get(employee) or {}).get("hours"))
		for employee in employee_ids
	}



def _paid_leave_request_count(employee_ids: list[str], day) -> int:
	if not employee_ids:
		return 0
	return len(
		frappe.get_all(
			"Leave Application",
			filters=[
				["employee", "in", employee_ids],
				["from_date", "<=", day],
				["to_date", ">=", day],
				["docstatus", "<", 2],
				["status", "in", ["Open", "Approved"]],
			],
			pluck="name",
		)
	)


def _attendance_board_kpis(rows, paid_leave, prev_rows, prev_paid_leave) -> dict:
	def counts(items):
		present = sum(1 for row in items if row["status"] in {"present", "late"})
		absent = sum(1 for row in items if row["status"] == "absent")
		return len(items), present, absent

	total, present, absent = counts(rows)
	prev_total, prev_present, prev_absent = counts(prev_rows)
	return {
		"total": {"value": total, "change": _percent_change(total, prev_total)},
		"present": {"value": present, "change": _percent_change(present, prev_present)},
		"absent": {"value": absent, "change": _percent_change(absent, prev_absent)},
		"paid_leave": {"value": cint(paid_leave), "change": _percent_change(paid_leave, prev_paid_leave)},
	}


def _payroll_period_bounds(period: str):
	today = getdate()
	if period == "weekly":
		start_date = add_days(today, -today.weekday())
		end_date = add_days(start_date, 6)
		return start_date, end_date

	if period == "yearly":
		start_date = getdate(f"{today.year}-01-01")
		end_date = getdate(f"{today.year}-12-31")
		return start_date, end_date

	start_date = get_first_day(today)
	end_date = get_last_day(today)
	return start_date, end_date


def _payroll_period_label(start_date, end_date):
	if start_date.month == end_date.month and start_date.year == end_date.year:
		return start_date.strftime("%B %Y")
	return f"{formatdate(start_date)} – {formatdate(end_date)}"


def _absence_status_class(status: str | None) -> str:
	status = str(status or "")
	if status == "Approved":
		return "approved"
	if status == "Open":
		return "open"
	if status == "Rejected":
		return "rejected"
	return "cancelled"


def _absence_status_label(status: str | None) -> str:
	status = str(status or "")
	if status == "Approved":
		return _("Approved")
	if status == "Open":
		return _("Pending")
	return status or _("—")


def _day_ordinal(day: int) -> str:
	if 10 <= day % 100 <= 20:
		suffix = "th"
	else:
		suffix = {1: "st", 2: "nd", 3: "rd"}.get(day % 10, "th")
	return f"{day}{suffix}"


def _absence_date_label(from_date, to_date) -> str:
	from_date = getdate(from_date) if from_date else None
	if not from_date:
		return ""

	to_date = getdate(to_date) if to_date else from_date
	start = f"{from_date.strftime('%B')} {_day_ordinal(from_date.day)}"
	if from_date == to_date:
		return start

	end_day = _day_ordinal(to_date.day)
	if from_date.month == to_date.month and from_date.year == to_date.year:
		return f"{start} – {end_day}"
	if from_date.year == to_date.year:
		return f"{start} – {to_date.strftime('%B')} {end_day}"
	return f"{start}, {from_date.year} – {to_date.strftime('%B')} {end_day}, {to_date.year}"


def _get_absence_rows(company: str, start_date, end_date) -> list[dict]:
	LeaveApplication = frappe.qb.DocType("Leave Application")
	employee = frappe.qb.DocType("Employee")

	select_fields = [
		LeaveApplication.name,
		LeaveApplication.employee,
		LeaveApplication.employee_name,
		LeaveApplication.leave_type,
		LeaveApplication.from_date,
		LeaveApplication.to_date,
		LeaveApplication.total_leave_days,
		LeaveApplication.description,
		LeaveApplication.status,
		LeaveApplication.docstatus,
		LeaveApplication.company,
		employee.designation,
		employee.department,
		employee.image,
		employee.employee_name,
	]

	today = getdate()
	active_from = start_date if start_date > today else today

	records = (
		frappe.qb.from_(LeaveApplication)
		.left_join(employee)
		.on(LeaveApplication.employee == employee.name)
		.select(*select_fields)
		.where(LeaveApplication.company == company)
		.where(LeaveApplication.from_date <= end_date)
		.where(LeaveApplication.to_date >= active_from)
		.where(LeaveApplication.docstatus != 2)
		.where(LeaveApplication.status.isin(["Open", "Approved"]))
		.orderby(LeaveApplication.from_date)
		.orderby(employee.employee_name)
		.orderby(LeaveApplication.name)
	).run(as_dict=True)

	rows: list[dict] = []
	seen_employees: set[str] = set()
	for rec in records:
		if not rec.get("employee"):
			continue
		if rec.employee in seen_employees:
			continue
		seen_employees.add(rec.employee)

		status = rec.get("status")
		status_label = _absence_status_label(status)
		status_class = _absence_status_class(status)

		# Prefer showing the leave reason/description; fall back to employee subtitle.
		subtitle = rec.get("description") or ""
		if not subtitle:
			subtitle = _employee_subtitle(rec)

		rows.append(
			{
				"employee": rec.employee,
				"employee_name": rec.get("employee_name") or rec.employee_name,
				"subtitle": subtitle,
				"image": rec.get("image"),
				"leave_type": rec.get("leave_type"),
				"date_label": _absence_date_label(rec.get("from_date"), rec.get("to_date")),
				"status": status,
				"status_label": status_label,
				"status_class": status_class,
				"leave_application": rec.name,
			}
		)

	return rows


def _get_payroll_rows(company, start_date, end_date):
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
		salary_slip.payroll_frequency,
		salary_slip.total_working_hours,
		salary_slip.payment_days,
		salary_slip.status,
		salary_slip.docstatus,
		salary_slip.journal_entry,
		salary_slip.company,
		employee.designation,
		employee.department,
		employee.image,
		employee.company_email,
		employee.personal_email,
	]
	if frappe.db.has_column("Salary Slip", "ss_employee_amount"):
		select_fields.append(salary_slip.ss_employee_amount)

	slips = (
		frappe.qb.from_(salary_slip)
		.left_join(employee)
		.on(salary_slip.employee == employee.name)
		.select(*select_fields)
		.where(salary_slip.company == company)
		.where(salary_slip.start_date <= end_date)
		.where(salary_slip.end_date >= start_date)
		.where(salary_slip.docstatus != 2)
		.orderby(salary_slip.end_date, order=frappe.qb.desc)
		.orderby(salary_slip.employee_name)
	).run(as_dict=True)

	rows = []
	seen_employees = set()
	attendance_ss = _ss_from_attendance(company, start_date, end_date)

	for slip in slips:
		if slip.employee in seen_employees:
			continue
		seen_employees.add(slip.employee)
		rows.append(_build_payroll_row(slip, start_date, end_date, attendance_ss))

	if rows:
		return rows

	employees = _get_active_employees(company)
	hours_by_employee = _attendance_hours_by_employee(company, start_date, end_date)
	pay_by_employee = _attendance_pay_by_employee(company, start_date, end_date)
	ss_by_employee = _ss_from_attendance(company, start_date, end_date)
	currency = frappe.db.get_value("Company", company, "default_currency")

	for emp in employees:
		pay = pay_by_employee.get(emp.name) or {}
		gross = pay.get("gross")
		net = pay.get("net")
		rows.append(
			{
				"employee": emp.name,
				"employee_name": emp.employee_name,
				"subtitle": _employee_subtitle(emp),
				"image": emp.image,
				"hours_worked": flt(hours_by_employee.get(emp.name)),
				"gross_pay": gross,
				"net_pay": net,
				"ss_contribution": flt(ss_by_employee.get(emp.name)),
				"currency": currency,
				"pay_date": end_date,
				"pay_date_label": _payroll_pay_date_label(end_date),
				"status": "pending",
				"status_label": _("Pending"),
				"salary_slip": None,
			}
		)

	rows.sort(key=lambda row: (-row["hours_worked"], row["employee_name"].lower()))
	return rows


def _build_payroll_row(slip, start_date, end_date, attendance_ss=None):
	hours = flt(slip.total_working_hours)
	if not hours and slip.payment_days:
		hours = flt(slip.payment_days) * 8

	status, status_label = _payroll_status(slip)
	email = slip.company_email or slip.personal_email or ""
	subtitle = _employee_subtitle(slip)
	if email:
		subtitle = email

	ss_amount = _ss_amount_for_slip(slip)
	if not ss_amount and attendance_ss:
		ss_amount = flt(attendance_ss.get(slip.employee))

	return {
		"employee": slip.employee,
		"employee_name": slip.employee_name,
		"subtitle": subtitle,
		"image": slip.image,
		"hours_worked": hours,
		"gross_pay": flt(slip.gross_pay),
		"net_pay": flt(slip.net_pay),
		"ss_contribution": ss_amount,
		"currency": slip.currency,
		"pay_date": slip.end_date or end_date,
		"pay_date_label": _payroll_pay_date_label(slip.end_date or end_date),
		"status": status,
		"status_label": status_label,
		"salary_slip": slip.name,
	}


def _ss_amount_for_slip(slip, gross=None) -> float:
	amount = flt(slip.get("ss_employee_amount"))
	if amount:
		return amount

	if slip.get("name") and frappe.db.table_exists("Salary Detail"):
		deductions = frappe.get_all(
			"Salary Detail",
			filters={
				"parent": slip.name,
				"parenttype": "Salary Slip",
				"parentfield": "deductions",
				"salary_component": "Social Security",
			},
			pluck="amount",
		)
		amount = flt(sum(flt(value) for value in deductions), 2)
		if amount:
			return amount

	pay = flt(gross if gross is not None else (slip.get("gross_pay") or slip.get("net_pay")))
	return _ss_amount_for_gross(
		employee=slip.get("employee"),
		company=slip.get("company"),
		gross=pay,
		frequency=slip.get("payroll_frequency"),
		start_date=slip.get("start_date"),
		end_date=slip.get("end_date"),
	)


def _ss_amount_for_gross(
	employee=None,
	company=None,
	gross=0,
	frequency=None,
	start_date=None,
	end_date=None,
) -> float:
	pay = flt(gross)
	if pay <= 0:
		return 0.0

	from hrms.payroll.social_security import calculate_contribution, get_active_contribution_table

	table = get_active_contribution_table(company, end_date or start_date)
	emp = {}
	if employee:
		emp_fields = ["date_of_birth"]
		if frappe.get_meta("Employee").has_field("receiving_ss_benefit"):
			emp_fields.append("receiving_ss_benefit")
		emp = frappe.db.get_value("Employee", employee, emp_fields, as_dict=True) or {}
	result = calculate_contribution(
		pay,
		frequency or "Fortnightly",
		start_date,
		end_date,
		date_of_birth=emp.get("date_of_birth"),
		receiving_ss_benefit=bool(emp.get("receiving_ss_benefit")),
		bands=table.bands if table else None,
		injury_only_employee_amount=flt(table.injury_only_employee_amount) if table else 0.0,
		injury_only_employer_amount=flt(table.injury_only_employer_amount) if table else 2.60,
	)
	return flt(result.get("employee_amount"), 2)


def _payroll_status(slip):
	if slip.docstatus == 0 or slip.status in (None, "", "Draft"):
		return "pending", _("Pending")
	if slip.journal_entry or slip.get("payment_status") == "Paid":
		return "paid", _("Paid")
	if slip.status == "Withheld":
		return "pending", _("Pending")
	return "unpaid", _("Not Paid")


def _payroll_pay_date_label(value) -> str:
	day = getdate(value) if value else None
	if not day:
		return ""
	return f"{day.strftime('%B')} {_day_ordinal(day.day)}, {day.year}"


def _payroll_board_interval() -> int:
	from hrms.payroll.auto_payroll import days_for_frequency, get_enabled_templates

	templates = get_enabled_templates()
	if templates:
		return max(cint(templates[0]["interval"]), 1)
	return max(days_for_frequency("Fortnightly"), 1)


def _upcoming_pay_period(company: str | None):
	from hrms.payroll.auto_payroll import add_working_days, get_last_payroll_end, get_pay_period

	today = getdate()
	interval = _payroll_board_interval()
	if company:
		covering = frappe.get_all(
			"Payroll Entry",
			filters={
				"company": company,
				"start_date": ("<=", today),
				"end_date": (">=", today),
				"docstatus": ("<", 2),
			},
			fields=["start_date", "end_date"],
			order_by="end_date desc",
			limit=1,
		)
		if covering:
			return getdate(covering[0].start_date), getdate(covering[0].end_date)

		last_end = get_last_payroll_end(company)
		start, end = get_pay_period(
			interval=interval,
			as_of=today,
			company=company,
			last_end=last_end if last_end else "",
		)
	else:
		start, end = get_pay_period(interval=interval, as_of=today, company="", last_end="")

	guard = 0
	while end and getdate(end) < today and guard < 40:
		start = add_days(getdate(end), 1)
		end = add_working_days(start, interval)
		guard += 1
	return getdate(start), getdate(end)


def _payroll_board_periods(company: str | None, count: int = 8) -> list[dict]:
	from hrms.payroll.auto_payroll import subtract_working_days

	if not company:
		return []

	interval = _payroll_board_interval()
	upcoming_start, upcoming_end = _upcoming_pay_period(company)
	seen = set()
	periods = []

	def add(start, end, current=False):
		if not start or not end:
			return
		start, end = getdate(start), getdate(end)
		key = (str(start), str(end))
		if key in seen or end < start:
			return
		if any(getdate(row["from_date"]) <= end and getdate(row["to_date"]) >= start for row in periods):
			return
		seen.add(key)
		periods.append(
			{
				"from_date": str(start),
				"to_date": str(end),
				"label": _payroll_board_period_label(start, end),
				"current": bool(current),
			}
		)

	add(upcoming_start, upcoming_end, current=True)

	entries = frappe.get_all(
		"Payroll Entry",
		filters={"company": company, "docstatus": ("<", 2)},
		fields=["start_date", "end_date"],
		order_by="end_date desc",
		limit=20,
	)
	for entry in entries:
		add(entry.start_date, entry.end_date)

	def overlapping(start, end):
		return [
			row
			for row in periods
			if getdate(row["from_date"]) <= end and getdate(row["to_date"]) >= start
		]

	cursor_end = add_days(upcoming_start, -1)
	for _unused in range(max(count, 6) * 2):
		if not cursor_end or len(periods) >= max(count, 6) * 2:
			break
		start = subtract_working_days(cursor_end, interval)
		if not start or start > cursor_end:
			break
		hits = overlapping(start, cursor_end)
		if hits:
			cursor_end = add_days(min(getdate(row["from_date"]) for row in hits), -1)
			continue
		add(start, cursor_end)
		cursor_end = add_days(start, -1)

	periods.sort(key=lambda row: row["from_date"], reverse=True)
	current_key = (str(upcoming_start), str(upcoming_end))
	for row in periods:
		row["current"] = (row["from_date"], row["to_date"]) == current_key
	return periods[: max(count, 6)]


def _payroll_board_dates(from_date, to_date, company=None, periods=None):
	if from_date and to_date:
		start, end = getdate(from_date), getdate(to_date)
		if end < start:
			start, end = end, start
		return start, end
	if periods:
		current = next((row for row in periods if row.get("current")), periods[0])
		return getdate(current["from_date"]), getdate(current["to_date"])
	if company:
		return _upcoming_pay_period(company)
	today = getdate()
	return getdate(get_first_day(today)), getdate(get_last_day(today))


def _previous_date_range(start_date, end_date):
	start_date = getdate(start_date)
	end_date = getdate(end_date)
	days = max(1, (end_date - start_date).days + 1)
	prev_end = add_days(start_date, -1)
	prev_start = add_days(prev_end, -(days - 1))
	return prev_start, prev_end


def _previous_pay_period(start_date, company=None, periods=None, end_date=None):
	from hrms.payroll.auto_payroll import subtract_working_days

	start_date = getdate(start_date)
	if end_date and periods:
		end = getdate(end_date)
		known = any(
			row["from_date"] == str(start_date) and row["to_date"] == str(end) for row in periods
		)
		if not known:
			return _previous_date_range(start_date, end)
	if periods:
		older = [row for row in periods if getdate(row["to_date"]) < start_date]
		if older:
			return getdate(older[0]["from_date"]), getdate(older[0]["to_date"])
	interval = _payroll_board_interval()
	prev_end = add_days(start_date, -1)
	return subtract_working_days(prev_end, interval), prev_end


def _trend_pay_periods(periods, start_date, end_date, count: int | None = None):
	count = max(3, min(cint(count) or PAYROLL_BOARD_MONTHS, 12))
	start_date, end_date = getdate(start_date), getdate(end_date)
	periods = list(periods or [])
	start_key, end_key = str(start_date), str(end_date)
	if not any(row["from_date"] == start_key and row["to_date"] == end_key for row in periods):
		periods.append(
			{
				"from_date": start_key,
				"to_date": end_key,
				"label": _payroll_board_short_label(end_date),
			}
		)
		periods.sort(key=lambda row: row["from_date"], reverse=True)
	if not periods:
		return [
			{
				"from_date": start_key,
				"to_date": end_key,
				"label": _payroll_board_short_label(end_date),
			}
		]
	idx = next(
		(
			i
			for i, row in enumerate(periods)
			if row["from_date"] == start_key and row["to_date"] == end_key
		),
		0,
	)
	window = periods[idx : idx + count]
	return sorted(window, key=lambda row: row["from_date"])


def _payroll_board_period_label(start_date, end_date):
	start_date = getdate(start_date)
	end_date = getdate(end_date)
	if start_date.year == end_date.year:
		return f"{start_date.day} {start_date.strftime('%B')} - {end_date.day} {end_date.strftime('%B %Y')}"
	return f"{start_date.day} {start_date.strftime('%B %Y')} - {end_date.day} {end_date.strftime('%B %Y')}"


def _payroll_board_short_label(end_date) -> str:
	end_date = getdate(end_date)
	return f"{end_date.day} {end_date.strftime('%b').upper()}"


def _empty_payroll_board(start_date, end_date, currency, periods=None):
	periods = periods or []
	return {
		"from_date": str(start_date),
		"to_date": str(end_date),
		"period_label": _payroll_board_period_label(start_date, end_date),
		"change_label": _("from last period"),
		"currency": currency,
		"kpis": _payroll_board_kpis([], [], 0, currency),
		"trend": _payroll_board_trend([], _trend_pay_periods(periods, start_date, end_date), currency),
		"departments": {
			"total": 0,
			"formatted_total": _format_board_money(0, currency),
			"change": 0,
			"items": [],
		},
		"rows": [],
		"periods": periods,
		"filter_departments": [],
	}


def _fetch_board_slips(company, start_date, end_date, department=None):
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
		salary_slip.journal_entry,
		salary_slip.department,
		salary_slip.company,
		employee.designation,
		employee.department.as_("employee_department"),
		employee.image,
	]
	for fieldname in ("hour_rate", "total_working_hours", "payment_days", "payment_status", "ss_employee_amount", "payroll_frequency", "current_month_income_tax"):
		if frappe.db.has_column("Salary Slip", fieldname):
			select_fields.append(getattr(salary_slip, fieldname))

	query = (
		frappe.qb.from_(salary_slip)
		.left_join(employee)
		.on(salary_slip.employee == employee.name)
		.select(*select_fields)
		.where(salary_slip.company == company)
		.where(salary_slip.start_date <= end_date)
		.where(salary_slip.end_date >= start_date)
		.where(salary_slip.docstatus != 2)
	)
	if department:
		query = query.where(
			Criterion.any([employee.department == department, salary_slip.department == department])
		)
	return query.orderby(salary_slip.end_date, order=frappe.qb.desc).orderby(salary_slip.employee_name).run(
		as_dict=True
	)


def _classify_earning(component_name, category=None) -> str:
	cat = str(category or "").strip()
	if cat in BONUS_EARNING_CATEGORIES:
		return "bonus"
	if cat in OVERTIME_EARNING_CATEGORIES:
		return "overtime"
	name = str(component_name or "").lower()
	if "overtime" in name:
		return "overtime"
	if "bonus" in name or "incentive" in name:
		return "bonus"
	return "base"


def _earning_splits_for_slips(slip_names: list) -> dict:
	if not slip_names or not frappe.db.table_exists("Salary Detail"):
		return {}

	details = frappe.get_all(
		"Salary Detail",
		filters={"parent": ["in", slip_names], "parenttype": "Salary Slip", "parentfield": "earnings"},
		fields=["parent", "salary_component", "amount"],
	)
	if not details:
		return {}

	categories = {}
	if frappe.db.table_exists("Salary Component") and frappe.db.has_column("Salary Component", "earning_category"):
		names = list({row.salary_component for row in details if row.salary_component})
		if names:
			categories = {
				row.name: row.earning_category
				for row in frappe.get_all(
					"Salary Component",
					filters={"name": ["in", names]},
					fields=["name", "earning_category"],
				)
			}

	splits = {}
	for row in details:
		bucket = splits.setdefault(row.parent, {"base": 0.0, "bonus": 0.0, "overtime": 0.0})
		kind = _classify_earning(row.salary_component, categories.get(row.salary_component))
		bucket[kind] = flt(bucket[kind]) + flt(row.amount)
	return splits


def _hourly_slip_pay(slip) -> float:
	rate = flt(slip.get("hour_rate"))
	hours = flt(slip.get("total_working_hours"))
	if not hours:
		hours = flt(slip.get("payment_days")) * 8
	if rate and hours:
		return flt(rate * hours, 2)
	return 0.0


def _attendance_pay_dates(company, start_date, end_date) -> dict:
	if not company or not start_date or not end_date:
		return {}
	if not frappe.db.has_column("Attendance", "daily_pay"):
		return {}

	attendance = frappe.qb.DocType("Attendance")
	fields = [attendance.employee, attendance.attendance_date, attendance.daily_pay]
	if frappe.db.has_column("Attendance", "working_hours"):
		fields.append(attendance.working_hours)
	if frappe.db.has_column("Attendance", "hour_rate"):
		fields.append(attendance.hour_rate)

	query = (
		frappe.qb.from_(attendance)
		.select(*fields)
		.where(attendance.docstatus < 2)
		.where(attendance.attendance_date.between(start_date, end_date))
	)
	if frappe.db.has_column("Attendance", "company"):
		query = query.where(attendance.company == company)
	rows = query.run(as_dict=True)

	index = {}
	for row in rows:
		if not row.get("employee") or not row.get("attendance_date"):
			continue
		pay = flt(row.daily_pay)
		if not pay:
			pay = flt(row.get("hour_rate")) * flt(row.get("working_hours"))
		if not pay:
			continue
		index.setdefault(row.employee, []).append((getdate(row.attendance_date), flt(pay, 2)))
	return index


def _pay_in_range(index, employee, start_date, end_date) -> float:
	if not employee or not index:
		return 0.0
	start = getdate(start_date) if start_date else None
	end = getdate(end_date) if end_date else start
	if not start or not end:
		return 0.0
	return flt(sum(amount for day, amount in index.get(employee) or [] if start <= day <= end), 2)


def _additional_salary_bonus_index(company, start_date, end_date) -> dict:
	if not company or not frappe.db.table_exists("Additional Salary"):
		return {}

	filters = {"company": company, "docstatus": ["<", 2]}
	if frappe.db.has_column("Additional Salary", "disabled"):
		filters["disabled"] = 0
	fields = ["employee", "amount", "payroll_date"]
	if frappe.db.has_column("Additional Salary", "from_date"):
		fields.append("from_date")
	if frappe.db.has_column("Additional Salary", "to_date"):
		fields.append("to_date")
	if frappe.db.has_column("Additional Salary", "type"):
		fields.append("type")

	or_filters = []
	start = getdate(start_date) if start_date else None
	end = getdate(end_date) if end_date else start
	if start and end:
		or_filters.append(["payroll_date", "between", [str(start), str(end)]])
		if frappe.db.has_column("Additional Salary", "from_date"):
			or_filters.append(["from_date", "between", [str(start), str(end)]])

	index = {}
	kwargs = {"filters": filters, "fields": fields}
	if or_filters:
		kwargs["or_filters"] = or_filters
	for row in frappe.get_all("Additional Salary", **kwargs):
		if str(row.get("type") or "Earning").lower() == "deduction":
			continue
		if not row.get("employee") or flt(row.amount) <= 0:
			continue
		index.setdefault(row.employee, []).append(row)
	return index


def _bonus_in_range(index, employee, start_date, end_date) -> float:
	if not employee or not index:
		return 0.0
	start = getdate(start_date) if start_date else None
	end = getdate(end_date) if end_date else start
	if not start or not end:
		return 0.0

	total = 0.0
	for row in index.get(employee) or []:
		payroll_date = getdate(row.payroll_date) if row.get("payroll_date") else None
		if payroll_date:
			if start <= payroll_date <= end:
				total += flt(row.amount)
			continue
		from_date = getdate(row.from_date) if row.get("from_date") else None
		to_date = getdate(row.to_date) if row.get("to_date") else from_date
		if from_date and to_date and from_date <= end and to_date >= start:
			total += flt(row.amount)
	return flt(total, 2)


def _build_payroll_board_row(slip, split, currency, attendance_pay=0, extra_bonus=0):
	status, status_label = _payroll_status(slip)
	gross = flt(slip.gross_pay)
	bonus = flt(split.get("bonus"))
	overtime = flt(split.get("overtime"))
	base = flt(split.get("base"))
	has_slip_pay = bool(base or overtime or gross)

	if not bonus and not has_slip_pay:
		bonus = flt(extra_bonus)

	if not has_slip_pay:
		base = _hourly_slip_pay(slip) or flt(attendance_pay)
	elif base + bonus + overtime <= 0 and gross:
		base = gross
	elif not base:
		base = max(gross - bonus - overtime, 0)

	display_base = flt(base + overtime, 2)
	bonus = flt(bonus, 2)
	gross_total = flt(display_base + bonus, 2)
	if gross > gross_total:
		gross_total = flt(gross, 2)
		if not display_base:
			display_base = max(gross_total - bonus, 0)
			gross_total = flt(display_base + bonus, 2)

	ss = flt(slip.get("ss_employee_amount"))
	if not ss:
		try:
			ss = _ss_amount_for_slip(slip, gross=gross_total)
		except Exception:
			ss = 0
	if not ss:
		try:
			ss = _ss_amount_for_gross(
				employee=slip.get("employee"),
				company=slip.get("company"),
				gross=gross_total,
				frequency=slip.get("payroll_frequency") or "Fortnightly",
				start_date=slip.get("start_date"),
				end_date=slip.get("end_date"),
			)
		except Exception:
			ss = 0
	ss = flt(ss, 2)

	tax = flt(slip.get("current_month_income_tax"))
	net = flt(slip.net_pay, 2)
	statutory = flt(ss + tax, 2)
	if statutory and (not net or abs(net - gross_total) < 0.005):
		net = flt(max(gross_total - statutory, 0), 2)
	elif not net:
		net = flt(max(gross_total - statutory, 0), 2)
	elif ss and abs(net - display_base) < 0.005:
		net = flt(max(gross_total - statutory, 0), 2)

	department = slip.employee_department or slip.department or ""
	return {
		"salary_slip": slip.name,
		"employee": slip.employee,
		"employee_name": slip.employee_name,
		"image": slip.image,
		"department": department,
		"department_label": department or _("No Department"),
		"designation": slip.designation or "",
		"start_date": slip.start_date,
		"end_date": slip.end_date,
		"pay_date": slip.end_date,
		"pay_date_label": _payroll_pay_date_label(slip.end_date),
		"status": status,
		"status_label": status_label,
		"base_salary": display_base,
		"bonus": bonus,
		"overtime": flt(overtime, 2),
		"ss_contribution": ss,
		"gross_pay": gross_total,
		"net_pay": net,
		"currency": slip.currency or currency,
	}


def _row_overlaps_range(row, start_date, end_date) -> bool:
	row_start = getdate(row.get("start_date") or row.get("pay_date"))
	row_end = getdate(row.get("end_date") or row.get("pay_date"))
	return bool(row_start and row_end and row_start <= getdate(end_date) and row_end >= getdate(start_date))


def _format_board_money(amount, currency) -> str:
	value = flt(amount, 2)
	precision = 0 if abs(value - round(value)) < 0.005 else 2
	return frappe.utils.fmt_money(value, precision=precision, currency=currency)


def _payroll_board_kpis(current_rows, previous_rows, employee_total, currency):
	salary = sum(flt(row.get("gross_pay")) for row in current_rows)
	prev_salary = sum(flt(row.get("gross_pay")) for row in previous_rows)
	overtime = sum(flt(row.get("overtime")) for row in current_rows)
	prev_overtime = sum(flt(row.get("overtime")) for row in previous_rows)
	paid = len({row["employee"] for row in current_rows if row.get("status") == "paid" and row.get("employee")})
	prev_paid = len(
		{row["employee"] for row in previous_rows if row.get("status") == "paid" and row.get("employee")}
	)
	return {
		"total_salary": {
			"value": flt(salary, 2),
			"formatted": _format_board_money(salary, currency),
			"change": _percent_change(salary, prev_salary),
		},
		"employees_paid": {
			"value": paid,
			"total": cint(employee_total),
			"change": _percent_change(paid, prev_paid),
		},
		"total_overtime": {
			"value": flt(overtime, 2),
			"formatted": _format_board_money(overtime, currency),
			"change": _percent_change(overtime, prev_overtime),
		},
	}


def _payroll_board_trend(rows, periods, currency):
	points = []
	for period in periods or []:
		start = period.get("from_date")
		end = period.get("to_date")
		period_rows = [row for row in rows if _row_overlaps_range(row, start, end)]
		salary = sum(flt(row.get("base_salary") or row.get("gross_pay")) for row in period_rows)
		bonus = sum(flt(row.get("bonus")) for row in period_rows)
		points.append(
			{
				"label": _payroll_board_short_label(end),
				"salary": flt(salary, 2),
				"bonus": flt(bonus, 2),
			}
		)

	previous_total = 0.0
	if len(points) >= 2:
		previous_total = points[-2]["salary"] + points[-2]["bonus"]
	latest = points[-1]["salary"] + points[-1]["bonus"] if points else 0.0
	return {
		"total": flt(latest, 2),
		"formatted_total": _format_board_money(latest, currency),
		"change": _percent_change(latest, previous_total),
		"points": points,
	}


def _department_short_label(name) -> str:
	if not name:
		return _("OTHER")
	word = str(name).replace("_", " ").split()[0]
	return word[:10].upper()


def _payroll_board_departments(rows, currency, previous_rows=None):
	buckets = {}
	for row in rows:
		key = row.get("department") or ""
		bucket = buckets.setdefault(
			key,
			{"label": _department_short_label(key), "name": key or _("No Department"), "salary": 0.0, "bonus": 0.0},
		)
		bucket["salary"] += flt(row.get("base_salary") or row.get("gross_pay"))
		bucket["bonus"] += flt(row.get("bonus"))

	items = sorted(buckets.values(), key=lambda item: item["salary"] + item["bonus"], reverse=True)
	if len(items) > PAYROLL_DEPT_LIMIT:
		head = items[: PAYROLL_DEPT_LIMIT - 1]
		rest = items[PAYROLL_DEPT_LIMIT - 1 :]
		head.append(
			{
				"label": _("OTHER"),
				"name": _("Other"),
				"salary": flt(sum(item["salary"] for item in rest), 2),
				"bonus": flt(sum(item["bonus"] for item in rest), 2),
			}
		)
		items = head

	for item in items:
		item["salary"] = flt(item["salary"], 2)
		item["bonus"] = flt(item["bonus"], 2)

	total = sum(item["salary"] + item["bonus"] for item in items)
	prev_total = 0.0
	for row in previous_rows or []:
		prev_total += flt(row.get("base_salary") or row.get("gross_pay")) + flt(row.get("bonus"))
	return {
		"total": flt(total, 2),
		"formatted_total": _format_board_money(total, currency),
		"change": _percent_change(total, prev_total),
		"items": items,
	}


def _payroll_board_filter_departments(employees, rows):
	names = []
	for source in (employees, rows):
		for item in source:
			name = item.get("department") if isinstance(item, dict) else getattr(item, "department", None)
			if name and name not in names:
				names.append(name)
	return names


def _ss_from_attendance(company, start_date, end_date) -> dict:
	"""Weekly SSB employee contribution from time clocks in the payroll period."""
	from hrms.payroll.daily_pay import _weekly_ss, attendance_columns, pay_from_row, week_bounds

	week_from, _unused = week_bounds(start_date)
	_unused, week_to = week_bounds(end_date)
	fields = attendance_columns(
		"employee", "attendance_date", "working_hours", "hour_rate", "daily_pay", "company"
	)
	if "employee" not in fields:
		fields.insert(0, "employee")
	if "attendance_date" not in fields:
		fields.insert(1, "attendance_date")

	filters = {
		"attendance_date": ["between", [week_from, week_to]],
		"docstatus": ["<", 2],
	}
	if frappe.db.has_column("Attendance", "company"):
		filters["company"] = company

	week_pay = {}
	for rec in frappe.get_all("Attendance", filters=filters, fields=fields):
		if not rec.get("employee") or not rec.get("attendance_date"):
			continue
		week_start, week_end = week_bounds(rec.attendance_date)
		if week_end < start_date or week_start > end_date:
			continue
		key = (rec.employee, week_start)
		week_pay[key] = week_pay.get(key, 0.0) + pay_from_row(rec)

	ss_by_employee = {}
	for (employee, week_start), pay in week_pay.items():
		_unused, week_end = week_bounds(week_start)
		ss_by_employee[employee] = flt(
			ss_by_employee.get(employee, 0.0) + _weekly_ss(employee, company, pay, week_start, week_end),
			2,
		)
	return ss_by_employee


def _attendance_pay_by_employee(company, start_date, end_date):
	if not frappe.db.has_column("Attendance", "daily_pay"):
		return {}

	attendance = frappe.qb.DocType("Attendance")
	select_fields = [attendance.employee, Sum(attendance.daily_pay).as_("gross")]
	has_net = frappe.db.has_column("Attendance", "net_daily_pay")
	if has_net:
		select_fields.append(Sum(attendance.net_daily_pay).as_("net"))

	query = (
		frappe.qb.from_(attendance)
		.select(*select_fields)
		.where(attendance.company == company)
		.where(attendance.docstatus < 2)
		.where(attendance.attendance_date.between(start_date, end_date))
		.groupby(attendance.employee)
	)
	rows = query.run(as_dict=True)

	out = {}
	for row in rows:
		gross = flt(row.gross) or None
		net = flt(row.net) if has_net and row.get("net") is not None else None
		if gross is None and net is None:
			continue
		out[row.employee] = {"gross": gross, "net": net}
	return out


def _attendance_hours_by_employee(company, start_date, end_date):
	attendance = frappe.qb.DocType("Attendance")
	rows = (
		frappe.qb.from_(attendance)
		.select(attendance.employee, Sum(attendance.working_hours).as_("hours"))
		.where(attendance.company == company)
		.where(attendance.docstatus == 1)
		.where(attendance.attendance_date.between(start_date, end_date))
		.where(attendance.status.isin(["Present", "Half Day", "Work From Home"]))
		.groupby(attendance.employee)
	).run(as_dict=True)

	return {row.employee: flt(row.hours) for row in rows}


def _employee_subtitle(employee):
	subtitle = employee.designation or ""
	if employee.designation and employee.department:
		return _("{0} in {1}").format(employee.designation, employee.department)
	if employee.department:
		return employee.department
	return subtitle


def _collect_employee_events(employees, today):
	events = []

	for employee in employees:
		if employee.date_of_birth:
			date_of_birth = getdate(employee.date_of_birth)
			event_date = _next_occurrence(date_of_birth, today)
			if event_date >= today:
				events.append(
					_build_event(
						employee,
						event_type="birthday",
						event_date=event_date,
					)
				)

		if employee.date_of_joining:
			date_of_joining = getdate(employee.date_of_joining)
			event_date = _next_occurrence(date_of_joining, today)
			if event_date >= today and event_date.year > date_of_joining.year:
				events.append(
					_build_event(
						employee,
						event_type="anniversary",
						event_date=event_date,
						years_completed=event_date.year - date_of_joining.year,
					)
				)

	events.sort(key=lambda row: (row["event_date"], row["employee_name"].lower()))
	return events


def _get_active_employees(company):
	employee = frappe.qb.DocType("Employee")
	return (
		frappe.qb.from_(employee)
		.select(
			employee.name,
			employee.employee_name,
			employee.date_of_birth,
			employee.date_of_joining,
			employee.designation,
			employee.department,
			employee.image,
		)
		.where(employee.company == company)
		.where(employee.status == "Active")
		.where(Criterion.all(build_qb_match_conditions("Employee")))
	).run(as_dict=True)


def _next_occurrence(source_date, from_date):
	for year in (from_date.year, from_date.year + 1):
		try:
			candidate = source_date.replace(year=year)
		except ValueError:
			candidate = source_date.replace(year=year, day=28)

		if candidate >= from_date:
			return candidate

	return source_date.replace(year=from_date.year + 1)


def _build_event(employee, event_type, event_date, years_completed=None):
	subtitle = employee.designation or ""
	if employee.designation and employee.department:
		subtitle = _("{0} in {1}").format(employee.designation, employee.department)
	elif employee.department:
		subtitle = employee.department

	source_date = (
		getdate(employee.date_of_joining) if event_type == "anniversary" else getdate(employee.date_of_birth)
	)
	event = {
		"employee": employee.name,
		"employee_name": employee.employee_name,
		"subtitle": subtitle,
		"image": employee.image,
		"event_type": event_type,
		"event_date": event_date,
		"source_date": source_date,
		"day": event_date.day,
		"month": event_date.strftime("%b"),
	}

	if event_type == "birthday":
		event["event_label"] = _("Birthday")
		event["event_icon"] = "birthday"
	elif event_type == "anniversary":
		event["event_label"] = _("Work Anniversary")
		event["event_icon"] = "anniversary"
		event["years_completed"] = years_completed

	return event


def _sparkline_for_card(card_name: str, points: int) -> dict:
	doc = frappe.get_cached_doc("Number Card", card_name)
	if doc.type != "Document Type" or not doc.document_type:
		return {"values": [], "kind": "bars"}

	filters, date_field, interval, periodized = _prepare_sparkline_filters(doc)
	values = []
	for offset in range(points - 1, -1, -1):
		start, end = _period_bounds(interval, offset)
		period_filters = list(filters)
		if periodized:
			period_filters.append([doc.document_type, date_field, "between", [str(start), str(end)]])
		else:
			period_filters.append([doc.document_type, date_field, "<=", str(end)])
		values.append(_aggregate_card_value(doc, period_filters))

	kind = "bars"
	return {"values": values, "kind": kind, "interval": interval}


def _prepare_sparkline_filters(doc):
	raw_filters = frappe.parse_json(doc.filters_json or "[]") or []
	dynamic_filters = _resolve_dynamic_filters(doc.dynamic_filters_json)
	filters = []
	date_field = "creation"
	timespan_value = None
	periodized = False

	for row in list(raw_filters) + list(dynamic_filters):
		if not isinstance(row, (list, tuple)) or len(row) < 4:
			continue
		doctype, field, op, value = row[0], row[1], row[2], row[3]
		if op in RELATIVE_FILTER_OPS or _looks_like_timespan(value):
			date_field = field or date_field
			timespan_value = value if isinstance(value, str) else timespan_value
			periodized = True
			continue
		filters.append([doctype, field, op, value])

	if not periodized:
		# Cumulative headcount-style cards: grow by creation over time.
		date_field = "creation"

	interval = _infer_interval(timespan_value, doc.stats_time_interval)
	return filters, date_field, interval, periodized


def _resolve_dynamic_filters(dynamic_filters_json):
	rows = frappe.parse_json(dynamic_filters_json or "[]") or []
	resolved = []
	for row in rows:
		if not isinstance(row, (list, tuple)) or len(row) < 4:
			continue
		item = list(row)
		expr = item[3]
		if isinstance(expr, str):
			try:
				item[3] = frappe.safe_eval(
					expr,
					eval_globals={"frappe": frappe},
					eval_locals={"frappe": frappe},
				)
			except Exception:
				if "Company" in expr:
					item[3] = frappe.defaults.get_user_default("Company")
				else:
					continue
		resolved.append(item)
	return resolved


def _looks_like_timespan(value) -> bool:
	if not isinstance(value, str):
		return False
	text = value.strip().lower()
	return text.startswith(("this ", "last ", "next ")) or text in {
		"today",
		"yesterday",
		"tomorrow",
	}


def _infer_interval(timespan_value, stats_interval: str | None) -> str:
	text = (timespan_value or "").strip().lower()
	if "day" in text or text in {"today", "yesterday", "tomorrow"}:
		return "Daily"
	if "week" in text:
		return "Weekly"
	if "year" in text:
		return "Yearly"
	if "quarter" in text:
		return "Monthly"
	if "month" in text:
		return "Monthly"
	if stats_interval in {"Daily", "Weekly", "Monthly", "Yearly"}:
		return stats_interval
	return "Monthly"


def _normalize_chart_period(period: str) -> str:
	key = str(period or "month").strip().lower()
	aliases = {
		"today": "day",
		"this day": "day",
		"daily": "day",
		"this week": "week",
		"weekly": "week",
		"this month": "month",
		"monthly": "month",
		"select date range": "custom",
		"date range": "custom",
	}
	key = aliases.get(key, key)
	return key if key in CHART_PERIODS else "month"


def _chart_period_bounds(period: str, from_date: str | None = None, to_date: str | None = None):
	period = _normalize_chart_period(period)
	if period == "custom":
		start = getdate(from_date) if from_date else getdate()
		end = getdate(to_date) if to_date else getdate()
		if start > end:
			start, end = end, start
		return start, end
	return _period_bounds(CHART_PERIODS[period]["interval"], 0)


def _chart_period_label(period: str, start, end) -> str:
	period = _normalize_chart_period(period)
	if period == "custom":
		return f"{formatdate(start)} – {formatdate(end)}"
	return _(CHART_PERIODS[period]["label"])


def _chart_time_interval(period: str, start, end, doc) -> str:
	preferred = (getattr(doc, "time_interval", None) or "Daily").strip()
	period = _normalize_chart_period(period)
	if period in {"day", "week"}:
		return "Daily"
	if period == "month":
		return "Daily" if preferred == "Daily" else "Monthly"
	days = (getdate(end) - getdate(start)).days + 1
	if days <= 45:
		return "Daily"
	if days <= 180:
		return "Weekly" if preferred != "Daily" else "Daily"
	return "Monthly" if preferred in {"Monthly", "Quarterly", "Yearly"} else "Weekly"


def _resolve_dashboard_chart(chart_name: str):
	name = (chart_name or "").strip()
	if not name:
		return None
	if frappe.db.exists("Dashboard Chart", name):
		return frappe.get_cached_doc("Dashboard Chart", name)
	resolved = frappe.db.get_value("Dashboard Chart", {"chart_name": name}, "name")
	if resolved:
		return frappe.get_cached_doc("Dashboard Chart", resolved)
	return None


def _chart_custom_options(doc) -> dict:
	raw = getattr(doc, "custom_options", None)
	if isinstance(raw, dict):
		return raw
	if not raw or not str(raw).strip():
		return {}
	try:
		parsed = frappe.parse_json(raw)
	except Exception:
		return {}
	return parsed if isinstance(parsed, dict) else {}


def _chart_is_empty(data) -> bool:
	if not data or not isinstance(data, dict):
		return True
	datasets = data.get("datasets") or []
	for dataset in datasets:
		if not isinstance(dataset, dict):
			continue
		if any(flt(value) for value in dataset.get("values") or []):
			return False
	return not any(flt(value) for value in (data.get("values") or []))


def _is_floor_attendance_chart(doc) -> bool:
	names = {str(getattr(doc, "name", "") or ""), str(getattr(doc, "chart_name", "") or "")}
	return "Floor Attendance" in names


def _merge_live_floor_attendance(doc, data, start, end) -> dict:
	"""Count today's clock-ins on Floor Attendance even before attendance is submitted."""
	if not _is_floor_attendance_chart(doc):
		return data if isinstance(data, dict) else {"labels": [], "datasets": []}

	payload = data if isinstance(data, dict) else {"labels": [], "datasets": []}
	counts = _counts_from_chart_data(payload)
	today = getdate()
	if getdate(start) <= today <= getdate(end):
		clocked_in = _todays_clocked_in_employees()
		already_present = _present_employees(start, end)
		extra = len(clocked_in - already_present)
		if extra:
			counts["Present"] = cint(counts.get("Present") or 0) + extra

	if not any(flt(value) for value in counts.values()):
		return payload
	return _chart_data_from_counts(counts)


def _counts_from_chart_data(data) -> dict:
	labels = data.get("labels") or []
	values = []
	datasets = data.get("datasets") or []
	if datasets and isinstance(datasets[0], dict):
		values = datasets[0].get("values") or []
	counts = {}
	for index, label in enumerate(labels):
		key = str(label or "").strip()
		if not key:
			continue
		counts[key] = flt(values[index] if index < len(values) else 0)
	return counts


def _chart_data_from_counts(counts: dict) -> dict:
	items = [(label, flt(value)) for label, value in counts.items() if flt(value)]
	items.sort(key=lambda row: (-row[1], row[0]))
	return {
		"labels": [label for label, _value in items],
		"datasets": [{"name": _("Floor Attendance"), "values": [value for _label, value in items]}],
	}


def _todays_clocked_in_employees() -> set[str]:
	from hrms.hr.page.in_out_today.in_out_today import _clocks_as_of_now, _get_todays_punches

	today = getdate()
	employee_ids = list(
		{
			name
			for name in frappe.get_all(
				"Employee Checkin",
				filters=[
					["time", ">=", get_datetime(today)],
					["time", "<", get_datetime(add_days(today, 1))],
				],
				pluck="employee",
			)
			if name
		}
	)
	if not employee_ids:
		return set()

	punches_by_employee = _get_todays_punches(employee_ids, today)
	as_of = now_datetime()
	in_employees = set()
	for employee, punches in punches_by_employee.items():
		clocks = _clocks_as_of_now(punches, None, as_of)
		if clocks and (clocks[-1].log_type or "IN") != "OUT":
			in_employees.add(employee)
	return in_employees


def _present_employees(start, end) -> set[str]:
	return set(
		frappe.get_all(
			"Attendance",
			filters={
				"attendance_date": ["between", [getdate(start), getdate(end)]],
				"status": ["in", ["Present", "Half Day", "Work From Home"]],
				"docstatus": ["<", 2],
			},
			pluck="employee",
		)
	)


def _prepare_chart_period_filters(doc, start, end, time_interval: str):
	if doc.chart_type == "Custom":
		filters = _custom_chart_filters(doc)
		filters["from_date"] = str(start)
		filters["to_date"] = str(end)
		filters["time_interval"] = time_interval
		return filters

	base, date_field, overlap = _split_card_filters(doc)
	if cint(doc.timeseries) and doc.chart_type != "Group By":
		return base

	doctype = doc.document_type
	rows = list(base)
	if overlap:
		start_field, end_field = overlap
		rows.append([doctype, start_field, "<=", str(end)])
		rows.append([doctype, end_field, ">=", str(start)])
	elif date_field in SNAPSHOT_DATE_FIELDS:
		rows.append([doctype, date_field, "<=", str(end)])
	else:
		rows.append([doctype, date_field, "between", [str(start), str(end)]])
	return rows


def _custom_chart_filters(doc) -> dict:
	filters = frappe.parse_json(doc.filters_json or "{}") or {}
	if not isinstance(filters, dict):
		filters = {}
	dynamic = frappe.parse_json(doc.dynamic_filters_json or "{}") or {}
	if isinstance(dynamic, dict):
		for key, expr in dynamic.items():
			value = _eval_dynamic_expr(expr)
			if value is not None:
				filters[key] = value
	return filters


def _eval_dynamic_expr(expr):
	if not isinstance(expr, str):
		return expr
	try:
		return frappe.safe_eval(
			expr,
			eval_globals={"frappe": frappe},
			eval_locals={"frappe": frappe},
		)
	except Exception:
		if "Company" in expr:
			return frappe.defaults.get_user_default("Company")
		if "year_start_date" in expr:
			return str(_period_bounds("Yearly", 0)[0])
		if "year_end_date" in expr:
			return str(_period_bounds("Yearly", 0)[1])
		return None


def _custom_chart_source_method(doc):
	source = getattr(doc, "source", None)
	if not source or not frappe.db.exists("Dashboard Chart Source", source):
		return None
	module = frappe.db.get_value("Dashboard Chart Source", source, "module")
	if not module:
		return None
	app = frappe.local.module_app.get(frappe.scrub(module)) or frappe.db.get_value(
		"Module Def", module, "app_name"
	)
	if not app:
		return None
	path = (
		f"{app}.{frappe.scrub(module)}.dashboard_chart_source."
		f"{frappe.scrub(source)}.{frappe.scrub(source)}.get_data"
	)
	try:
		return frappe.get_attr(path)
	except Exception:
		return None


def _fetch_custom_chart_data(doc, filters, start, end, time_interval: str) -> dict:
	method = _custom_chart_source_method(doc)
	if not method:
		return {"labels": [], "datasets": []}
	data = method(
		chart_name=doc.name,
		filters=filters,
		from_date=str(start),
		to_date=str(end),
		time_interval=time_interval,
		timespan="Select Date Range",
		refresh=1,
	)
	return data if isinstance(data, dict) else {"labels": [], "datasets": []}


def _fetch_dashboard_chart_data(doc, filters, start, end, time_interval: str) -> dict:
	from frappe.desk.doctype.dashboard_chart.dashboard_chart import get as get_chart

	if getattr(doc, "chart_type", None) == "Custom":
		try:
			return _fetch_custom_chart_data(doc, filters, start, end, time_interval)
		except Exception:
			frappe.log_error(title=f"Dashboard chart period failed: {doc.name}")
			return {"labels": [], "datasets": []}

	args = {
		"chart_name": doc.name,
		"filters": filters,
		"from_date": str(start),
		"to_date": str(end),
		"timespan": "Select Date Range",
		"time_interval": time_interval,
		"refresh": 1,
	}
	try:
		data = get_chart(**args)
	except Exception:
		frappe.log_error(title=f"Dashboard chart period failed: {doc.name}")
		return {"labels": [], "datasets": []}
	return data if isinstance(data, dict) else {"labels": [], "datasets": []}


def _period_bounds(interval: str, offset: int):
	today = getdate()
	if interval == "Daily":
		day = getdate(add_to_date(today, days=-offset))
		return day, day
	if interval == "Weekly":
		week_start = getdate(add_to_date(today, days=-today.weekday()))
		start = getdate(add_to_date(week_start, days=-7 * offset))
		end = getdate(add_to_date(start, days=6))
		return start, end
	if interval == "Yearly":
		year = today.year - offset
		return getdate(f"{year}-01-01"), getdate(f"{year}-12-31")

	month_anchor = getdate(add_to_date(today, months=-offset))
	start = get_first_day(month_anchor)
	end = get_last_day(month_anchor)
	return getdate(start), getdate(end)


def _aggregate_card_value(doc, filters) -> float:
	function_map = {
		"Count": "COUNT",
		"Sum": "SUM",
		"Average": "AVG",
		"Minimum": "MIN",
		"Maximum": "MAX",
	}
	function = function_map.get(doc.function or "Count", "COUNT")
	if function == "COUNT":
		fields = [{"COUNT": "*", "as": "result"}]
	else:
		if not doc.aggregate_function_based_on:
			return 0.0
		fields = [{function: doc.aggregate_function_based_on, "as": "result"}]

	rows = frappe.get_list(
		doc.document_type,
		fields=fields,
		filters=filters,
		parent_doctype=doc.parent_document_type,
		order_by=None,
	)
	if not rows:
		return 0.0
	return flt(rows[0].get("result") or 0)
