frappe.provide("hrms.desk_simple");

const simple = hrms.desk_simple;

function desk_call(method, args) {
	return frappe
		.call({
			method: `hrms.hr.desk_simple.${method}`,
			args: args || {},
			freeze: true,
		})
		.then((response) => response.message || {});
}

function escape_text(value) {
	return frappe.utils.escape_html(value || "");
}

simple.open_add_agent = function () {
	const dialog = new frappe.ui.Dialog({
		title: __("Add Agent"),
		fields: [
			{ fieldname: "full_name", label: __("Full Name"), fieldtype: "Data", reqd: 1 },
			{ fieldname: "username", label: __("Username"), fieldtype: "Data", reqd: 1 },
			{
				fieldname: "password",
				label: __("Password"),
				fieldtype: "Password",
				reqd: 1,
				description: __("At least 8 characters"),
			},
			{ fieldname: "employee_number", label: __("Employee Number"), fieldtype: "Data" },
		],
		primary_action_label: __("Add"),
		primary_action(values) {
			create_agent(dialog, values, false);
		},
		secondary_action_label: __("Add & Edit"),
		secondary_action() {
			const values = dialog.get_values();
			if (values) create_agent(dialog, values, true);
		},
	});
	dialog.show();
};

function create_agent(dialog, values, edit) {
	desk_call("create_agent", values).then((result) => {
		dialog.hide();
		if (edit) {
			frappe.set_route("Form", "Employee", result.name);
			return;
		}
		frappe.show_alert({ message: __("Agent added"), indicator: "green" });
		if (frappe.get_route()[0] === "List" && frappe.get_route()[1] === "Employee") {
			cur_list && cur_list.refresh();
			return;
		}
		frappe.set_route("List", "Employee");
	});
}

simple.open_add_department = function (on_done) {
	const dialog = new frappe.ui.Dialog({
		title: __("Add Department"),
		fields: [
			{ fieldname: "department_name", label: __("Name"), fieldtype: "Data", reqd: 1 },
			{ fieldname: "department_code", label: __("Code"), fieldtype: "Data" },
		],
		primary_action_label: __("Save"),
		primary_action(values) {
			desk_call("create_department", values).then(() => {
				dialog.hide();
				frappe.show_alert({ message: __("Department added"), indicator: "green" });
				if (on_done) on_done();
				else frappe.set_route("departments");
			});
		},
	});
	dialog.show();
};

simple.open_add_job_opening = function () {
	const dialog = new frappe.ui.Dialog({
		title: __("New Job Opening"),
		fields: [
			{ fieldname: "job_title", label: __("Job Title"), fieldtype: "Data", reqd: 1 },
			{ fieldname: "department", label: __("Department"), fieldtype: "Link", options: "Department" },
		],
		primary_action_label: __("Add"),
		primary_action(values) {
			desk_call("create_job_opening", values).then(() => {
				dialog.hide();
				frappe.show_alert({ message: __("Job opening added"), indicator: "green" });
				if (frappe.get_route()[0] === "List" && frappe.get_route()[1] === "Job Opening") {
					cur_list && cur_list.refresh();
					return;
				}
				frappe.set_route("List", "Job Opening");
			});
		},
	});
	dialog.show();
};

simple.open_add_overtime_rule = function (on_done) {
	const dialog = new frappe.ui.Dialog({
		title: __("Add Rule"),
		fields: [
			{ fieldname: "rule_name", label: __("Name"), fieldtype: "Data", reqd: 1 },
			{
				fieldname: "threshold_hours",
				label: __("Overtime after hours in the pay period"),
				fieldtype: "Float",
				reqd: 1,
				default: 90,
			},
			{ fieldname: "rate", label: __("Rate"), fieldtype: "Float", reqd: 1, default: 1.5 },
		],
		primary_action_label: __("Save"),
		primary_action(values) {
			desk_call("create_overtime_rule", values).then(() => {
				dialog.hide();
				frappe.show_alert({ message: __("Rule added"), indicator: "green" });
				if (on_done) on_done();
			});
		},
	});
	dialog.show();
};

function person_id(row) {
	return row.user || row.name;
}

function person_label(row) {
	return row.full_name || row.employee_name || row.name || row.user || "";
}

