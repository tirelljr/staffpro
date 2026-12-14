# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

"""Close a forgotten morning clock-in at the scheduled end after a 5-hour grace."""

from __future__ import annotations

from datetime import datetime, time, timedelta

import frappe
from frappe import _
from frappe.utils import add_days, get_time, getdate, now_datetime

from hrms.payroll.daily_pay import (
	_as_datetime,
	_log_value,
	pair_checkin_logs,
	resync_attendance_from_day_logs,
	scheduled_work_window,
)

FORGOTTEN_OUT_GRACE_HOURS = 5
LOOKBACK_DAYS = 7
DEFAULT_END = "17:00:00"


def run_scheduled_forgotten_clock_outs():
	"""Hourly job wrapper so a single failure does not stop other hourly tasks."""
	try:
		return close_forgotten_clock_outs()
	except Exception:
		frappe.log_error(title="Forgotten clock-out close failed")
		return []


def close_forgotten_clock_outs(as_of=None) -> list[str]:
	"""Insert a scheduled OUT when a morning IN has no punch 5 hours after shift end.

	Only the first open pair of the day is closed, and only when that IN is the
	morning clock-in. A punched lunch (two pairs) is left alone.
	"""
	as_of = _as_datetime(as_of) or now_datetime()
	if as_of.tzinfo is not None:
		as_of = as_of.replace(tzinfo=None)
	start_day = add_days(getdate(as_of), -LOOKBACK_DAYS)
	logs = frappe.get_all(
		"Employee Checkin",
		filters={
			"employee": ["is", "set"],
			"time": ["between", [f"{start_day} 00:00:00", as_of.strftime("%Y-%m-%d %H:%M:%S")]],
		},
		fields=["name", "employee", "log_type", "time", "shift", "shift_start", "shift_end", "attendance"],
		order_by="time asc",
		limit=0,
	)
	grouped: dict[tuple, list] = {}
	for log in logs:
		grouped.setdefault((log.employee, getdate(log.time)), []).append(log)

	closed: list[str] = []
	for (employee, day), day_logs in grouped.items():
		name = _close_employee_day(employee, day, day_logs, as_of)
		if name:
			closed.append(name)
	return closed


def _close_employee_day(employee: str, day, logs: list, as_of: datetime) -> str | None:
	result = pair_checkin_logs(logs)
	pairs = result.get("pairs") or []
	if len(pairs) != 1 or not pairs[0].get("open"):
		return None

	in_time = _as_datetime(pairs[0].get("in_time"))
	if not in_time:
		return None

	shift_name = next((_log_value(log, "shift") for log in logs if _log_value(log, "shift")), None)
	if not shift_name:
		shift_name = frappe.db.get_value(
			"Attendance",
			{"employee": employee, "attendance_date": day, "docstatus": ("<", 2)},
			"shift",
		)
	window_start, window_end = scheduled_work_window(employee, day, logs, shift_name)
	if not window_end:
		window_start, window_end = _default_day_window(day, in_time)
	if not window_end or not _is_morning_clock_in(in_time, window_start, window_end):
		return None
	if window_end <= in_time:
		return None
	if as_of < window_end + timedelta(hours=FORGOTTEN_OUT_GRACE_HOURS):
		return None

	_insert_scheduled_out(employee, window_end, shift_name)
	attendance_name = resync_attendance_from_day_logs(employee, day)
	if attendance_name:
		_comment_auto_out(attendance_name)
	return attendance_name


def _is_morning_clock_in(in_time, window_start, window_end) -> bool:
	in_dt = _as_datetime(in_time)
	start = _as_datetime(window_start)
	end = _as_datetime(window_end)
	if not in_dt:
		return False
	if start and end and end > start:
		midpoint = start + (end - start) / 2
		return in_dt < midpoint
	return in_dt.time() < time(12, 0)


def _default_day_window(day, in_time) -> tuple[datetime | None, datetime | None]:
	in_dt = _as_datetime(in_time)
	if not in_dt:
		return None, None
	start = datetime.combine(getdate(day), time(8, 0))
	end = datetime.combine(getdate(day), get_time(DEFAULT_END))
	if end <= in_dt:
		end += timedelta(days=1)
	return start, end


def _insert_scheduled_out(employee: str, when: datetime, shift: str | None) -> None:
	log = frappe.get_doc(
		{
			"doctype": "Employee Checkin",
			"employee": employee,
			"log_type": "OUT",
			"time": when,
			"shift": shift,
			"skip_auto_attendance": 1,
		}
	)
	log.flags.ignore_geolocation = True
	log.flags.ignore_ip_restriction = True
	log.flags.staff_pro_auto_clock = True
	log.insert(ignore_permissions=True)


def _comment_auto_out(attendance_name: str) -> None:
	from hrms.hr.doctype.attendance.attendance import _add_hours_comment

	_add_hours_comment(
		attendance_name,
		_("Auto clock-out at scheduled end (no punch 5 hours after shift end)."),
	)
