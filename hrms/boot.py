import frappe
from frappe import _

from hrms.hr.staff_pro_roles import (
	MY_WORK_PORTAL_PATH,
	can_use_my_work_portal,
	is_agent_portal_user,
)

BPO_DOCTYPE_UI_MESSAGES = {
	"Designation": "Job Title",
	"Designations": "Job Titles",
	"Add Designation": "Add Job Title",
	"New Designation": "New Job Title",
	"Employee Grade": "Campaign",
	"Employee Grades": "Campaigns",
	"Add Employee Grade": "Add Campaign",
	"New Employee Grade": "New Campaign",
	"Additional Salary": "Bonuses",
	"Additional Salaries": "Bonuses",
	"Add Additional Salary": "Add Bonus",
	"New Additional Salary": "New Bonus",
}

STAFF_PRO_DESK_HOME_DASHBOARD = "Human Resource"
STAFF_PRO_DESK_HOME = f"desk/dashboard-view/{STAFF_PRO_DESK_HOME_DASHBOARD}"
STAFF_PRO_DESK_HOME_ROUTE = ["dashboard-view", STAFF_PRO_DESK_HOME_DASHBOARD]
STAFF_PRO_PORTAL_ROUTES = {
	"hr": f"/{STAFF_PRO_DESK_HOME}",
	"accounting": "/desk/finance",
	"admin": "/desk/admin",
}
STAFF_PRO_INTEGRATIONS = [
	{
		"name": "whatsapp",
		"label": "WhatsApp",
		"url": "https://web.whatsapp.com",
		"icon": "/assets/hrms/images/integrations/whatsapp.svg",
	},
	{
		"name": "freshdesk",
		"label": "Freshdesk",
		"url": "https://freshdesk.com/login",
		"icon": "/assets/hrms/images/integrations/freshdesk.svg",
	},
]
STAFF_PRO_BRAND = {
	"title": "Staff Pro BPO",
	"logo_url": "/assets/hrms/images/staff-pro-bpo-logo.png",
}
EMPLOYEE_ONLY_ROLES = frozenset({"Employee Self Service"})
# Unified workspaces may be opened as dashboards by title/name; map to real Dashboard docs.
WORKSPACE_DASHBOARD_ALIASES = {
	"Workforce": "Human Resource",
	"People": "Human Resource",
	"Time": "Attendance",
	"Pay": "Payroll",
	"Talent": "Recruitment",
	"SS and Taxes": "SS and Taxes",
}
# Left-nav / dock sidebars kept for call-center BPO (everything else stripped from boot).
BPO_WORKSPACE_SIDEBARS = frozenset(
	{
		"workforce",
		"people",
		"time",
		"pay",
		"ss and taxes",
		"talent",
		"filesystem",
		"floor",
		"finance",
		"admin",
	}
)


def resolve_dashboard_name(dashboard_name: str) -> str:
	return WORKSPACE_DASHBOARD_ALIASES.get(dashboard_name, dashboard_name)


@frappe.whitelist()
def get_permitted_cards(dashboard_name: str):
	from frappe.desk.doctype.dashboard.dashboard import get_permitted_cards as _get_permitted_cards

	return _get_permitted_cards(resolve_dashboard_name(dashboard_name))


@frappe.whitelist()
def get_permitted_charts(dashboard_name: str):
	from frappe.desk.doctype.dashboard.dashboard import get_permitted_charts as _get_permitted_charts

	return _get_permitted_charts(resolve_dashboard_name(dashboard_name))


def is_employee_self_service_user(user=None):
	"""True when the user is an employee portal user, not a desk admin."""
	return is_agent_portal_user(user)


def is_staff_pro_desk_admin(user=None):
	"""Desk admins land in the HRM hub; agent portal users keep their existing flow."""
	user = user or frappe.session.user
	if user == "Guest":
		return False

	if is_agent_portal_user(user):
		return False

	return frappe.get_cached_value("User", user, "user_type") == "System User"


