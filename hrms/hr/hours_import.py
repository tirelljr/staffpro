# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

"""Import clock entries from a CSV or Excel file into Attendance hours."""

from __future__ import annotations

from datetime import date, datetime, time

import frappe
from frappe import _
from frappe.utils import cstr, getdate, strip_html

HEADER_FIELDS = {
	"employee": (
		"employee",
		"agent",
		"full name",
		"employee name",
		"name",
		"user",
		"employee id",
	),
	"date": ("date", "attendance date", "day"),
	"in_time": ("in", "in time", "clock in", "start", "start time"),
	"out_time": ("out", "out time", "clock out", "end", "end time"),
	"shift": ("shift", "shift type"),
	"note": ("note", "notes", "comment", "comments"),
}


def header_map(headers: list[str]) -> dict[str, int]:
	"""Map known column titles to field names. The first matching column wins."""
	mapped: dict[str, int] = {}
	for index, header in enumerate(headers or []):
		key = _header_key(header)
		if not key:
			continue
		for fieldname, aliases in HEADER_FIELDS.items():
			if fieldname in mapped:
				continue
			if key == fieldname.replace("_", " ") or key in aliases:
				mapped[fieldname] = index
				break
	return mapped


def parse_day(value) -> date | None:
	text = cstr(value).strip()
	if not text:
		return None
	head = text.replace("T", " ").split(" ", 1)[0]
	for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%m-%d-%Y", "%m/%d/%y"):
		try:
			return datetime.strptime(head, fmt).date()
		except ValueError:
			continue
	try:
		return getdate(head)
	except Exception:
		return None


def clock_text(value) -> str:
	text = cstr(value).strip()
	if not text:
		return ""
	normalized = text.replace("T", " ")
	if len(normalized) >= 16 and normalized[4:5] == "-" and " " in normalized:
		return normalized.split(" ", 1)[1][:8]
	return text


def cell_text(value) -> str:
	if value is None:
		return ""
	if isinstance(value, datetime):
		if value.year <= 1900:
			return value.strftime("%H:%M:%S")
		if value.hour or value.minute or value.second:
			return value.strftime("%Y-%m-%d %H:%M:%S")
		return value.date().isoformat()
	if isinstance(value, time):
		return value.strftime("%H:%M:%S")
	if isinstance(value, date):
		return value.isoformat()
	if isinstance(value, bool):
		return "1" if value else "0"
	if isinstance(value, int):
		return str(value)
	if isinstance(value, float):
		if 0 < value < 1:
			total = int(round(value * 24 * 60 * 60))
			hours, remainder = divmod(total, 3600)
			minutes, seconds = divmod(remainder, 60)
			return f"{hours:02d}:{minutes:02d}:{seconds:02d}"
		if value.is_integer():
			return str(int(value))
		return format(value, "f").rstrip("0").rstrip(".")
	return str(value).strip()


@frappe.whitelist()
def import_hours_file(filename: str | None = None, filedata: str | None = None) -> dict:
	frappe.has_permission("Attendance", "create", throw=True)
	frappe.has_permission("Employee Checkin", "create", throw=True)

	headers, body = _read_table(filename, filedata)
	mapping = header_map(headers)
	missing = [label for field, label in (("employee", _("Employee")), ("date", _("Date")), ("in_time", _("In"))) if field not in mapping]
	if missing:
		frappe.throw(_("The file needs these columns: {0}").format(", ".join(missing)))

	employees = _employee_index()
	shifts = _shift_index()
	created = []
	failed = []
	for index, row in enumerate(body, start=2):
		values = {field: _cell(row, mapping.get(field)) for field in HEADER_FIELDS}
		if not any(values.values()):
			continue
		frappe.db.savepoint("hours_import_row")
		try:
			name = _import_row(values, employees, shifts)
			created.append({"row": index, "name": name})
		except Exception as exc:
			frappe.db.rollback(save_point="hours_import_row")
			failed.append({"row": index, "error": _error_text(exc)})

	return {
		"created": created,
		"failed": failed,
		"created_count": len(created),
		"failed_count": len(failed),
	}


