# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

import unittest
from datetime import datetime

from hrms.hr.hours_import import cell_text, clock_text, header_map, parse_day


class TestHoursImportParse(unittest.TestCase):
	def test_header_map_accepts_list_view_columns(self):
		mapped = header_map(["Full Name", "Date", "In", "Out", "Shift", "Note"])
		self.assertEqual(
			mapped,
			{"employee": 0, "date": 1, "in_time": 2, "out_time": 3, "shift": 4, "note": 5},
		)

	def test_parse_day_prefers_month_first(self):
		self.assertEqual(str(parse_day("12/01/2026")), "2026-12-01")
		self.assertEqual(str(parse_day("2026-12-01 09:00:00")), "2026-12-01")

	def test_clock_text_keeps_the_time_on_a_datetime(self):
		self.assertEqual(clock_text("2026-12-01 14:08:00"), "14:08:00")
		self.assertEqual(clock_text("02:08 pm"), "02:08 pm")

	def test_cell_text_reads_excel_dates_and_times(self):
		self.assertEqual(cell_text(datetime(2026, 12, 1, 14, 8)), "2026-12-01 14:08:00")
		self.assertEqual(cell_text(datetime(1899, 12, 30, 9, 0)), "09:00:00")
		self.assertEqual(cell_text(0.375), "09:00:00")
