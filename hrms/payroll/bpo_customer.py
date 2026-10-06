# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

"""Simplify Customer into a call-center BPO client form."""

from __future__ import annotations

import frappe
from frappe.custom.doctype.property_setter.property_setter import make_property_setter

# Retail, tax, and generic ERP fields that do not belong on BPO clients.
HIDDEN_CUSTOMER_FIELDS = (
	"naming_series",
	"salutation",
	"gender",
	"default_bank_account",
	"lead_name",
	"opportunity_name",
	"prospect_name",
	"tax_id",
	"tax_category",
	"tax_withholding_category",
	"gst_category",
	"gstin",
	"pan",
	"default_price_list",
	"customer_pos_id",
	"is_internal_customer",
	"represents_company",
	"market_segment",
	"industry",
	"website",
	"language",
	"territory",
	"default_sales_partner",
	"default_commission_rate",
	"sales_team",
	"sales_team_section",
	"sales_team_tab",
	"loyalty_program",
	"loyalty_program_tier",
	"portal_users",
	"portal_users_tab",
	"so_required",
	"dn_required",
	"is_frozen",
	"companies",
	"credit_limits",
	"credit_limits_section",
	"credit_limit_section",
	"tax_tab",
	"settings_tab",
	"more_info",
	"more_info_tab",
	"accounting_tab",
	"loyalty_points_tab",
	"internal_customer_section",
	"default_receivable_accounts",
	"accounts",
	"supplier_numbers",
	"supplier_numbers_section",
	"image",
	"on_hold",
	"block_customer_section",
	"restrict_to_companies",
	"allowed_companies",
	"company_restrictions_section",
	"connections_tab",
	"customer_group",
	"column_break0",
)

SERVICE_TYPE_OPTIONS = "\nMedical\nLegal"

CLIENT_FORM_ROLES = (
	"Administrator",
	"System Manager",
	"Accounts Manager",
	"Accounts User",
	"HR Manager",
	"HR User",
	"Payroll Manager",
)

CLIENT_FORM_PERMTYPES = (
	"read",
	"write",
	"create",
	"delete",
	"select",
	"report",
	"export",
	"print",
)

CLIENT_AGENT_FIELDS = (
	{
		"fieldname": "agents_section",
		"fieldtype": "Section Break",
		"label": "Agents",
		"insert_after": "contract_end_date",
	},
	{
		"fieldname": "client_agents",
		"fieldtype": "Table",
		"label": "Agents",
		"options": "Client Agent",
		"insert_after": "agents_section",
	},
)

CUSTOMER_LABELS = {
	"customer_name": "Client Name",
	"customer_type": "Client Type",
	"customer_group": "Client Group",
	"account_manager": "Account Manager",
	"customer_details": "Notes",
	"customer_primary_contact": "Primary Contact",
	"customer_primary_address": "Primary Address",
	"payment_terms": "Payment Terms",
	"default_currency": "Currency",
	"default_billing_rate": "Hourly Billing Rate",
	"disabled": "Disabled",
	"alias": "Short Name",
}


def apply_bpo_customer_layout():
	if not frappe.db.exists("DocType", "Customer"):
		return

	ensure_client_form_permissions()
	_ensure_client_agent_fields()
	_disable_quick_entry()
	_hide_fields("Customer", HIDDEN_CUSTOMER_FIELDS)
	_relabel_fields("Customer", CUSTOMER_LABELS)
	_sync_custom_field_labels("Customer", CUSTOMER_LABELS)
	_set_default("Customer", "customer_type", "Company")
	_set_default("Customer", "default_currency", "USD", property_type="Link")
	_unhide_editable_fields()
	_set_service_type_options()
	_set_hidden_customer_group_default()
	frappe.clear_cache(doctype="Customer")


def ensure_client_form_permissions():
	"""Role cleanup left Customer read-only, so the form hid every empty input."""
	from frappe.permissions import add_permission, update_permission_property

	for doctype in ("Customer", "Customer Group", "Client Agent"):
		if not frappe.db.exists("DocType", doctype):
			continue
		for role in CLIENT_FORM_ROLES:
			if not frappe.db.exists("Role", role):
				continue
			try:
				add_permission(doctype, role, permlevel=0)
			except Exception:
				pass
			for ptype in CLIENT_FORM_PERMTYPES:
				try:
					update_permission_property(doctype, role, 0, ptype, 1)
				except Exception:
					continue
		frappe.clear_cache(doctype=doctype)


