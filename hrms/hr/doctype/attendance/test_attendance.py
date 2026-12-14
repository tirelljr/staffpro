# Copyright (c) 2015, Frappe Technologies Pvt. Ltd. and Contributors and Contributors
# See license.txt

from datetime import datetime

import frappe
from frappe.utils import (
	add_days,
	add_months,
	flt,
	get_first_day,
	get_last_day,
	get_time,
	get_year_ending,
	get_year_start,
	getdate,
	nowdate,
)
from frappe.utils.user import add_role

from erpnext.setup.doctype.employee.test_employee import make_employee

from hrms.hr.doctype.attendance.attendance import (
	DuplicateAttendanceError,
	OverlappingShiftAttendanceError,
	add_absence,
	add_hours_adjustment,
	delete_hours_adjustment,
	add_hours_entries,
	add_hours_entry,
	approve_hours_entries,
	cancel_hours_entries,
	cancel_hours_entry,
	get_calendar_day_roster,
	get_events,
	get_hours_entry,
	get_hours_filter_options,
	get_hours_rows,
	get_hours_totals,
	get_unmarked_days,
	mark_attendance,
	mark_bulk_attendance,
	update_hours_entry,
)
from hrms.hr.doctype.holiday_list_assignment.test_holiday_list_assignment import (
	assign_holiday_list,
	create_holiday_list_assignment,
)
from hrms.tests.test_utils import get_first_sunday
from hrms.tests.utils import HRMSTestSuite


