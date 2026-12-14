frappe.provide("hrms.time");

hrms.time.CLOCK_FORMAT = "h:mm A";
hrms.time.FRAPPE_TIME_FORMAT = "hh:mm A";
hrms.time.TIMEZONE = "America/Belize";

hrms.time.apply_belize_timezone = function () {
	const tz = hrms.time.TIMEZONE;
	if (frappe.sys_defaults) {
		frappe.sys_defaults.time_zone = tz;
	}
	if (frappe.boot) {
		if (frappe.boot.sysdefaults) {
			frappe.boot.sysdefaults.time_zone = tz;
		}
		frappe.boot.time_zone = frappe.boot.time_zone || {};
		frappe.boot.time_zone.system = tz;
		frappe.boot.time_zone.user = tz;
		frappe.boot.staff_pro_timezone = tz;
	}
	if (frappe.boot?.user?.time_zone) {
		frappe.boot.user.time_zone = tz;
	}
	if (typeof moment !== "undefined" && moment.tz) {
		moment.tz.setDefault(tz);
	}
	if (frappe.datetime && typeof moment !== "undefined" && moment.tz) {
		frappe.datetime.now_datetime = function (as_obj) {
			const now = moment.tz(tz);
			return as_obj ? now : now.format(frappe.defaultDatetimeFormat || "YYYY-MM-DD HH:mm:ss");
		};
		frappe.datetime.now_date = function (as_obj) {
			const now = moment.tz(tz);
			return as_obj ? now : now.format("YYYY-MM-DD");
		};
		frappe.datetime.get_today = function () {
			return moment.tz(tz).format("YYYY-MM-DD");
		};
		frappe.datetime.nowdate = frappe.datetime.get_today;
	}
};

hrms.time.apply_twelve_hour_clock = function () {
	const fmt = hrms.time.FRAPPE_TIME_FORMAT;
	if (frappe.sys_defaults) {
		frappe.sys_defaults.time_format = fmt;
	}
	if (frappe.boot?.sysdefaults) {
		frappe.boot.sysdefaults.time_format = fmt;
	}
	if (frappe.datetime) {
		frappe.datetime.get_user_time_fmt = function () {
			return fmt;
		};
	}
};
hrms.time.apply_belize_timezone();
hrms.time.apply_twelve_hour_clock();
$(document).on("app_ready", function () {
	hrms.time.apply_belize_timezone();
	hrms.time.apply_twelve_hour_clock();
});

