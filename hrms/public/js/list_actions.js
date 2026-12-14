const KEEP_LIST_ACTIONS = /^(delete|cancel|submit|export)(\b|$)/i;

function keep_list_action_label(label) {
	const text = String(label || "")
		.replace(/\s+/g, " ")
		.trim();
	if (!text) return false;
	if (/^delete selected/i.test(text)) return true;
	if (/^delete client/i.test(text)) return true;
	return KEEP_LIST_ACTIONS.test(text);
}

function is_form_custom_action(el) {
	if (el.closest(".custom-actions, .inner-group-button, .custom-btn-group")) return true;
	// Espresso menus portal to <body>, so the open trigger is the only link back.
	if (!el.closest(".es-menu")) return false;
	return !!document.querySelector(
		".custom-actions [aria-expanded='true'], .inner-group-button [aria-expanded='true'], .custom-btn-group [aria-expanded='true']",
	);
}

function is_list_bulk_action(el) {
	if (is_form_custom_action(el)) return false;
	if (el.closest('[id^="page-List/"] .actions-btn-group')) return true;
	if (!el.closest(".es-menu")) return false;
	const route = typeof frappe !== "undefined" ? frappe.get_route?.() || [] : [];
	if (route[0] !== "List") return false;
	return !!document.querySelector('[id^="page-List/"] .actions-btn-group [aria-expanded="true"]');
}

function strip_list_action_menu(root) {
	const $root = root ? $(root) : $(document);
	$root.find(".es-menu__item, .actions-btn-group .dropdown-item, .page-actions .dropdown-item").each(
		function () {
			if (!is_list_bulk_action(this)) return;
			const label = (
				this.querySelector?.(".es-menu__label")?.textContent ||
				this.textContent ||
				""
			)
				.replace(/\s+/g, " ")
				.trim();
			if (label && !keep_list_action_label(label)) {
				this.remove();
			}
		},
	);
}

function bulk_delete_selected(listview) {
	const doctype = listview?.doctype;
	const names = listview?.get_checked_items?.(true) || [];
	if (!doctype) return;
	if (!names.length) {
		frappe.msgprint(__("Select one or more rows first."));
		return;
	}

	const label = __(doctype);
	frappe.confirm(
		names.length === 1
			? __("Delete this {0}? Linked records are removed too.", [label])
			: __("Delete {0} {1} records? Linked records are removed too.", [names.length, label]),
		() => {
			frappe.call({
				method: "hrms.hr.force_delete.bulk_delete_documents",
				args: { doctype, names },
				freeze: true,
				freeze_message: __("Deleting..."),
				callback(r) {
					if (r.exc) return;
					const count = r.message?.count || 0;
					const failed = r.message?.errors?.length || 0;
					frappe.show_alert({
						message: failed
							? __("Deleted {0}. {1} failed.", [count, failed])
							: __("Deleted {0}", [count]),
						indicator: failed ? "orange" : "green",
					});
					listview.refresh();
				},
			});
		},
	);
}

function patch_list_delete() {
	const ListView = frappe.views?.ListView;
	if (!ListView?.prototype || ListView.prototype._staff_pro_bulk_delete) return;
	ListView.prototype._staff_pro_bulk_delete = true;

	ListView.prototype.delete_items = function () {
		bulk_delete_selected(this);
	};

	if (typeof ListView.prototype.setup_filterable === "function") {
		const original_filterable = ListView.prototype.setup_filterable;
		ListView.prototype.setup_filterable = function () {
			const result = original_filterable.apply(this, arguments);
			this.page && (this.page._staff_pro_list_actions = true);
			return result;
		};
	}

	["setup", "onload", "refresh", "toggle_actions_menu_button"].forEach((method) => {
		if (typeof ListView.prototype[method] !== "function") return;
		const original = ListView.prototype[method];
		ListView.prototype[method] = function () {
			const result = original.apply(this, arguments);
			if (this.page) this.page._staff_pro_list_actions = true;
			strip_list_action_menu(this.page?.wrapper || document);
			return result;
		};
	});
}

function patch_page_action_items() {
	const Page = frappe.ui?.Page;
	if (!Page?.prototype || Page.prototype._staff_pro_action_filter) return;
	Page.prototype._staff_pro_action_filter = true;

	if (typeof Page.prototype.add_action_item === "function") {
		const original = Page.prototype.add_action_item;
		Page.prototype.add_action_item = function (label) {
			if (this._staff_pro_list_actions && !keep_list_action_label(label)) {
				return;
			}
			return original.apply(this, arguments);
		};
	}
}

function watch_action_menus() {
	if (document.body._staff_pro_action_observer) return;
	const observer = new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			for (const node of mutation.addedNodes) {
				if (!(node instanceof HTMLElement)) continue;
				if (
					node.matches?.(".es-menu, .es-menu__group, .actions-btn-group") ||
					node.querySelector?.(".es-menu, .es-menu__item")
				) {
					strip_list_action_menu(node);
				}
			}
		}
	});
	observer.observe(document.body, { childList: true, subtree: true });
	document.body._staff_pro_action_observer = observer;
}