function open_assign_picker({ title, load, save, on_done }) {
	load().then((data) => {
		const state = {
			available: (data.available || []).slice(),
			selected: (data.selected || []).slice(),
			query: "",
		};
		const dialog = new frappe.ui.Dialog({
			title,
			size: "large",
			fields: [{ fieldname: "picker", fieldtype: "HTML" }],
			primary_action_label: __("Assign"),
			primary_action() {
				save(state.selected.map(person_id)).then(() => {
					dialog.hide();
					frappe.show_alert({ message: __("Assigned"), indicator: "green" });
					if (on_done) on_done();
				});
			},
		});
		const $body = dialog.fields_dict.picker.$wrapper;
		const paint = () => {
			const query = state.query.trim().toLowerCase();
			const matches = (row) => !query || person_label(row).toLowerCase().includes(query);
			const column = (rows, side) =>
				rows
					.filter(matches)
					.map(
						(row) =>
							`<button type="button" class="sp-assign__item" data-side="${side}" data-id="${escape_text(person_id(row))}">${escape_text(person_label(row))}</button>`
					)
					.join("") || `<div class="sp-assign__empty">${__("None")}</div>`;
			$body.html(`
				<div class="sp-assign">
					<input class="form-control sp-assign__search" placeholder="${__("Search")}" value="${escape_text(state.query)}">
					<div class="sp-assign__cols">
						<div>
							<div class="sp-assign__head">${__("Available")} (${state.available.length})
								<button type="button" class="btn btn-xs btn-default" data-move="all-selected">${__("Select all")}</button>
							</div>
							<div class="sp-assign__list">${column(state.available, "available")}</div>
						</div>
						<div>
							<div class="sp-assign__head">${__("Selected")} (${state.selected.length})
								<button type="button" class="btn btn-xs btn-default" data-move="all-available">${__("Remove all")}</button>
							</div>
							<div class="sp-assign__list">${column(state.selected, "selected")}</div>
						</div>
					</div>
				</div>
			`);
			const $search = $body.find(".sp-assign__search");
			$search.trigger("focus");
			const caret = state.query.length;
			$search[0] && $search[0].setSelectionRange && $search[0].setSelectionRange(caret, caret);
		};
		$body.on("input", ".sp-assign__search", function () {
			state.query = this.value;
			paint();
		});
		$body.on("click", ".sp-assign__item", function () {
			const id = $(this).attr("data-id");
			const side = $(this).attr("data-side");
			const from = side === "available" ? state.available : state.selected;
			const to = side === "available" ? state.selected : state.available;
			const index = from.findIndex((row) => person_id(row) === id);
			if (index < 0) return;
			to.push(from.splice(index, 1)[0]);
			to.sort((a, b) => person_label(a).localeCompare(person_label(b)));
			paint();
		});
		$body.on("click", "[data-move]", function () {
			const move = $(this).attr("data-move");
			if (move === "all-selected") {
				state.selected = state.selected.concat(state.available);
				state.available = [];
			} else {
				state.available = state.available.concat(state.selected);
				state.selected = [];
			}
			paint();
		});
		dialog.show();
		paint();
	});
}

simple.mount_departments = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __("Departments"), single_column: true });
	page.set_primary_action(__("Add Department"), () => simple.open_add_department(load));
	const $body = $(wrapper).find(".layout-main-section");
	let tab = "departments";

	function load() {
		desk_call("department_board").then(render);
	}

	function render(board) {
		const departments = board.departments || [];
		const managers = board.managers || [];
		const unassigned = board.unassigned || [];
		const chips = (people, key) =>
			people
				.map((person) => `<span class="sp-chip">${escape_text(person[key] || person.full_name || person.employee_name)}</span>`)
				.join("") || `<span class="text-muted">${__("None")}</span>`;
		const department_rows = departments
			.map(
				(row) => `<tr>
					<td>${escape_text(row.department_name)}</td>
					<td>${escape_text(row.department_code)}</td>
					<td>${row.employees.length}</td>
					<td>${chips(row.managers, "full_name")}</td>
					<td><button type="button" class="btn btn-xs btn-default" data-assign="employees" data-name="${escape_text(row.name)}">${__("Assign")}</button></td>
				</tr>`
			)
			.join("");
		const employee_rows = departments
			.concat([
				{
					name: "",
					department_name: __("No Department"),
					employees: unassigned,
				},
			])
			.map(
				(row) => `<tr>
					<td>${escape_text(row.department_name)}</td>
					<td>${row.employees.length}</td>
					<td>${chips(row.employees, "employee_name")}</td>
					<td>${
						row.name
							? `<button type="button" class="btn btn-xs btn-default" data-assign="employees" data-name="${escape_text(row.name)}">${__("Assign")}</button>`
							: ""
					}</td>
				</tr>`
			)
			.join("");
		const manager_rows = managers
			.map(
				(row) => `<tr>
					<td>${escape_text(row.full_name)}</td>
					<td>${row.departments.length}</td>
					<td>${chips(row.departments, "department_name")}</td>
					<td><button type="button" class="btn btn-xs btn-default" data-assign="manager" data-employee="${escape_text(row.employee)}">${__("Assign")}</button></td>
				</tr>`
			)
			.join("");
		$body.html(`
			<div class="sp-simple">
				<div class="sp-simple__tabs">
					<button type="button" data-tab="departments" class="${tab === "departments" ? "is-active" : ""}">${__("Departments")}</button>
					<button type="button" data-tab="employees" class="${tab === "employees" ? "is-active" : ""}">${__("Employees")}</button>
					<button type="button" data-tab="managers" class="${tab === "managers" ? "is-active" : ""}">${__("Managers")}</button>
				</div>
				${
					tab === "departments"
						? `<table class="table table-bordered"><thead><tr><th>${__("Name")}</th><th>${__("Code")}</th><th>${__("Agents")}</th><th>${__("Managers")}</th><th></th></tr></thead><tbody>${department_rows || empty_row(5)}</tbody></table>`
						: ""
				}
				${
					tab === "employees"
						? `<table class="table table-bordered"><thead><tr><th>${__("Department")}</th><th>${__("Agents")}</th><th></th><th></th></tr></thead><tbody>${employee_rows}</tbody></table>`
						: ""
				}
				${
					tab === "managers"
						? `<table class="table table-bordered"><thead><tr><th>${__("Manager")}</th><th>${__("Departments")}</th><th></th><th></th></tr></thead><tbody>${manager_rows || empty_row(4)}</tbody></table>`
						: ""
				}
			</div>
		`);
	}

	$body.on("click", "[data-tab]", function () {
		tab = $(this).attr("data-tab");
		load();
	});
	$body.on("click", "[data-assign='employees']", function () {
		const department = $(this).attr("data-name");
		open_assign_picker({
			title: __("Assign Agents"),
			load: () => desk_call("department_assign_options", { department, kind: "employees" }),
			save: (employees) => desk_call("assign_department_employees", { department, employees }),
			on_done: load,
		});
	});
	$body.on("click", "[data-assign='manager']", function () {
		const employee = $(this).attr("data-employee");
		open_manager_assign(employee, load);
	});
	ensure_styles();
	load();
};