class TestAttendance(HRMSTestSuite):
	def setUp(self):
		self.holiday_list = "Salary Slip Test Holiday List"

	def test_duplicate_attendance(self):
		employee = make_employee("test_duplicate_attendance@example.com", company="_Test Company")
		date = nowdate()

		mark_attendance(employee, date, "Present")
		attendance = frappe.get_doc(
			{
				"doctype": "Attendance",
				"employee": employee,
				"attendance_date": date,
				"status": "Absent",
				"company": "_Test Company",
			}
		)

		self.assertRaises(DuplicateAttendanceError, attendance.insert)

	def test_duplicate_attendance_with_shift(self):
		from hrms.hr.doctype.shift_type.test_shift_type import setup_shift_type

		employee = make_employee("test_duplicate_attendance@example.com", company="_Test Company")
		date = nowdate()

		shift_1 = setup_shift_type(shift_type="Shift 1", start_time="08:00:00", end_time="10:00:00")
		mark_attendance(employee, date, "Present", shift=shift_1.name)

		# attendance record with shift
		attendance = frappe.get_doc(
			{
				"doctype": "Attendance",
				"employee": employee,
				"attendance_date": date,
				"status": "Absent",
				"company": "_Test Company",
				"shift": shift_1.name,
			}
		)

		self.assertRaises(DuplicateAttendanceError, attendance.insert)

		# attendance record without any shift
		attendance = frappe.get_doc(
			{
				"doctype": "Attendance",
				"employee": employee,
				"attendance_date": date,
				"status": "Absent",
				"company": "_Test Company",
			}
		)

		self.assertRaises(DuplicateAttendanceError, attendance.insert)

	def test_overlapping_shift_attendance_validation(self):
		from hrms.hr.doctype.shift_type.test_shift_type import setup_shift_type

		employee = make_employee("test_overlap_attendance@example.com", company="_Test Company")
		date = nowdate()

		shift_1 = setup_shift_type(shift_type="Shift 1", start_time="08:00:00", end_time="10:00:00")
		shift_2 = setup_shift_type(shift_type="Shift 2", start_time="09:30:00", end_time="11:00:00")

		mark_attendance(employee, date, "Present", shift=shift_1.name)

		# attendance record with overlapping shift
		attendance = frappe.get_doc(
			{
				"doctype": "Attendance",
				"employee": employee,
				"attendance_date": date,
				"status": "Absent",
				"company": "_Test Company",
				"shift": shift_2.name,
			}
		)

		self.assertRaises(OverlappingShiftAttendanceError, attendance.insert)

	def test_allow_attendance_with_different_shifts(self):
		# allows attendance with 2 different non-overlapping shifts
		from hrms.hr.doctype.shift_type.test_shift_type import setup_shift_type

		employee = make_employee("test_duplicate_attendance@example.com", company="_Test Company")
		date = nowdate()

		shift_1 = setup_shift_type(shift_type="Shift 1", start_time="08:00:00", end_time="10:00:00")
		shift_2 = setup_shift_type(shift_type="Shift 2", start_time="11:00:00", end_time="12:00:00")

		mark_attendance(employee, date, "Present", shift_1.name)
		frappe.get_doc(
			{
				"doctype": "Attendance",
				"employee": employee,
				"attendance_date": date,
				"status": "Absent",
				"company": "_Test Company",
				"shift": shift_2.name,
			}
		).insert()

	def test_mark_absent(self):
		employee = make_employee("test_mark_absent@example.com", company="_Test Company")
		date = nowdate()

		attendance = mark_attendance(employee, date, "Absent")
		fetch_attendance = frappe.get_value(
			"Attendance", {"employee": employee, "attendance_date": date, "status": "Absent"}
		)
		self.assertEqual(attendance, fetch_attendance)

	def test_unmarked_days(self):
		first_sunday = get_first_sunday(self.holiday_list, for_date=get_last_day(add_months(getdate(), -1)))
		attendance_date = add_days(first_sunday, 1)

		employee = make_employee(
			"test_unmarked_days@example.com",
			date_of_joining=add_days(attendance_date, -1),
			company="_Test Company",
		)
		frappe.db.set_value("Employee", employee, "holiday_list", self.holiday_list)

		mark_attendance(employee, attendance_date, "Present")

		unmarked_days = get_unmarked_days(
			employee, get_first_day(attendance_date), get_last_day(attendance_date)
		)
		unmarked_days = [getdate(date) for date in unmarked_days]

		# attendance already marked for the day
		self.assertNotIn(attendance_date, unmarked_days)
		# attendance unmarked
		self.assertIn(getdate(add_days(attendance_date, 1)), unmarked_days)
		# holiday considered in unmarked days
		self.assertIn(first_sunday, unmarked_days)

	@assign_holiday_list("Salary Slip Test Holiday List", "_Test Company")
	def test_unmarked_days_excluding_holidays(self):
		first_sunday = get_first_sunday(self.holiday_list, for_date=get_last_day(add_months(getdate(), -1)))
		attendance_date = add_days(first_sunday, 1)

		employee = make_employee(
			"test_unmarked_days@example.com",
			date_of_joining=add_days(attendance_date, -1),
			company="_Test Company",
		)

		mark_attendance(employee, attendance_date, "Present")

		unmarked_days = get_unmarked_days(
			employee, get_first_day(attendance_date), get_last_day(attendance_date), exclude_holidays=True
		)
		unmarked_days = [getdate(date) for date in unmarked_days]

		# attendance already marked for the day
		self.assertNotIn(attendance_date, unmarked_days)
		# attendance unmarked
		self.assertIn(getdate(add_days(attendance_date, 1)), unmarked_days)
		# holidays not considered in unmarked days
		self.assertNotIn(first_sunday, unmarked_days)

	def test_unmarked_days_excluding_holidays_across_two_holiday_list_assignments(self):
		from hrms.payroll.doctype.salary_slip.test_salary_slip import make_holiday_list

		employee = make_employee("test_unmarked_days_exclude_holidays@example.com", company="_Test Company")
		start_date = get_first_day(getdate())
		mid_date = add_days(start_date, 15)
		end_date = get_last_day(getdate())
		holiday_list_1 = make_holiday_list(
			"First Holiday List", from_date=start_date, to_date=add_days(mid_date, -1)
		)
		holiday_list_2 = make_holiday_list("Second Holiday List", from_date=mid_date, to_date=end_date)
		create_holiday_list_assignment("Employee", employee, holiday_list=holiday_list_1)
		create_holiday_list_assignment("Employee", employee, holiday_list=holiday_list_2)

		unmarked_days = get_unmarked_days(employee, start_date, end_date, exclude_holidays=True)
		unmarked_days = [getdate(date) for date in unmarked_days]
		sunday_in_holiday_list_1 = get_first_sunday(holiday_list=holiday_list_1, for_date=start_date)
		sunday_in_holiday_list_2 = get_first_sunday(holiday_list=holiday_list_2, for_date=end_date)

		self.assertNotIn(sunday_in_holiday_list_1, unmarked_days)
		self.assertNotIn(sunday_in_holiday_list_2, unmarked_days)

	def test_unmarked_days_as_per_joining_and_relieving_dates(self):
		first_sunday = get_first_sunday(self.holiday_list, for_date=get_last_day(add_months(getdate(), -1)))
		date = add_days(first_sunday, 1)

		doj = add_days(date, 1)
		relieving_date = add_days(date, 5)
		employee = make_employee(
			"test_unmarked_days_as_per_doj@example.com",
			date_of_joining=doj,
			relieving_date=relieving_date,
			company="_Test Company",
		)

		frappe.db.set_value("Employee", employee, "holiday_list", self.holiday_list)

		attendance_date = add_days(date, 2)
		mark_attendance(employee, attendance_date, "Present")

		unmarked_days = get_unmarked_days(
			employee, get_first_day(attendance_date), get_last_day(attendance_date)
		)
		unmarked_days = [getdate(date) for date in unmarked_days]

		# attendance already marked for the day
		self.assertNotIn(attendance_date, unmarked_days)
		# date before doj not in unmarked days
		self.assertNotIn(add_days(doj, -1), unmarked_days)
		# date after relieving not in unmarked days
		self.assertNotIn(add_days(relieving_date, 1), unmarked_days)

	def test_duplicate_attendance_when_created_from_checkins_and_tool(self):
		from hrms.hr.doctype.employee_checkin.test_employee_checkin import make_checkin
		from hrms.hr.doctype.shift_type.test_shift_type import setup_shift_type

		shift = setup_shift_type(shift_type="Shift 1", start_time="08:00:00", end_time="17:00:00")
		employee = make_employee(
			"test_duplicate@attendance.com", company="_Test Company", default_shift=shift.name
		)
		mark_attendance(employee, getdate(), "Half Day", shift=shift.name, half_day_status="Absent")
		make_checkin(employee, datetime.combine(getdate(), get_time("14:00:00")))
		shift.process_auto_attendance()

		attendances = frappe.get_all(
			"Attendance",
			filters={
				"employee": employee,
				"attendance_date": getdate(),
			},
		)
		self.assertEqual(len(attendances), 1)

	def test_get_events_returns_attendance(self):
		employee = frappe.get_doc("Employee", {"first_name": "_Test Employee"})

		attendance_name = mark_attendance(employee.name, getdate(), status="Present")
		attendance = frappe.get_value("Attendance", attendance_name, "status")

		self.assertEqual(attendance, "Present")

		frappe.set_user(employee.user_id)
		try:
			events = get_events(start=getdate(), end=getdate())
		finally:
			frappe.set_user("Administrator")

		self.assertTrue(events)
		attendance_events = [e for e in events if e.get("doctype") == "Attendance"]
		self.assertTrue(attendance_events)
		self.assertEqual(attendance_events[0].get("status"), "Present")
		self.assertEqual(
			attendance_events[0].get("employee_name"),
			frappe.db.get_value("Employee", employee.name, "employee_name"),
		)
		self.assertEqual(attendance_events[0].get("attendance_date"), getdate())
		self.assertEqual(attendance_events[0].get("employee"), employee.name)
		self.assertIn("image", attendance_events[0])
		self.assertIn("client", attendance_events[0])

	def test_get_events_includes_client_name(self):
		from frappe.custom.doctype.custom_field.custom_field import create_custom_fields

		from hrms.setup import get_custom_fields

		create_custom_fields(get_custom_fields(), ignore_validate=True)
		if not frappe.get_meta("Employee").has_field("bill_to_customer"):
			self.skipTest("Employee.bill_to_customer is not installed")

		customer_name = "_Test Calendar Client"
		if not frappe.db.exists("Customer", customer_name):
			customer_group = (
				frappe.db.get_value("Customer Group", {"is_group": 0}, "name") or "Commercial"
			)
			territory = frappe.db.get_value("Territory", {"is_group": 0}, "name") or "All Territories"
			frappe.get_doc(
				{
					"doctype": "Customer",
					"customer_name": customer_name,
					"customer_type": "Company",
					"customer_group": customer_group,
					"territory": territory,
				}
			).insert(ignore_permissions=True)

		employee = make_employee("test_calendar_client@example.com", company="_Test Company")
		frappe.db.set_value("Employee", employee, "bill_to_customer", customer_name)
		mark_attendance(employee, getdate(), status="Present")

		events = get_events(start=getdate(), end=getdate())
		row = next(
			event
			for event in events
			if event.get("doctype") == "Attendance" and event.get("employee") == employee
		)
		self.assertEqual(row.get("client"), customer_name)

	def test_get_events_for_system_manager_without_employee(self):
		employee = make_employee("test_calendar_admin_events@example.com", company="_Test Company")
		mark_attendance(employee, getdate(), status="Present")

		events = get_events(start=getdate(), end=getdate())
		attendance_events = [e for e in events if e.get("doctype") == "Attendance" and e.get("employee") == employee]
		self.assertTrue(attendance_events)
		self.assertEqual(attendance_events[0].get("status"), "Present")

	def test_calendar_day_roster_includes_in_out(self):
		employee = make_employee(
			"test_calendar_day_roster@example.com",
			company="_Test Company",
			first_name="Roster",
			last_name="Agent",
		)
		attendance_name = mark_attendance(employee, getdate(), status="Present")
		frappe.db.set_value(
			"Attendance",
			attendance_name,
			{
				"in_time": datetime.now().replace(hour=8, minute=5, second=0, microsecond=0),
				"late_entry": 1,
			},
			update_modified=False,
		)

		payload = get_calendar_day_roster(str(getdate()))
		row = next(item for item in payload["details"] if item["employee"] == employee)
		self.assertEqual(row["status"], "IN")
		self.assertTrue(row["in_time"])
		self.assertEqual(row["attendance_status"], "Present")
		self.assertIn("client", row)

	def test_get_events_includes_today_roster_without_attendance(self):
		employee = make_employee(
			"test_calendar_live_today@example.com",
			company="_Test Company",
			first_name="LiveToday",
			last_name="Agent",
		)

		events = get_events(start=getdate(), end=getdate())
		row = next(
			event
			for event in events
			if event.get("doctype") == "Attendance" and event.get("employee") == employee
		)
		self.assertEqual(row.get("inout"), "OUT")
		self.assertIn("client", row)
		self.assertEqual(row.get("employee_name"), frappe.db.get_value("Employee", employee, "employee_name"))

	def test_bulk_attendance_marking_through_bg(self):
		user1 = "test_bg1@example.com"
		user2 = "test_bg2@example.com"
		employee1 = make_employee("test_bg1@example.com", company="_Test Company")
		employee2 = make_employee("test_bg2@example.com", company="_Test Company")
		add_role(user1, "HR Manager")
		add_role(user2, "HR Manager")
		frappe.flags.test_bg_job = True
		frappe.set_user(user1)
		data1 = frappe._dict(unmarked_days=[getdate()], employee=employee1, status="Present", shift="")
		data2 = frappe._dict(unmarked_days=[getdate()], employee=employee2, status="Present", shift="")
		mark_bulk_attendance(data1)
		self.assertStartsWith(
			frappe.message_log[-1].message, "Bulk attendance marking is queued with a background job."
		)
		frappe.set_user(user2)
		mark_bulk_attendance(data1)
		self.assertStartsWith(
			frappe.message_log[-1].message, "Bulk attendance marking is already in progress for employee"
		)
		mark_bulk_attendance(data2)
		self.assertStartsWith(
			frappe.message_log[-1].message, "Bulk attendance marking is queued with a background job."
		)
		frappe.flags.test_bg_job = False
		mark_bulk_attendance(data2)
		frappe.set_user("Administrator")
		attendance_records = frappe.get_all("Attendance", {"employee": employee2})
		self.assertEqual(len(attendance_records), 1)

	def test_add_hours_entry_creates_attendance_and_checkins(self):
		employee = make_employee("test_hours_entry@example.com", company="_Test Company")
		date = nowdate()
		name = add_hours_entry(employee, date, "09:00:00", "17:30:00")
		attendance = frappe.get_doc("Attendance", name)

		self.assertEqual(attendance.status, "Present")
		self.assertEqual(attendance.working_hours, 8.5)
		self.assertTrue(attendance.in_time)
		self.assertTrue(attendance.out_time)

		checkins = frappe.get_all(
			"Employee Checkin",
			filters={"employee": employee, "attendance": name},
			fields=["log_type"],
			order_by="time",
		)
		self.assertEqual([row.log_type for row in checkins], ["IN", "OUT"])

		totals = get_hours_totals(from_date=date, to_date=date, employee=employee)
		self.assertEqual(totals["total"], 8.5)
		self.assertEqual(totals["paid"], 0)
		self.assertEqual(totals["unpaid"], 8.5)

		payload = get_hours_rows(from_date=date, to_date=date, employee=employee)
		self.assertEqual(len(payload["rows"]), 1)
		self.assertEqual(payload["rows"][0]["name"], name)
		self.assertEqual(payload["totals"]["total"], 8.5)
		self.assertEqual(payload["rows"][0]["reg"], 8.5)
		self.assertEqual(payload["rows"][0]["paid"], 0)
		self.assertEqual(payload["rows"][0]["unpaid"], 8.5)
		self.assertEqual(payload["approval"], "Not Approved Yet")

		self.assertEqual(approve_hours_entries([name]).get("approved"), [name])
		payload = get_hours_rows(from_date=date, to_date=date, employee=employee)
		self.assertEqual(payload["rows"][0]["paid"], 8.5)
		self.assertEqual(payload["rows"][0]["unpaid"], 0)
		self.assertEqual(payload["approval"], "Approved")

		add_hours_entry(employee, add_days(date, 1), "09:00:00", "17:00:00", comment="test note")
		payload = get_hours_rows(from_date=add_days(date, 1), to_date=add_days(date, 1), employee=employee)
		self.assertTrue(payload["rows"][0]["comments"])
		self.assertEqual(payload["rows"][0]["comments"][0]["content"], "test note")

		cancel_hours_entry(name)
		self.assertFalse(frappe.db.exists("Attendance", {"name": name, "docstatus": ("<", 2)}))

	def test_add_hours_entry_reuses_existing_checkin_timestamp(self):
		employee = make_employee("test_hours_reuse_checkin@example.com", company="_Test Company")
		date = nowdate()
		first = add_hours_entry(employee, date, "09:00:00", "17:00:00")
		second = add_hours_entry(employee, date, "09:00:00", "17:00:00")
		self.assertEqual(first, second)

		checkins = frappe.get_all(
			"Employee Checkin",
			filters={"employee": employee, "attendance": first},
			fields=["log_type"],
			order_by="time",
		)
		self.assertEqual([row.log_type for row in checkins], ["IN", "OUT"])
		self.assertEqual(flt(frappe.db.get_value("Attendance", first, "working_hours")), 8)

	def test_add_hours_entry_same_day_appends_pair(self):
		employee = make_employee("test_hours_append@example.com", company="_Test Company")
		date = nowdate()
		first = add_hours_entry(employee, date, "09:00:00", "12:00:00")
		second = add_hours_entry(employee, date, "13:00:00", "17:00:00")
		self.assertEqual(first, second)

		checkins = frappe.get_all(
			"Employee Checkin",
			filters={"employee": employee, "attendance": first},
			fields=["log_type", "time"],
			order_by="time",
		)
		self.assertEqual([row.log_type for row in checkins], ["IN", "OUT", "IN", "OUT"])
		self.assertEqual(flt(frappe.db.get_value("Attendance", first, "working_hours")), 7)

		payload = get_hours_rows(from_date=date, to_date=date, employee=employee)
		self.assertEqual(len(payload["rows"]), 2)
		self.assertEqual(sum(1 for row in payload["rows"] if row["kind"] == "pair"), 2)
		self.assertEqual(sum(1 for row in payload["rows"] if row["kind"] == "lunch"), 0)

	def test_update_hours_entry_changes_times(self):
		employee = make_employee("test_hours_edit@example.com", company="_Test Company")
		date = nowdate()
		name = add_hours_entry(employee, date, "09:00:00", "17:00:00", comment="first")
		new_name = update_hours_entry(name, date, "10:00:00", "18:00:00", comment="updated")
		entry = get_hours_entry(new_name)
		self.assertEqual(entry["in_time"], "10:00:00")
		self.assertEqual(entry["out_time"], "18:00:00")
		self.assertEqual(entry["comment"], "updated")

	def test_set_clock_times_replaces_existing_punches(self):
		from hrms.hr.doctype.attendance.attendance import set_clock_times

		employee = make_employee("test_hours_set_clock@example.com", company="_Test Company")
		date = nowdate()
		add_hours_entry(employee, date, "09:00:00", "17:00:00")
		name = set_clock_times(employee=employee, attendance_date=date, in_time="10:00 AM", out_time="4:00 PM")
		entry = get_hours_entry(name)
		self.assertEqual(entry["in_time"], "10:00:00")
		self.assertEqual(entry["out_time"], "16:00:00")

	def test_add_hours_entries_creates_for_each_employee(self):
		employee_one = make_employee("test_hours_bulk_one@example.com", company="_Test Company")
		employee_two = make_employee("test_hours_bulk_two@example.com", company="_Test Company")
		date = nowdate()
		names = add_hours_entries(
			[employee_one, employee_two],
			date,
			"09:00:00",
			"18:00:00",
		)
		self.assertEqual(len(names), 2)
		self.assertEqual(frappe.db.get_value("Attendance", names[0], "employee"), employee_one)
		self.assertEqual(frappe.db.get_value("Attendance", names[1], "employee"), employee_two)

	def test_add_hours_entry_uses_employee_schedule_when_job_omitted(self):
		from hrms.hr.doctype.shift_type.test_shift_type import setup_shift_type

		day = setup_shift_type(shift_type="Hours Day Shift", start_time="07:00:00", end_time="16:00:00")
		night = setup_shift_type(shift_type="Hours Night Shift", start_time="09:00:00", end_time="18:00:00")
		employee_one = make_employee(
			"test_hours_schedule_one@example.com",
			company="_Test Company",
			default_shift=day.name,
		)
		employee_two = make_employee(
			"test_hours_schedule_two@example.com",
			company="_Test Company",
			default_shift=night.name,
		)
		date = nowdate()
		names = add_hours_entries([employee_one, employee_two], date, "09:00:00", "18:00:00")
		self.assertEqual(frappe.db.get_value("Attendance", names[0], "shift"), day.name)
		self.assertEqual(frappe.db.get_value("Attendance", names[1], "shift"), night.name)

		override = add_hours_entry(employee_one, add_days(date, 1), "09:00:00", "18:00:00", shift=night.name)
		self.assertEqual(frappe.db.get_value("Attendance", override, "shift"), night.name)

		options = get_hours_filter_options()
		by_name = {row.name: row for row in options.get("employees") or []}
		self.assertEqual(by_name[employee_one].default_shift, day.name)
		self.assertEqual(by_name[employee_two].default_shift, night.name)

	def test_add_hours_adjustment_updates_working_hours(self):
		employee = make_employee("test_hours_adjustment@example.com", company="_Test Company")
		date = nowdate()
		name = add_hours_entry(employee, date, "09:00:00", "17:00:00")
		add_hours_adjustment(employee, date, 1.5, "Overtime")
		self.assertEqual(flt(frappe.db.get_value("Attendance", name, "working_hours")), 9.5)
		add_hours_adjustment(employee, date, 0.5, direction="Deduction")
		self.assertEqual(flt(frappe.db.get_value("Attendance", name, "working_hours")), 9.0)

	def test_delete_hours_adjustment_reverses_that_note(self):
		employee = make_employee("test_hours_adjustment_delete@example.com", company="_Test Company")
		date = nowdate()
		name = add_hours_entry(employee, date, "09:00:00", "17:00:00")
		add_hours_adjustment(employee, date, 2, direction="Addition", adjust_type="1")
		add_hours_adjustment(employee, date, 1, direction="Deduction", adjust_type="1")
		self.assertEqual(flt(frappe.db.get_value("Attendance", name, "working_hours")), 9.0)

		def commented_row():
			payload = get_hours_rows(from_date=date, to_date=date, employee=employee)
			return next(row for row in payload["rows"] if row.get("comments"))

		row = commented_row()
		self.assertEqual(flt(row["adjustment_hours"]), 1.0)
		added = next(comment for comment in row["comments"] if "+2.00" in comment["content"])
		self.assertTrue(added["name"])

		result = delete_hours_adjustment(name, added["name"])
		self.assertEqual(flt(result["working_hours"]), 7.0)
		self.assertEqual(flt(frappe.db.get_value("Attendance", name, "working_hours")), 7.0)
		self.assertFalse(frappe.db.exists("Comment", added["name"]))

		remaining = commented_row()
		self.assertEqual(flt(remaining["adjustment_hours"]), -1.0)
		self.assertTrue(all("-1.00" in comment["content"] or "+2.00" not in comment["content"] for comment in remaining["comments"]))
		self.assertEqual(len(remaining["comments"]), 1)

	def test_add_absence_marks_absent_days(self):
		employee = make_employee("test_hours_absence@example.com", company="_Test Company")
		date = nowdate()
		result = add_absence(employee, date, date)
		self.assertEqual(len(result["names"]), 1)
		self.assertEqual(frappe.db.get_value("Attendance", result["names"][0], "status"), "Absent")

	def test_hours_rows_keep_late_label_in_history(self):
		from hrms.hr.doctype.shift_type.test_shift_type import setup_shift_type

		shift = setup_shift_type(
			shift_type="Day View Late Shift",
			start_time="08:00:00",
			end_time="17:00:00",
			enable_late_entry_marking=1,
			late_entry_grace_period=10,
		)
		employee = make_employee(
			"dayview.late.history@example.com",
			company="_Test Company",
			default_shift=shift.name,
		)
		day = add_days(nowdate(), -4)
		name = add_hours_entry(employee, day, "10:15:00", "17:00:00", shift=shift.name)
		frappe.db.set_value("Attendance", name, "late_entry", 0, update_modified=False)

		payload = get_hours_rows(from_date=day, to_date=day, employee=employee)
		rows = [row for row in payload["rows"] if row.get("kind") != "lunch"]
		self.assertTrue(rows)
		self.assertTrue(rows[0]["late"])
		self.assertIn("hour", rows[0]["late_label"])
		self.assertIn("minute", rows[0]["late_label"])

		on_time = make_employee(
			"dayview.ontime.history@example.com",
			company="_Test Company",
			default_shift=shift.name,
		)
		on_time_day = add_days(nowdate(), -3)
		on_time_name = add_hours_entry(on_time, on_time_day, "08:05:00", "17:00:00", shift=shift.name)
		frappe.db.set_value("Attendance", on_time_name, "late_entry", 0, update_modified=False)
		on_time_rows = [
			row
			for row in get_hours_rows(from_date=on_time_day, to_date=on_time_day, employee=on_time)["rows"]
			if row.get("kind") != "lunch"
		]
		self.assertFalse(on_time_rows[0]["late"])
		self.assertEqual(on_time_rows[0]["late_label"], "")

	def test_hours_buckets_keep_holiday_premium_out_of_overtime(self):
		from hrms.hr.doctype.attendance.attendance import _hours_buckets

		row = frappe._dict(
			working_hours=4,
			status="Present",
			hours_paid=0,
			threshold_overtime_duration=0,
		)
		time_and_a_half = _hours_buckets(
			row, {}, {"pay_time_and_a_half": 1, "pay_double_time": 0}
		)
		self.assertEqual(time_and_a_half["reg"], 4)
		self.assertEqual(time_and_a_half["ot"], 0)
		self.assertEqual(time_and_a_half["dt"], 0)
		self.assertEqual(time_and_a_half["job"], "Holiday")
		self.assertEqual(time_and_a_half["holiday_premium_label"], "Paid at time and a half")

		double_time = _hours_buckets(row, {}, {"pay_time_and_a_half": 0, "pay_double_time": 1})
		self.assertEqual(double_time["reg"], 4)
		self.assertEqual(double_time["ot"], 0)
		self.assertEqual(double_time["dt"], 0)
		self.assertEqual(double_time["holiday_premium_label"], "Paid at double time")

		row.threshold_overtime_duration = 1
		with_period_ot = _hours_buckets(row, {}, {"pay_time_and_a_half": 1, "pay_double_time": 0})
		self.assertEqual(with_period_ot["reg"], 3)
		self.assertEqual(with_period_ot["ot"], 1)
		self.assertEqual(with_period_ot["dt"], 0)

	def test_short_day_hours_stay_regular(self):
		employee = make_employee("test_hours_short_reg@example.com", company="_Test Company")
		if frappe.get_meta("Employee").has_field("overtime_threshold_hours"):
			frappe.db.set_value("Employee", employee, "overtime_threshold_hours", 90)
		date = nowdate()
		add_hours_entry(employee, date, "09:00:00", "12:00:00")
		payload = get_hours_rows(from_date=date, to_date=date, employee=employee)
		rows = [row for row in payload["rows"] if row.get("kind") != "lunch"]
		self.assertEqual(flt(sum(row["reg"] for row in rows)), 3)
		self.assertEqual(flt(sum(row["ot"] for row in rows)), 0)
		self.assertEqual(flt(sum(row["dt"] for row in rows)), 0)

	def test_holiday_hours_rows_keep_premium_as_note(self):
		from frappe.custom.doctype.custom_field.custom_field import create_custom_fields

		from hrms.patches.v16_0.seed_belize_holidays_and_pay_fields import _holiday_list_pay_fields
		from hrms.payroll.doctype.salary_slip.test_salary_slip import make_holiday_list
		from hrms.payroll.doctype.salary_structure.test_salary_structure import make_salary_structure

		create_custom_fields(_holiday_list_pay_fields(), update=True)
		frappe.clear_cache(doctype="Holiday List")

		holiday_date = getdate("2026-09-21")
		list_name = make_holiday_list(
			"Day View Holiday Buckets",
			from_date=get_year_start(holiday_date),
			to_date=get_year_ending(holiday_date),
			add_weekly_offs=False,
		)
		doc = frappe.get_doc("Holiday List", list_name)
		doc.append(
			"holidays",
			{"holiday_date": holiday_date, "description": "Independence Day", "weekly_off": 0},
		)
		doc.pay_time_and_a_half = 1
		doc.pay_double_time = 0
		doc.save()

		employee = make_employee("test_hours_holiday_buckets@example.com", company="_Test Company")
		if frappe.get_meta("Employee").has_field("overtime_threshold_hours"):
			frappe.db.set_value("Employee", employee, "overtime_threshold_hours", 90)
		create_holiday_list_assignment("Employee", employee, list_name)
		make_salary_structure(
			"Day View Holiday Structure",
			"Weekly",
			employee=employee,
			company="_Test Company",
			from_date=get_year_start(holiday_date),
			base=500,
			other_details={"hour_rate": 12.5},
		)
		name = add_hours_entry(employee, holiday_date, "09:00:00", "13:00:00")
		attendance_pay = flt(frappe.db.get_value("Attendance", name, "daily_pay"))
		self.assertEqual(attendance_pay, 125)

		payload = get_hours_rows(from_date=holiday_date, to_date=holiday_date, employee=employee)
		rows = [row for row in payload["rows"] if row.get("kind") != "lunch"]
		self.assertTrue(rows)
		self.assertEqual(flt(sum(row["reg"] for row in rows)), 4)
		self.assertEqual(flt(sum(row["ot"] for row in rows)), 0)
		self.assertEqual(flt(sum(row["dt"] for row in rows)), 0)
		self.assertEqual(flt(sum(row["daily_pay"] for row in rows)), 125)
		self.assertTrue(all(row["holiday_premium_label"] == "Paid at time and a half" for row in rows))

	def test_cancel_hours_entries_removes_selected(self):
		employee = make_employee("test_hours_bulk_cancel@example.com", company="_Test Company")
		date = nowdate()
		first = add_hours_entry(employee, date, "09:00:00", "17:00:00")
		second = add_hours_entry(employee, add_days(date, 1), "09:00:00", "17:00:00")
		self.assertEqual(approve_hours_entries([first]).get("approved"), [first])
		cancel_hours_entries([first, second])
		self.assertFalse(frappe.db.exists("Attendance", {"name": first, "docstatus": ("<", 2)}))
		self.assertFalse(frappe.db.exists("Attendance", {"name": second, "docstatus": ("<", 2)}))

	def tearDown(self):
		frappe.db.rollback()
