import frappe
from frappe.boot import load_translations
from markupsafe import Markup

no_cache = 1


def get_context(context):
	csrf_token = frappe.sessions.get_csrf_token()
	frappe.db.commit()  # nosempgrep
	context = frappe._dict()
	context.csrf_token = csrf_token
	# The page script assigns this value directly. It has to be JSON
	# (false/null), not a Python dict (False/None).
	context.boot = page_boot_json()
	context.site_name = frappe.local.site
	return context


def page_boot_json():
	payload = frappe.as_json(get_boot())
	payload = payload.replace("<", "\\u003c")
	return Markup(payload)


@frappe.whitelist(methods=["POST"], allow_guest=True)
def get_context_for_dev():
	if not frappe.conf.developer_mode:
		frappe.throw(frappe._("This method is only meant for developer mode"))
	return get_boot()


def get_boot():
	bootinfo = frappe._dict(
		{
			"site_name": frappe.local.site,
			"socketio_port": frappe.conf.get("socketio_port") or 9000,
			"webserver_port": frappe.conf.get("webserver_port") or 8000,
			"push_relay_server_url": frappe.conf.get("push_relay_server_url") or "",
			"default_route": get_default_route(),
		}
	)

	bootinfo.lang = frappe.local.lang
	load_translations(bootinfo)
	from hrms.boot import apply_payroll_frequency_translations

	apply_payroll_frequency_translations(bootinfo)

	user = frappe.session.user
	if user and user != "Guest":
		from hrms.hr.staff_pro_roles import can_use_my_work_portal

		bootinfo.session_user = user
		bootinfo.staff_pro_my_work = bool(can_use_my_work_portal(user))
	else:
		bootinfo.session_user = None
		bootinfo.staff_pro_my_work = False

	return bootinfo


def get_default_route():
	return "/agents"