function patch_leave_ledger_cancel() {
	const ListView = frappe.views?.ListView;
	if (ListView?.prototype && !ListView.prototype._staff_pro_lle_cancel) {
		ListView.prototype._staff_pro_lle_cancel = true;
		if (typeof ListView.prototype.cancel_items === "function") {
			const original = ListView.prototype.cancel_items;
			ListView.prototype.cancel_items = function () {
				if (this.doctype === "Leave Ledger Entry") {
					frappe.msgprint(__("Cancel the source Leave Allocation or Leave Application instead."));
					return;
				}
				return original.apply(this, arguments);
			};
		}
	}

	if (typeof frappe.call !== "function" || frappe.call._staff_pro_lle_cancel) return;
	const original_call = frappe.call;
	function wrapped(opts) {
		if (opts && typeof opts === "object" && opts.method === "frappe.desk.form.save.cancel") {
			let doc = opts.args?.doc;
			if (typeof doc === "string") {
				try {
					doc = JSON.parse(doc);
				} catch (e) {
					doc = null;
				}
			}
			const doctype = opts.args?.doctype || doc?.doctype;
			if (doctype === "Leave Ledger Entry") {
				frappe.msgprint(__("Cancel the source Leave Allocation or Leave Application instead."));
				const res = { message: null };
				if (typeof opts.error === "function") opts.error(res);
				return Promise.resolve(res);
			}
		}
		return original_call.apply(this, arguments);
	}
	Object.keys(original_call).forEach((key) => {
		wrapped[key] = original_call[key];
	});
	wrapped._staff_pro_lle_cancel = true;
	if (original_call._staff_pro_attached_images) {
		wrapped._staff_pro_attached_images = true;
	}
	frappe.call = wrapped;
}

function is_client_list(list_view) {
	return list_view?.doctype === "Customer";
}

function can_add_client(list_view) {
	if (frappe.boot?.read_only) return false;
	if (list_view?.can_create) return true;
	if (frappe.model?.can_create?.("Customer")) return true;
	if (frappe.session?.user === "Administrator") return true;
	return (frappe.boot?.user?.roles || []).includes("System Manager");
}

function can_delete_client() {
	if (frappe.model?.can_delete?.("Customer")) return true;
	if (frappe.session?.user === "Administrator") return true;
	return (frappe.boot?.user?.roles || []).includes("System Manager");
}

function client_list_host(list_view) {
	if (list_view?.$filter_section?.length) return list_view.$filter_section;
	const $page = $(
		list_view?.page?.wrapper ||
			list_view?.page?.$wrapper ||
			document.getElementById("page-List/Customer/List") ||
			[],
	);
	return $page.find(".filter-section, .page-form, .list-page-form").first();
}

function hide_client_sort_selector(list_view, $host) {
	list_view.hide_sort_selector = true;
	const $sort = $()
		.add(list_view.sort_selector?.wrapper)
		.add(list_view.sort_selector?.$wrapper)
		.add($host.find(".sort-selector"));
	$sort.addClass("staff-pro-client-sort-hidden").attr("hidden", true).hide();
	$host.addClass("staff-pro-client-actions-ready");
	$host.closest(".page-form, .list-page-form").addClass("staff-pro-client-actions-ready");
}

function open_new_client(list_view) {
	const make_new = list_view.make_new_doc?.bind(list_view);
	if (make_new) {
		make_new();
		return;
	}
	frappe.new_doc("Customer");
}

function sync_client_list_actions(list_view) {
	if (!is_client_list(list_view)) return false;
	const $host = client_list_host(list_view);
	if (!$host?.length) return false;

	hide_client_sort_selector(list_view, $host);

	let $actions = $host.find(".staff-pro-client-list-actions");
	if (!$actions.length) {
		$actions = $(`
			<div class="staff-pro-client-list-actions">
				<button type="button" class="staff-pro-client-list-btn staff-pro-client-delete-btn" hidden></button>
				<button type="button" class="staff-pro-client-list-btn staff-pro-client-add-btn" hidden></button>
			</div>
		`);
		const $sort = $host.find(".sort-selector").first();
		if ($sort.length) {
			$actions.insertBefore($sort);
		} else {
			$host.append($actions);
		}
		$actions.find(".staff-pro-client-delete-btn").text(__("Delete Client")).on("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			bulk_delete_selected(list_view);
		});
		$actions.find(".staff-pro-client-add-btn").text(__("Add Client")).on("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			open_new_client(list_view);
		});
	}

	const selected = list_view.get_checked_items?.(true);
	const selected_count = Array.isArray(selected)
		? selected.length
		: (list_view.get_checked_items?.() || []).length;
	const $delete = $actions.find(".staff-pro-client-delete-btn");
	const $add = $actions.find(".staff-pro-client-add-btn");
	if (selected_count && can_delete_client()) {
		$delete.removeAttr("hidden");
	} else {
		$delete.attr("hidden", true);
	}
	if (can_add_client(list_view)) {
		$add.removeAttr("hidden");
	} else {
		$add.attr("hidden", true);
	}
	return true;
}