function open_manager_assign(employee, on_done) {
	desk_call("department_board").then((board) => {
		const departments = board.departments || [];
		const current = departments.filter((row) =>
			(row.managers || []).some((manager) => manager.employee === employee)
		);
		const available = departments.filter((row) => !current.some((item) => item.name === row.name));
		open_assign_picker({
			title: __("Assign Departments"),
			load: () =>
				Promise.resolve({
					available: available.map((row) => ({ name: row.name, employee_name: row.department_name })),
					selected: current.map((row) => ({ name: row.name, employee_name: row.department_name })),
				}),
			save(chosen) {
				const previous = current.map((row) => row.name);
				const next = new Set(chosen);
				const jobs = [];
				departments.forEach((row) => {
					const had = previous.includes(row.name);
					const has = next.has(row.name);
					if (had === has) return;
					const employees = (row.managers || [])
						.map((manager) => manager.employee)
						.filter((name) => name && name !== employee);
					if (has) employees.push(employee);
					jobs.push(desk_call("assign_department_managers", { department: row.name, employees }));
				});
				return Promise.all(jobs);
			},
			on_done,
		});
	});
}

simple.mount_overtime_rules = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __("Overtime Rules"), single_column: true });
	page.set_primary_action(__("Add Rule"), () => simple.open_add_overtime_rule(load));
	const $body = $(wrapper).find(".layout-main-section");

	function load() {
		desk_call("overtime_rules").then(render);
	}

	function render(data) {
		const rules = data.rules || [];
		const unassigned = data.unassigned || [];
		const chips = (people) =>
			(people || [])
				.map((person) => `<span class="sp-chip">${escape_text(person.employee_name)}</span>`)
				.join("") || `<span class="text-muted">${__("None")}</span>`;
		const rows = rules
			.map(
				(rule) => `<tr>
					<td><a href="/desk/overtime-rule/${encodeURIComponent(rule.name)}">${escape_text(rule.rule_name)}</a></td>
					<td>${escape_text(rule.threshold_hours)}</td>
					<td>${escape_text(rule.rate)}</td>
					<td>${chips(rule.employees)}</td>
					<td><button type="button" class="btn btn-xs btn-default" data-rule="${escape_text(rule.name)}">${__("Assign")}</button></td>
				</tr>`
			)
			.join("");
		const none = `<tr>
			<td>${__("No Overtime Rule")}</td>
			<td></td>
			<td></td>
			<td>${chips(unassigned)}</td>
			<td><button type="button" class="btn btn-xs btn-default" data-rule="none">${__("Assign")}</button></td>
		</tr>`;
		$body.html(`
			<div class="sp-simple">
				<table class="table table-bordered">
					<thead><tr><th>${__("Name")}</th><th>${__("Hours")}</th><th>${__("Rate")}</th><th>${__("Agents")}</th><th></th></tr></thead>
					<tbody>${rows}${none}</tbody>
				</table>
			</div>
		`);
	}

	$body.on("click", "[data-rule]", function () {
		const rule = $(this).attr("data-rule");
		open_assign_picker({
			title: rule === "none" ? __("No Overtime Rule") : __("Assign Agents"),
			load: () => desk_call("overtime_assign_options", { rule }),
			save: (employees) => desk_call("assign_overtime_rule", { rule, employees }),
			on_done: load,
		});
	});
	ensure_styles();
	load();
};