function escape_html(text) {
	if (text == null) {
		return "";
	}
	return String(text)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

hrms.time.comment_field = function () {
	return {
		fieldname: "comment",
		label: __("Comment"),
		fieldtype: "Small Text",
	};
};

hrms.time.parse_clock = function (value) {
	if (!value) {
		return null;
	}
	const text = String(value).trim();
	const as_time = moment(text, ["h:mm A", "hh:mm A", "h:mm a", "hh:mm a", "HH:mm:ss", "HH:mm"], true);
	if (as_time.isValid()) {
		return as_time;
	}
	const parsed = moment(value);
	return parsed.isValid() ? parsed : null;
};

hrms.time.hours_between = function (in_time, out_time) {
	const start = hrms.time.parse_clock(in_time);
	const end = hrms.time.parse_clock(out_time);
	if (!start || !end) {
		return 0;
	}
	let minutes = end.diff(start, "minutes");
	if (minutes < 0) {
		minutes += 24 * 60;
	}
	return minutes > 0 ? Math.round(minutes) / 60 : 0;
};

hrms.time.hours_for_row = function (row) {
	if (!row) {
		return 0;
	}
	if (row.kind === "lunch") {
		if (row.in_time && row.out_time) {
			return hrms.time.hours_between(row.in_time, row.out_time);
		}
		return flt(row.working_hours);
	}
	const stored = flt(row.working_hours);
	if (stored) {
		return stored;
	}
	return hrms.time.hours_between(row.in_time, row.out_time);
};

hrms.time.adjustment_delta = function (comment) {
	const content = String(comment?.content || "");
	if (!content.includes("Adjustment")) {
		return null;
	}
	const match = content.match(/([+-]\d+(?:\.\d+)?)/);
	if (!match) {
		return null;
	}
	const value = Number(match[1]);
	return Number.isFinite(value) ? value : null;
};

hrms.time.confirm_reverse_adjustment = function (opts) {
	const next = hrms.time.format_hours(opts?.next_hours);
	const dialog = new frappe.ui.Dialog({
		title: __("Delete Adjustment"),
		primary_action_label: __("Confirm"),
		primary_action() {
			dialog.get_primary_btn().prop("disabled", true);
			frappe.call({
				method: "hrms.hr.doctype.attendance.attendance.delete_hours_adjustment",
				args: {
					name: opts.attendance,
					comment: opts.comment,
				},
				callback() {
					dialog.hide();
					if (typeof opts.on_done === "function") {
						opts.on_done();
					}
				},
				error() {
					dialog.get_primary_btn().prop("disabled", false);
				},
			});
		},
		secondary_action_label: __("Cancel"),
		secondary_action() {
			dialog.hide();
		},
	});
	dialog.$body.html(
		`<p>${frappe.utils.escape_html(__("This will change time to {0}.", [next]))}</p>`,
	);
	dialog.show();
};

hrms.time.format_hours = function (value) {
	if (value === null || value === undefined || value === "") {
		return "";
	}
	const total_minutes = Math.round(flt(value) * 60);
	const sign = total_minutes < 0 ? "-" : "";
	const abs = Math.abs(total_minutes);
	const hours = Math.floor(abs / 60);
	const minutes = abs % 60;
	return `${sign}${hours}h ${minutes}m`;
};

hrms.time.format_clock = function (value) {
	if (!value) {
		return "";
	}
	const parsed = hrms.time.parse_clock(value);
	return parsed ? parsed.format(hrms.time.CLOCK_FORMAT) : "";
};

hrms.time.format_gps = function (_value, _df, doc) {
	const lat = flt(doc.latitude);
	const lng = flt(doc.longitude);
	if (!lat && !lng) {
		return "";
	}
	return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
};

hrms.time.replace_filter = function (listview, fieldname, condition, value) {
	const others = (listview.filter_area?.get() || []).filter((filter) => filter[1] !== fieldname);
	const next = others.slice();
	if (condition && value !== undefined && value !== null && value !== "") {
		next.push([listview.doctype, fieldname, condition, value]);
	}
	listview.filter_area.clear();
	if (next.length) {
		listview.filter_area.add(next);
	} else {
		listview.refresh();
	}
};

hrms.time.get_filter_value = function (listview, fieldname) {
	const match = (listview?.filter_area?.get() || []).find((filter) => filter[1] === fieldname);
	return match ? match[3] : null;
};

hrms.time.setup_range_filters = function (listview, options) {
	const date_field = options.date_field;
	const datetime = Boolean(options.datetime);
	const today = frappe.datetime.get_today();
	const existing = hrms.time.get_filter_value(listview, date_field);
	let from_date = today;
	let to_date = today;

	if (Array.isArray(existing) && existing.length === 2) {
		from_date = String(existing[0]).slice(0, 10);
		to_date = String(existing[1]).slice(0, 10);
	} else if (typeof existing === "string" && existing) {
		from_date = to_date = existing.slice(0, 10);
	} else if (!(listview.filter_area?.get() || []).length) {
		hrms.time.replace_filter(
			listview,
			date_field,
			"Between",
			datetime ? [`${today} 00:00:00`, `${today} 23:59:59`] : [today, today],
		);
	}

	const apply = () => {
		let start = from_field.get_value();
		let end = to_field.get_value();
		if (!start || !end) {
			return;
		}
		if (start > end) {
			const swap = start;
			start = end;
			end = swap;
			from_field.set_value(start);
			to_field.set_value(end);
		}
		hrms.time.replace_filter(
			listview,
			date_field,
			"Between",
			datetime ? [`${start} 00:00:00`, `${end} 23:59:59`] : [start, end],
		);
	};

	const from_field = listview.page.add_field({
		fieldtype: "Date",
		fieldname: "sp_from_date",
		label: __("From"),
		default: from_date,
		change: apply,
		onchange: apply,
	});
	const to_field = listview.page.add_field({
		fieldtype: "Date",
		fieldname: "sp_to_date",
		label: __("To"),
		default: to_date,
		change: apply,
		onchange: apply,
	});

	listview.page.add_field({
		fieldtype: "Link",
		fieldname: "sp_employee",
		label: __("Employee"),
		options: "Employee",
		change() {
			hrms.time.replace_filter(listview, "employee", this.get_value() ? "=" : null, this.get_value());
		},
	});

	listview.page.add_field({
		fieldtype: "Link",
		fieldname: "sp_department",
		label: __("Department"),
		options: "Department",
		async change() {
			const department = this.get_value();
			if (options.department_field) {
				hrms.time.replace_filter(listview, options.department_field, department ? "=" : null, department);
				return;
			}
			if (!department) {
				hrms.time.replace_filter(listview, "employee", null, null);
				return;
			}
			const employees = await frappe.db.get_list("Employee", {
				filters: { department },
				pluck: "name",
				limit: 500,
			});
			hrms.time.replace_filter(
				listview,
				"employee",
				"in",
				employees.length ? employees : ["__no_match__"],
			);
		},
	});

	hrms.time.ignore_page_filter_fields(listview);
};

hrms.time.ignore_page_filter_fields = function (listview) {
	if (!listview || listview.__sp_ignore_page_filters) {
		return;
	}
	listview.__sp_ignore_page_filters = true;
	const drop_page_fields = (filters) =>
		(filters || []).filter((filter) => {
			const fieldname = Array.isArray(filter) ? filter[1] : filter?.fieldname || filter;
			return !String(fieldname || "").startsWith("sp_");
		});
	if (typeof listview.get_filters_for_args === "function") {
		const original = listview.get_filters_for_args.bind(listview);
		listview.get_filters_for_args = function () {
			return drop_page_fields(original());
		};
	}
	if (typeof listview.get_args === "function") {
		const original_args = listview.get_args.bind(listview);
		listview.get_args = function () {
			const args = original_args();
			if (args?.filters) {
				args.filters = drop_page_fields(args.filters);
			}
			return args;
		};
	}
};

hrms.time.render_totals = function (listview, text) {
	let $totals = listview.page.wrapper.find(".sp-hours-totals");
	if (!$totals.length) {
		$totals = $('<span class="text-muted sp-hours-totals ml-2"></span>');
		listview.page.page_form.append($totals);
	}
	$totals.text(text || "");
};

hrms.time.refresh_hours_totals = function (listview) {
	const range = hrms.time.get_filter_value(listview, "attendance_date");
	let from_date = frappe.datetime.get_today();
	let to_date = from_date;
	if (Array.isArray(range) && range.length === 2) {
		from_date = String(range[0]).slice(0, 10);
		to_date = String(range[1]).slice(0, 10);
	}
	const employee = hrms.time.get_filter_value(listview, "employee");
	const department = hrms.time.get_filter_value(listview, "department");

	frappe.call({
		method: "hrms.hr.doctype.attendance.attendance.get_hours_totals",
		args: {
			from_date,
			to_date,
			employee: typeof employee === "string" ? employee : "",
			department: typeof department === "string" ? department : "",
		},
		callback(r) {
			const totals = r.message || {};
			const flags = window.hrms?.role_access?.pay_fields
				? hrms.role_access.pay_fields()
				: { salary: true, ss: true };
			const parts = [
				__("Total Hours: {0}", [hrms.time.format_hours(totals.total)]),
				__("Paid Hours: {0}", [hrms.time.format_hours(totals.paid)]),
			];
			if (flags.salary) {
				parts.push(__("Gross: {0}", [format_currency(Number(totals.daily_pay || 0))]));
			}
			if (flags.ss) {
				parts.push(__("SS: {0}", [format_currency(Number(totals.ss_deduction || 0))]));
			}
			if (flags.salary) {
				parts.push(__("Net: {0}", [format_currency(Number(totals.net_daily_pay || 0))]));
			}
			hrms.time.render_totals(listview, parts.join("    "));
		},
	});
};

hrms.time.escape_html = escape_html;

hrms.time.employee_label = function (employee) {
	const last = String(employee?.last_name || "").trim();
	const first = String(employee?.first_name || "").trim();
	if (last && first) {
		return `${last}, ${first}`;
	}
	return employee?.employee_name || employee?.name || "";
};

hrms.time.employee_in_department = function (employee, department) {
	if (!department) {
		return true;
	}
	const value = String(employee?.department || "");
	const selected = String(department);
	if (value === selected) {
		return true;
	}
	return value.startsWith(`${selected} - `) || selected.startsWith(`${value} - `);
};

hrms.time.mount_dialog_html = function (dialog, fieldname, $content) {
	const $host = dialog?.fields_dict?.[fieldname]?.$wrapper;
	if ($host?.length) {
		$host.empty().append($content);
	} else {
		dialog.$body.empty().append($content);
	}
	dialog.$wrapper.find(".modal-footer").hide();
};

hrms.time.refresh_hours_views = function (listview) {
	if (listview?.refresh) {
		listview.refresh();
	} else if (cur_list?.doctype === "Attendance") {
		cur_list.refresh();
	}
	if (hrms.day_view?.$body?.length && listview?.refresh !== hrms.day_view.refresh) {
		hrms.day_view.refresh();
	}
	if (hrms.list_view?.$body?.length && listview?.refresh !== hrms.list_view.refresh) {
		hrms.list_view.refresh();
	}
	if (hrms.in_out_today?.$body?.length) {
		hrms.in_out_today.refresh();
	}
	if (frappe.time_clock_adjustment?.$body?.length) {
		frappe.time_clock_adjustment.refresh();
	}
	$(document).trigger("sp:hours-refresh");
};

hrms.time.format_hours_comment = function (comment) {
	if (!comment) {
		return "";
	}
	const when = moment(comment.creation);
	const time = when.isValid() ? when.format(hrms.time.CLOCK_FORMAT) : "";
	const date = when.isValid() ? when.format("MM/DD/YYYY") : "";
	return __("Comment ({0}, {1}, {2}): {3}", [
		comment.comment_by || __("Admin"),
		time,
		date,
		comment.content || "",
	]);
};

hrms.time.format_adjustment_clock = function (value) {
	if (!value) {
		return "—";
	}
	if (hrms.time.format_clock) {
		const formatted = hrms.time.format_clock(value);
		if (formatted) {
			return formatted;
		}
	}
	const parsed = moment(String(value), ["HH:mm:ss", "HH:mm", "hh:mm a", "hh:mm A", "h:mm A"], true);
	return parsed.isValid() ? parsed.format(hrms.time.CLOCK_FORMAT) : String(value);
};

hrms.time.adjustment_range = function (in_time, out_time) {
	return `${hrms.time.format_adjustment_clock(in_time)} – ${hrms.time.format_adjustment_clock(out_time)}`;
};

hrms.time.render_adjustment_actions = function (adjustment) {
	if (!adjustment?.name || adjustment.status !== "Pending") {
		return "";
	}
	const name = escape_html(adjustment.name);
	return `
		<span class="sp-tca-banner__actions">
			<button type="button" class="sp-tca-btn is-approve" data-act="approve" data-adjustment="${name}">${escape_html(__("Approve"))}</button>
			<button type="button" class="sp-tca-btn is-reject" data-act="reject" data-adjustment="${name}">${escape_html(__("Reject"))}</button>
		</span>`;
};

hrms.time.render_adjustment_html = function (adjustment) {
	if (!adjustment?.name || adjustment.status !== "Pending") {
		return "";
	}
	const note = adjustment.note ? `<div class="sp-tca-banner__note">${escape_html(adjustment.note)}</div>` : "";
	return `
		<div class="sp-tca-banner" data-adjustment="${escape_html(adjustment.name)}">
			<div class="sp-tca-banner__text">
				<strong>${escape_html(__("Pending time change"))}</strong>
				${escape_html(hrms.time.adjustment_range(adjustment.current_in_time, adjustment.current_out_time))}
				→
				${escape_html(hrms.time.adjustment_range(adjustment.requested_in_time, adjustment.requested_out_time))}
				${note}
			</div>
			${hrms.time.render_adjustment_actions(adjustment)}
		</div>`;
};

hrms.time.bind_adjustment_actions = function ($root, on_done) {
	if (!$root || !$root.length) {
		return;
	}
	$root.off("click.sp-tca").on("click.sp-tca", ".sp-tca-btn", function (event) {
		event.preventDefault();
		event.stopPropagation();
		const $button = $(this);
		const name = $(this).data("adjustment");
		const act = $(this).data("act");
		if (!name || !act) {
			return;
		}
		const message =
			act === "approve"
				? __("Approve and apply this time change?")
				: __("Reject this time change request?");
		frappe.confirm(message, () => {
			const $actions = $button.closest(".sp-tca-banner__actions").find(".sp-tca-btn");
			$actions.prop("disabled", true);
			frappe.call({
				method: "hrms.hr.doctype.time_clock_adjustment.time_clock_adjustment.review_time_clock_adjustment",
				args: { name, action: act },
				callback() {
					if (typeof on_done === "function") {
						on_done();
					}
					hrms.time.refresh_hours_views();
				},
				error() {
					$actions.prop("disabled", false);
				},
			});
		});
	});
};

hrms.time.to_hhmm = function (value) {
	if (!value) {
		return "";
	}
	const text = String(value);
	if (text.includes("T")) {
		return text.split("T")[1].slice(0, 5);
	}
	if (text.includes(" ")) {
		return text.split(" ")[1].slice(0, 5);
	}
	return text.slice(0, 5);
};

hrms.time.to_clock = function (value) {
	if (!value) {
		return "";
	}
	return value.length === 5 ? `${value}:00` : value;
};

hrms.time.compare_hhmm = function (a, b) {
	if (!a || !b) {
		return 0;
	}
	return String(a).localeCompare(String(b));
};

hrms.time.to_ampm_parts = function (value) {
	const hhmm = hrms.time.to_hhmm(value);
	const match = /^(\d{1,2}):(\d{2})/.exec(hhmm || "");
	if (!match) {
		return { display: "", period: "AM", hhmm: "" };
	}
	const hours = parseInt(match[1], 10);
	const minutes = match[2];
	if (hours > 23 || parseInt(minutes, 10) > 59) {
		return { display: "", period: "AM", hhmm: "" };
	}
	const period = hours >= 12 ? "PM" : "AM";
	let hour12 = hours % 12;
	if (hour12 === 0) {
		hour12 = 12;
	}
	return {
		display: `${hour12}:${minutes}`,
		period,
		hhmm: `${String(hours).padStart(2, "0")}:${minutes}`,
	};
};

hrms.time.parse_entry_time = function (text, period) {
	let raw = String(text || "")
		.trim()
		.toLowerCase()
		.replace(/\./g, ":")
		.replace(/\s+/g, "");
	if (!raw) {
		return null;
	}
	let hinted = String(period || "AM").toUpperCase() === "PM" ? "PM" : "AM";
	const suffix = raw.match(/(am|pm|a|p)$/);
	if (suffix) {
		hinted = suffix[1].charAt(0) === "p" ? "PM" : "AM";
		raw = raw.slice(0, -suffix[1].length);
	}
	if (!raw) {
		return null;
	}
	let hours;
	let minutes;
	if (raw.includes(":")) {
		const bits = raw.split(":");
		if (bits.length !== 2 || !/^\d{1,2}$/.test(bits[0]) || (bits[1] !== "" && !/^\d{1,2}$/.test(bits[1]))) {
			return null;
		}
		hours = parseInt(bits[0], 10);
		minutes = bits[1] === "" ? 0 : parseInt(bits[1], 10);
	} else if (/^\d{1,4}$/.test(raw)) {
		if (raw.length <= 2) {
			hours = parseInt(raw, 10);
			minutes = 0;
		} else if (raw.length === 3) {
			hours = parseInt(raw.slice(0, 1), 10);
			minutes = parseInt(raw.slice(1), 10);
		} else {
			const head = parseInt(raw.slice(0, 2), 10);
			if (head > 23) {
				return null;
			}
			hours = head;
			minutes = parseInt(raw.slice(2), 10);
		}
	} else {
		return null;
	}
	if (!Number.isFinite(hours) || !Number.isFinite(minutes) || minutes > 59 || hours > 23) {
		return null;
	}
	if (hours >= 13 || hours === 0) {
		return hrms.time.to_ampm_parts(
			`${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
		);
	}
	let hour24 = hours;
	if (hours === 12) {
		hour24 = hinted === "AM" ? 0 : 12;
	} else if (hinted === "PM") {
		hour24 = hours + 12;
	}
	return hrms.time.to_ampm_parts(
		`${String(hour24).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`,
	);
};

hrms.time.entry_ampm = function ($input) {
	return $input.closest(".sp-entry__time-wrap").find(".sp-entry__ampm");
};

hrms.time.ampm_options_html = function (period) {
	const pm = period === "PM";
	return `<option value="AM"${pm ? "" : " selected"}>AM</option><option value="PM"${pm ? " selected" : ""}>PM</option>`;
};

hrms.time.entry_time_field_html = function (opts) {
	const label = opts.label || "";
	const input_class = opts.input_class || "sp-entry__start";
	const parts = opts.parts || { display: "", period: "AM", hhmm: "" };
	const period_label = opts.period_label || __("{0} AM or PM", [label]);
	return `
		<div class="sp-entry__time-field">
			<label class="sp-entry__label">${hrms.time.escape_html(label)}</label>
			<div class="sp-entry__time-wrap">
				<input type="text" class="${hrms.time.escape_html(input_class)}" inputmode="text" autocomplete="off" spellcheck="false" maxlength="8" placeholder="h:mm" aria-label="${hrms.time.escape_html(label)}" value="${hrms.time.escape_html(parts.display)}" data-hhmm="${hrms.time.escape_html(parts.hhmm || "")}" />
				<select class="sp-entry__ampm" aria-label="${hrms.time.escape_html(period_label)}">${hrms.time.ampm_options_html(parts.period)}</select>
			</div>
		</div>
	`;
};

hrms.time.bind_entry_time_fields = function ($root) {
	$root.on("focus", ".sp-entry__start, .sp-entry__end", function () {
		this.select();
	});
	$root.on("input", ".sp-entry__start, .sp-entry__end", function () {
		$(this).removeClass("is-invalid");
	});
	$root.on("blur", ".sp-entry__start, .sp-entry__end", function () {
		hrms.time.commit_entry_time($(this));
		hrms.time.sync_entry_end_after_start($root);
	});
	$root.on("change", ".sp-entry__ampm", function () {
		const $input = $(this).closest(".sp-entry__time-wrap").find(".sp-entry__start, .sp-entry__end");
		if ($input.prop("disabled")) {
			return;
		}
		hrms.time.commit_entry_time($input);
		hrms.time.sync_entry_end_after_start($root);
	});
};

hrms.time.read_entry_time = function ($input) {
	const parsed = hrms.time.parse_entry_time($input.val(), hrms.time.entry_ampm($input).val());
	return parsed && parsed.hhmm ? parsed.hhmm : "";
};

hrms.time.write_entry_time = function ($input, value) {
	const parts = hrms.time.to_ampm_parts(value);
	$input.val(parts.display);
	$input.attr("data-hhmm", parts.hhmm || "");
	$input.removeClass("is-invalid");
	if (parts.hhmm) {
		hrms.time.entry_ampm($input).val(parts.period);
	}
};

hrms.time.commit_entry_time = function ($input) {
	const text = String($input.val() || "").trim();
	if (!text) {
		$input.val("");
		$input.attr("data-hhmm", "");
		$input.removeClass("is-invalid");
		return { hhmm: "", invalid: false };
	}
	const parsed = hrms.time.parse_entry_time(text, hrms.time.entry_ampm($input).val());
	if (!parsed || !parsed.hhmm) {
		$input.attr("data-hhmm", "");
		$input.addClass("is-invalid");
		return { hhmm: "", invalid: true };
	}
	hrms.time.write_entry_time($input, parsed.hhmm);
	return { hhmm: parsed.hhmm, invalid: false };
};

hrms.time.sync_entry_end_after_start = function ($root) {
	const $start = $root.find(".sp-entry__start");
	const $end = $root.find(".sp-entry__end");
	if ($end.prop("disabled")) {
		return;
	}
	const start = hrms.time.read_entry_time($start);
	const end = hrms.time.read_entry_time($end);
	if (start && end && hrms.time.compare_hhmm(end, start) < 0) {
		hrms.time.write_entry_time($end, start);
	}
};

hrms.time.to_date_string = function (value) {
	if (!value) {
		return "";
	}
	const parsed = moment(value);
	return parsed.isValid() ? parsed.format("YYYY-MM-DD") : String(value).slice(0, 10);
};

hrms.time.default_entry_date = function (listview) {
	const range = hrms.time.get_filter_value(listview, "attendance_date");
	if (Array.isArray(range) && range[0]) {
		return hrms.time.to_date_string(range[0]) || frappe.datetime.get_today();
	}
	if (typeof range === "string" && range) {
		return hrms.time.to_date_string(range) || frappe.datetime.get_today();
	}
	return frappe.datetime.get_today();
};

hrms.time.ATTENDANCE_PORTAL_ROUTE = ["day-view"];

hrms.time.route_parts_from_value = function (value) {
	if (Array.isArray(value)) {
		return value.map((part) => String(part || ""));
	}
	if (value == null) {
		return [];
	}
	let path = String(value);
	if (path.startsWith("/desk/") || path.startsWith("/app/")) {
		path = path.replace(/^\/(desk|app)\//, "");
	} else if (path.startsWith("/")) {
		path = path.replace(/^\//, "");
	}
	return path.split("/").filter(Boolean).map((part) => {
		try {
			return decodeURIComponent(part);
		} catch (error) {
			return part;
		}
	});
};

hrms.time.normalize_route_args = function (args) {
	const parts = Array.prototype.slice.call(args);
	if (parts.length === 1) {
		return hrms.time.route_parts_from_value(parts[0]);
	}
	return parts.map((part) => String(part || ""));
};

hrms.time.is_checkin_route_token = function (value) {
	return String(value || "")
		.toLowerCase()
		.replace(/_/g, "-") === "employee-checkin";
};

hrms.time.is_blocked_checkin_route = function (parts) {
	if (!parts?.length) {
		return false;
	}
	return parts.some((part) => hrms.time.is_checkin_route_token(part));
};

hrms.time.is_new_checkin_route = function (parts) {
	if (!hrms.time.is_blocked_checkin_route(parts)) {
		return false;
	}
	return parts.some((part) => {
		const token = String(part || "").toLowerCase();
		return token === "new" || token.startsWith("new-employee-checkin") || token.startsWith("new-employee_checkin");
	});
};

hrms.time.is_blocked_attendance_list_route = function (parts) {
	if (!parts?.length) {
		return false;
	}
	const tokens = parts.map((part) => String(part || ""));
	const lower = tokens.map((part) => part.toLowerCase());
	if (lower[0] === "list" && lower[1] === "attendance") {
		return (lower[2] || "list") !== "calendar";
	}
	if (lower[0] === "attendance") {
		if (tokens.length === 1) {
			return true;
		}
		if (lower[1] === "view") {
			return (lower[2] || "list") !== "calendar";
		}
		if (lower[1] === "new") {
			return true;
		}
		return false;
	}
	return false;
};

hrms.time.is_blocked_time_desk_route = function (parts) {
	return hrms.time.is_blocked_attendance_list_route(parts) || hrms.time.is_blocked_checkin_route(parts);
};

hrms.time.rewrite_nav_item = function (item) {
	if (!item?.route) {
		return item;
	}
	const parts = hrms.time.route_parts_from_value(item.route);
	if (!hrms.time.is_blocked_time_desk_route(parts)) {
		return item;
	}
	return Object.assign({}, item, {
		route: hrms.time.ATTENDANCE_PORTAL_ROUTE.slice(),
		route_options: null,
	});
};

hrms.time.leave_checkin_desk = function (frm) {
	if (window._staff_pro_leaving_checkin_desk) {
		return true;
	}
	window._staff_pro_leaving_checkin_desk = true;
	const is_new = !frm || frm.is_new?.();
	Promise.resolve(hrms.time.go_attendance_portal()).finally(() => {
		window._staff_pro_leaving_checkin_desk = false;
	});
	if (is_new) {
		hrms.time.open_add_attendance({
			employee: frm?.doc?.employee,
		});
	}
	return true;
};

hrms.time.go_attendance_portal = function () {
	return frappe.set_route(...hrms.time.ATTENDANCE_PORTAL_ROUTE);
};

hrms.time.attendance_listview = function () {
	return cur_list?.doctype === "Attendance" ? cur_list : null;
};

hrms.time.open_add_attendance = function (opts) {
	hrms.time.show_add_entry_dialog(hrms.time.attendance_listview(), opts || {});
};

hrms.time.should_open_entry_dialog = function (doc) {
	if (!doc || doc.amended_from) {
		return false;
	}
	if (doc.in_time || doc.out_time || flt(doc.working_hours)) {
		return false;
	}
	return true;
};

hrms.time.redirect_new_attendance_form = function (frm) {
	if (!frm?.is_new?.() || frm._sp_entry_dialog || !hrms.time.should_open_entry_dialog(frm.doc)) {
		return false;
	}
	frm._sp_entry_dialog = true;
	const opts = {
		employee: frm.doc.employee,
		department: frm.doc.department,
		attendance_date: frm.doc.attendance_date,
		shift: frm.doc.shift,
		in_time: frm.doc.in_time,
		out_time: frm.doc.out_time,
	};
	frappe.model.clear_doc(frm.doctype, frm.docname || frm.doc.name);
	const prev = frappe.get_prev_route?.() || [];
	if (
		prev.length &&
		!(prev[0] === "Form" && prev[1] === "Attendance") &&
		!hrms.time.is_blocked_time_desk_route(prev)
	) {
		frappe.set_route(prev);
	} else {
		hrms.time.go_attendance_portal();
	}
	hrms.time.open_add_attendance(opts);
	return true;
};

hrms.time.show_add_entry_chooser = function (listview, opts) {
	opts = opts || {};
	const employee = opts.employee || hrms.time.get_filter_value(listview, "employee");
	const preset_date =
		hrms.time.to_date_string(opts.attendance_date) || hrms.time.default_entry_date(listview);
	const radio_name = `sp-add-entry-type-${Date.now()}`;
	const clock_icon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/></svg>`;
	const start_parts = hrms.time.to_ampm_parts("09:00");
	const end_parts = hrms.time.to_ampm_parts("18:00");
	const titles = {
		worked: __("Add Working Entry"),
		absence: __("Add Absence"),
		adjustment: __("Add Adjustment"),
		job: __("Add Adjustment"),
	};
	const state = {
		shifts: [],
		jobs: [],
		employees: [],
		types: hrms.time.load_adjust_types(),
		leave_types: [],
	};

	const dialog = new frappe.ui.Dialog({
		title: __("Add Entry"),
		fields: [{ fieldtype: "HTML", fieldname: "body" }],
	});
	dialog.$wrapper.addClass("sp-add-entry-chooser sp-kind-dialog");
	const $root = $(`
		<div class="sp-kind">
			<div class="sp-kind__radios" role="radiogroup" aria-label="${hrms.time.escape_html(__("Entry type"))}">
				<label class="sp-kind__radio"><input type="radio" name="${radio_name}" value="worked" /> ${hrms.time.escape_html(__("Worked Hours"))}</label>
				<label class="sp-kind__radio"><input type="radio" name="${radio_name}" value="absence" /> ${hrms.time.escape_html(__("Absence"))}</label>
				<label class="sp-kind__radio"><input type="radio" name="${radio_name}" value="adjustment" /> ${hrms.time.escape_html(__("Adjustment"))}</label>
				<label class="sp-kind__radio"><input type="radio" name="${radio_name}" value="job" /> ${hrms.time.escape_html(__("Adjustment (Job&Shift)"))}</label>
			</div>
			<div class="sp-kind__pane" hidden></div>
			<div class="sp-kind__footer">
				<button type="button" class="sp-kind__primary" data-act="add">${hrms.time.escape_html(__("Add"))}</button>
				<button type="button" class="sp-kind__primary" data-act="next">${hrms.time.escape_html(__("Add & Next"))}</button>
				<button type="button" class="sp-kind__cancel" data-act="cancel">${hrms.time.escape_html(__("Cancel"))}</button>
			</div>
		</div>
	`);
	dialog.fields_dict.body.$wrapper.html($root);
	dialog.$wrapper.find(".modal-footer").hide();

	const kind = () => $root.find(`input[name="${radio_name}"]:checked`).val() || "";
	const $pane = () => $root.find(".sp-kind__pane");

	const time_pair = () => `
		<div class="sp-kind__times">
			<div class="sp-kind__clock">
				${hrms.time.entry_time_field_html({
					label: "",
					input_class: "sp-entry__start",
					parts: start_parts,
					period_label: __("Start time AM or PM"),
				})}
				<span class="sp-kind__clock-icon">${clock_icon}</span>
			</div>
			<div class="sp-kind__clock">
				${hrms.time.entry_time_field_html({
					label: "",
					input_class: "sp-entry__end",
					parts: end_parts,
					period_label: __("End time AM or PM"),
				})}
				<span class="sp-kind__clock-icon">${clock_icon}</span>
			</div>
			<label class="sp-kind__check">
				<input type="checkbox" class="sp-kind__working-now" />
				${hrms.time.escape_html(__("Working Now"))}
			</label>
		</div>`;

	const preferred_shift = () => {
		const row = state.employees.find((item) => item.name === employee);
		const named = row?.default_shift || "";
		if (named && state.shifts.some((shift) => shift.name === named)) {
			return named;
		}
		return state.shifts.length === 1 ? state.shifts[0].name : "";
	};

	const shift_options = () => {
		const picked = preferred_shift();
		const rows = [`<option value="">${hrms.time.escape_html("")}</option>`];
		state.shifts.forEach((row) => {
			rows.push(
				`<option value="${hrms.time.escape_html(row.name)}"${
					row.name === picked ? " selected" : ""
				}>${hrms.time.escape_html(row.name)}</option>`,
			);
		});
		return rows.join("");
	};

	const render_pane = () => {
		const selected = kind();
		dialog.set_title(titles[selected] || __("Add Entry"));
		if (!selected) {
			$pane().attr("hidden", true).empty();
			return;
		}
		let html = "";
		if (selected === "worked") {
			html = `
				<div class="sp-kind__form" data-kind="worked">
					<label class="sp-kind__row"><span>${hrms.time.escape_html(__("Shift:"))}</span>
						<select class="sp-kind__shift">${shift_options()}</select>
					</label>
					<label class="sp-kind__row"><span>${hrms.time.escape_html(__("Date:"))}</span>
						<input type="date" class="sp-kind__date-input" value="${hrms.time.escape_html(preset_date)}" />
					</label>
					<div class="sp-kind__row sp-kind__row--top"><span>${hrms.time.escape_html(__("Time:"))}</span>${time_pair()}</div>
					<label class="sp-kind__row sp-kind__row--top"><span>${hrms.time.escape_html(__("Comment:"))}</span>
						<textarea class="sp-kind__comment" rows="4"></textarea>
					</label>
				</div>`;
		} else if (selected === "absence") {
			const leaves = [`<option value="">${hrms.time.escape_html(__("Absent"))}</option>`];
			state.leave_types.forEach((name) => {
				leaves.push(`<option value="${hrms.time.escape_html(name)}">${hrms.time.escape_html(name)}</option>`);
			});
			html = `
				<div class="sp-kind__form" data-kind="absence">
					<label class="sp-kind__row"><span>${hrms.time.escape_html(__("From:"))}</span>
						<input type="date" class="sp-kind__from" value="${hrms.time.escape_html(preset_date)}" />
					</label>
					<label class="sp-kind__row"><span>${hrms.time.escape_html(__("To:"))}</span>
						<input type="date" class="sp-kind__to" value="${hrms.time.escape_html(preset_date)}" />
					</label>
					<label class="sp-kind__row"><span>${hrms.time.escape_html(__("Absence:"))}</span>
						<select class="sp-kind__leave">${leaves.join("")}</select>
					</label>
					<label class="sp-kind__row sp-kind__row--top"><span>${hrms.time.escape_html(__("Comment:"))}</span>
						<textarea class="sp-kind__comment" rows="4"></textarea>
					</label>
				</div>`;
		} else if (selected === "adjustment") {
			const types = state.types
				.map(
					(row, index) =>
						`<option value="${hrms.time.escape_html(row.id)}"${index === 0 ? " selected" : ""}>${hrms.time.escape_html(row.label)}</option>`,
				)
				.join("");
			html = `
				<div class="sp-kind__form" data-kind="adjustment">
					<label class="sp-kind__row"><span>${hrms.time.escape_html(__("Date:"))}</span>
						<input type="date" class="sp-kind__date-input" value="${hrms.time.escape_html(preset_date)}" />
					</label>
					<label class="sp-kind__row"><span>${hrms.time.escape_html(__("Adjust Type:"))}</span>
						<span class="sp-kind__inline">
							<select class="sp-kind__type">${types}</select>
							<button type="button" class="sp-kind__edit">${hrms.time.escape_html(__("Edit"))}</button>
						</span>
					</label>
					<div class="sp-kind__row"><span>${hrms.time.escape_html(__("Type:"))}</span>
						<span class="sp-kind__inline">
							<select class="sp-kind__unit"><option value="Hours">${hrms.time.escape_html(__("Hours"))}</option></select>
							<select class="sp-kind__direction">
								<option value="Addition">${hrms.time.escape_html(__("Addition"))}</option>
								<option value="Deduction">${hrms.time.escape_html(__("Deduction"))}</option>
							</select>
							<input type="number" class="sp-kind__hours" min="0.01" step="0.1" value="8.0" />
						</span>
					</div>
					<label class="sp-kind__row sp-kind__row--top"><span>${hrms.time.escape_html(__("Comment:"))}</span>
						<textarea class="sp-kind__comment" rows="4"></textarea>
					</label>
				</div>`;
		} else {
			const jobs = state.jobs
				.map(
					(row, index) =>
						`<option value="${hrms.time.escape_html(row.name)}"${index === 0 ? " selected" : ""}>${hrms.time.escape_html(row.name)}</option>`,
				)
				.join("");
			html = `
				<div class="sp-kind__form" data-kind="job">
					<label class="sp-kind__row"><span>${hrms.time.escape_html(__("Date:"))}</span>
						<input type="date" class="sp-kind__date-input" value="${hrms.time.escape_html(preset_date)}" />
					</label>
					<label class="sp-kind__row"><span>${hrms.time.escape_html(__("Job:"))}</span>
						<select class="sp-kind__job">${jobs || `<option value="">${hrms.time.escape_html(__("No jobs"))}</option>`}</select>
					</label>
					<div class="sp-kind__row"><span>${hrms.time.escape_html(__("Hours:"))}</span>
						<span class="sp-kind__inline">
							<select class="sp-kind__direction">
								<option value="Addition">${hrms.time.escape_html(__("Addition"))}</option>
								<option value="Deduction">${hrms.time.escape_html(__("Deduction"))}</option>
							</select>
							<input type="number" class="sp-kind__hours" min="0.01" step="0.01" value="8.00" />
						</span>
					</div>
					<label class="sp-kind__row sp-kind__row--top"><span>${hrms.time.escape_html(__("Comment:"))}</span>
						<textarea class="sp-kind__comment" rows="4"></textarea>
					</label>
				</div>`;
		}
		$pane().removeAttr("hidden").html(html);
		if (selected === "adjustment") {
			apply_adjust_type($pane().find(".sp-kind__type").val());
		}
		if (selected === "worked") {
			const shift_name = $pane().find(".sp-kind__shift").val();
			if (shift_name) {
				apply_shift_times(shift_name);
			} else {
				hrms.time.sync_entry_end_after_start($pane());
			}
		}
	};

	const apply_adjust_type = (id) => {
		const row = state.types.find((item) => String(item.id) === String(id)) || state.types[0];
		if (!row) {
			return;
		}
		$pane().find(".sp-kind__unit").val(row.unit || "Hours");
		$pane().find(".sp-kind__direction").val(row.direction || "Addition");
		$pane().find(".sp-kind__hours").val(flt(row.hours) || 8);
	};

	const apply_shift_times = (name) => {
		const shift = state.shifts.find((row) => row.name === name);
		if (!shift) {
			return;
		}
		const start = hrms.time.to_hhmm(shift.start_time);
		const end = hrms.time.to_hhmm(shift.end_time);
		if (start) {
			hrms.time.write_entry_time($pane().find(".sp-entry__start"), start);
		}
		if (end) {
			hrms.time.write_entry_time($pane().find(".sp-entry__end"), end);
		}
		hrms.time.sync_entry_end_after_start($pane());
	};

	const finish = (add_next, message) => {
		frappe.show_alert({ message, indicator: "green" });
		hrms.time.refresh_hours_views(listview);
		listview?.refresh?.();
		if (add_next) {
			$pane().find(".sp-kind__comment").val("");
			return;
		}
		dialog.hide();
	};

	const submit = (add_next) => {
		const selected = kind();
		if (!selected) {
			frappe.msgprint(__("Choose Worked Hours, Absence, Adjustment, or Adjustment (Job&Shift)."));
			return;
		}
		if (!employee) {
			frappe.msgprint(__("Select an agent first."));
			return;
		}
		const comment = $pane().find(".sp-kind__comment").val() || "";
		if (selected === "worked") {
			const attendance_date = $pane().find(".sp-kind__date-input").val();
			const working_now = $pane().find(".sp-kind__working-now").is(":checked") ? 1 : 0;
			const start_time = hrms.time.commit_entry_time($pane().find(".sp-entry__start"));
			const end_time = working_now
				? { hhmm: "", invalid: false }
				: hrms.time.commit_entry_time($pane().find(".sp-entry__end"));
			const in_time = hrms.time.read_entry_time($pane().find(".sp-entry__start"));
			const out_time = working_now ? "" : hrms.time.read_entry_time($pane().find(".sp-entry__end"));
			if (!attendance_date || start_time.invalid || !in_time || (!working_now && (end_time.invalid || !out_time))) {
				frappe.msgprint(__("Date, start time, and end time are required."));
				return;
			}
			frappe.call({
				method: "hrms.hr.doctype.attendance.attendance.add_hours_entries",
				args: {
					employees: [employee],
					attendance_date,
					in_time: hrms.time.to_clock(in_time),
					out_time: working_now ? null : hrms.time.to_clock(out_time),
					shift: $pane().find(".sp-kind__shift").val() || null,
					comment,
					working_now,
				},
				freeze: true,
				callback(r) {
					if (r.message) {
						finish(add_next, __("Entry added"));
					}
				},
			});
			return;
		}
		if (selected === "absence") {
			const from_date = $pane().find(".sp-kind__from").val();
			const to_date = $pane().find(".sp-kind__to").val();
			if (!from_date || !to_date) {
				frappe.msgprint(__("From and To dates are required."));
				return;
			}
			frappe.call({
				method: "hrms.hr.doctype.attendance.attendance.add_absence",
				args: {
					employee,
					from_date,
					to_date,
					leave_type: $pane().find(".sp-kind__leave").val() || null,
					comment,
				},
				freeze: true,
				callback(r) {
					if (r.message) {
						finish(add_next, r.message.message || __("Absence added"));
					}
				},
			});
			return;
		}
		const attendance_date = $pane().find(".sp-kind__date-input").val();
		const hours = $pane().find(".sp-kind__hours").val();
		if (!attendance_date) {
			frappe.msgprint(__("Date is required."));
			return;
		}
		if (!flt(hours)) {
			frappe.msgprint(__("Hours cannot be zero."));
			return;
		}
		const job_mode = selected === "job";
		if (job_mode && !$pane().find(".sp-kind__job").val()) {
			frappe.msgprint(__("Select a job."));
			return;
		}
		frappe.call({
			method: "hrms.hr.doctype.attendance.attendance.add_hours_adjustment",
			args: {
				employees: JSON.stringify([employee]),
				attendance_date,
				mode: job_mode ? "job" : "adjustment",
				job: job_mode ? $pane().find(".sp-kind__job").val() : "",
				adjust_type: job_mode ? "" : $pane().find(".sp-kind__type option:selected").text(),
				direction: $pane().find(".sp-kind__direction").val(),
				hours,
				comment,
			},
			freeze: true,
			callback(r) {
				if (r.message) {
					finish(add_next, __("Adjustment added"));
				}
			},
		});
	};

	const bind_kind_dialog = () => {
	hrms.time.bind_entry_time_fields($root);
	$root.on("change", `input[name="${radio_name}"]`, render_pane);
	$root.on("change", ".sp-kind__working-now", function () {
		const on = $(this).is(":checked");
		$pane().find(".sp-entry__end").prop("disabled", on);
		$pane().find(".sp-entry__time-field").eq(1).find(".sp-entry__ampm").prop("disabled", on);
		$pane().find(".sp-entry__time-field").eq(1).toggleClass("is-disabled", on);
		if (!on) {
			hrms.time.sync_entry_end_after_start($pane());
		}
	});
	$root.on("change", ".sp-kind__shift", function () {
		apply_shift_times($(this).val());
	});
	$root.on("change", ".sp-kind__type", function () {
		apply_adjust_type(this.value);
	});
	$root.on("click", "[data-pick='date']", () => {
		const input = $pane().find(".sp-kind__date-input").get(0);
		if (input?.showPicker) {
			input.showPicker();
		} else {
			input?.focus();
		}
	});
	$root.on("click", ".sp-kind__edit", () => {
		const current =
			state.types.find((row) => String(row.id) === String($pane().find(".sp-kind__type").val())) ||
			state.types[0] ||
			hrms.time.default_adjust_types()[0];
		const editor = new frappe.ui.Dialog({
			title: __("Edit Adjust Type"),
			fields: [
				{ fieldname: "label", label: __("Name"), fieldtype: "Data", reqd: 1, default: current.label },
				{
					fieldname: "unit",
					label: __("Type"),
					fieldtype: "Select",
					options: "Hours",
					default: current.unit || "Hours",
				},
				{
					fieldname: "direction",
					label: __("Direction"),
					fieldtype: "Select",
					options: "Addition\nDeduction",
					default: current.direction || "Addition",
				},
				{ fieldname: "hours", label: __("Hours"), fieldtype: "Float", default: current.hours || 8 },
			],
			primary_action_label: __("Save"),
			primary_action(values) {
				state.types = state.types.map((row) =>
					String(row.id) === String(current.id) ? Object.assign({}, row, values) : row,
				);
				hrms.time.save_adjust_types(state.types);
				const $type = $pane().find(".sp-kind__type");
				$type.html(
					state.types
						.map(
							(row) =>
								`<option value="${hrms.time.escape_html(row.id)}">${hrms.time.escape_html(row.label)}</option>`,
						)
						.join(""),
				);
				$type.val(current.id);
				apply_adjust_type(current.id);
				editor.hide();
			},
		});
		editor.show();
	});
	$root.on("click", "[data-act='add']", () => submit(false));
	$root.on("click", "[data-act='next']", () => submit(true));
	$root.on("click", "[data-act='cancel']", () => dialog.hide());
	};

	dialog.show();
	hrms.time.mount_dialog_html(dialog, "body", $root);
	bind_kind_dialog();

	frappe.call({
		method: "hrms.hr.doctype.attendance.attendance.get_hours_filter_options",
		callback(r) {
			const payload = r.message || {};
			state.shifts = payload.shifts || [];
			state.employees = payload.employees || [];
			const seen = new Set();
			state.jobs = [];
			(payload.jobs || []).concat(payload.shifts || []).forEach((row) => {
				if (row?.name && !seen.has(row.name)) {
					seen.add(row.name);
					state.jobs.push(row);
				}
			});
			if (kind()) {
				render_pane();
			}
		},
	});
	frappe.call({
		method: "frappe.client.get_list",
		args: {
			doctype: "Leave Type",
			fields: ["name"],
			limit_page_length: 100,
			order_by: "name asc",
		},
		callback(r) {
			state.leave_types = (r.message || []).map((row) => row.name).filter(Boolean);
			if (kind() === "absence") {
				render_pane();
			}
		},
	});
};

hrms.time.show_add_entry_dialog = function (listview, opts) {
	opts = opts || {};
	if ($(document).find(".modal.sp-entry-dialog.show").length) {
		return;
	}
	const preset_employee = opts.employee || hrms.time.get_filter_value(listview, "employee");
	const single_employee = Boolean(opts.single_employee && preset_employee);
	const preset_department = opts.department || hrms.time.get_filter_value(listview, "department") || "";
	const preset_date =
		hrms.time.to_date_string(opts.attendance_date) || hrms.time.default_entry_date(listview);
	const preset_start = hrms.time.to_hhmm(opts.in_time) || "09:00";
	const preset_end = hrms.time.to_hhmm(opts.out_time) || "18:00";
	const start_parts = hrms.time.to_ampm_parts(preset_start);
	const end_parts = hrms.time.to_ampm_parts(preset_end);
	const preset_shift = opts.shift || "";
	const calendar_icon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;

	const dialog = new frappe.ui.Dialog({
		title: __("Add Working Entry"),
		size: "large",
		fields: [{ fieldtype: "HTML", fieldname: "entry_body" }],
	});
	dialog.$wrapper.addClass("sp-entry-dialog");
	if (single_employee) {
		dialog.$wrapper.addClass("sp-entry-dialog--single");
	}

	const $root = $(`
		<div class="sp-entry-shell">
			<div class="sp-entry">
				<div class="sp-entry__col sp-entry__col--users">
					<select class="sp-entry__department" aria-label="${hrms.time.escape_html(__("Department"))}">
						<option value="">${hrms.time.escape_html(__("All Departments"))}</option>
					</select>
					<div class="sp-entry__users" role="list"></div>
				</div>
				<div class="sp-entry__col sp-entry__col--date">
					<div class="sp-entry__date-wrap">
						<input type="date" class="sp-entry__date" value="${hrms.time.escape_html(preset_date)}" />
						<button type="button" class="sp-entry__icon-btn sp-entry__date-btn" aria-label="${hrms.time.escape_html(__("Pick date"))}">${calendar_icon}</button>
					</div>
					<div class="sp-entry__picked" aria-live="polite"></div>
				</div>
				<div class="sp-entry__col sp-entry__col--job">
					<label class="sp-entry__label">${hrms.time.escape_html(__("Job:"))}</label>
					<select class="sp-entry__job" aria-label="${hrms.time.escape_html(__("Job"))}">
						<option value="">${hrms.time.escape_html(__("Agent schedule"))}</option>
					</select>
					<div class="sp-entry__times">
						${hrms.time.entry_time_field_html({
							label: __("Start Time"),
							input_class: "sp-entry__start",
							parts: start_parts,
							period_label: __("Start time AM or PM"),
						})}
						${hrms.time.entry_time_field_html({
							label: __("End Time"),
							input_class: "sp-entry__end",
							parts: end_parts,
							period_label: __("End time AM or PM"),
						})}
					</div>
					<label class="sp-entry__check">
						<input type="checkbox" class="sp-entry__working-now" />
						${hrms.time.escape_html(__("Working Now"))}
					</label>
					<textarea class="sp-entry__comment" placeholder="${hrms.time.escape_html(__("comment"))}"></textarea>
				</div>
			</div>
			<div class="sp-entry__footer">
				<button type="button" class="sp-entry__btn-primary" data-act="add">${hrms.time.escape_html(__("Add"))}</button>
				<button type="button" class="sp-entry__btn-primary" data-act="next">${hrms.time.escape_html(__("Add & Next"))}</button>
				<button type="button" class="sp-entry__btn-cancel" data-act="cancel">${hrms.time.escape_html(__("Cancel"))}</button>
			</div>
		</div>
	`);

	$root.find(".sp-entry__users").html(
		`<div class="sp-entry__user">${hrms.time.escape_html(__("Loading..."))}</div>`,
	);

	const state = {
		employees: [],
		departments: [],
		shifts: [],
		selected: new Set(),
		department: typeof preset_department === "string" ? preset_department : "",
	};
	if (typeof preset_employee === "string" && preset_employee) {
		state.selected.add(preset_employee);
	}

	const visible_employees = () => {
		const rows = state.employees.filter((row) =>
			hrms.time.employee_in_department(row, state.department),
		);
		rows.sort((a, b) =>
			hrms.time.employee_label(a).localeCompare(hrms.time.employee_label(b), undefined, {
				sensitivity: "base",
			}),
		);
		return rows;
	};

	const render_users = () => {
		const visible = visible_employees();
		const all_checked = visible.length > 0 && visible.every((row) => state.selected.has(row.name));
		const rows = [
			`<label class="sp-entry__user"><input type="checkbox" data-user="__all__"${
				all_checked ? " checked" : ""
			}> ${hrms.time.escape_html(__("All Users"))}</label>`,
		];
		visible.forEach((row) => {
			rows.push(
				`<label class="sp-entry__user"><input type="checkbox" data-user="${hrms.time.escape_html(
					row.name,
				)}"${state.selected.has(row.name) ? " checked" : ""}> ${hrms.time.escape_html(
					hrms.time.employee_label(row),
				)}</label>`,
			);
		});
		$root.find(".sp-entry__users").html(rows.join(""));
	};

	const render_selected = () => {
		const picked = state.employees.filter((row) => state.selected.has(row.name));
		picked.sort((a, b) =>
			hrms.time.employee_label(a).localeCompare(hrms.time.employee_label(b), undefined, {
				sensitivity: "base",
			}),
		);
		$root.find(".sp-entry__picked").html(
			picked
				.map(
					(row) =>
						`<div class="sp-entry__picked-item">${hrms.time.escape_html(
							hrms.time.employee_label(row),
						)}</div>`,
				)
				.join(""),
		);
	};

	const toggle_working_now = () => {
		const on = $root.find(".sp-entry__working-now").is(":checked");
		$root.find(".sp-entry__end").prop("disabled", on);
		$root.find(".sp-entry__time-field").eq(1).find(".sp-entry__ampm").prop("disabled", on);
		$root.find(".sp-entry__time-field").eq(1).toggleClass("is-disabled", on);
		if (!on) {
			hrms.time.sync_entry_end_after_start($root);
		}
	};

	const collect = () => {
		if (!state.selected.size) {
			frappe.msgprint(__("Select at least one user."));
			return null;
		}
		const attendance_date = $root.find(".sp-entry__date").val();
		const working_now = $root.find(".sp-entry__working-now").is(":checked") ? 1 : 0;
		const start_time = hrms.time.commit_entry_time($root.find(".sp-entry__start"));
		const end_time = working_now
			? { hhmm: "", invalid: false }
			: hrms.time.commit_entry_time($root.find(".sp-entry__end"));
		if (!working_now) {
			hrms.time.sync_entry_end_after_start($root);
		}
		const in_time = hrms.time.read_entry_time($root.find(".sp-entry__start"));
		const out_time = working_now ? "" : hrms.time.read_entry_time($root.find(".sp-entry__end"));
		if (!attendance_date) {
			frappe.msgprint(__("Date is required."));
			return null;
		}
		if (start_time.invalid) {
			frappe.msgprint(__("Enter a start time like 3:34."));
			return null;
		}
		if (!in_time) {
			frappe.msgprint(__("Start time is required."));
			return null;
		}
		if (!working_now && end_time.invalid) {
			frappe.msgprint(__("Enter an end time like 6:00."));
			return null;
		}
		if (!working_now && !out_time) {
			frappe.msgprint(__("End time is required."));
			return null;
		}
		return {
			employees: Array.from(state.selected),
			attendance_date,
			in_time: hrms.time.to_clock(in_time),
			out_time: working_now ? null : hrms.time.to_clock(out_time),
			shift: $root.find(".sp-entry__job").val() || null,
			comment: $root.find(".sp-entry__comment").val(),
			working_now,
		};
	};

	const apply_job_times = (name) => {
		const shift = state.shifts.find((row) => row.name === name);
		if (!shift) {
			return;
		}
		const start = hrms.time.to_hhmm(shift.start_time);
		const end = hrms.time.to_hhmm(shift.end_time);
		if (start) {
			hrms.time.write_entry_time($root.find(".sp-entry__start"), start);
		}
		if (end) {
			hrms.time.write_entry_time($root.find(".sp-entry__end"), end);
		}
		hrms.time.sync_entry_end_after_start($root);
	};

	const selected_schedules = () => {
		const jobs = [];
		const seen = new Set();
		state.employees.forEach((row) => {
			if (!state.selected.has(row.name)) {
				return;
			}
			const job = row.default_shift || "";
			if (seen.has(job)) {
				return;
			}
			seen.add(job);
			jobs.push(job);
		});
		return jobs;
	};

	const apply_job_from_selection = (fill_times = true) => {
		const $job = $root.find(".sp-entry__job");
		const jobs = selected_schedules();
		if (jobs.length === 1 && jobs[0] && state.shifts.some((row) => row.name === jobs[0])) {
			$job.val(jobs[0]);
			if (fill_times) {
				apply_job_times(jobs[0]);
			}
			return;
		}
		$job.val("");
	};

	const submit = (add_next) => {
		const values = collect();
		if (!values) {
			return;
		}
		frappe.call({
			method: "hrms.hr.doctype.attendance.attendance.add_hours_entries",
			args: values,
			freeze: true,
			callback(r) {
				if (!r.message) {
					return;
				}
				const count = Array.isArray(r.message) ? r.message.length : 1;
				frappe.show_alert({
					message: count === 1 ? __("Entry added") : __("{0} entries added", [count]),
					indicator: "green",
				});
				hrms.time.refresh_hours_views(listview);
				if (add_next) {
					$root.find(".sp-entry__comment").val("");
					if (single_employee && opts.add_next) {
						dialog.hide();
						hrms.time.show_add_entry_dialog(listview, opts);
					}
					return;
				}
				dialog.hide();
			},
		});
	};

	$root.on("change", ".sp-entry__department", function () {
		state.department = $(this).val() || "";
		render_users();
	});
	$root.on("change", ".sp-entry__users input[type=checkbox]", function () {
		const value = $(this).data("user");
		const checked = $(this).is(":checked");
		if (value === "__all__") {
			visible_employees().forEach((row) => {
				if (checked) {
					state.selected.add(row.name);
				} else {
					state.selected.delete(row.name);
				}
			});
		} else if (checked) {
			state.selected.add(String(value));
		} else {
			state.selected.delete(String(value));
		}
		render_users();
		render_selected();
		apply_job_from_selection();
	});
	$root.on("change", ".sp-entry__job", function () {
		apply_job_times($(this).val());
	});
	hrms.time.bind_entry_time_fields($root);
	$root.on("change", ".sp-entry__working-now", toggle_working_now);
	$root.on("click", ".sp-entry__date-btn", () => {
		const input = $root.find(".sp-entry__date").get(0);
		if (input?.showPicker) {
			input.showPicker();
		} else {
			input?.focus();
		}
	});
	$root.on("click", "[data-act=add]", () => submit(false));
	$root.on("click", "[data-act=next]", () => submit(true));
	$root.on("click", "[data-act=cancel]", () => dialog.hide());

	dialog.show();
	hrms.time.mount_dialog_html(dialog, "entry_body", $root);
	hrms.time.sync_entry_end_after_start($root);

	frappe.call({
		method: "hrms.hr.doctype.attendance.attendance.get_hours_filter_options",
		callback(r) {
			state.employees = r.message?.employees || [];
			state.departments = r.message?.departments || [];
			state.shifts = r.message?.shifts || [];
			const $dept = $root.find(".sp-entry__department");
			state.departments.forEach((row) => {
				$dept.append(
					`<option value="${hrms.time.escape_html(row.name)}">${hrms.time.escape_html(row.name)}</option>`,
				);
			});
			if (state.department) {
				$dept.val(state.department);
			}
			const $job = $root.find(".sp-entry__job");
			state.shifts.forEach((row) => {
				$job.append(
					`<option value="${hrms.time.escape_html(row.name)}">${hrms.time.escape_html(row.name)}</option>`,
				);
			});
			if (preset_shift && state.shifts.some((row) => row.name === preset_shift)) {
				$job.val(preset_shift);
				if (!opts.in_time && !opts.out_time) {
					apply_job_times(preset_shift);
				}
			} else {
				apply_job_from_selection(!opts.in_time && !opts.out_time);
			}
			if (opts.in_time) {
				const start = hrms.time.to_hhmm(opts.in_time);
				if (start) {
					hrms.time.write_entry_time($root.find(".sp-entry__start"), start);
				}
			}
			if (opts.out_time) {
				const end = hrms.time.to_hhmm(opts.out_time);
				if (end) {
					hrms.time.write_entry_time($root.find(".sp-entry__end"), end);
				}
			}
			hrms.time.sync_entry_end_after_start($root);
			if (single_employee) {
				state.selected.clear();
				state.selected.add(preset_employee);
				$root.find(".sp-entry__col--users").attr("hidden", true);
				const label = state.employees.find((row) => row.name === preset_employee);
				$root.find(".sp-entry__picked").html(
					`<div class="sp-entry__picked-item sp-entry__picked-item--solo">${hrms.time.escape_html(
						label ? hrms.time.employee_label(label) : preset_employee,
					)}</div>`,
				);
			} else {
				render_users();
				render_selected();
			}
		},
	});
};

hrms.time.show_edit_entry_dialog = function (listview, name, pair = {}) {
	const args = { name };
	if (pair && pair.in_log) {
		args.in_log = pair.in_log;
		args.out_log = pair.out_log || null;
	}
	frappe.call({
		method: "hrms.hr.doctype.attendance.attendance.get_hours_entry",
		args,
		callback(r) {
			const row = r.message || {};
			const start_parts = hrms.time.to_ampm_parts(hrms.time.to_hhmm(row.in_time));
			const end_parts = hrms.time.to_ampm_parts(hrms.time.to_hhmm(row.out_time));
			let $root;
			const dialog = new frappe.ui.Dialog({
				title: __("Modify Working Entry"),
				fields: [
					{
						fieldname: "shift",
						label: __("Shift"),
						fieldtype: "Link",
						options: "Shift Type",
						default: row.shift,
					},
					{
						fieldname: "attendance_date",
						label: __("Date"),
						fieldtype: "Date",
						reqd: 1,
						default: row.attendance_date,
					},
					{ fieldtype: "Column Break" },
					{
						fieldname: "working_now",
						label: __("Working Now"),
						fieldtype: "Check",
						default: row.working_now,
					},
					{ fieldtype: "Section Break" },
					{
						fieldname: "times_html",
						fieldtype: "HTML",
					},
					{ fieldtype: "Section Break" },
					{
						fieldname: "comment",
						label: __("Comment"),
						fieldtype: "Small Text",
						default: row.comment,
					},
				],
				primary_action_label: __("Save"),
				secondary_action_label: __("Cancel"),
				secondary_action() {
					dialog.hide();
				},
				primary_action(values) {
					const working_now = cint(values.working_now);
					const start_time = hrms.time.commit_entry_time($root.find(".sp-entry__start"));
					const end_time = working_now
						? { hhmm: "", invalid: false }
						: hrms.time.commit_entry_time($root.find(".sp-entry__end"));
					if (!working_now) {
						hrms.time.sync_entry_end_after_start($root);
					}
					const in_time = hrms.time.read_entry_time($root.find(".sp-entry__start"));
					const out_time = working_now ? "" : hrms.time.read_entry_time($root.find(".sp-entry__end"));
					if (start_time.invalid) {
						frappe.msgprint(__("Enter a check-in time like 3:34."));
						return;
					}
					if (!in_time) {
						frappe.msgprint(__("Check-in time is required."));
						return;
					}
					if (!working_now && end_time.invalid) {
						frappe.msgprint(__("Enter a check-out time like 6:00."));
						return;
					}
					if (!working_now && !out_time) {
						frappe.msgprint(__("Check-out time is required."));
						return;
					}
					const payload = Object.assign({}, values, {
						name,
						in_time: hrms.time.to_clock(in_time),
						out_time: working_now ? null : hrms.time.to_clock(out_time),
					});
					delete payload.times_html;
					if (row.in_log) {
						payload.in_log = row.in_log;
						payload.out_log = row.out_log || null;
					}
					frappe.call({
						method: "hrms.hr.doctype.attendance.attendance.update_hours_entry",
						args: payload,
						freeze: true,
						callback(res) {
							if (res.message) {
								dialog.hide();
								frappe.show_alert({ message: __("Entry updated"), indicator: "green" });
								listview?.refresh?.();
							}
						},
					});
				},
			});

			$root = $(`
				<div class="sp-entry__times">
					${hrms.time.entry_time_field_html({
						label: __("Check In"),
						input_class: "sp-entry__start",
						parts: start_parts,
						period_label: __("Check-in AM or PM"),
					})}
					${hrms.time.entry_time_field_html({
						label: __("Check Out"),
						input_class: "sp-entry__end",
						parts: end_parts,
						period_label: __("Check-out AM or PM"),
					})}
				</div>
			`);
			hrms.time.bind_entry_time_fields($root);

			const toggle_out = () => {
				const on = cint(dialog.get_value("working_now"));
				$root.find(".sp-entry__end").prop("disabled", on);
				$root.find(".sp-entry__time-field").eq(1).find(".sp-entry__ampm").prop("disabled", on);
				$root.find(".sp-entry__time-field").eq(1).toggleClass("is-disabled", on);
				if (!on) {
					hrms.time.sync_entry_end_after_start($root);
				}
			};
			dialog.fields_dict.working_now.df.onchange = toggle_out;
			dialog.$wrapper.addClass("sp-edit-entry-dialog");
			dialog.show();
			const $host = dialog.fields_dict.times_html.$wrapper;
			if ($host?.length) {
				$host.empty().append($root);
			}
			toggle_out();
		},
	});
};

hrms.time.show_add_absence_dialog = function (listview, opts) {
	opts = opts || {};
	const locked_employee =
		opts.single_employee && (opts.employee || hrms.time.get_filter_value(listview, "employee"));
	const dialog = new frappe.ui.Dialog({
		title: __("Add Absence"),
		fields: [
			{
				fieldname: "employee",
				label: __("Employee"),
				fieldtype: "Link",
				options: "Employee",
				reqd: 1,
				default: locked_employee || hrms.time.get_filter_value(listview, "employee") || undefined,
				read_only: locked_employee ? 1 : 0,
			},
			{
				fieldname: "from_date",
				label: __("From"),
				fieldtype: "Date",
				reqd: 1,
				default: hrms.time.default_entry_date(listview),
			},
			{
				fieldname: "to_date",
				label: __("To"),
				fieldtype: "Date",
				reqd: 1,
				default: hrms.time.default_entry_date(listview),
			},
			{
				fieldname: "leave_type",
				label: __("Leave Type"),
				fieldtype: "Link",
				options: "Leave Type",
				description: __("Leave empty to mark Absent."),
			},
			hrms.time.comment_field(),
		],
		primary_action_label: __("Add Absence"),
		primary_action(values) {
			frappe.call({
				method: "hrms.hr.doctype.attendance.attendance.add_absence",
				args: values,
				freeze: true,
				callback(r) {
					if (r.message) {
						dialog.hide();
						frappe.show_alert({ message: r.message.message || __("Absence added"), indicator: "green" });
						listview.refresh();
					}
				},
			});
		},
	});
	dialog.show();
};

hrms.time.ADJUST_TYPES_KEY = "sp_hours_adjust_types";

hrms.time.default_adjust_types = function () {
	return [{ id: "1", label: "1", unit: "Hours", direction: "Addition", hours: 8 }];
};

hrms.time.load_adjust_types = function () {
	try {
		const stored = JSON.parse(localStorage.getItem(hrms.time.ADJUST_TYPES_KEY) || "[]");
		if (Array.isArray(stored) && stored.length) {
			return stored;
		}
	} catch (_err) {
		/* use defaults */
	}
	return hrms.time.default_adjust_types();
};

hrms.time.save_adjust_types = function (types) {
	localStorage.setItem(hrms.time.ADJUST_TYPES_KEY, JSON.stringify(types));
};

hrms.time.employee_sort_name = hrms.time.employee_label;

hrms.time.option_html = function (value, label, selected) {
	return `<option value="${escape_html(value)}"${selected ? " selected" : ""}>${escape_html(
		label,
	)}</option>`;
};

hrms.time.show_add_adjustment_dialog = function (listview, opts) {
	opts = opts || {};
	const today = frappe.datetime.get_today();
	const date_filter = hrms.time.get_filter_value(listview, "attendance_date");
	let default_date = today;
	if (opts.attendance_date) {
		default_date = hrms.time.to_date_string(opts.attendance_date);
	} else if (Array.isArray(date_filter) && date_filter[0]) {
		default_date = String(date_filter[0]).slice(0, 10);
	} else if (typeof date_filter === "string" && date_filter) {
		default_date = date_filter.slice(0, 10);
	}
	const preselect_employee = opts.employee || hrms.time.get_filter_value(listview, "employee");
	const lock_employee = Boolean(opts.single_employee && preselect_employee);
	const preselect_department = hrms.time.get_filter_value(listview, "department") || "";
	const radio_name = `sp-adj-mode-${Date.now()}`;
	const calendar_icon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;

	const dialog = new frappe.ui.Dialog({
		title: __("Add Adjustment"),
		size: "large",
		fields: [{ fieldtype: "HTML", fieldname: "layout" }],
	});
	dialog.$wrapper.addClass("sp-adj-modal");
	if (lock_employee) {
		dialog.$wrapper.addClass("sp-adj-modal--single");
	}
	dialog.fields_dict.layout.$wrapper.html(`
		<div class="sp-adj">
			<div class="sp-adj__cols">
				<div class="sp-adj__col sp-adj__col--users">
					<select class="sp-adj__select sp-adj__dept" aria-label="${escape_html(__("Department"))}">
						<option value="">${escape_html(__("All Departments"))}</option>
					</select>
					<div class="sp-adj__users" role="group" aria-label="${escape_html(__("Users"))}"></div>
				</div>
				<div class="sp-adj__col sp-adj__col--date">
					<div class="sp-adj__date-row">
						<input type="date" class="sp-adj__date" value="${escape_html(default_date)}" />
						<button type="button" class="sp-adj__cal" aria-label="${escape_html(__("Pick date"))}">${calendar_icon}</button>
					</div>
					<div class="sp-adj__preview"></div>
				</div>
				<div class="sp-adj__col sp-adj__col--form">
					<div class="sp-adj__radios">
						<label class="sp-adj__radio">
							<input type="radio" name="${radio_name}" value="adjustment" checked />
							${escape_html(__("Adjustment"))}
						</label>
						<label class="sp-adj__radio">
							<input type="radio" name="${radio_name}" value="job" />
							${escape_html(__("Adjustment (Job&Shift)"))}
						</label>
					</div>
					<div class="sp-adj__mode sp-adj__mode--adjustment">
						<div class="sp-adj__labeled-row">
							<span class="sp-adj__label">${escape_html(__("Adjust Type:"))}</span>
							<select class="sp-adj__select sp-adj__type"></select>
							<button type="button" class="sp-adj__edit">${escape_html(__("Edit"))}</button>
						</div>
						<div class="sp-adj__labeled-row">
							<span class="sp-adj__label">${escape_html(__("Type:"))}</span>
							<select class="sp-adj__select sp-adj__unit">
								<option value="Hours">${escape_html(__("Hours"))}</option>
							</select>
							<select class="sp-adj__select sp-adj__direction">
								<option value="Addition">${escape_html(__("Addition"))}</option>
								<option value="Deduction">${escape_html(__("Deduction"))}</option>
							</select>
							<input type="number" class="sp-adj__input sp-adj__hours" min="0.01" step="0.1" value="8.0" />
						</div>
					</div>
					<div class="sp-adj__mode sp-adj__mode--job" hidden>
						<label class="sp-adj__stack">
							<span class="sp-adj__label">${escape_html(__("Job:"))}</span>
							<select class="sp-adj__select sp-adj__job"></select>
						</label>
						<label class="sp-adj__stack">
							<span class="sp-adj__label">${escape_html(__("Hours:"))}</span>
							<span class="sp-adj__hours-row">
								<select class="sp-adj__select sp-adj__job-direction">
									<option value="Addition">${escape_html(__("Addition"))}</option>
									<option value="Deduction">${escape_html(__("Deduction"))}</option>
								</select>
								<input type="number" class="sp-adj__input sp-adj__job-hours" min="0.01" step="0.01" value="8.00" />
							</span>
						</label>
					</div>
					<textarea class="sp-adj__comment" rows="6" placeholder="${escape_html(__("comment"))}"></textarea>
				</div>
			</div>
			<div class="sp-adj__footer">
				<button type="button" class="sp-adj__btn sp-adj__btn--primary sp-adj__add">${escape_html(__("Add"))}</button>
				<button type="button" class="sp-adj__btn sp-adj__btn--primary sp-adj__add-next">${escape_html(__("Add & Next"))}</button>
				<button type="button" class="sp-adj__btn sp-adj__btn--muted sp-adj__cancel">${escape_html(__("Cancel"))}</button>
			</div>
		</div>
	`);

	const $root = dialog.fields_dict.layout.$wrapper.find(".sp-adj");
	const $dept = $root.find(".sp-adj__dept");
	const $users = $root.find(".sp-adj__users");
	const $preview = $root.find(".sp-adj__preview");
	const $type = $root.find(".sp-adj__type");
	const $job = $root.find(".sp-adj__job");
	let employees = [];
	let types = hrms.time.load_adjust_types();

	const selected_employees = () =>
		$users
			.find(".sp-adj__user:not(.sp-adj__user--all) input:checked")
			.map((_, el) => el.value)
			.get();

	const render_types = () => {
		$type.html(types.map((row) => hrms.time.option_html(row.id, row.label, row.id === types[0]?.id)).join(""));
		apply_type($type.val());
	};

	const apply_type = (id) => {
		const row = types.find((item) => String(item.id) === String(id)) || types[0];
		if (!row) {
			return;
		}
		$root.find(".sp-adj__unit").val(row.unit || "Hours");
		$root.find(".sp-adj__direction").val(row.direction || "Addition");
		$root.find(".sp-adj__hours").val(flt(row.hours) || 8);
	};

	const update_preview = () => {
		const names = $users
			.find(".sp-adj__user:not(.sp-adj__user--all) input:checked")
			.map((_, el) => $(el).closest("label").text().trim())
			.get();
		if (!names.length) {
			$preview.html("");
			return;
		}
		$preview.html(names.map((name) => `<div>${escape_html(name)}</div>`).join(""));
	};

	const render_users = () => {
		const department = $dept.val() || "";
		const visible = employees
			.filter((row) => hrms.time.employee_in_department(row, department))
			.slice()
			.sort((a, b) =>
				hrms.time.employee_label(a).localeCompare(hrms.time.employee_label(b), undefined, {
					sensitivity: "base",
				}),
			);
		const selected = new Set(selected_employees());
		if (typeof preselect_employee === "string" && preselect_employee && !selected.size) {
			selected.add(preselect_employee);
		}
		const all_checked = visible.length && visible.every((row) => selected.has(row.name));
		const rows = [
			`<label class="sp-adj__user sp-adj__user--all"><input type="checkbox"${all_checked ? " checked" : ""} /> ${escape_html(
				__("All Users"),
			)}</label>`,
		];
		visible.forEach((row) => {
			const label = hrms.time.employee_sort_name(row);
			rows.push(
				`<label class="sp-adj__user"><input type="checkbox" value="${escape_html(row.name)}"${
					selected.has(row.name) ? " checked" : ""
				} /> ${escape_html(label)}</label>`,
			);
		});
		$users.html(rows.join(""));
		update_preview();
	};

	const set_mode = () => {
		const job_mode = $root.find(`input[name="${radio_name}"]:checked`).val() === "job";
		$root.find(".sp-adj__mode--adjustment").prop("hidden", job_mode);
		$root.find(".sp-adj__mode--job").prop("hidden", !job_mode);
	};

	const current_values = () => {
		const job_mode = $root.find(`input[name="${radio_name}"]:checked`).val() === "job";
		return {
			employees: selected_employees(),
			attendance_date: $root.find(".sp-adj__date").val(),
			mode: job_mode ? "job" : "adjustment",
			job: job_mode ? $job.val() : "",
			adjust_type: job_mode ? "" : $type.find("option:selected").text(),
			direction: job_mode ? $root.find(".sp-adj__job-direction").val() : $root.find(".sp-adj__direction").val(),
			hours: job_mode ? $root.find(".sp-adj__job-hours").val() : $root.find(".sp-adj__hours").val(),
			comment: $root.find(".sp-adj__comment").val(),
		};
	};

	const save = (close_after) => {
		const values = current_values();
		if (!values.employees.length) {
			frappe.msgprint(__("Select at least one user."));
			return;
		}
		if (!values.attendance_date) {
			frappe.msgprint(__("Date is required."));
			return;
		}
		if (values.mode === "job" && !values.job) {
			frappe.msgprint(__("Select a job."));
			return;
		}
		if (!flt(values.hours)) {
			frappe.msgprint(__("Hours cannot be zero."));
			return;
		}
		frappe.call({
			method: "hrms.hr.doctype.attendance.attendance.add_hours_adjustment",
			args: Object.assign({}, values, { employees: JSON.stringify(values.employees) }),
			freeze: true,
			callback(r) {
				if (!r.message) {
					return;
				}
				frappe.show_alert({ message: __("Adjustment added"), indicator: "green" });
				listview.refresh();
				if (close_after) {
					dialog.hide();
					return;
				}
				$root.find(".sp-adj__comment").val("");
			},
		});
	};

	$root.on("change", ".sp-adj__dept", render_users);
	$root.on("change", ".sp-adj__user--all input", function () {
		$users.find(".sp-adj__user:not(.sp-adj__user--all) input").prop("checked", this.checked);
		update_preview();
	});
	$root.on("change", ".sp-adj__user:not(.sp-adj__user--all) input", function () {
		const $boxes = $users.find(".sp-adj__user:not(.sp-adj__user--all) input");
		$users.find(".sp-adj__user--all input").prop("checked", $boxes.length && $boxes.length === $boxes.filter(":checked").length);
		update_preview();
	});
	$root.on("change", `input[name="${radio_name}"]`, set_mode);
	$root.on("change", ".sp-adj__type", function () {
		apply_type(this.value);
	});
	$root.find(".sp-adj__cal").on("click", () => {
		const input = $root.find(".sp-adj__date").get(0);
		if (input?.showPicker) {
			input.showPicker();
		} else {
			input?.focus();
		}
	});
	$root.find(".sp-adj__add").on("click", () => save(true));
	$root.find(".sp-adj__add-next").on("click", () => save(false));
	$root.find(".sp-adj__cancel").on("click", () => dialog.hide());
	$root.find(".sp-adj__edit").on("click", () => {
		const current = types.find((row) => String(row.id) === String($type.val())) || types[0] || hrms.time.default_adjust_types()[0];
		const editor = new frappe.ui.Dialog({
			title: __("Edit Adjust Type"),
			fields: [
				{ fieldname: "label", label: __("Name"), fieldtype: "Data", reqd: 1, default: current.label },
				{
					fieldname: "unit",
					label: __("Type"),
					fieldtype: "Select",
					options: "Hours",
					default: current.unit || "Hours",
				},
				{
					fieldname: "direction",
					label: __("Direction"),
					fieldtype: "Select",
					options: "Addition\nDeduction",
					default: current.direction || "Addition",
				},
				{ fieldname: "hours", label: __("Hours"), fieldtype: "Float", default: current.hours || 8 },
			],
			primary_action_label: __("Save"),
			primary_action(values) {
				const next = types.map((row) =>
					String(row.id) === String(current.id) ? Object.assign({}, row, values) : row,
				);
				if (!next.some((row) => String(row.id) === String(current.id))) {
					next.push(Object.assign({ id: values.label || String(next.length + 1) }, values));
				}
				types = next;
				hrms.time.save_adjust_types(types);
				render_types();
				$type.val(current.id);
				apply_type(current.id);
				editor.hide();
			},
		});
		editor.show();
	});

	render_types();
	dialog.show();
	hrms.time.mount_dialog_html(dialog, "layout", $root);

	frappe.call({
		method: "hrms.hr.doctype.attendance.attendance.get_hours_filter_options",
		callback(r) {
			const payload = r.message || {};
			employees = payload.employees || [];
			(payload.departments || []).forEach((row) => {
				$dept.append(hrms.time.option_html(row.name, row.name, row.name === preselect_department));
			});
			if (preselect_department) {
				$dept.val(preselect_department);
			}
			const job_rows = [];
			const seen = new Set();
			(payload.jobs || []).concat(payload.shifts || []).forEach((row) => {
				if (row?.name && !seen.has(row.name)) {
					seen.add(row.name);
					job_rows.push(row);
				}
			});
			job_rows.forEach((row, index) => {
				$job.append(hrms.time.option_html(row.name, row.name, index === 0));
			});
			if (!$job.children().length) {
				$job.append(hrms.time.option_html("", __("No jobs"), true));
			}
			render_users();
			if (lock_employee) {
				$root.find(".sp-adj__col--users").attr("hidden", true);
				$users.find(`.sp-adj__user input[value="${preselect_employee}"]`).prop("checked", true);
				update_preview();
			}
			if (opts.adjustment_mode === "job") {
				$root.find(`input[name="${radio_name}"][value="job"]`).prop("checked", true);
				set_mode();
			}
		},
	});
};

hrms.time.show_add_hours_comment_dialog = function (listview, name) {
	const dialog = new frappe.ui.Dialog({
		title: __("Add Comment"),
		fields: [hrms.time.comment_field()],
		primary_action_label: __("Add Comment"),
		primary_action(values) {
			frappe.call({
				method: "hrms.hr.doctype.attendance.attendance.add_hours_comment",
				args: { name, comment: values.comment },
				freeze: true,
				callback() {
					dialog.hide();
					frappe.show_alert({ message: __("Comment added"), indicator: "green" });
					listview.refresh();
				},
			});
		},
	});
	dialog.show();
};

(function patch_new_attendance() {
	if (!frappe.new_doc || frappe.new_doc.__sp_attendance_patched) {
		return;
	}
	const original_new_doc = frappe.new_doc;
	frappe.new_doc = function (doctype, opts, init_callback) {
		if (
			(doctype === "Attendance" || doctype === "Employee Checkin") &&
			(opts == null || $.isPlainObject(opts))
		) {
			hrms.time.open_add_attendance(opts || {});
			return;
		}
		return original_new_doc.apply(this, arguments);
	};
	frappe.new_doc.__sp_attendance_patched = true;
})();

function patch_attendance_list_routes() {
	if (!frappe.set_route || frappe.set_route.__sp_hide_attendance_list) {
		return;
	}
	const original = frappe.set_route;
	frappe.set_route = function () {
		const parts = hrms.time.normalize_route_args(arguments);
		if (hrms.time.is_blocked_time_desk_route(parts)) {
			if (hrms.time.is_new_checkin_route(parts)) {
				const result = original.apply(this, hrms.time.ATTENDANCE_PORTAL_ROUTE);
				hrms.time.open_add_attendance({});
				return result;
			}
			return original.apply(this, hrms.time.ATTENDANCE_PORTAL_ROUTE);
		}
		return original.apply(this, arguments);
	};
	frappe.set_route.__sp_hide_attendance_list = true;
}

function redirect_attendance_list_if_needed() {
	if (window._staff_pro_attendance_list_redirecting) {
		return;
	}
	const route = frappe.get_route?.() || [];
	const parts = route.length
		? route
		: hrms.time.route_parts_from_value(window.location.pathname || "");
	if (!hrms.time.is_blocked_time_desk_route(parts)) {
		return;
	}
	window._staff_pro_attendance_list_redirecting = true;
	const open_entry = hrms.time.is_new_checkin_route(parts);
	Promise.resolve(hrms.time.go_attendance_portal()).finally(() => {
		window._staff_pro_attendance_list_redirecting = false;
		if (open_entry) {
			hrms.time.open_add_attendance({});
		}
	});
}

patch_attendance_list_routes();
$(document).on("app_ready", () => {
	patch_attendance_list_routes();
	redirect_attendance_list_if_needed();
});
$(document).on("page-change", redirect_attendance_list_if_needed);
