# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

import unittest

from hrms.overrides.dashboard_overrides import (
	get_dashboard_for_customer,
	without_blocked_customer_links,
)


class TestCustomerDashboard(unittest.TestCase):
	def test_client_dashboard_does_not_query_quotation_to(self):
		data = get_dashboard_for_customer(
			{
				"fieldname": "customer",
				"non_standard_fieldnames": {
					"Quotation": "party_name",
					"Opportunity": "party_name",
					"Payment Entry": "party",
				},
				"dynamic_links": {
					"party_name": ["Customer", "quotation_to"],
					"party": ["Customer", "party_type"],
				},
				"transactions": [
					{"label": "Pre Sales", "items": ["Opportunity", "Quotation"]},
					{"label": "Orders", "items": ["Sales Order", "Sales Invoice"]},
					{"label": "Payments", "items": ["Payment Entry"]},
				],
			}
		)

		self.assertNotIn("party_name", data["dynamic_links"])
		self.assertEqual(data["dynamic_links"]["party"], ["Customer", "party_type"])
		self.assertNotIn("Quotation", data["non_standard_fieldnames"])
		linked = [item for section in data["transactions"] for item in section["items"]]
		self.assertNotIn("Quotation", linked)
		self.assertNotIn("Opportunity", linked)
		self.assertNotIn("Sales Order", linked)
		self.assertIn("Sales Invoice", linked)
		self.assertIn("Payment Entry", linked)

	def test_open_count_drops_quotation_even_if_the_client_sends_it(self):
		self.assertEqual(
			without_blocked_customer_links('["Quotation", "Sales Invoice", "Opportunity"]'),
			["Sales Invoice"],
		)
		self.assertIsNone(without_blocked_customer_links(None))