def load_client_agents(doc, method=None):
	if not getattr(doc, "client_agents", None) and not _has_client_agents_field():
		return
	if doc.is_new() or not doc.name:
		return
	if not frappe.db.exists("DocType", "Employee") or not frappe.get_meta("Employee").has_field(
		"bill_to_customer"
	):
		return
	employees = frappe.get_all(
		"Employee",
		filters={"bill_to_customer": doc.name},
		fields=["name", "employee_name"],
		order_by="employee_name",
	)
	doc.set("client_agents", [])
	for employee in employees:
		doc.append(
			"client_agents",
			{"employee": employee.name, "employee_name": employee.employee_name},
		)


def sync_client_agents(doc, method=None):
	if not _has_client_agents_field() or not doc.name:
		return
	if not frappe.db.exists("DocType", "Employee") or not frappe.get_meta("Employee").has_field(
		"bill_to_customer"
	):
		return
	wanted = {row.employee for row in (doc.client_agents or []) if row.employee}
	current = set(frappe.get_all("Employee", filters={"bill_to_customer": doc.name}, pluck="name"))
	for name in wanted - current:
		frappe.db.set_value("Employee", name, "bill_to_customer", doc.name, update_modified=False)
	for name in current - wanted:
		frappe.db.set_value("Employee", name, "bill_to_customer", None, update_modified=False)


def _ensure_client_agent_fields():
	if not frappe.db.exists("DocType", "Client Agent"):
		return
	from frappe.custom.doctype.custom_field.custom_field import create_custom_fields

	create_custom_fields({"Customer": list(CLIENT_AGENT_FIELDS)}, ignore_validate=True)


def _disable_quick_entry():
	make_property_setter(
		"Customer",
		None,
		"quick_entry",
		0,
		"Check",
		for_doctype=True,
		validate_fields_for_doctype=False,
	)


def _unhide_editable_fields():
	for fieldname in ("customer_name", "alias", "campaign_name", "hours_of_operation"):
		if not frappe.get_meta("Customer").has_field(fieldname):
			continue
		make_property_setter(
			"Customer",
			fieldname,
			"hidden",
			0,
			"Check",
			validate_fields_for_doctype=False,
		)


def _has_client_agents_field() -> bool:
	return frappe.get_meta("Customer").has_field("client_agents")


def _set_service_type_options():
	if not frappe.get_meta("Customer").has_field("service_type"):
		return
	make_property_setter(
		"Customer",
		"service_type",
		"options",
		SERVICE_TYPE_OPTIONS,
		"Small Text",
		validate_fields_for_doctype=False,
	)
	name = frappe.db.get_value("Custom Field", {"dt": "Customer", "fieldname": "service_type"}, "name")
	if name:
		frappe.db.set_value("Custom Field", name, "options", SERVICE_TYPE_OPTIONS, update_modified=False)


def _set_hidden_customer_group_default():
	if not frappe.get_meta("Customer").has_field("customer_group"):
		return
	if not frappe.db.exists("DocType", "Customer Group"):
		return
	group = frappe.db.get_value("Customer Group", {"is_group": 0}, "name") or "Commercial"
	_set_default("Customer", "customer_group", group, property_type="Link")


def _hide_fields(doctype: str, fieldnames: tuple[str, ...]):
	meta = frappe.get_meta(doctype)
	for fieldname in fieldnames:
		if not meta.has_field(fieldname):
			continue
		make_property_setter(
			doctype,
			fieldname,
			"hidden",
			1,
			"Check",
			validate_fields_for_doctype=False,
		)
		frappe.db.set_value(
			"Custom Field",
			{"dt": doctype, "fieldname": fieldname},
			"hidden",
			1,
			update_modified=False,
		)


def _relabel_fields(doctype: str, labels: dict[str, str]):
	meta = frappe.get_meta(doctype)
	for fieldname, label in labels.items():
		if not meta.has_field(fieldname):
			continue
		make_property_setter(
			doctype,
			fieldname,
			"label",
			label,
			"Data",
			validate_fields_for_doctype=False,
		)


def _sync_custom_field_labels(doctype: str, labels: dict[str, str]):
	for fieldname, label in labels.items():
		name = frappe.db.get_value("Custom Field", {"dt": doctype, "fieldname": fieldname}, "name")
		if not name:
			continue
		frappe.db.set_value("Custom Field", name, "label", label, update_modified=False)


def _set_default(doctype: str, fieldname: str, value: str, property_type: str = "Select"):
	meta = frappe.get_meta(doctype)
	if not meta.has_field(fieldname):
		return
	make_property_setter(
		doctype,
		fieldname,
		"default",
		value,
		property_type,
		validate_fields_for_doctype=False,
	)