function watch_client_list_host(list_view) {
	if (!is_client_list(list_view) || list_view._staff_pro_client_host_observer) return;
	const root =
		list_view.page?.wrapper?.get?.(0) ||
		document.getElementById("page-List/Customer/List") ||
		document.body;
	if (!root) return;
	const observer = new MutationObserver(() => {
		if (sync_client_list_actions(list_view)) {
			observer.disconnect();
			list_view._staff_pro_client_host_observer = null;
		}
	});
	observer.observe(root, { childList: true, subtree: true });
	list_view._staff_pro_client_host_observer = observer;
}

function mount_client_list_actions(list_view) {
	if (!is_client_list(list_view)) return;
	if (!list_view._staff_pro_client_actions_bound) {
		list_view._staff_pro_client_actions_bound = true;
		const original = list_view.on_row_checked;
		list_view.on_row_checked = function () {
			if (typeof original === "function") {
				original.apply(this, arguments);
			}
			sync_client_list_actions(list_view);
		};
		$(list_view.page?.wrapper || document).on(
			"change.sp-client-actions",
			".list-row-checkbox, .list-check-all",
			() => {
				setTimeout(() => sync_client_list_actions(list_view), 0);
			},
		);
		watch_client_list_host(list_view);
	}

	let tries = 0;
	const tick = () => {
		if (sync_client_list_actions(list_view) || tries++ > 30) return;
		setTimeout(tick, 80);
	};
	tick();
}

function has_delete_action(items) {
	return (items || []).some((item) => /^delete(\b|$)/i.test(String(item?.label || "").trim()));
}

function ensure_client_delete_action(list_view) {
	if (!is_client_list(list_view) || !list_view.page) return;
	if (has_delete_action(list_view.actions_menu_items)) {
		list_view._staff_pro_client_delete_action = true;
		return;
	}
	if (typeof list_view.page.add_actions_menu_item !== "function") return;
	list_view.page.add_actions_menu_item(__("Delete"), () => bulk_delete_selected(list_view), true);
	list_view.actions_menu_items = (list_view.actions_menu_items || []).concat({
		label: __("Delete"),
		action: () => bulk_delete_selected(list_view),
		standard: true,
	});
	list_view._staff_pro_client_delete_action = true;
}

function patch_client_list_chrome() {
	const BaseList = frappe.views?.BaseList;
	if (BaseList?.prototype && !BaseList.prototype._staff_pro_client_sort) {
		BaseList.prototype._staff_pro_client_sort = true;
		const original_sort = BaseList.prototype.setup_sort_selector;
		if (typeof original_sort === "function") {
			BaseList.prototype.setup_sort_selector = function () {
				if (this.doctype === "Customer") {
					this.hide_sort_selector = true;
					setTimeout(() => mount_client_list_actions(this), 0);
					return;
				}
				return original_sort.apply(this, arguments);
			};
		}
	}

	const ListView = frappe.views?.ListView;
	if (ListView?.prototype && !ListView.prototype._staff_pro_client_actions) {
		ListView.prototype._staff_pro_client_actions = true;
		if (typeof ListView.prototype.get_actions_menu_items === "function") {
			const original_items = ListView.prototype.get_actions_menu_items;
			ListView.prototype.get_actions_menu_items = function () {
				const items = original_items.apply(this, arguments) || [];
				if (this.doctype === "Customer" && can_delete_client() && !has_delete_action(items)) {
					items.push({
						label: __("Delete"),
						action: () => bulk_delete_selected(this),
						standard: true,
					});
				}
				return items;
			};
		}
		["setup", "onload", "refresh", "toggle_actions_menu_button"].forEach((method) => {
			if (typeof ListView.prototype[method] !== "function") return;
			const original = ListView.prototype[method];
			ListView.prototype[method] = function () {
				const result = original.apply(this, arguments);
				if (this.doctype === "Customer") {
					mount_client_list_actions(this);
					ensure_client_delete_action(this);
				}
				return result;
			};
		});
	}
}

frappe.provide("hrms");
hrms.mount_client_list_actions = mount_client_list_actions;
hrms.ensure_client_delete_action = ensure_client_delete_action;
hrms.sync_client_list_actions = sync_client_list_actions;

function install_list_actions() {
	patch_page_action_items();
	patch_list_delete();
	patch_leave_ledger_cancel();
	patch_client_list_chrome();
	watch_action_menus();
	if (cur_list?.page) {
		cur_list.page._staff_pro_list_actions = true;
		if (typeof cur_list.delete_items === "function") {
			cur_list.delete_items = function () {
				bulk_delete_selected(cur_list);
			};
		}
		if (cur_list.doctype === "Customer") {
			mount_client_list_actions(cur_list);
			ensure_client_delete_action(cur_list);
		}
	}
	strip_list_action_menu(document);
}

$(document).on("app_ready", install_list_actions);
$(document).on("page-change", install_list_actions);
if (typeof frappe.ready === "function") {
	frappe.ready(install_list_actions);
}
