frappe.provide("hrms");

const PAYSTUB_PERIOD_KEY = "staff_pro_paystub_periods";

frappe.pages["paystubs"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({
		parent: wrapper,
		title: __("Paystubs"),
		single_column: true,
	});
	frappe.breadcrumbs.add("HR");
	hrms.paystubs.make(page);
};

frappe.pages["paystubs"].on_page_show = function () {
	hrms.paystubs.refresh();
};

hrms.paystubs = {
	page: null,
	$body: null,
	rows: [],
	show_ss: true,
	mode: "all",
	query: "",

	make(page) {
		this.page = page;
		const $existing = page.main.find(".sp-paystubs");
		if ($existing.length) {
			this.$body = $existing;
			this.refresh();
			return;
		}
		this.$body = $('<div class="sp-paystubs" data-layout="hours"></div>').appendTo(page.main);
		this.render_shell();
		this.bind();
		this.refresh();
	},

	escape(value) {
		return frappe.utils.escape_html(value == null ? "" : String(value));
	},

	render_shell() {
		const search_icon =
			'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>';
		this.$body.html(`
			<div class="sp-paystubs__toolbar">
				<h2 class="sp-paystubs__title">${this.escape(__("Paystubs"))}</h2>
				<div class="sp-paystubs__tools">
					<div class="sp-paystubs__modes" role="tablist" aria-label="${this.escape(__("Paystub period"))}">
						<button type="button" class="sp-paystubs__mode is-selected" data-mode="all">${this.escape(__("All"))}</button>
						<button type="button" class="sp-paystubs__mode" data-mode="current">${this.escape(__("Current"))}</button>
						<button type="button" class="sp-paystubs__mode" data-mode="past">${this.escape(__("Past"))}</button>
					</div>
					<label class="sp-paystubs__search">
						${search_icon}
						<input type="search" class="sp-paystubs__search-input" placeholder="${this.escape(__("Search by name or department"))}" autocomplete="off" />
					</label>
				</div>
			</div>
			<section class="sp-paystubs__card" aria-label="${this.escape(__("Paystubs"))}">
				<h3 class="sp-paystubs__card-title">${this.escape(__("Paystubs"))}</h3>
				<div class="sp-paystubs__table-wrap">
					<div class="sp-paystubs__head">
						<span>${this.escape(__("Full name"))}</span>
						<span>${this.escape(__("Department"))}</span>
						<span>${this.escape(__("Pay date"))}</span>
						<span>${this.escape(__("Status"))}</span>
						<span>${this.escape(__("Regular Hours"))}</span>
						<span>${this.escape(__("OT / Holiday Hours"))}</span>
						<span>${this.escape(__("Base salary"))}</span>
						<span>${this.escape(__("Bonuses"))}</span>
						<span class="sp-paystubs__ss-col">${this.escape(__("Employee SS"))}</span>
						<span class="sp-paystubs__ss-col">${this.escape(__("Employer SS"))}</span>
						<span>${this.escape(__("Total salary"))}</span>
						<span></span>
					</div>
					<div class="sp-paystubs__list"></div>
				</div>
			</section>
		`);
	},

	bind() {
		this.$body.on("click", ".sp-paystubs__mode", (event) => {
			const mode = $(event.currentTarget).attr("data-mode") || "all";
			this.mode = mode;
			this.$body.find(".sp-paystubs__mode").removeClass("is-selected");
			$(event.currentTarget).addClass("is-selected");
			this.render_list();
		});
		this.$body.on("input", ".sp-paystubs__search-input", (event) => {
			this.query = String(event.target.value || "").trim().toLowerCase();
			this.render_list();
		});
		this.$body.on("click", ".sp-paystubs__period-toggle", (event) => {
			const $toggle = $(event.currentTarget);
			const $period = $toggle.closest(".sp-paystubs__period");
			const key = $period.attr("data-period");
			const next = $period.attr("data-expanded") !== "1";
			$period.attr("data-expanded", next ? "1" : "0");
			$toggle.attr("aria-expanded", next ? "true" : "false");
			this.store_period(key, next);
		});
		this.$body.on("click", ".sp-paystubs__download", (event) => {
			event.preventDefault();
			event.stopPropagation();
			const slip = $(event.currentTarget).attr("data-slip");
			if (slip) this.download(slip);
		});
	},

	refresh() {
		if (!this.$body) return;
		const $list = this.$body.find(".sp-paystubs__list");
		$list.addClass("is-loading");
		frappe.call({
			method: "hrms.payroll.paystub.get_paystub_list",
			callback: (response) => {
				const payload = response.message || {};
				this.rows = payload.rows || [];
				this.show_ss = payload.show_ss !== false;
				this.$body.toggleClass("sp-paystubs--hide-ss", !this.show_ss);
				this.$body.find(".sp-paystubs__ss-col").toggle(this.show_ss);
				this.render_list();
			},
			error: () => {
				$list.removeClass("is-loading").html(
					`<div class="sp-paystubs__empty"><p>${this.escape(__("Paystubs could not be loaded."))}</p></div>`,
				);
			},
		});
	},

	visible_rows() {
		return this.rows.filter((row) => {
			const status = row.status === "ready" ? "unpaid" : row.status || "pending";
			if (this.mode === "past" && status !== "paid") return false;
			if (this.mode === "current" && status === "paid") return false;
			if (!this.query) return true;
			const haystack = [row.employee_name, row.department_label, row.department, row.designation]
				.filter(Boolean)
				.join(" ")
				.toLowerCase();
			return haystack.includes(this.query);
		});
	},

	hours(amount) {
		const value = Number(amount);
		if (!Number.isFinite(value)) return "0.00";
		return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	},

	money(amount, currency) {
		if (amount == null || amount === "") return "—";
		if (typeof format_currency === "function") {
			return format_currency(amount, currency || "");
		}
		const value = Number(amount);
		if (Number.isFinite(value)) {
			return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
		}
		return "—";
	},

	avatar(row) {
		const name = row.employee_name || row.employee || "";
		if (row.image) {
			return `<img src="${this.escape(row.image)}" alt="" />`;
		}
		const initials = String(name)
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((part) => part.charAt(0).toUpperCase())
			.join("");
		return this.escape(initials || "?");
	},

	period_store() {
		try {
			return JSON.parse(sessionStorage.getItem(PAYSTUB_PERIOD_KEY) || "{}") || {};
		} catch (error) {
			return {};
		}
	},

	store_period(key, expanded) {
		const stored = this.period_store();
		stored[key] = Boolean(expanded);
		try {
			sessionStorage.setItem(PAYSTUB_PERIOD_KEY, JSON.stringify(stored));
		} catch (error) {
			/* ignore */
		}
	},

	period_label(start, end) {
		const start_label = start ? frappe.datetime.str_to_user(start) : "";
		const end_label = end ? frappe.datetime.str_to_user(end) : "";
		if (start_label && end_label && start_label !== end_label) {
			return __("Pay Period: {0} – {1}", [start_label, end_label]);
		}
		return __("Pay Period: {0}", [start_label || end_label || __("Unknown Pay Period")]);
	},

	render_list() {
		const rows = this.visible_rows();
		const $list = this.$body.find(".sp-paystubs__list");
		$list.removeClass("is-loading");
		if (!rows.length) {
			$list.html(`<div class="sp-paystubs__empty"><p>${this.escape(__("No paystubs in this view."))}</p></div>`);
			return;
		}

		const groups = new Map();
		rows.forEach((row) => {
			const start = row.start_date || "";
			const end = row.end_date || row.pay_date || "";
			const key = `${start}|${end}`;
			if (!groups.has(key)) {
				groups.set(key, { key, start, end, rows: [] });
			}
			groups.get(key).rows.push(row);
		});
		const ordered = Array.from(groups.values()).sort((a, b) => {
			if (a.end === b.end) return String(b.start || "").localeCompare(String(a.start || ""));
			return String(b.end || "").localeCompare(String(a.end || ""));
		});
		const stored = this.period_store();
		$list.html(
			ordered
				.map((group, index) => {
					const expanded = Object.prototype.hasOwnProperty.call(stored, group.key)
						? stored[group.key]
						: index === 0;
					const count =
						group.rows.length === 1
							? __("1 paystub")
							: __("{0} paystubs", [group.rows.length]);
					return `
						<div class="sp-paystubs__period" data-period="${this.escape(group.key)}" data-expanded="${expanded ? "1" : "0"}">
							<button type="button" class="sp-paystubs__period-toggle" aria-expanded="${expanded ? "true" : "false"}">
								<span class="sp-paystubs__chevron" aria-hidden="true"></span>
								<span>${this.escape(this.period_label(group.start, group.end))}</span>
								<span class="sp-paystubs__count">${this.escape(count)}</span>
							</button>
							<div class="sp-paystubs__period-rows">
								${group.rows.map((row) => this.row_html(row)).join("")}
							</div>
						</div>
					`;
				})
				.join(""),
		);
	},

	row_html(row) {
		const status = row.status === "ready" ? "unpaid" : row.status || "pending";
		const ss = this.show_ss
			? `<span class="sp-paystubs__money sp-paystubs__ss-col">${this.escape(this.money(row.employee_ss, row.currency))}</span>
				<span class="sp-paystubs__money sp-paystubs__ss-col">${this.escape(this.money(row.employer_ss, row.currency))}</span>`
			: "";
		return `
			<div class="sp-paystubs__row">
				<span class="sp-paystubs__agent">
					<span class="sp-paystubs__avatar">${this.avatar(row)}</span>
					<span class="sp-paystubs__name">${this.escape(row.employee_name || row.employee || "")}</span>
				</span>
				<span class="sp-paystubs__dept">${this.escape(row.department_label || "—")}</span>
				<span class="sp-paystubs__date">${this.escape(row.pay_date_label || "")}</span>
				<span class="sp-paystubs__status is-${this.escape(status)}">${this.escape(row.status_label || "")}</span>
				<span class="sp-paystubs__hours">${this.escape(this.hours(row.regular_hours))}</span>
				<span class="sp-paystubs__hours">${this.escape(this.hours(row.holiday_hours))}</span>
				<span class="sp-paystubs__money">${this.escape(this.money(row.base_salary, row.currency))}</span>
				<span class="sp-paystubs__money">${this.escape(this.money(row.bonus, row.currency))}</span>
				${ss}
				<span class="sp-paystubs__money">${this.escape(this.money(row.net_pay, row.currency))}</span>
				<span>
					<button type="button" class="sp-paystubs__download" data-slip="${this.escape(row.salary_slip || "")}" aria-label="${this.escape(__("Download paystub"))}">
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3v12"></path><path d="M7 11l5 5 5-5"></path><path d="M5 21h14"></path></svg>
					</button>
				</span>
			</div>
		`;
	},

	download(name) {
		const fallback = `${name}.pdf`;
		frappe.dom.freeze(__("Downloading paystub..."));
		fetch("/api/method/hrms.payroll.paystub.download_paystub", {
			method: "POST",
			credentials: "same-origin",
			headers: {
				"X-Frappe-CSRF-Token": frappe.csrf_token,
				"Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
			},
			body: new URLSearchParams({ name }),
		})
			.then(async (response) => {
				const content_type = response.headers.get("Content-Type") || "";
				const blob = await response.blob();
				const type = `${content_type} ${blob.type}`.toLowerCase();
				if (!response.ok || type.includes("text/html") || type.includes("application/json")) {
					throw new Error(await this.download_error(blob));
				}
				const disposition = response.headers.get("Content-Disposition") || "";
				const match = disposition.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i);
				const filename = match ? decodeURIComponent(match[1] || match[2]) : fallback;
				const url = URL.createObjectURL(blob);
				const link = document.createElement("a");
				link.href = url;
				link.download = filename;
				document.body.appendChild(link);
				link.click();
				link.remove();
				setTimeout(() => URL.revokeObjectURL(url), 1500);
			})
			.catch((error) => {
				frappe.msgprint({
					title: __("Download failed"),
					indicator: "red",
					message: error.message || __("Could not download the paystub."),
				});
			})
			.finally(() => frappe.dom.unfreeze());
	},

	async download_error(blob) {
		const fallback = __("Could not download the paystub.");
		try {
			const text = await blob.text();
			const json = JSON.parse(text);
			if (json._server_messages) {
				const messages = JSON.parse(json._server_messages).map((row) => {
					try {
						return JSON.parse(row).message || row;
					} catch (error) {
						return row;
					}
				});
				return messages.filter(Boolean).join("<br>") || fallback;
			}
			return json.exception || json.message || fallback;
		} catch (error) {
			return fallback;
		}
	},
};