def get_staff_pro_home_page(user):
	"""Desk admins open the People dashboard. Agents open the employee portal."""
	if is_staff_pro_desk_admin(user):
		return STAFF_PRO_DESK_HOME
	if is_employee_self_service_user(user):
		return "/agents"
	return None


def staff_pro_desk_home_path():
	return f"/{STAFF_PRO_DESK_HOME}"


def on_staff_pro_login(login_manager=None):
	"""Skip the apps/desktop picker and open the custom BPO desk after login."""
	from hrms.hr.agent_access import validate_or_bind_login_device

	_patch_get_default_path()
	_patch_get_home_page()
	user = getattr(login_manager, "user", None) or frappe.session.user
	validate_or_bind_login_device(user)
	if not is_staff_pro_desk_admin(user):
		if is_employee_self_service_user(user):
			frappe.local.response["home_page"] = "/agents"
			frappe.local.response["redirect_to"] = "/agents"
		return

	frappe.local.flags.home_page = STAFF_PRO_DESK_HOME
	home = staff_pro_desk_home_path()
	frappe.local.response["home_page"] = home
	frappe.local.response["redirect_to"] = home
	_set_user_default_app(user)
	_clear_staff_pro_default_workspace(user)


def _set_user_default_app(user):
	if not user or user == "Guest":
		return
	if not frappe.db.exists("User", user):
		return
	meta = frappe.get_meta("User")
	if meta.has_field("default_app"):
		current = frappe.db.get_value("User", user, "default_app")
		if current != "hrms":
			frappe.db.set_value("User", user, "default_app", "hrms", update_modified=False)


def _clear_staff_pro_default_workspace(user):
	"""Default workspace overrides the desk home hook on login."""
	meta = frappe.get_meta("User")
	if not meta.has_field("default_workspace"):
		return
	if frappe.db.get_value("User", user, "default_workspace"):
		frappe.db.set_value("User", user, "default_workspace", None, update_modified=False)
		frappe.cache.hdel("home_page", user)


def prepare_staff_pro_first_login():
	"""After setup or migrate, make the next desk load the custom BPO home."""
	from hrms.branding import apply_branding, ensure_desk_bundles
	from hrms.patches.v16_0.disable_app_onboarding import execute as disable_onboarding

	ensure_desk_bundles()
	apply_branding()
	hide_unused_erpnext_workspaces()
	try:
		disable_onboarding()
	except Exception:
		frappe.log_error(title="Staff Pro disable onboarding")

	if frappe.db.exists("Desktop Icon", "Staff Pro BPO"):
		frappe.db.set_value(
			"Desktop Icon",
			"Staff Pro BPO",
			"link",
			staff_pro_desk_home_path(),
			update_modified=False,
		)

	from hrms.first_admins import ensure_staff_pro_first_admins

	try:
		ensure_staff_pro_first_admins()
	except Exception:
		frappe.log_error(title="Staff Pro first admin users")

	if frappe.session.user and frappe.session.user != "Guest":
		_set_user_default_app(frappe.session.user)
		_clear_staff_pro_default_workspace(frappe.session.user)


def _patch_get_home_page():
	import frappe.website.utils as website_utils

	if getattr(website_utils, "_staff_pro_patched_home_page", False):
		return

	website_utils._staff_pro_patched_home_page = True
	original = website_utils.get_home_page

	def get_home_page():
		if frappe.local.flags.home_page and not frappe.in_test:
			return frappe.local.flags.home_page
		if is_staff_pro_desk_admin():
			return STAFF_PRO_DESK_HOME
		return original()

	website_utils.get_home_page = get_home_page


def _patch_get_default_path():
	import frappe.apps as apps_module

	if getattr(apps_module, "_staff_pro_patched_default_path", False):
		return

	apps_module._staff_pro_patched_default_path = True
	original = apps_module.get_default_path

	@frappe.whitelist()
	@apps_module.request_cache
	def get_default_path():
		if is_staff_pro_desk_admin():
			return staff_pro_desk_home_path()
		return original()

	apps_module.get_default_path = get_default_path


