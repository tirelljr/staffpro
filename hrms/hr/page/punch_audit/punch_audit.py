# Copyright (c) 2026, Frappe Technologies Pvt. Ltd. and Contributors
# License: GNU General Public License v3. See license.txt

"""Punch audit: who punched, from where, and how."""

from __future__ import annotations

import time

import frappe
import requests
from frappe import _
from frappe.utils import add_days, flt, get_datetime

from hrms.hr.clock_format import format_clock, parse_work_date

HR_ROLES = ("HR Manager", "HR User", "HR Assistant", "System Manager", "Administrator")
ROW_LIMIT = 1000
LOOKUP_LIMIT = 15
NOMINATIM_URL = "https://nominatim.openstreetmap.org/reverse"


def _require_hr():
	frappe.only_for(HR_ROLES)


@frappe.whitelist()
def get_punch_audit_filters():
	_require_hr()
	return {"departments": _departments(), "employees": _employees()}


@frappe.whitelist()
def get_punch_audit(
	from_date: str | None = None,
	to_date: str | None = None,
	department: str | None = None,
	employee: str | None = None,
):
	_require_hr()
	start, end = _date_range(from_date, to_date)
	employee_ids = _filtered_employee_ids(department, employee)
	if employee_ids == []:
		rows = []
		truncated = False
	else:
		rows, truncated = _checkins(start, end, employee_ids)
	return {
		"from_date": str(start),
		"to_date": str(end),
		"rows": rows,
		"truncated": truncated,
	}


@frappe.whitelist()
def resolve_gps_addresses(names: str | list | None = None):
	"""Reverse-geocode punches that have coordinates and no saved address."""
	_require_hr()
	if not frappe.get_meta("Employee Checkin").has_field("gps_address"):
		frappe.throw(_("Punch Audit fields are not installed yet. Run migrate."))

	wanted = _as_names(names)
	if not wanted:
		return {"rows": [], "resolved": 0, "remaining": 0, "failed": 0}

	pending = [
		row
		for row in frappe.get_all(
			"Employee Checkin",
			filters={"name": ["in", wanted[:200]]},
			fields=["name", "latitude", "longitude", "gps_address"],
			limit=200,
			ignore_permissions=True,
		)
		if _needs_address(row)
	]
	resolved = []
	failed = 0
	cache: dict[tuple[float, float], str] = {}
	consecutive_failures = 0
	looked_up = 0
	for row in pending:
		if looked_up >= LOOKUP_LIMIT or consecutive_failures >= 3:
			break
		key = (round(flt(row.latitude), 5), round(flt(row.longitude), 5))
		if key not in cache:
			if cache:
				time.sleep(1.1)
			cache[key] = _reverse_geocode(key[0], key[1])
			looked_up += 1
		address = cache[key]
		if not address:
			failed += 1
			consecutive_failures += 1
			continue
		consecutive_failures = 0
		frappe.db.set_value("Employee Checkin", row.name, "gps_address", address, update_modified=False)
		resolved.append({"name": row.name, "gps_address": address})

	return {
		"rows": resolved,
		"resolved": len(resolved),
		"remaining": max(len(pending) - len(resolved), 0),
		"failed": failed,
	}


def _date_range(from_date, to_date):
	start = parse_work_date(from_date)
	end = parse_work_date(to_date)
	if end < start:
		start, end = end, start
	return start, end


def _departments() -> list[str]:
	names = []
	for row in frappe.get_all(
		"Department",
		filters={"is_group": 0},
		fields=["name"],
		order_by="name asc",
		limit=200,
		ignore_permissions=True,
	):
		name = row.name or ""
		if not name or name == "All Departments" or str(name).startswith("All Departments - "):
			continue
		names.append(name)
	return names


def _employees() -> list[dict]:
	return frappe.get_all(
		"Employee",
		fields=["name", "employee_name", "department"],
		order_by="employee_name asc",
		limit=800,
		ignore_permissions=True,
	)


def _filtered_employee_ids(department: str | None, employee: str | None):
	department = (department or "").strip()
	employee = (employee or "").strip()
	if not department and not employee:
		return None
	filters = {}
	if department:
		filters["department"] = department
	if employee:
		filters["name"] = employee
	return frappe.get_all("Employee", filters=filters, pluck="name", ignore_permissions=True)


def _checkin_fields() -> list[str]:
	meta = frappe.get_meta("Employee Checkin")
	fields = ["name", "employee", "employee_name", "log_type", "time", "device_id", "latitude", "longitude"]
	for fieldname in ("client_ip", "clock_method", "gps_address"):
		if meta.has_field(fieldname):
			fields.append(fieldname)
	return fields


def _checkins(start, end, employee_ids):
	filters = [
		["time", ">=", get_datetime(start)],
		["time", "<", get_datetime(add_days(end, 1))],
	]
	if employee_ids is not None:
		filters.append(["employee", "in", employee_ids])
	raw = frappe.get_all(
		"Employee Checkin",
		filters=filters,
		fields=_checkin_fields(),
		order_by="time asc",
		limit=ROW_LIMIT + 1,
		ignore_permissions=True,
	)
	truncated = len(raw) > ROW_LIMIT
	raw = raw[:ROW_LIMIT]
	departments = _department_by_employee([row.employee for row in raw if row.employee])
	rows = []
	for row in raw:
		when = get_datetime(row.time) if row.time else None
		rows.append(
			{
				"name": row.name,
				"employee": row.employee,
				"employee_name": row.employee_name or row.employee,
				"department": departments.get(row.employee) or "",
				"log_type": (row.log_type or "").upper(),
				"time": when.strftime("%Y-%m-%d %H:%M:%S") if when else "",
				"time_label": _format_punch_datetime(when),
				"client_ip": row.get("client_ip") or "",
				"device_id": row.device_id or "",
				"clock_method": row.get("clock_method") or "",
				"gps_address": row.get("gps_address") or "",
				"latitude": flt(row.latitude) if row.latitude else 0,
				"longitude": flt(row.longitude) if row.longitude else 0,
			}
		)
	return rows, truncated


def _department_by_employee(employee_ids: list[str]) -> dict:
	if not employee_ids:
		return {}
	rows = frappe.get_all(
		"Employee",
		filters={"name": ["in", list(set(employee_ids))]},
		fields=["name", "department"],
		ignore_permissions=True,
	)
	return {row.name: row.department or "" for row in rows}


def _format_punch_datetime(when) -> str:
	if not when:
		return ""
	clock = format_clock(when)
	return f"{when.strftime('%m/%d/%Y')} {clock}".strip()


def _as_names(names) -> list[str]:
	if not names:
		return []
	if isinstance(names, str):
		names = frappe.parse_json(names)
	if isinstance(names, str):
		names = [names]
	if not isinstance(names, (list, tuple)):
		return []
	return [str(name).strip() for name in names if str(name).strip()]


def _needs_address(row) -> bool:
	if (row.get("gps_address") or "").strip():
		return False
	return bool(flt(row.latitude) or flt(row.longitude))


def _reverse_geocode(lat: float, lng: float) -> str:
	try:
		response = requests.get(
			NOMINATIM_URL,
			params={"format": "jsonv2", "lat": lat, "lon": lng},
			headers={"User-Agent": "StaffProHR punch-audit"},
			timeout=8,
		)
		response.raise_for_status()
		payload = response.json() or {}
	except Exception:
		return ""
	return str(payload.get("display_name") or "").strip()[:1000]
