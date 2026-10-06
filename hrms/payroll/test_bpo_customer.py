# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

import unittest

from hrms.payroll.bpo_customer import CLIENT_FORM_PERMTYPES, CLIENT_FORM_ROLES, SERVICE_TYPE_OPTIONS


class TestBpoCustomer(unittest.TestCase):
	def test_client_form_roles_can_edit(self):
		self.assertIn("System Manager", CLIENT_FORM_ROLES)
		self.assertIn("Administrator", CLIENT_FORM_ROLES)
		self.assertIn("write", CLIENT_FORM_PERMTYPES)
		self.assertIn("create", CLIENT_FORM_PERMTYPES)
		self.assertIn("delete", CLIENT_FORM_PERMTYPES)

	def test_service_type_is_medical_or_legal(self):
		self.assertEqual(SERVICE_TYPE_OPTIONS.strip().split("\n"), ["Medical", "Legal"])
