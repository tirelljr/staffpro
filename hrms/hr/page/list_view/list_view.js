frappe.provide("hrms");

var SP_LIST_SEARCH_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3-3"/></svg>`;
var SP_LIST_SORT_ICON = `<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.2 11 5H5L8 1.2zM8 14.8 5 11h6L8 14.8z"/></svg>`;

frappe.pages["list-view"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({
		parent: wrapper,
		title: __("List View"),
		single_column: true,
	});
	$(wrapper).addClass("sp-listview-page");
	$(wrapper).find(".page-head").hide();
	page.main.closest(".layout-main-section").addClass("sp-listview-section");
	hrms.list_view.make(page);
};

frappe.pages["list-view"].on_page_show = function () {
	if (hrms.list_view.skip_show) {
		hrms.list_view.skip_show = false;
		return;
	}
	if (hrms.list_view.$body) {
		hrms.list_view.refresh();
	}
};

hrms.list_view = {
	page: null,
	$body: null,
	rows: [],
	employees: [],
	departments: [],
	jobs: [],
	shifts: [],
	presets: {},
	from_date: "",
	to_date: "",
	employee: "",
	department: "",
	job: "",
	shift: "",
	query: "",
	group_by_date: false,
	sort_order: "asc",
	range_key: "this_month",
	skip_show: false,
	_token: 0,

	make(page) {
		this.page = page;
		const $existing = page.main.find(".sp-listview");
		if ($existing.length && $existing.find(".sp-listview__people").length) {
			this.$body = $existing;
			return;
		}
		$existing.remove();
		this.skip_show = true;
		this.$body = $('<div class="sp-listview"></div>').appendTo(page.main);
		this.render_shell();
		this.bind();
		this.boot();
	},

	esc(value) {
		return frappe.utils.escape_html(value == null ? "" : String(value));
	},

	render_shell() {
		const range = this.month_bounds();
		this.from_date = range[0];
		this.to_date = range[1];
		this.$body.html(`
			<div class="sp-listview__toolbar">
				<select class="sp-listview__select sp-listview__department" aria-label="${this.esc(__("Department"))}">
					<option value="">${this.esc(__("All Departments"))}</option>
				</select>
				<label class="sp-listview__date">
					<span class="sr-only">${this.esc(__("From"))}</span>
					<input type="date" class="sp-listview__from" value="${this.esc(this.from_date)}" />
				</label>
				<label class="sp-listview__date">
					<span class="sr-only">${this.esc(__("To"))}</span>
					<input type="date" class="sp-listview__to" value="${this.esc(this.to_date)}" />
				</label>
				<div class="sp-listview__quick">
					<button type="button" class="sp-listview__quick-btn" aria-haspopup="listbox">${this.esc(__("Quick Dates"))}</button>
					<div class="sp-listview__quick-menu" hidden>
						<button type="button" data-range="today">${this.esc(__("Today"))}</button>
						<button type="button" data-range="this_week">${this.esc(__("This Week"))}</button>
						<button type="button" data-range="last_week">${this.esc(__("Last Week"))}</button>
						<button type="button" data-range="this_month" class="is-selected">${this.esc(__("This Month"))}</button>
						<hr />
						<button type="button" data-range="previous_pay_period">${this.esc(__("Previous Pay Period"))}</button>
						<button type="button" data-range="current_pay_period">${this.esc(__("Current Pay Period"))}</button>
					</div>
				</div>
				<select class="sp-listview__select sp-listview__job" aria-label="${this.esc(__("Job"))}">
					<option value="">${this.esc(__("All Jobs And Absence"))}</option>
				</select>
				<select class="sp-listview__select sp-listview__shift" aria-label="${this.esc(__("Shift"))}">
					<option value="">${this.esc(__("All Shifts"))}</option>
				</select>
				<label class="sp-listview__group">
					<input type="checkbox" class="sp-listview__group-by" />
					${this.esc(__("Group by Date"))}
				</label>
				<div class="sp-listview__totals" aria-live="polite"></div>
			</div>
			<div class="sp-listview__body">
				<aside class="sp-listview__people">
					<div class="sp-listview__search">
						<input type="search" class="sp-listview__search-input" placeholder="${this.esc(__("Search By Name ..."))}" aria-label="${this.esc(__("Search by name"))}" />
						<button type="button" class="sp-listview__search-btn" aria-label="${this.esc(__("Search"))}">${SP_LIST_SEARCH_ICON}</button>
					</div>
					<div class="sp-listview__people-list" role="listbox" aria-label="${this.esc(__("Agents"))}"></div>
				</aside>
				<section class="sp-listview__main">
					<div class="sp-listview__head">
						<h2 class="sp-listview__title">${this.esc(__("All Users"))}</h2>
						<div class="sp-listview__actions">
							<button type="button" class="sp-listview__btn" data-act="absence">${this.esc(__("Add Absence"))}</button>
							<button type="button" class="sp-listview__btn" data-act="entry">${this.esc(__("Add Entry"))}</button>
							<button type="button" class="sp-listview__btn" data-act="adjustment">${this.esc(__("Add Adjustment"))}</button>
							<button type="button" class="sp-listview__btn" data-act="import">${this.esc(__("Import Excel"))}</button>
						</div>
					</div>
					<div class="sp-listview__table-wrap">
						<table class="sp-listview__table">
							<thead>
								<tr>
									<th class="sp-listview__check-col"><input type="checkbox" class="sp-listview__check-all" aria-label="${this.esc(__("Select all"))}" /></th>
									<th class="sp-listview__day-col"></th>
									<th>${this.esc(__("Date"))}</th>
									<th>${this.esc(__("In"))}</th>
									<th>${this.esc(__("Out"))}</th>
									<th>${this.esc(__("Hours"))}</th>
									<th>${this.esc(__("Job/Absence"))}</th>
									<th>${this.esc(__("Shift"))}</th>
									<th>${this.esc(__("By Manager"))}</th>
									<th></th>
								</tr>
							</thead>
							<tbody class="sp-listview__rows"></tbody>
						</table>
					</div>
				</section>
			</div>
		`);
	},

	bind() {
		const me = this;
		this.$body.on("change", ".sp-listview__from, .sp-listview__to", () => {
			me.range_key = "custom";
			me.$body.find(".sp-listview__quick-menu [data-range]").removeClass("is-selected");
			me.from_date = me.$body.find(".sp-listview__from").val();
			me.to_date = me.$body.find(".sp-listview__to").val();
			me.refresh();
		});
		this.$body.on("click", ".sp-listview__quick-btn", (event) => {
			event.stopPropagation();
			const $menu = me.$body.find(".sp-listview__quick-menu");
			$menu.prop("hidden", !$menu.prop("hidden"));
		});
		this.$body.on("click", ".sp-listview__quick-menu [data-range]", (event) => {
			event.stopPropagation();
			me.set_range($(event.currentTarget).data("range"));
		});
		$(document)
			.off("click.sp-listview-quick")
			.on("click.sp-listview-quick", () => me.close_quick());
		this.$body.on("change", ".sp-listview__department", function () {
			me.department = $(this).val() || "";
			if (me.employee && !me.employee_in_department(me.employee)) {
				me.employee = "";
			}
			me.paint_people();
			me.paint_title();
			me.refresh();
		});
		this.$body.on("change", ".sp-listview__job", function () {
			me.job = $(this).val() || "";
			me.paint();
		});
		this.$body.on("change", ".sp-listview__shift", function () {
			me.shift = $(this).val() || "";
			me.paint();
		});
		this.$body.on("change", ".sp-listview__group-by", function () {
			me.group_by_date = this.checked;
			me.paint();
		});
		this.$body.on("input", ".sp-listview__search-input", function () {
			me.query = this.value || "";
			me.paint_people();
		});
		this.$body.on("click", ".sp-listview__search-btn", () => {
			me.$body.find(".sp-listview__search-input").trigger("focus");
		});
		this.$body.on("click", ".sp-listview__person", function () {
			me.employee = $(this).attr("data-employee") || "";
			me.paint_people();
			me.paint_title();
			me.refresh();
		});
		this.$body.on("click", ".sp-listview__sort", () => {
			me.sort_order = me.sort_order === "asc" ? "desc" : "asc";
			me.paint();
		});
		this.$body.on("click", "[data-act='absence']", () => {
			if (!me.require_employee()) {
				return;
			}
			if (hrms.time?.show_add_absence_dialog) {
				hrms.time.show_add_absence_dialog(me.listview_stub(), {
					employee: me.employee,
					single_employee: true,
				});
			} else {
				frappe.new_doc("Leave Application");
			}
		});
		this.$body.on("click", "[data-act='entry']", () => me.open_add_chooser());
		this.$body.on("click", "[data-act='adjustment']", () => {
			if (!me.require_employee()) {
				return;
			}
			hrms.time?.show_add_adjustment_dialog?.(me.listview_stub(), {
				employee: me.employee,
				single_employee: true,
			});
		});
		this.$body.on("click", "[data-act='import']", () => me.open_import());
		this.$body.on("change", ".sp-listview__check-all", function () {
			me.$body
				.find(".sp-listview__check:not(:disabled)")
				.prop("checked", this.checked);
		});
		this.$body.on("click", ".sp-listview__link", function () {
			const $button = $(this);
			const $row = $button.closest("tr");
			const act = $button.attr("data-act");
			const name = $row.attr("data-name");
			if (act === "add") {
				if (!me.require_employee()) {
					return;
				}
				me.open_add_chooser({
					attendance_date: $row.attr("data-date") || $button.attr("data-date"),
				});
				return;
			}
			if (!name || $row.attr("data-kind") === "lunch") {
				return;
			}
			if (act === "edit") {
				hrms.time?.show_edit_entry_dialog?.(me.listview_stub(), name, {
					in_log: $row.attr("data-in-log") || null,
					out_log: $row.attr("data-out-log") || null,
				});
				return;
			}
			frappe.confirm(__("Remove this hours entry?"), () => {
				frappe.call({
					method: "hrms.hr.doctype.attendance.attendance.cancel_hours_entry",
					args: {
						name,
						in_log: $row.attr("data-in-log") || null,
						out_log: $row.attr("data-out-log") || null,
					},
					callback() {
						me.refresh();
					},
				});
			});
		});
		this.$body.on("click", ".sp-listview__note-x", function (event) {
			event.preventDefault();
			event.stopPropagation();
			const $button = $(this);
			hrms.time?.confirm_reverse_adjustment?.({
				attendance: $button.attr("data-attendance"),
				comment: $button.attr("data-comment"),
				next_hours: Number($button.attr("data-next-hours")),
				on_done() {
					me.refresh();
				},
			});
		});
		if (hrms.time?.bind_adjustment_actions) {
			hrms.time.bind_adjustment_actions(this.$body, () => this.refresh());
		}
	},

	boot() {
		const me = this;
		this.set_range("this_month");
		frappe.call({
			method: "hrms.hr.doctype.attendance.attendance.get_hours_date_presets",
			callback(r) {
				me.presets = r.message || {};
				if (me.range_key !== "this_month") {
					return;
				}
				const range = me.presets.this_month;
				if (range && (range[0] !== me.from_date || range[1] !== me.to_date)) {
					me.set_range("this_month");
				}
			},
		});
		frappe.call({
			method: "hrms.hr.doctype.attendance.attendance.get_hours_filter_options",
			callback(r) {
				me.employees = r.message?.employees || [];
				me.departments = r.message?.departments || [];
				me.jobs = r.message?.jobs || [];
				me.shifts = r.message?.shifts || [];
				me.paint_departments();
				me.paint_jobs();
				me.paint_shifts();
				me.paint_people();
			},
		});
	},

	close_quick() {
		this.$body.find(".sp-listview__quick-menu").prop("hidden", true);
	},

	month_bounds() {
		const today = moment(frappe.datetime.get_today());
		return [today.clone().startOf("month").format("YYYY-MM-DD"), today.clone().endOf("month").format("YYYY-MM-DD")];
	},

	local_presets() {
		const today = moment(frappe.datetime.get_today());
		const fmt = (value) => value.format("YYYY-MM-DD");
		return {
			today: [fmt(today), fmt(today)],
			this_week: [fmt(today.clone().startOf("week")), fmt(today.clone().endOf("week"))],
			last_week: [
				fmt(today.clone().subtract(1, "week").startOf("week")),
				fmt(today.clone().subtract(1, "week").endOf("week")),
			],
			this_month: this.month_bounds(),
			current_pay_period: [fmt(today.clone().startOf("week")), fmt(today.clone().endOf("week"))],
			previous_pay_period: [
				fmt(today.clone().subtract(1, "week").startOf("week")),
				fmt(today.clone().subtract(1, "week").endOf("week")),
			],
		};
	},

	set_range(key) {
		this.range_key = key;
		const presets = Object.assign(this.local_presets(), this.presets || {});
		const range = presets[key];
		if (range) {
			this.from_date = range[0];
			this.to_date = range[1];
			this.$body.find(".sp-listview__from").val(this.from_date);
			this.$body.find(".sp-listview__to").val(this.to_date);
		}
		this.$body.find(".sp-listview__quick-menu [data-range]").removeClass("is-selected");
		this.$body.find(`.sp-listview__quick-menu [data-range="${key}"]`).addClass("is-selected");
		this.close_quick();
		this.refresh();
	},

	refresh() {
		if (!this.$body) {
			return;
		}
		this.from_date = this.$body.find(".sp-listview__from").val() || this.from_date;
		this.to_date = this.$body.find(".sp-listview__to").val() || this.to_date;
		if (this.from_date && this.to_date && this.from_date > this.to_date) {
			const swap = this.from_date;
			this.from_date = this.to_date;
			this.to_date = swap;
			this.$body.find(".sp-listview__from").val(this.from_date);
			this.$body.find(".sp-listview__to").val(this.to_date);
		}
		const token = (this._token += 1);
		this.$body.find(".sp-listview__rows").html(
			`<tr><td class="sp-listview__message" colspan="10">${this.esc(__("Loading hours..."))}</td></tr>`,
		);
		frappe.call({
			method: "hrms.hr.doctype.attendance.attendance.get_hours_rows",
			args: {
				from_date: this.from_date,
				to_date: this.to_date,
				employee: this.employee || "",
				department: this.department || "",
				limit: 5000,
			},
			callback: (r) => {
				if (token !== this._token) {
					return;
				}
				this.rows = r.message?.rows || [];
				this.paint_jobs();
				this.paint_shifts();
				this.paint();
			},
			error: () => {
				if (token !== this._token) {
					return;
				}
				this.rows = [];
				this.$body.find(".sp-listview__rows").html(
					`<tr><td class="sp-listview__message" colspan="10">${this.esc(__("Could not load hours."))}</td></tr>`,
				);
			},
		});
	},

	listview_stub() {
		const me = this;
		return {
			doctype: "Attendance",
			refresh() {
				me.refresh();
			},
			filter_area: {
				get() {
					const rows = [["Attendance", "attendance_date", "Between", [me.from_date, me.to_date]]];
					if (me.employee) {
						rows.push(["Attendance", "employee", "=", me.employee]);
					}
					if (me.department) {
						rows.push(["Attendance", "department", "=", me.department]);
					}
					return rows;
				},
			},
			page: { wrapper: me.$body, page_form: me.$body.find(".sp-listview__toolbar") },
		};
	},

	person_label(employee) {
		if (!employee) {
			return __("All Users");
		}
		const row = (this.employees || []).find((item) => item.name === employee);
		if (row && hrms.time?.employee_label) {
			return hrms.time.employee_label(row);
		}
		const match = (this.rows || []).find((item) => item.employee === employee);
		return match?.employee_label || match?.employee_name || row?.employee_name || employee;
	},

	employee_in_department(employee) {
		const row = (this.employees || []).find((item) => item.name === employee);
		if (!row) {
			return !this.department;
		}
		if (hrms.time?.employee_in_department) {
			return hrms.time.employee_in_department(row, this.department);
		}
		return !this.department || row.department === this.department;
	},

	visible_people() {
		const query = String(this.query || "").trim().toLowerCase();
		return (this.employees || [])
			.filter((row) => this.employee_in_department(row.name))
			.filter((row) => {
				if (!query) {
					return true;
				}
				const label = hrms.time?.employee_label ? hrms.time.employee_label(row) : row.employee_name || row.name;
				return String(label || "").toLowerCase().includes(query);
			})
			.sort((a, b) => {
				const left = hrms.time?.employee_label ? hrms.time.employee_label(a) : a.employee_name || "";
				const right = hrms.time?.employee_label ? hrms.time.employee_label(b) : b.employee_name || "";
				return left.localeCompare(right, undefined, { sensitivity: "base" });
			});
	},

	paint_people() {
		const $list = this.$body.find(".sp-listview__people-list");
		const scroll = $list.scrollTop();
		const people = this.visible_people();
		const all_selected = !this.employee ? " is-selected" : "";
		const rows = [
			`<button type="button" class="sp-listview__person${all_selected}" data-employee="" role="option" aria-selected="${!this.employee}">
				<span class="sp-listview__index">0</span>
				<span class="sp-listview__person-name">${this.esc(__("All Users"))}</span>
			</button>`,
		];
		if (!people.length && this.query) {
			rows.push(`<div class="sp-listview__empty-people">${this.esc(__("No agents match that name."))}</div>`);
		}
		people.forEach((row, index) => {
			const label = hrms.time?.employee_label ? hrms.time.employee_label(row) : row.employee_name || row.name;
			const selected = row.name === this.employee ? " is-selected" : "";
			rows.push(`
				<button type="button" class="sp-listview__person${selected}" data-employee="${this.esc(row.name)}" role="option" aria-selected="${row.name === this.employee}">
					<span class="sp-listview__index">${index + 1}</span>
					<span class="sp-listview__person-name">${this.esc(label)}</span>
				</button>
			`);
		});
		$list.html(rows.join(""));
		$list.scrollTop(scroll);
	},

	fill_select($select, options, blank) {
		const current = $select.val() || "";
		const html = [`<option value="">${this.esc(blank)}</option>`];
		const seen = new Set();
		options.forEach((option) => {
			const value = option.value || option.name || "";
			if (!value || seen.has(value)) {
				return;
			}
			seen.add(value);
			html.push(`<option value="${this.esc(value)}">${this.esc(option.label || value)}</option>`);
		});
		if (current && !seen.has(current)) {
			html.push(`<option value="${this.esc(current)}">${this.esc(current)}</option>`);
		}
		$select.html(html.join(""));
		$select.val(current);
	},

	paint_departments() {
		this.fill_select(
			this.$body.find(".sp-listview__department"),
			(this.departments || []).map((row) => ({ value: row.name, label: row.name })),
			__("All Departments"),
		);
	},

	paint_jobs() {
		const options = (this.jobs || []).map((row) => ({ value: row.name, label: row.name }));
		(this.rows || []).forEach((row) => {
			const job = String(row.job || "").trim();
			if (job) {
				options.push({ value: job, label: job });
			}
		});
		this.fill_select(this.$body.find(".sp-listview__job"), options, __("All Jobs And Absence"));
	},

	paint_shifts() {
		const options = (this.shifts || []).map((row) => ({ value: row.name, label: row.name }));
		(this.rows || []).forEach((row) => {
			if (row.shift) {
				options.push({ value: row.shift, label: row.shift });
			}
		});
		this.fill_select(this.$body.find(".sp-listview__shift"), options, __("All Shifts"));
	},

	row_matches(row) {
		if (this.employee && row.employee !== this.employee) {
			return false;
		}
		if (this.shift && String(row.shift || "") !== this.shift) {
			return false;
		}
		if (!this.job) {
			return true;
		}
		const job = String(row.job || "").trim();
		const employee = (this.employees || []).find((item) => item.name === row.employee);
		return job === this.job || String(employee?.designation || "") === this.job;
	},

	visible_rows() {
		const dir = this.sort_order === "asc" ? 1 : -1;
		return (this.rows || [])
			.filter((row) => row.kind !== "lunch" && this.row_matches(row))
			.sort((a, b) => {
				const left = a.attendance_date || "";
				const right = b.attendance_date || "";
				if (left !== right) {
					return left < right ? -dir : dir;
				}
				const in_left = String(a.in_time || "");
				const in_right = String(b.in_time || "");
				if (in_left !== in_right) {
					return in_left < in_right ? -1 : 1;
				}
				return String(a.employee_label || "").localeCompare(String(b.employee_label || ""));
			});
	},

	paint() {
		this.paint_people();
		this.paint_title();
		this.paint_totals();
		this.paint_rows();
	},

	paint_title() {
		this.$body.find(".sp-listview__title").text(this.person_label(this.employee));
	},

	hours_value(row) {
		if (Number(row?.total)) {
			return Number(row.total);
		}
		if (hrms.time?.hours_for_row) {
			return hrms.time.hours_for_row(row);
		}
		return Number(row?.working_hours || 0);
	},

	day_hours_extra(rows) {
		const source = (rows || []).find((row) => row && Number(row.adjustment_hours));
		return Number(source?.adjustment_hours || 0);
	},

	format_hours(value) {
		if (hrms.time?.format_hours) {
			return hrms.time.format_hours(value || 0);
		}
		return value == null ? "" : String(value);
	},

	format_clock(value) {
		const parsed = hrms.time?.parse_clock?.(value);
		return parsed?.isValid?.() ? parsed.format("hh:mm a") : "";
	},

	date_label(value) {
		if (!value) {
			return "";
		}
		const parsed = moment(value);
		return parsed.isValid() ? parsed.format("MM-DD, ddd") : "";
	},

	iso_date(value) {
		const parsed = moment(value);
		return parsed.isValid() ? parsed.format("YYYY-MM-DD") : "";
	},

	person_date_label(value) {
		const parsed = moment(value);
		return parsed.isValid() ? parsed.format("MM/DD") : "";
	},

	dates_in_range() {
		const dates = [];
		const start = moment(this.from_date);
		const end = moment(this.to_date);
		if (!start.isValid() || !end.isValid()) {
			return dates;
		}
		const cursor = start.clone();
		while (cursor.isSameOrBefore(end, "day")) {
			dates.push(cursor.format("YYYY-MM-DD"));
			cursor.add(1, "day");
		}
		return dates;
	},

	rows_by_date() {
		const map = {};
		this.visible_rows().forEach((row) => {
			const key = this.iso_date(row.attendance_date);
			if (!key) {
				return;
			}
			if (!map[key]) {
				map[key] = [];
			}
			map[key].push(row);
		});
		Object.keys(map).forEach((key) => {
			map[key].sort((a, b) => String(a.in_time || "").localeCompare(String(b.in_time || "")));
		});
		return map;
	},

	manager_label(row) {
		if (!row) {
			return "";
		}
		const raw = String(row.modified_by || row.owner || "").trim();
		if (!raw) {
			return "";
		}
		return raw.replace(/@.*/, "").replace(/[._-]+/g, " ").toUpperCase();
	},

	week_hours_through(week_end) {
		const end = moment(week_end);
		if (!end.isValid()) {
			return 0;
		}
		const start = end.clone().startOf("week");
		let total = 0;
		const seen_days = new Set();
		this.visible_rows().forEach((row) => {
			const day = moment(row.attendance_date);
			if (!day.isValid() || day.isBefore(start, "day") || day.isAfter(end, "day")) {
				return;
			}
			total += this.hours_value(row);
			const key = this.iso_date(row.attendance_date);
			if (key && !seen_days.has(key)) {
				seen_days.add(key);
				total += Number(row.adjustment_hours || 0);
			}
		});
		return total;
	},

	require_employee() {
		if (this.employee) {
			return true;
		}
		frappe.msgprint(__("Select an agent from the list to add or edit hours."));
		return false;
	},

	open_add_chooser(opts = {}) {
		if (!this.require_employee()) {
			return;
		}
		hrms.time?.show_add_entry_chooser?.(this.listview_stub(), {
			employee: this.employee,
			single_employee: true,
			attendance_date: opts.attendance_date,
		});
	},

	job_label(row) {
		const job = String(row?.job || "").trim();
		if (job) {
			return job;
		}
		if (row?.late) {
			const late = String(row.late_label || "").trim();
			return late ? `${__("Late")} - ${late}` : __("Late");
		}
		return "";
	},

	note_label(row, comment) {
		const who = row?.employee_label || row?.employee_name || this.person_label(this.employee);
		return __("{0} Note: {1}", [who, comment?.content || ""]);
	},

	paint_totals() {
		const totals = { total: 0, paid: 0, unpaid: 0 };
		const seen_days = new Set();
		this.visible_rows().forEach((row) => {
			if (row.kind === "lunch") {
				return;
			}
			totals.total += this.hours_value(row);
			totals.paid += Number(row.paid || 0);
			totals.unpaid += Number(row.unpaid || 0);
			const key = this.iso_date(row.attendance_date);
			if (key && !seen_days.has(key)) {
				seen_days.add(key);
				const extra = Number(row.adjustment_hours || 0);
				totals.total += extra;
				totals.unpaid += extra;
			}
		});
		this.$body.find(".sp-listview__totals").html(
			[
				`<span>${this.esc(__("Total Hours: {0}", [this.format_hours(totals.total)]))}</span>`,
				`<span>${this.esc(__("Unpaid Hours: {0}", [this.format_hours(totals.unpaid)]))}</span>`,
				`<span>${this.esc(__("Paid Hours: {0}", [this.format_hours(totals.paid)]))}</span>`,
			].join(""),
		);
	},

	week_total_row(saturday) {
		const hours = this.format_hours(this.week_hours_through(saturday));
		return `<tr class="sp-listview__week-total" aria-label="${this.esc(__("Week total"))}">
			<td colspan="10">${this.esc(hours)}</td>
		</tr>`;
	},

	render_person_note_rows(rows) {
		const source = (rows || []).find((row) => (row?.comments || []).length) || rows?.[0];
		const day_total =
			(rows || []).reduce((sum, row) => sum + this.hours_value(row), 0) + this.day_hours_extra(rows);
		return (source?.comments || [])
			.map((comment) => {
				const delta = hrms.time?.adjustment_delta?.(comment);
				const removable = delta != null && comment?.name && source?.name;
				const next_hours = day_total - (delta || 0);
				const button = removable
					? `<button type="button" class="sp-listview__note-x" data-attendance="${this.esc(source.name)}" data-comment="${this.esc(comment.name)}" data-next-hours="${this.esc(next_hours)}" aria-label="${this.esc(__("Delete adjustment"))}">×</button>`
					: "";
				return `<tr class="sp-listview__note"><td colspan="10">
					${button}
					${this.esc(this.note_label(source, comment))}
				</td></tr>`;
			})
			.join("");
	},

	render_person_row(date, row, show_day, day_index, hours_extra = 0) {
		const moment_date = moment(date);
		const odd = day_index % 2 === 1;
		const name = row?.name || "";
		const kind = row?.kind || (row ? "attendance" : "");
		const employee = this.employee || "";
		const check_disabled = !name ? "disabled" : "";
		const actions = name
			? `<button type="button" class="sp-listview__link" data-act="add" data-date="${this.esc(date)}">${this.esc(__("add"))}</button>
				<button type="button" class="sp-listview__link" data-act="edit">${this.esc(__("edit"))}</button>
				<button type="button" class="sp-listview__link" data-act="del">${this.esc(__("del"))}</button>`
			: `<button type="button" class="sp-listview__link" data-act="add" data-date="${this.esc(date)}">${this.esc(__("add"))}</button>`;
		const adjustment = row ? hrms.time?.render_adjustment_html?.(row.adjustment) || "" : "";
		const adjustment_row = adjustment
			? `<tr class="sp-listview__adjust"><td colspan="10">${adjustment}</td></tr>`
			: "";
		const main = `
			<tr class="sp-listview__row${odd ? " is-alt" : ""}${row ? " has-entry" : ""}" data-name="${this.esc(
				name,
			)}" data-kind="${this.esc(kind)}" data-date="${this.esc(date)}" data-employee="${this.esc(
				employee,
			)}" data-in-log="${this.esc(row?.in_log || "")}" data-out-log="${this.esc(row?.out_log || "")}">
				<td class="sp-listview__check-col">
					<input type="checkbox" class="sp-listview__check" ${
						name ? `value="${this.esc(name)}"` : check_disabled
					} />
				</td>
				<td class="sp-listview__day-col">${show_day && moment_date.isValid() ? this.esc(moment_date.format("ddd")) : ""}</td>
				<td>${show_day ? this.esc(this.person_date_label(date)) : ""}</td>
				<td>${this.esc(this.format_clock(row?.in_time))}</td>
				<td>${this.esc(this.format_clock(row?.out_time))}</td>
				<td>${this.esc(row ? this.format_hours(this.hours_value(row) + Number(hours_extra || 0)) : "")}</td>
				<td>${this.esc(row ? this.job_label(row) : "")}</td>
				<td>${this.esc(row?.shift || "")}</td>
				<td class="sp-listview__manager">${this.esc(row ? this.manager_label(row) : "")}</td>
				<td class="sp-listview__actions-cell">${actions}</td>
			</tr>`;
		return `${main}${adjustment_row}`;
	},

	render_person_day_rows(date, day_rows, day_index) {
		if (!day_rows.length) {
			return this.render_person_row(date, null, true, day_index);
		}
		const extra = this.day_hours_extra(day_rows);
		const last = day_rows.length - 1;
		const rows = day_rows
			.map((row, index) =>
				this.render_person_row(date, row, index === 0, day_index, index === last ? extra : 0),
			)
			.join("");
		return `${rows}${this.render_person_note_rows(day_rows)}`;
	},

	paint_rows() {
		if (!this.employee) {
			this.$body.find(".sp-listview__rows").html(
				`<tr><td class="sp-listview__message" colspan="10">${this.esc(
					__("Select an agent from the list to view and edit their hours."),
				)}</td></tr>`,
			);
			return;
		}
		const dates = this.dates_in_range();
		if (!dates.length) {
			this.$body.find(".sp-listview__rows").html(
				`<tr><td class="sp-listview__message" colspan="10">${this.esc(__("Choose a valid date range."))}</td></tr>`,
			);
			return;
		}
		const by_date = this.rows_by_date();
		const parts = [];
		dates.forEach((date, day_index) => {
			parts.push(this.render_person_day_rows(date, by_date[date] || [], day_index));
			if (moment(date).day() === 6) {
				parts.push(this.week_total_row(date));
			}
		});
		this.$body.find(".sp-listview__rows").html(parts.join(""));
	},

	open_import() {
		const me = this;
		const dialog = new frappe.ui.Dialog({
			title: __("Import Excel"),
			fields: [{ fieldtype: "HTML", fieldname: "body" }],
		});
		dialog.$wrapper.addClass("sp-hours-import-dialog");
		dialog.show();
		const $body = $(dialog.fields_dict.body.wrapper);
		$body.html(`
			<div class="sp-hours-import">
				<p>${this.esc(__("Upload a CSV or Excel file. The first row is the header. One row is one clock entry."))}</p>
				<div class="sp-hours-import__actions">
					<button type="button" class="btn btn-default btn-sm" data-action="template">${this.esc(__("Download template"))}</button>
					<button type="button" class="btn btn-primary btn-sm" data-action="choose">${this.esc(__("Upload CSV or Excel"))}</button>
					<span data-file-name>${this.esc(__("No file selected"))}</span>
					<input type="file" accept=".csv,.xlsx,.xlsm,text/csv" hidden />
				</div>
				<p>${this.esc(__("Required columns"))}</p>
				<ul class="sp-hours-import__columns">
					<li>${this.esc(__("Employee — id, full name, or Last, First"))}</li>
					<li>${this.esc(__("Date — YYYY-MM-DD or MM/DD/YYYY"))}</li>
					<li>${this.esc(__("In and Out — 9:00 AM or 09:00"))}</li>
				</ul>
				<p>${this.esc(__("Shift and Note are optional."))}</p>
			</div>
		`);
		const $file = $body.find("input[type='file']");
		$body.find("[data-action='template']").on("click", () => me.download_template());
		$body.find("[data-action='choose']").on("click", () => $file.trigger("click"));
		$file.on("change", function () {
			const file = this.files && this.files[0];
			if (!file) {
				return;
			}
			$body.find("[data-file-name]").text(file.name);
			me.read_import_file(file).then((filedata) => {
				dialog.hide();
				me.submit_import(file.name, filedata);
			});
		});
	},

	download_template() {
		const sample = this.employee ? this.person_label(this.employee) : "Santos, Maria";
		const line = [sample, this.from_date || frappe.datetime.get_today(), "09:00 AM", "05:00 PM", "", ""];
		const csv = ["Employee,Date,In,Out,Shift,Note", line.map(sp_list_csv_cell).join(",")].join("\n");
		const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = "Hours_Import_Template.csv";
		link.click();
		URL.revokeObjectURL(url);
	},

	read_import_file(file) {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(reader.result);
			reader.onerror = () => reject(reader.error);
			reader.readAsDataURL(file);
		});
	},

	submit_import(filename, filedata) {
		const me = this;
		frappe.call({
			method: "hrms.hr.hours_import.import_hours_file",
			args: { filename, filedata },
			freeze: true,
			freeze_message: __("Importing hours..."),
			callback(r) {
				const created = r.message?.created_count || 0;
				const failed = r.message?.failed || [];
				if (!failed.length) {
					frappe.show_alert({
						message: __("Imported {0} entries.", [created]),
						indicator: "green",
					});
				} else {
					const lines = failed
						.slice(0, 12)
						.map((row) => me.esc(__("Row {0}: {1}", [row.row, row.error || ""])))
						.join("<br>");
					const extra = failed.length > 12 ? `<br>${me.esc(__("{0} more rows failed.", [failed.length - 12]))}` : "";
					frappe.msgprint({
						title: __("Import finished"),
						indicator: created ? "orange" : "red",
						message: `${me.esc(__("Imported {0}. {1} rows were skipped.", [created, failed.length]))}<br><br>${lines}${extra}`,
					});
				}
				me.refresh();
			},
		});
	},
};

function sp_list_csv_cell(value) {
	const text = String(value ?? "");
	if (/[",\n]/.test(text)) {
		return `"${text.replace(/"/g, '""')}"`;
	}
	return text;
}