simple.mount_approvals = function (wrapper) {
	frappe.ui.make_app_page({ parent: wrapper, title: __("Approvals"), single_column: true });
	const $body = $(wrapper).find(".layout-main-section");

	function load() {
		desk_call("pending_approvals").then(render);
	}

	function render(data) {
		const rows = (data.rows || [])
			.map(
				(row) => `<tr>
					<td>${escape_text(row.employee_name)}</td>
					<td>${escape_text(row.kind)}</td>
					<td>${escape_text(row.detail)}</td>
					<td>${escape_text(row.from_date)} – ${escape_text(row.to_date)}</td>
					<td>
						<button type="button" class="btn btn-xs btn-primary" data-decision="approve" data-doctype="${escape_text(row.doctype)}" data-name="${escape_text(row.name)}">${__("Approve")}</button>
						<button type="button" class="btn btn-xs btn-default" data-decision="reject" data-doctype="${escape_text(row.doctype)}" data-name="${escape_text(row.name)}">${__("Reject")}</button>
						<a class="btn btn-xs btn-link" href="/desk/${encodeURIComponent(slug_doctype(row.doctype))}/${encodeURIComponent(row.name)}">${__("Open")}</a>
					</td>
				</tr>`
			)
			.join("");
		$body.html(`
			<div class="sp-simple">
				<table class="table table-bordered">
					<thead><tr><th>${__("Agent")}</th><th>${__("Request")}</th><th>${__("Detail")}</th><th>${__("Dates")}</th><th></th></tr></thead>
					<tbody>${rows || empty_row(5)}</tbody>
				</table>
			</div>
		`);
	}

	$body.on("click", "[data-decision]", function () {
		const $button = $(this);
		desk_call("decide_request", {
			doctype: $button.attr("data-doctype"),
			name: $button.attr("data-name"),
			decision: $button.attr("data-decision"),
		}).then(() => {
			frappe.show_alert({ message: __("Saved"), indicator: "green" });
			load();
		});
	});
	ensure_styles();
	load();
};

function slug_doctype(doctype) {
	if (frappe.router && typeof frappe.router.slug === "function") return frappe.router.slug(doctype);
	return String(doctype || "").toLowerCase().replace(/ /g, "-");
}

function bind_short_list(doctype, label, open) {
	const existing = frappe.listview_settings[doctype] || {};
	frappe.listview_settings[doctype] = Object.assign({}, existing, {
		onload(listview) {
			existing.onload?.(listview);
			listview.page.set_primary_action(label, open, "add");
		},
		refresh(listview) {
			existing.refresh?.(listview);
			listview.page.set_primary_action(label, open, "add");
		},
	});
}

bind_short_list("Job Opening", __("New Job Opening"), () => simple.open_add_job_opening());
bind_short_list("Department", __("Add Department"), () => simple.open_add_department());

function empty_row(span) {
	return `<tr><td colspan="${span}" class="text-muted">${__("Nothing here yet")}</td></tr>`;
}

function ensure_styles() {
	if (document.getElementById("sp-desk-simple-style")) return;
	$("head").append(`<style id="sp-desk-simple-style">
		.sp-simple__tabs { display: flex; gap: 8px; margin-bottom: 12px; }
		.sp-simple__tabs button { border: 0; background: transparent; padding: 6px 10px; border-bottom: 2px solid transparent; }
		.sp-simple__tabs button.is-active { border-bottom-color: var(--primary); font-weight: 600; }
		.sp-chip { display: inline-block; margin: 0 4px 4px 0; padding: 2px 8px; border-radius: 999px; background: var(--control-bg); }
		.sp-assign__cols { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; }
		.sp-assign__head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; font-weight: 600; }
		.sp-assign__list { border: 1px solid var(--border-color); border-radius: 8px; min-height: 220px; max-height: 320px; overflow: auto; padding: 6px; }
		.sp-assign__item { display: block; width: 100%; text-align: left; border: 0; background: transparent; padding: 6px 8px; border-radius: 6px; }
		.sp-assign__item:hover { background: var(--control-bg); }
		.sp-assign__empty { color: var(--text-muted); padding: 8px; }
	</style>`);
}