_patch_get_default_path()
_patch_get_home_page()


def extend_bootinfo(bootinfo):
	"""Keep Staff Pro BPO as the only app on the desk apps screen."""
	from hrms.hr.force_delete import install_force_delete_patch

	install_force_delete_patch()
	apps = bootinfo.get("apps") or []
	filtered = [app for app in apps if app.get("name") == "hrms"]
	if filtered:
		bootinfo["apps"] = filtered

	if is_staff_pro_desk_admin():
		from hrms.branding import ensure_desk_bundles

		ensure_desk_bundles()
		bootinfo["staff_pro_skip_desktop"] = True
		bootinfo["staff_pro_desk_home"] = STAFF_PRO_DESK_HOME_ROUTE
		bootinfo["staff_pro_home_path"] = staff_pro_desk_home_path()
		bootinfo["staff_pro_portal_routes"] = STAFF_PRO_PORTAL_ROUTES
		bootinfo["staff_pro_brand"] = STAFF_PRO_BRAND
		bootinfo["staff_pro_integrations"] = STAFF_PRO_INTEGRATIONS
		desk_settings = bootinfo.get("desk_settings")
		if not isinstance(desk_settings, dict):
			desk_settings = {}
			bootinfo["desk_settings"] = desk_settings
		desk_settings["dock_mode"] = "Pinned"

	_disable_app_onboarding_bootinfo(bootinfo)
	_force_twelve_hour_clock(bootinfo)
	from hrms.hr.timezone import apply_request_timezone

	apply_request_timezone()
	_force_belize_timezone(bootinfo)

	first_name = ""
	user = frappe.session.user
	if user and user != "Guest":
		first_name = frappe.db.get_value("User", user, "first_name") or ""
		if not first_name:
			full_name = frappe.utils.get_fullname(user) or ""
			first_name = full_name.split()[0] if full_name else ""
	bootinfo["staff_pro_user"] = {"first_name": first_name}
	bootinfo["staff_pro_my_work_portal"] = MY_WORK_PORTAL_PATH
	bootinfo["staff_pro_show_my_work_portal"] = can_use_my_work_portal(user)
	bootinfo["staff_pro_bpo_sidebar_labels"] = get_sidebar_label_maps()
	from hrms.hr.bpo_user_permissions import BPO_ROLES, sidebar_module_boot_list

	bootinfo["staff_pro_bpo_roles"] = sorted(BPO_ROLES)
	bootinfo["staff_pro_bpo_modules"] = sidebar_module_boot_list()
	from hrms.hr.role_access import access_groups_boot

	bootinfo["staff_pro_access_groups"] = access_groups_boot()
	if frappe.session.user and frappe.session.user != "Guest":
		from hrms.hr.role_access import blocked_routes, ensure_role_access_fields, full_access, user_access

		try:
			ensure_role_access_fields()
			access = user_access()
		except Exception:
			access = full_access()
			frappe.log_error(title="Role access boot")
		bootinfo["staff_pro_access"] = access
		bootinfo["staff_pro_access_blocks"] = blocked_routes(access)
	try:
		from hrms.ai.permissions import can_use_ask_ai

		ask_ai_enabled = bool(can_use_ask_ai())
	except Exception:
		ask_ai_enabled = False
		frappe.log_error(title="Ask AI boot")
	bootinfo["staff_pro_ask_ai"] = {"enabled": ask_ai_enabled}
	apply_payroll_frequency_translations(bootinfo)
	_filter_bpo_workspace_sidebars(bootinfo)
	_filter_bpo_module_sidebars(bootinfo)
	_filter_bpo_app_workspaces(bootinfo)
	_apply_staff_pro_desk_permissions(bootinfo)
	_filter_unpermitted_sidebar_items(bootinfo)


