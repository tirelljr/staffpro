# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

from datetime import datetime, time

import frappe
from frappe.utils import add_days, flt, getdate, nowdate

from erpnext.setup.doctype.employee.test_employee import make_employee

from hrms.hr.auto_clock_out import close_forgotten_clock_outs
from hrms.hr.doctype.attendance.attendance import add_hours_entry
from hrms.hr.doctype.shift_type.test_shift_type import make_shift_assignment, setup_shift_type
from hrms.tests.utils import HRMSTestSuite


class TestAutoClockOut(HRMSTestSuite):
	def test_forgotten_morning_out_closes_after_five_hours(self):
		employee = make_employee("test_auto_out_morning@example.com", company="_Test Company")
		shift = setup_shift_type(
			shift_type="_Test Auto Out Day",
			start_time="08:00:00",
			end_time="17:00:00",
		)
		day = add_days(getdate(nowdate()), -1)
		make_shift_assignment(shift.name, employee, add_days(day, -1), add_days(day, 1))
		name = add_hours_entry(employee, day, "08:00:00", working_now=1, shift=shift.name)

		too_early = datetime.combine(day, time(21, 0))
		self.assertEqual(close_forgotten_clock_outs(as_of=too_early), [])
		self.assertFalse(frappe.db.get_value("Attendance", name, "out_time"))

		closed = close_forgotten_clock_outs(as_of=datetime.combine(day, time(22, 0)))
		self.assertEqual(closed, [name])
		doc = frappe.get_doc("Attendance", name)
		self.assertEqual(doc.out_time.hour, 17)
		self.assertEqual(doc.out_time.minute, 0)
		self.assertEqual(flt(doc.working_hours), 8)

	def test_afternoon_only_in_is_not_auto_closed(self):
		employee = make_employee("test_auto_out_afternoon@example.com", company="_Test Company")
		shift = setup_shift_type(
			shift_type="_Test Auto Out Afternoon",
			start_time="08:00:00",
			end_time="17:00:00",
		)
		day = add_days(getdate(nowdate()), -1)
		make_shift_assignment(shift.name, employee, add_days(day, -1), add_days(day, 1))
		name = add_hours_entry(employee, day, "13:00:00", working_now=1, shift=shift.name)

		self.assertEqual(close_forgotten_clock_outs(as_of=datetime.combine(day, time(22, 0))), [])
		self.assertFalse(frappe.db.get_value("Attendance", name, "out_time"))

	def test_lunch_punch_day_is_not_auto_closed(self):
		employee = make_employee("test_auto_out_lunch@example.com", company="_Test Company")
		shift = setup_shift_type(
			shift_type="_Test Auto Out Lunch",
			start_time="08:00:00",
			end_time="17:00:00",
		)
		day = add_days(getdate(nowdate()), -1)
		make_shift_assignment(shift.name, employee, add_days(day, -1), add_days(day, 1))
		name = add_hours_entry(employee, day, "08:00:00", "12:00:00", shift=shift.name)
		add_hours_entry(employee, day, "13:00:00", working_now=1, shift=shift.name)

		self.assertEqual(close_forgotten_clock_outs(as_of=datetime.combine(day, time(22, 0))), [])
		doc = frappe.get_doc("Attendance", name)
		self.assertTrue(doc.in_time)
		self.assertFalse(doc.out_time)
		self.assertEqual(flt(doc.working_hours), 4)
