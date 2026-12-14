# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

from hrms.payroll.paystub import (
	format_pay_period,
	paystub_filename,
	paystub_note,
	render_paystub_html,
	statement_hours,
)
from hrms.tests.utils import HRMSTestSuite


class TestPaystub(HRMSTestSuite):
	def test_pay_period_matches_sample_wording(self):
		self.assertEqual(
			format_pay_period("2026-09-17", "2026-09-30"),
			"Sept 17 to September 30 2026",
		)

	def test_statement_keeps_fixed_copy_and_fills_amounts(self):
		html = render_paystub_html(
			{
				"employee_name": "Tirell Arzu",
				"pay_period": "Sept 17 to September 30 2026",
				"regular_hours": 61.23,
				"premium_hours": 0,
				"hourly_rate": 30,
				"premium_rate": 45,
				"premium_pay": 0,
				"double_hours": 0,
				"double_rate": 60,
				"double_pay": 0,
				"bonus": 960,
				"gross_pay": 3123.15,
				"income_tax": 0,
				"employee_ss": 46.80,
				"employer_ss": 57.20,
				"total_deductions": 46.80,
				"total_ss": 104,
				"net_pay": 3076.35,
			}
		)
		self.assertIn("Staff Pro BPO", html)
		self.assertIn("Payroll Department", html)
		self.assertIn("Employee Pay Stub", html)
		self.assertIn("Tirell Arzu", html)
		self.assertIn("Sept 17 to September 30 2026", html)
		self.assertIn("Overtime / 1.5x Holiday Hours", html)
		self.assertIn("2x Holiday Pay", html)
		self.assertIn("Employee Social Security (EE)", html)
		self.assertIn("Employer Social Security (ER) - Employer Paid", html)
		self.assertIn("The EE amount is withheld from your wages.", html)
		self.assertIn("this two-week pay period only", html)
		self.assertIn("This paystub was generated from payroll source data.", html)
		self.assertIn("Staff Pro BPO | Payroll Department Confidential Pay Statement", html)
		self.assertIn("$3,076.35", html)
		self.assertIn("$960.00", html)
		self.assertIn("61.23", html)

	def test_overtime_cap_adds_holiday_hours_on_the_one_and_a_half_line(self):
		lines = statement_hours(94, 8, 0, 90)
		self.assertEqual(lines["regular_hours"], 90)
		self.assertEqual(lines["overtime_hours"], 4)
		self.assertEqual(lines["premium_hours"], 12)
		self.assertEqual(lines["double_hours"], 0)

	def test_double_time_holiday_stays_off_the_one_and_a_half_line(self):
		lines = statement_hours(94, 0, 8, 90)
		self.assertEqual(lines["regular_hours"], 90)
		self.assertEqual(lines["premium_hours"], 4)
		self.assertEqual(lines["double_hours"], 8)

	def test_holiday_hours_stay_visible_without_zeroing_regular_hours(self):
		lines = statement_hours(8, 8, 0, 90)
		self.assertEqual(lines["regular_hours"], 8)
		self.assertEqual(lines["premium_hours"], 8)
		self.assertEqual(lines["double_hours"], 0)

	def test_zero_hours_do_not_invent_base_pay(self):
		from hrms.payroll.paystub import _apply_period_pay

		row = {"base_salary": 768, "bonus": 10, "gross_pay": 768, "net_pay": 768}
		_apply_period_pay(
			row,
			{"gross_pay": 0},
			{
				"regular_hours": 0,
				"premium_hours": 0,
				"double_hours": 0,
				"hourly_rate": 16,
				"gross_pay": 0,
				"net_pay": 0,
			},
		)
		self.assertEqual(row["regular_hours"], 0)
		self.assertEqual(row["holiday_hours"], 0)
		self.assertEqual(row["base_salary"], 0)
		self.assertEqual(row["net_pay"], 0)

	def test_filename_and_note_are_stable(self):
		self.assertEqual(paystub_note("SAL-SLP-2026-00001"), "Paystub SAL-SLP-2026-00001")
		self.assertEqual(
			paystub_filename("Tirell Arzu", "2026-09-17", "2026-09-30"),
			"Tirell_Arzu_paystub_2026-09-17_to_2026-09-30.pdf",
		)