def apply_payroll_frequency_translations(bootinfo):
	"""Show 2-weeks in the UI; stored payroll frequency stays Fortnightly."""
	from hrms.payroll.auto_payroll import FREQUENCY_LABELS

	label = FREQUENCY_LABELS.get("Fortnightly", "2-weeks")
	messages = bootinfo.get("__messages")
	if not isinstance(messages, dict):
		messages = {}
		bootinfo["__messages"] = messages
	messages["Fortnightly"] = label
	messages["2 Weeks"] = label
	messages["Add Sales Invoice"] = "Add Client Invoice"
	messages["New Sales Invoice"] = "New Client Invoice"
	messages["Sales Invoice"] = "Client Invoice"
	messages.update(BPO_DOCTYPE_UI_MESSAGES)
	from hrms.hr.bpo_user_permissions import BPO_MODULE_LABELS

	messages.update(BPO_MODULE_LABELS)


def _normalize_workspace_key(name) -> str:
	if isinstance(name, dict):
		name = name.get("name") or name.get("title") or name.get("label")
	return str(name or "").lower().replace("-", " ").replace("_", " ")


def _is_bpo_workspace_name(name) -> bool:
	return _normalize_workspace_key(name) in BPO_WORKSPACE_SIDEBARS


def _allowed_sidebar_keys():
	from hrms.hr.bpo_user_permissions import get_allowed_bpo_sidebar_keys

	return get_allowed_bpo_sidebar_keys()


def _is_allowed_bpo_workspace(name, allowed_keys=None) -> bool:
	if not _is_bpo_workspace_name(name):
		return False
	from hrms.hr.role_access import workspace_allowed

	if not workspace_allowed(name):
		return False
	if allowed_keys is None:
		return True
	from hrms.hr.bpo_user_permissions import canonical_sidebar_key

	return canonical_sidebar_key(name) in allowed_keys


def _filter_bpo_workspace_sidebars(bootinfo):
	"""Drop Stock/Buying/Selling/etc. from the Desk workspace switcher payload."""
	sidebars = bootinfo.get("workspace_sidebar_item")
	if not isinstance(sidebars, dict):
		return
	allowed = _allowed_sidebar_keys()
	bootinfo["workspace_sidebar_item"] = {
		key: value
		for key, value in sidebars.items()
		if _is_allowed_bpo_workspace(key, allowed)
	}


def _is_bpo_dock_entry(entry) -> bool:
	if not isinstance(entry, dict):
		return _is_bpo_workspace_name(entry)
	return _is_bpo_workspace_name(
		entry.get("link_to") or entry.get("title") or entry.get("name") or entry.get("label")
	)


def _filter_bpo_module_sidebars(bootinfo):
	"""Keep Frappe v17 shells and the hrms dock on Staff Pro portals only."""
	allowed = _allowed_sidebar_keys()
	sidebars = bootinfo.get("module_sidebars")
	if isinstance(sidebars, dict):
		bootinfo["module_sidebars"] = {
			key: value
			for key, value in sidebars.items()
			if _is_allowed_bpo_workspace(key, allowed)
			or (
				isinstance(value, dict)
				and _is_allowed_bpo_workspace(value.get("title"), allowed)
			)
		}

	dock = bootinfo.get("dock")
	if isinstance(dock, dict):
		hrms_dock = dock.get("hrms")
		bootinfo["dock"] = {"hrms": hrms_dock} if isinstance(hrms_dock, list) else {}
		if isinstance(hrms_dock, list):
			bootinfo["dock"]["hrms"] = [
				entry for entry in hrms_dock if _is_allowed_bpo_dock_entry(entry, allowed)
			]

	app_data = bootinfo.get("app_data")
	if not isinstance(app_data, list):
		return
	for app in app_data:
		if not isinstance(app, dict):
			continue
		if app.get("app_name") == "hrms":
			entries = app.get("dock")
			if isinstance(entries, list):
				app["dock"] = [entry for entry in entries if _is_allowed_bpo_dock_entry(entry, allowed)]
		else:
			app["dock"] = []
			app["on_apps_screen"] = False