def _import_row(values: dict, employees: dict[str, str], shifts: dict[str, str]) -> str:
	from hrms.hr.doctype.attendance.attendance import add_hours_entry

	raw_employee = values.get("employee") or ""
	employee = employees.get(_person_key(raw_employee))
	if not employee:
		frappe.throw(_("Could not find employee {0}.").format(raw_employee or _("(blank)")))

	attendance_date = parse_day(values.get("date"))
	if not attendance_date:
		frappe.throw(_("Date {0} is not valid. Use YYYY-MM-DD or MM/DD/YYYY.").format(values.get("date") or _("(blank)")))

	in_time = clock_text(values.get("in_time"))
	out_time = clock_text(values.get("out_time"))
	if not in_time:
		frappe.throw(_("In time is required."))
	if not out_time:
		frappe.throw(_("Out time is required."))

	shift = ""
	raw_shift = (values.get("shift") or "").strip()
	if raw_shift:
		shift = shifts.get(raw_shift.lower())
		if not shift:
			frappe.throw(_("Shift {0} was not found.").format(raw_shift))

	return add_hours_entry(
		employee=employee,
		attendance_date=attendance_date,
		in_time=in_time,
		out_time=out_time,
		shift=shift or None,
		comment=(values.get("note") or "").strip() or None,
	)


def _read_table(filename: str | None, filedata: str | None) -> tuple[list[str], list[list[str]]]:
	from hrms.hr.agent_import import _load_bytes, _read_csv, _read_xlsx

	name, content = _load_bytes(filename, filedata, None)
	ext = (name.rsplit(".", 1)[-1] if "." in (name or "") else "").lower()
	if ext in {"xlsx", "xlsm"}:
		raw_rows = _read_xlsx(content)
	elif ext in {"csv", "txt"} or not ext:
		raw_rows = _read_csv(content)
	else:
		frappe.throw(_("Upload a .csv or .xlsx file."))
	rows = [[cell_text(value) for value in (row or [])] for row in raw_rows]
	if not rows:
		frappe.throw(_("The file is empty."))
	headers = rows[0]
	if not any(headers):
		frappe.throw(_("The first row must contain column headers."))
	body = []
	width = len(headers)
	for row in rows[1:]:
		values = list(row[:width])
		if len(values) < width:
			values.extend([""] * (width - len(values)))
		if any(values):
			body.append(values)
	if not body:
		frappe.throw(_("Add at least one hours row under the header row."))
	return headers, body


def _employee_index() -> dict[str, str]:
	rows = frappe.get_all(
		"Employee",
		filters={"status": "Active"},
		fields=["name", "employee_name", "first_name", "last_name"],
		limit=0,
	)
	index: dict[str, str] = {}

	def add(key: str, name: str, overwrite: bool = False) -> None:
		normalized = _person_key(key)
		if normalized and (overwrite or normalized not in index):
			index[normalized] = name

	for row in rows:
		add(row.employee_name, row.name)
		if row.last_name and row.first_name:
			add(f"{row.last_name}, {row.first_name}", row.name)
			add(f"{row.first_name} {row.last_name}", row.name)
		add(row.name, row.name, overwrite=True)
	return index


def _shift_index() -> dict[str, str]:
	index = {}
	for name in frappe.get_all("Shift Type", pluck="name", limit=0):
		key = cstr(name).strip().lower()
		if key:
			index[key] = name
	return index


def _cell(row: list[str], index: int | None) -> str:
	if index is None or index >= len(row):
		return ""
	return cstr(row[index]).strip()


def _header_key(value: str) -> str:
	return " ".join(cstr(value).replace("_", " ").strip().lower().split())


def _person_key(value: str) -> str:
	return " ".join(cstr(value).strip().lower().split())


def _error_text(exc: Exception) -> str:
	message = getattr(exc, "message", None) or exc
	text = strip_html(cstr(message)).strip()
	return text or _("Could not import this row.")
