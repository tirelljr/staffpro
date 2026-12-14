frappe.provide("hrms");

frappe.pages["punch-audit"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({
		parent: wrapper,
		title: __("Punch Audit"),
		single_column: true,
	});
	frappe.breadcrumbs.add("HR");
	hrms.punch_audit.make(page);
};

frappe.pages["punch-audit"].on_page_show = function () {
	if (hrms.punch_audit.$body) {
		hrms.punch_audit.refresh();
	}
};

hrms.punch_audit = {
	page: null,
	$body: null,
	from_date: "",
	to_date: "",
	department: "",
	employee: "",
	tab: "locations",
	rows: [],
	departments: [],
	employees: [],
	presets: null,
	sort_key: "time",
	sort_dir: "asc",
	map: null,
	markers: null,
	loading: false,

	make(page) {
		this.page = page;
		const $existing = page.main.find(".sp-punch-audit");
		if ($existing.length && $existing.find(".sp-punch-audit__table").length) {
			this.$body = $existing;
			this.refresh();
			return;
		}
		$existing.remove();
		this.$body = $('<div class="sp-punch-audit"></div>').appendTo(page.main);
		const today = frappe.datetime.get_today();
		this.from_date = today;
		this.to_date = today;
		this.render_shell();
		this.bind();
		this.boot();
	},

	esc(value) {
		return frappe.utils.escape_html(value == null ? "" : String(value));
	},

	render_shell() {
		this.$body.html(`
			<div class="sp-punch-audit__tabs" role="tablist">
				<button type="button" class="sp-punch-audit__tab is-active" data-tab="locations" role="tab" aria-selected="true">${this.esc(__("Locations"))}</button>
				<button type="button" class="sp-punch-audit__tab" data-tab="gps" role="tab" aria-selected="false">${this.esc(__("GPS"))}</button>
			</div>
			<div class="sp-punch-audit__card">
				<div class="sp-punch-audit__toolbar">
					<label class="sp-punch-audit__date">
						<span class="sr-only">${this.esc(__("From"))}</span>
						<input type="date" class="sp-punch-audit__from" value="${this.esc(this.from_date)}" />
					</label>
					<label class="sp-punch-audit__date">
						<span class="sr-only">${this.esc(__("To"))}</span>
						<input type="date" class="sp-punch-audit__to" value="${this.esc(this.to_date)}" />
					</label>
					<div class="sp-punch-audit__quick">
						<button type="button" class="sp-punch-audit__quick-btn" aria-haspopup="listbox">${this.esc(__("Quick Dates"))}</button>
						<div class="sp-punch-audit__quick-menu" hidden>
							<button type="button" data-range="today" class="is-selected">${this.esc(__("Today"))}</button>
							<button type="button" data-range="this_week">${this.esc(__("This Week"))}</button>
							<button type="button" data-range="last_week">${this.esc(__("Last Week"))}</button>
							<button type="button" data-range="this_month">${this.esc(__("This Month"))}</button>
							<hr />
							<button type="button" data-range="previous_pay_period">${this.esc(__("Previous Pay Period"))}</button>
							<button type="button" data-range="current_pay_period">${this.esc(__("Current Pay Period"))}</button>
						</div>
					</div>
					<select class="sp-punch-audit__select sp-punch-audit__department" aria-label="${this.esc(__("Department"))}">
						<option value="">${this.esc(__("All Departments"))}</option>
					</select>
					<select class="sp-punch-audit__select sp-punch-audit__employee" aria-label="${this.esc(__("Employee"))}">
						<option value="">${this.esc(__("All Employees"))}</option>
					</select>
					<button type="button" class="sp-punch-audit__address">${this.esc(__("Get Address"))}</button>
				</div>
				<div class="sp-punch-audit__panel" data-panel="locations">
					<div class="sp-punch-audit__table-wrap">
						<table class="sp-punch-audit__table">
							<thead>
								<tr>
									<th>${this.esc(__("#"))}</th>
									<th><button type="button" class="sp-punch-audit__sort" data-sort="employee_name">${this.esc(__("Name"))}</button></th>
									<th><button type="button" class="sp-punch-audit__sort" data-sort="log_type">${this.esc(__("IO"))}</button></th>
									<th><button type="button" class="sp-punch-audit__sort is-sort-asc" data-sort="time">${this.esc(__("Date Time"))}</button></th>
									<th><button type="button" class="sp-punch-audit__sort" data-sort="client_ip">${this.esc(__("IP"))}</button></th>
									<th><button type="button" class="sp-punch-audit__sort" data-sort="device_id">${this.esc(__("Device ID"))}</button></th>
									<th><button type="button" class="sp-punch-audit__sort" data-sort="clock_method">${this.esc(__("Clock Method"))}</button></th>
									<th><button type="button" class="sp-punch-audit__sort" data-sort="gps_address">${this.esc(__("GPS Address"))}</button></th>
								</tr>
							</thead>
							<tbody></tbody>
						</table>
					</div>
					<p class="sp-punch-audit__note" hidden></p>
				</div>
				<div class="sp-punch-audit__panel" data-panel="gps" hidden>
					<div class="sp-punch-audit__map" role="region" aria-label="${this.esc(__("GPS"))}"></div>
					<p class="sp-punch-audit__map-empty" hidden>${this.esc(__("No GPS punches in this range"))}</p>
				</div>
			</div>
		`);
	},

	bind() {
		const me = this;
		this.$body.on("click", ".sp-punch-audit__tab", function () {
			me.tab = $(this).attr("data-tab") || "locations";
			me.$body.find(".sp-punch-audit__tab").removeClass("is-active").attr("aria-selected", "false");
			$(this).addClass("is-active").attr("aria-selected", "true");
			me.$body.find(".sp-punch-audit__panel").prop("hidden", true);
			me.$body.find(`.sp-punch-audit__panel[data-panel="${me.tab}"]`).prop("hidden", false);
			me.$body.find(".sp-punch-audit__address").toggle(me.tab === "locations");
			if (me.tab === "gps") {
				me.render_map();
			}
		});
		this.$body.on("click", ".sp-punch-audit__quick-btn", (event) => {
			event.stopPropagation();
			const $menu = me.$body.find(".sp-punch-audit__quick-menu");
			$menu.prop("hidden", !$menu.prop("hidden"));
		});
		this.$body.on("click", ".sp-punch-audit__quick-menu [data-range]", (event) => {
			event.stopPropagation();
			me.set_range($(event.currentTarget).attr("data-range"));
		});
		$(document)
			.off("click.sp-punch-audit-quick")
			.on("click.sp-punch-audit-quick", () => me.close_quick());
		this.$body.on("change", ".sp-punch-audit__from, .sp-punch-audit__to", () => {
			me.from_date = me.$body.find(".sp-punch-audit__from").val() || me.from_date;
			me.to_date = me.$body.find(".sp-punch-audit__to").val() || me.to_date;
			me.$body.find(".sp-punch-audit__quick-menu [data-range]").removeClass("is-selected");
			me.refresh();
		});
		this.$body.on("change", ".sp-punch-audit__department", function () {
			me.department = $(this).val() || "";
			if (me.employee && !me.employee_in_department(me.employee)) {
				me.employee = "";
			}
			me.paint_employees();
			me.refresh();
		});
		this.$body.on("change", ".sp-punch-audit__employee", function () {
			me.employee = $(this).val() || "";
			me.refresh();
		});
		this.$body.on("click", ".sp-punch-audit__sort", function () {
			const key = $(this).attr("data-sort");
			if (me.sort_key === key) {
				me.sort_dir = me.sort_dir === "asc" ? "desc" : "asc";
			} else {
				me.sort_key = key;
				me.sort_dir = "asc";
			}
			me.paint_sort();
			me.paint_rows();
		});
		this.$body.on("click", ".sp-punch-audit__row", function () {
			const name = $(this).attr("data-name");
			if (name) {
				frappe.set_route("Form", "Employee Checkin", name);
			}
		});
		this.$body.on("click", ".sp-punch-audit__address", () => me.get_addresses());
	},

	boot() {
		const me = this;
		frappe.call({
			method: "hrms.hr.doctype.attendance.attendance.get_hours_date_presets",
			callback(r) {
				me.presets = r.message || {};
				const range = me.presets.today;
				if (range && (range[0] !== me.from_date || range[1] !== me.to_date)) {
					me.apply_range("today");
					me.refresh();
				}
			},
		});
		frappe.call({
			method: "hrms.hr.page.punch_audit.punch_audit.get_punch_audit_filters",
			callback(r) {
				me.departments = r.message?.departments || [];
				me.employees = r.message?.employees || [];
				me.paint_departments();
				me.paint_employees();
			},
		});
		this.refresh();
	},

	close_quick() {
		this.$body.find(".sp-punch-audit__quick-menu").prop("hidden", true);
	},

	apply_range(key) {
		const presets = Object.assign(this.local_presets(), this.presets || {});
		const range = presets[key];
		if (!range) {
			return;
		}
		this.from_date = range[0];
		this.to_date = range[1];
		this.$body.find(".sp-punch-audit__from").val(this.from_date);
		this.$body.find(".sp-punch-audit__to").val(this.to_date);
		this.$body.find(".sp-punch-audit__quick-menu [data-range]").removeClass("is-selected");
		this.$body.find(`.sp-punch-audit__quick-menu [data-range="${key}"]`).addClass("is-selected");
		this.close_quick();
	},

	set_range(key) {
		this.apply_range(key);
		this.refresh();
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
			this_month: [fmt(today.clone().startOf("month")), fmt(today.clone().endOf("month"))],
			current_pay_period: [fmt(today.clone().startOf("week")), fmt(today.clone().endOf("week"))],
			previous_pay_period: [
				fmt(today.clone().subtract(1, "week").startOf("week")),
				fmt(today.clone().subtract(1, "week").endOf("week")),
			],
		};
	},

	employee_in_department(employee) {
		if (!this.department) {
			return true;
		}
		const row = (this.employees || []).find((item) => item.name === employee);
		return !row || row.department === this.department;
	},

	paint_departments() {
		const $select = this.$body.find(".sp-punch-audit__department");
		const options = [`<option value="">${this.esc(__("All Departments"))}</option>`];
		(this.departments || []).forEach((name) => {
			options.push(`<option value="${this.esc(name)}">${this.esc(name)}</option>`);
		});
		$select.html(options.join(""));
		$select.val(this.department || "");
	},

	paint_employees() {
		const $select = this.$body.find(".sp-punch-audit__employee");
		const options = [`<option value="">${this.esc(__("All Employees"))}</option>`];
		(this.employees || []).forEach((row) => {
			if (this.department && row.department !== this.department) {
				return;
			}
			const label = row.employee_name || row.name;
			options.push(`<option value="${this.esc(row.name)}">${this.esc(label)}</option>`);
		});
		$select.html(options.join(""));
		$select.val(this.employee || "");
	},

	refresh() {
		const me = this;
		if (!this.$body) {
			return;
		}
		this.loading = true;
		this.paint_rows();
		frappe.call({
			method: "hrms.hr.page.punch_audit.punch_audit.get_punch_audit",
			args: {
				from_date: this.from_date,
				to_date: this.to_date,
				department: this.department || "",
				employee: this.employee || "",
			},
			callback(r) {
				me.loading = false;
				me.rows = r.message?.rows || [];
				me.truncated = !!r.message?.truncated;
				me.paint_rows();
				if (me.tab === "gps") {
					me.render_map();
				}
			},
			error() {
				me.loading = false;
				me.rows = [];
				me.paint_rows();
			},
		});
	},

	sorted_rows() {
		const key = this.sort_key || "time";
		const dir = this.sort_dir === "desc" ? -1 : 1;
		return (this.rows || []).slice().sort((a, b) => {
			const left = String(a[key] == null ? "" : a[key]).toLowerCase();
			const right = String(b[key] == null ? "" : b[key]).toLowerCase();
			if (left === right) {
				return 0;
			}
			return left < right ? -1 * dir : 1 * dir;
		});
	},

	paint_sort() {
		this.$body.find(".sp-punch-audit__sort").removeClass("is-sort-asc is-sort-desc");
		this.$body
			.find(`.sp-punch-audit__sort[data-sort="${this.sort_key}"]`)
			.addClass(this.sort_dir === "desc" ? "is-sort-desc" : "is-sort-asc");
	},

	paint_rows() {
		const $body = this.$body.find(".sp-punch-audit__table tbody");
		if (this.loading && !(this.rows || []).length) {
			$body.html(`<tr><td class="sp-punch-audit__empty" colspan="8">${this.esc(__("Loading..."))}</td></tr>`);
			return;
		}
		const rows = this.sorted_rows();
		if (!rows.length) {
			$body.html(`<tr><td class="sp-punch-audit__empty" colspan="8">${this.esc(__("No data available"))}</td></tr>`);
		} else {
			$body.html(
				rows
					.map((row, index) => {
						return `<tr class="sp-punch-audit__row" data-name="${this.esc(row.name)}">
							<td>${index + 1}</td>
							<td>${this.esc(row.employee_name || row.employee || "")}</td>
							<td>${this.esc(row.log_type || "")}</td>
							<td>${this.esc(row.time_label || row.time || "")}</td>
							<td>${this.esc(row.client_ip || "")}</td>
							<td>${this.esc(row.device_id || "")}</td>
							<td>${this.esc(row.clock_method || "")}</td>
							<td class="sp-punch-audit__address-cell">${this.esc(row.gps_address || "")}</td>
						</tr>`;
					})
					.join(""),
			);
		}
		const $note = this.$body.find(".sp-punch-audit__note");
		if (this.truncated) {
			$note.text(__("Showing the first 1000 punches. Narrow the dates to see the rest.")).prop("hidden", false);
		} else {
			$note.prop("hidden", true).text("");
		}
	},

	get_addresses() {
		const me = this;
		const names = (this.rows || [])
			.filter((row) => (row.latitude || row.longitude) && !(row.gps_address || "").trim())
			.map((row) => row.name);
		if (!names.length) {
			frappe.show_alert({
				message: __("Every punch in this list already has an address, or has no GPS."),
				indicator: "blue",
			});
			return;
		}
		const $button = this.$body.find(".sp-punch-audit__address");
		$button.prop("disabled", true);
		frappe.call({
			method: "hrms.hr.page.punch_audit.punch_audit.resolve_gps_addresses",
			args: { names },
			callback(r) {
				$button.prop("disabled", false);
				const payload = r.message || {};
				(payload.rows || []).forEach((saved) => {
					const row = (me.rows || []).find((item) => item.name === saved.name);
					if (row) {
						row.gps_address = saved.gps_address;
					}
				});
				me.paint_rows();
				const resolved = payload.resolved || 0;
				const remaining = payload.remaining || 0;
				let message = __("Saved {0} addresses.", [resolved]);
				if (!resolved && payload.failed) {
					message = __("Could not look up those addresses.");
				} else if (remaining) {
					message = __("Saved {0} addresses. {1} still need a lookup — click Get Address again.", [
						resolved,
						remaining,
					]);
				}
				frappe.show_alert({ message, indicator: resolved ? "green" : "orange" });
			},
			error() {
				$button.prop("disabled", false);
			},
		});
	},

	render_map() {
		const me = this;
		const points = (this.rows || []).filter((row) => row.latitude || row.longitude);
		const $empty = this.$body.find(".sp-punch-audit__map-empty");
		const $map = this.$body.find(".sp-punch-audit__map");
		if (!points.length) {
			$empty.prop("hidden", false);
			$map.addClass("is-hidden");
			return;
		}
		$empty.prop("hidden", true);
		$map.removeClass("is-hidden");
		frappe.require(["leaflet.bundle.js", "leaflet.bundle.css"]).then(() => {
			if (!window.L || me.tab !== "gps") {
				return;
			}
			if (!me.map) {
				me.map = L.map($map.get(0), { scrollWheelZoom: true });
				L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
					attribution: "&copy; OpenStreetMap",
					maxZoom: 19,
				}).addTo(me.map);
				me.markers = L.layerGroup().addTo(me.map);
			}
			me.markers.clearLayers();
			const bounds = [];
			points.forEach((row) => {
				const lat = Number(row.latitude);
				const lng = Number(row.longitude);
				if (!lat && !lng) {
					return;
				}
				bounds.push([lat, lng]);
				const color = row.log_type === "OUT" ? "#16678C" : "#11A5DD";
				const marker = L.circleMarker([lat, lng], {
					radius: 7,
					color,
					fillColor: color,
					fillOpacity: 0.9,
					weight: 2,
				});
				marker.bindPopup(
					`<strong>${me.esc(row.employee_name || "")}</strong><br>${me.esc(row.log_type || "")} ${me.esc(row.time_label || "")}`,
				);
				marker.addTo(me.markers);
			});
			if (bounds.length === 1) {
				me.map.setView(bounds[0], 15);
			} else if (bounds.length) {
				me.map.fitBounds(bounds, { padding: [28, 28] });
			}
			setTimeout(() => me.map && me.map.invalidateSize(), 60);
		});
	},
};