def _is_allowed_bpo_dock_entry(entry, allowed_keys=None) -> bool:
	if not _is_bpo_dock_entry(entry):
		return False
	if isinstance(entry, dict):
		return _is_allowed_bpo_workspace(
			entry.get("link_to") or entry.get("title") or entry.get("name") or entry.get("label"),
			allowed_keys,
		)
	return _is_allowed_bpo_workspace(entry, allowed_keys)


def _can_open_sidebar_item(item) -> bool:
	if not isinstance(item, dict):
		return True
	from hrms.hr.role_access import sidebar_item_allowed, sidebar_item_has_switch

	if not sidebar_item_allowed(item):
		return False
	if sidebar_item_has_switch(item):
		return True
	if frappe.session.user in {"Administrator", "Guest"}:
		return True
	link_type = str(item.get("link_type") or "").strip().lower()
	link_to = item.get("link_to")
	if not link_to or item.get("type") in {"Section Break", "section"}:
		return True
	try:
		if link_type == "doctype":
			return bool(frappe.has_permission(link_to, "read"))
		if link_type == "page":
			return bool(frappe.has_permission("Page", "read", link_to) or frappe.has_permission(link_to, "read"))
		if link_type == "report":
			return bool(frappe.has_permission(link_to, "read") or frappe.has_permission("Report", "read", link_to))
	except Exception:
		return False
	return True


def _filter_sidebar_item_rows(rows):
	if not isinstance(rows, list):
		return rows
	from hrms.hr.role_access import drop_empty_sections

	return drop_empty_sections([row for row in rows if _can_open_sidebar_item(row)])


def _filter_unpermitted_sidebar_items(bootinfo):
	"""Hide doctypes, pages, and reports the signed-in user cannot open."""
	if frappe.session.user in {"Administrator", "Guest"}:
		return

	sidebars = bootinfo.get("module_sidebars")
	if isinstance(sidebars, dict):
		for sidebar in sidebars.values():
			if isinstance(sidebar, dict) and "items" in sidebar:
				sidebar["items"] = _filter_sidebar_item_rows(sidebar.get("items"))

	workspace_items = bootinfo.get("workspace_sidebar_item")
	if isinstance(workspace_items, dict):
		for key, sidebar in list(workspace_items.items()):
			if isinstance(sidebar, dict) and "items" in sidebar:
				sidebar["items"] = _filter_sidebar_item_rows(sidebar.get("items"))
			elif isinstance(sidebar, list):
				workspace_items[key] = _filter_sidebar_item_rows(sidebar)


def _filter_bpo_app_workspaces(bootinfo):
	"""Keep dock / apps-screen workspace lists on call-center HR and payroll."""
	allowed = _allowed_sidebar_keys()
	app_data = bootinfo.get("app_data")
	if isinstance(app_data, list):
		for app in app_data:
			if not isinstance(app, dict):
				continue
			workspaces = app.get("workspaces")
			if isinstance(workspaces, list):
				app["workspaces"] = [
					name for name in workspaces if _is_allowed_bpo_workspace(name, allowed)
				]

	workspaces = bootinfo.get("workspaces")
	if isinstance(workspaces, dict):
		pages = workspaces.get("pages")
		if isinstance(pages, list):
			workspaces["pages"] = [page for page in pages if _is_allowed_bpo_workspace(page, allowed)]


def _apply_staff_pro_desk_permissions(bootinfo):
	from hrms.hr.staff_pro_desk_permissions import (
		filter_boot_sidebar_payload,
		filter_dock_entries,
		get_profile_stat_visibility,
	)

	user = frappe.session.user
	bootinfo["staff_pro_profile_stats"] = get_profile_stat_visibility(user)
	filter_boot_sidebar_payload(bootinfo.get("workspace_sidebar_item"), user=user)
	filter_boot_sidebar_payload(bootinfo.get("module_sidebars"), user=user)

	dock = bootinfo.get("dock")
	if isinstance(dock, dict):
		for app_name, entries in list(dock.items()):
			if isinstance(entries, list):
				dock[app_name] = filter_dock_entries(entries, user=user)

	app_data = bootinfo.get("app_data")
	if isinstance(app_data, list):
		for app in app_data:
			if not isinstance(app, dict):
				continue
			if isinstance(app.get("dock"), list):
				app["dock"] = filter_dock_entries(app["dock"], user=user)


def _disable_app_onboarding_bootinfo(bootinfo):
	"""Keep module onboarding off even if System Settings has not been patched yet."""
	sysdefaults = bootinfo.get("sysdefaults")
	if sysdefaults is None:
		bootinfo["sysdefaults"] = {"enable_onboarding": 0}
	else:
		sysdefaults["enable_onboarding"] = 0


def _force_twelve_hour_clock(bootinfo):
	"""Frappe only ships 24-hour System Settings presets; Staff Pro always shows 12-hour clocks."""
	from hrms.hr.clock_format import FRAPPE_TIME_FORMAT

	sysdefaults = bootinfo.get("sysdefaults")
	if sysdefaults is None:
		bootinfo["sysdefaults"] = {"time_format": FRAPPE_TIME_FORMAT}
	else:
		sysdefaults["time_format"] = FRAPPE_TIME_FORMAT
	sys_defaults = bootinfo.get("sys_defaults")
	if isinstance(sys_defaults, dict):
		sys_defaults["time_format"] = FRAPPE_TIME_FORMAT


def _force_belize_timezone(bootinfo):
	"""Staff Pro always uses Belize time, even if System Settings still has a leftover value."""
	from hrms.branding import STAFF_PRO_TIMEZONE

	sysdefaults = bootinfo.get("sysdefaults")
	if sysdefaults is None:
		bootinfo["sysdefaults"] = {"time_zone": STAFF_PRO_TIMEZONE}
	else:
		sysdefaults["time_zone"] = STAFF_PRO_TIMEZONE
	sys_defaults = bootinfo.get("sys_defaults")
	if isinstance(sys_defaults, dict):
		sys_defaults["time_zone"] = STAFF_PRO_TIMEZONE
	time_zone = bootinfo.get("time_zone")
	if isinstance(time_zone, dict):
		time_zone["system"] = STAFF_PRO_TIMEZONE
		time_zone["user"] = STAFF_PRO_TIMEZONE
	else:
		bootinfo["time_zone"] = {"system": STAFF_PRO_TIMEZONE, "user": STAFF_PRO_TIMEZONE}
	user_info = bootinfo.get("user_info")
	if isinstance(user_info, dict):
		user_info["time_zone"] = STAFF_PRO_TIMEZONE
	user = bootinfo.get("user")
	if isinstance(user, dict) and "time_zone" in user:
		user["time_zone"] = STAFF_PRO_TIMEZONE
	bootinfo["staff_pro_timezone"] = STAFF_PRO_TIMEZONE


def get_sidebar_label_maps():
	from hrms.hr.bpo_sidebar_labels import get_sidebar_label_maps as _get_maps

	return _get_maps()


@frappe.whitelist()
def set_user_language(language: str | None = None):
	"""Persist the signed-in user's desk language using Frappe's language resolution."""
	from frappe.translate import get_lang_code

	if frappe.session.user == "Guest":
		frappe.throw(_("Please sign in to change language"))

	language = get_lang_code(language or "") or (language or "en")
	if not frappe.db.exists("Language", language):
		frappe.throw(_("Language {0} is not available").format(language))

	user = frappe.get_doc("User", frappe.session.user)
	user.language = language
	user.save(ignore_permissions=True)
	return language


def hide_unused_erpnext_workspaces():
	"""Hide ERPNext module workspaces so they do not appear beside Staff Pro BPO."""
	from hrms.subscription_utils import update_erpnext_workspaces

	# Always hide stock/CRM/etc. Client billing is surfaced via the Finance workspace.
	update_erpnext_workspaces(disable=True)
