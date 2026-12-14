frappe.provide("hrms.ui");

if (typeof window !== "undefined" && typeof window.__ !== "function") {
	window.__ = (text) => text;
}

const ICONS = {
	users: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
	userPlus: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="16" y1="11" x2="22" y2="11"/></svg>`,
	userMinus: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="22" y1="11" x2="16" y2="11"/></svg>`,
	spark: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.6 5.2L19 10l-5.4 1.8L12 17l-1.6-5.2L5 10l5.4-1.8L12 3z"/></svg>`,
	calendar: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
	clock: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/></svg>`,
	check: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg>`,
	alert: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
	wallet: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20"/><circle cx="16" cy="15" r="1.4"/></svg>`,
	briefcase: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
	upload: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 16V4m0 0 4 4m-4-4-4 4"/><path d="M4 20h16"/></svg>`,
	download: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 4v12m0 0 4-4m-4 4-4-4"/><path d="M4 20h16"/></svg>`,
	plus: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>`,
	more: `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>`,
	org: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="3" width="6" height="6" rx="1"/><rect x="3" y="15" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/><path d="M12 9v3m0 0H6v3m6-3h6v3"/></svg>`,
	chart: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19V5"/><path d="M4 19h16"/><rect x="7" y="11" width="3" height="8" rx="1"/><rect x="12" y="7" width="3" height="12" rx="1"/><rect x="17" y="13" width="3" height="6" rx="1"/></svg>`,
	file: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>`,
	list: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/></svg>`,
	inbox: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`,
	search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3-3"/></svg>`,
	sliders: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M2 14h4"/><path d="M10 8h4"/><path d="M18 16h4"/></svg>`,
	arrowUp: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m6 14 6-6 6 6"/></svg>`,
	arrowDown: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m6 10 6 6 6-6"/></svg>`,
	arrowUpRight: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>`,
	info: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r="1" fill="currentColor" stroke="none"/></svg>`,
	mapPin: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z"/><circle cx="12" cy="10" r="2.2"/></svg>`,
	sortDesc: `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.2 2.2c.4 0 .7.3.7.7v7.1l1.3-1.3.9.9-2.4 2.4c-.3.3-.7.3-1 0L1.3 9.6l.9-.9 1.3 1.3V2.9c0-.4.3-.7.7-.7z"/><rect x="8.2" y="2.8" width="6.4" height="1.45" rx=".45"/><rect x="8.2" y="5.7" width="4.9" height="1.45" rx=".45"/><rect x="8.2" y="8.6" width="3.4" height="1.45" rx=".45"/><rect x="8.2" y="11.5" width="1.9" height="1.45" rx=".45"/></svg>`,
	sortAsc: `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.2 13.8c-.4 0-.7-.3-.7-.7V6l-1.3 1.3-.9-.9 2.4-2.4c.3-.3.7-.3 1 0l2.4 2.4-.9.9-1.3-1.3v7.1c0 .4-.3.7-.7.7z"/><rect x="8.2" y="2.8" width="6.4" height="1.45" rx=".45"/><rect x="8.2" y="5.7" width="4.9" height="1.45" rx=".45"/><rect x="8.2" y="8.6" width="3.4" height="1.45" rx=".45"/><rect x="8.2" y="11.5" width="1.9" height="1.45" rx=".45"/></svg>`,
	chevron: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m6 9 6 6 6-6"/></svg>`,
};

function empty_face({ bg, skin, hair, path, extra = "" }) {
	return `<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="${bg}"/><path d="M6.5 40c2.2-11.5 7.2-15.5 13.5-15.5S31.3 28.5 33.5 40" fill="${bg}"/><ellipse cx="20" cy="17.2" rx="7.1" ry="8" fill="${skin}"/><path d="${path}" fill="${hair}"/>${extra}</svg>`;
}

const EMPTY_FACES = [
	{
		slot: "tl",
		svg: empty_face({
			bg: "#e8a598",
			skin: "#e8b896",
			hair: "#2c1a12",
			path: "M10.2 19c.5-9.2 19.1-9.2 19.6 0-.6-6.8-4.6-11.8-9.8-11.8S10.8 12.2 10.2 19z",
		}),
	},
	{
		slot: "tr",
		svg: empty_face({
			bg: "#1f3a5f",
			skin: "#c68642",
			hair: "#1a120c",
			path: "M12 17.8c.2-7.4 15.8-7.4 16 0-.4-5.2-15.6-5.2-16 0z",
		}),
	},
	{
		slot: "l",
		fade: true,
		svg: empty_face({
			bg: "#90ba93",
			skin: "#f1c27d",
			hair: "#4a2c14",
			path: "M11.4 18.4c.4-8 16.8-8 17.2 0-.6-5.6-16.6-5.6-17.2 0z",
			extra: '<circle cx="20" cy="6.4" r="3.1" fill="#4a2c14"/>',
		}),
	},
	{
		slot: "r",
		svg: empty_face({
			bg: "#11a5dd",
			skin: "#ffdbac",
			hair: "#3b2314",
			path: "M12.4 17.2c0-7.2 15.2-7.2 15.2 0C27 12.2 13 12.2 12.4 17.2z",
		}),
	},
	{
		slot: "bl",
		fade: true,
		svg: empty_face({
			bg: "#d9a5b3",
			skin: "#8d5524",
			hair: "#1b0f0a",
			path: "M9.6 20c.2-10.4 20.6-10.4 20.8 0-1.2-8-19.6-8-20.8 0z",
		}),
	},
	{
		slot: "br",
		svg: empty_face({
			bg: "#a7c8cc",
			skin: "#e0ac69",
			hair: "#2a1b10",
			path: "M12.2 17.6c.3-7 15.3-7 15.6 0-.5-4.8-15.1-4.8-15.6 0z",
			extra: '<g fill="none" stroke="#2a2a2a" stroke-width="1.1"><circle cx="16.6" cy="18.2" r="2.3"/><circle cx="23.4" cy="18.2" r="2.3"/><path d="M18.9 18.2h2.2"/></g>',
		}),
	},
	{
		slot: "tc",
		fade: true,
		svg: empty_face({
			bg: "#c4b5a5",
			skin: "#f3d1b3",
			hair: "#5c4033",
			path: "M11.8 18c.5-8.2 15.9-8.2 16.4 0-.6-6-15.8-6-16.4 0z",
		}),
	},
];

function empty_state_art(size = "") {
	const size_class = size ? ` sp-empty-illus--${size}` : "";
	const faces = EMPTY_FACES.map(
		(face) =>
			`<span class="sp-empty-illus__face sp-empty-illus__face--${face.slot}${
				face.fade ? " is-fade" : ""
			}">${face.svg}</span>`
	).join("");
	return `<div class="sp-empty-illus${size_class}" aria-hidden="true"><div class="sp-empty-illus__rings"><i></i><i></i><i></i></div>${faces}<div class="sp-empty-illus__stack"><div class="sp-empty-illus__card"><i></i><span><b></b><b></b></span></div><div class="sp-empty-illus__card is-accent"><i></i><span><b></b><b></b></span></div><div class="sp-empty-illus__card"><i></i><span><b></b><b></b></span></div></div></div>`;
}

function empty_state_card({ title, text, button, size = "" }) {
	const action = button
		? `<button type="button" class="sp-empty-list__btn">${escape_html(button)}</button>`
		: "";
	return `<div class="sp-empty-list${size ? ` sp-empty-list--${size}` : ""}">${empty_state_art(
		size
	)}<h2 class="sp-empty-list__title">${escape_html(title)}</h2><p class="sp-empty-list__text">${escape_html(
		text
	)}</p>${action}</div>`;
}

const DASH_PILL_CSS = `
.sp-dash-pills{position:relative;z-index:6;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:16px 32px;margin:8px 0 16px;padding:0;width:100%;max-width:100%;overflow:visible;pointer-events:auto}
.sp-dash-pill{position:relative;z-index:1;display:inline-flex;align-items:center;gap:8px;max-width:100%;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;color:#111;font:inherit;font-size:13px;font-weight:500;line-height:1;cursor:pointer;pointer-events:auto}
.sp-dash-pill__icon{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:24px;height:24px;max-width:24px;max-height:24px;overflow:hidden;border-radius:50%;background:#0f1b2d;color:var(--sp-icon-accent,#90ba93)}
.sp-dash-pill__icon svg{width:12px!important;height:12px!important;max-width:12px;max-height:12px;stroke:currentColor;fill:none}
.sp-dash-pill__label{white-space:nowrap}
.sp-chart-replaced{position:absolute!important;width:0!important;height:0!important;overflow:hidden!important;visibility:hidden!important;pointer-events:none!important}
.widget:has(.sp-bubbles) .sp-empty-chart,.widget:has(.sp-gauge) .sp-empty-chart,.sp-chart:has(.sp-bubbles) .sp-empty-chart,.sp-chart:has(.sp-gauge) .sp-empty-chart{display:none!important}
#page-dashboard-view .page-head,#page-dashboard .page-head,.page-container[data-page-route="dashboard-view"] .page-head,#page-Workspaces .page-head{display:none!important}
#page-dashboard-view .widget-subtitle,#page-dashboard .widget-subtitle,.dashboard-view .widget-subtitle,.dashboard-graph .widget-subtitle{display:none!important}
#page-dashboard-view .filter-chart,#page-dashboard-view .chart-actions,#page-dashboard .filter-chart,#page-dashboard .chart-actions{display:none!important}
#page-dashboard-view:not(:has(.sp-dash-pills)) .dashboard-graph,#page-dashboard:not(:has(.sp-dash-pills)) .dashboard-graph{visibility:hidden!important}
#page-dashboard-view.sp-dash--payroll .dashboard-graph{display:none!important}
`;

const KPI_CARD_CSS = `
body.staff-pro-alive .number-widget-area,body.staff-pro-alive .number-card-container,body.staff-pro-alive .dashboard-graph .widget-group-body{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px!important}
body.staff-pro-alive .number-widget-box,body.staff-pro-alive .sp-kpi{--sp-kpi-bg:#fff;--sp-kpi-ink:#111;--sp-kpi-muted:#9aa3af;--sp-kpi-soft:#6b7280;--sp-kpi-line:#eceef2;--sp-kpi-footer:#f6f7f9;--sp-kpi-accent:#f97316;--sp-kpi-accent-soft:#f3e0d4;position:relative;display:flex!important;flex-direction:column;min-height:188px;padding:0!important;border:1px solid var(--sp-kpi-line)!important;border-radius:20px!important;background:#fff!important;box-shadow:0 1px 2px rgba(16,24,40,.04),0 8px 20px rgba(16,24,40,.05)!important;overflow:hidden;cursor:pointer}
body.staff-pro-alive .sp-kpi:hover{transform:translateY(-1px);box-shadow:0 8px 24px rgba(16,24,40,.1)!important}
body.staff-pro-alive .sp-kpi .widget-head,body.staff-pro-alive .number-widget-box .widget-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:18px 18px 0!important;margin:0!important;border:0!important;background:transparent!important}
body.staff-pro-alive .sp-kpi .widget-label{display:flex;align-items:center;gap:6px;min-width:0;flex:1}
body.staff-pro-alive .sp-kpi .widget-control{display:none!important}
body.staff-pro-alive .sp-kpi .widget-title,body.staff-pro-alive .sp-kpi .widget-title .ellipsis,body.staff-pro-alive .number-widget-box .widget-title,body.staff-pro-alive .number-widget-box .widget-title .ellipsis{margin:0!important;font-size:16px!important;font-weight:700!important;line-height:1.25!important;color:#111!important;letter-spacing:-.02em;white-space:normal!important}
body.staff-pro-alive .sp-kpi .widget-body{padding:14px 18px 16px!important}
body.staff-pro-alive .sp-kpi .widget-content{display:flex;flex-direction:column;align-items:stretch;padding:0!important}
body.staff-pro-alive .sp-kpi .number,body.staff-pro-alive .number-widget-box .number{margin:0!important;font-size:34px!important;font-weight:750!important;letter-spacing:-.04em;line-height:1.05!important;color:#111!important}
body.staff-pro-alive .sp-kpi .card-stats,body.staff-pro-alive .sp-kpi .percentage-stat-area{display:none!important}
.sp-kpi__info{display:inline-flex;align-items:center;color:#c5cad3;flex-shrink:0}
.sp-kpi__info svg{width:15px;height:15px}
.sp-kpi__report{flex-shrink:0;padding:6px 12px;border:1px solid #e5e7eb;border-radius:10px;background:#fff;color:#111;font:inherit;font-size:12px;font-weight:600;line-height:1;white-space:nowrap;cursor:pointer}
.sp-kpi__report:hover{background:#f8f9fb}
.sp-kpi__sub{padding:4px 18px 0;font-size:12px;font-weight:500;color:#9aa3af}
.sp-kpi__period{position:relative;z-index:3;display:block}
.sp-kpi__period-btn{display:inline-flex;align-items:center;gap:3px;padding:0;border:0;background:transparent;color:#9aa3af;font:inherit;font-size:12px;font-weight:500;line-height:1.2;cursor:pointer}
.sp-kpi__period-btn:hover,.sp-kpi__period.is-open .sp-kpi__period-btn{color:#6b7280}
.sp-kpi__period-caret{display:inline-flex;align-items:center;opacity:.7;transition:transform .15s ease}
.sp-kpi__period-caret svg{width:10px;height:10px}
.sp-kpi__period.is-open .sp-kpi__period-caret{transform:rotate(180deg)}
.sp-kpi__period-menu{position:fixed;z-index:1080;min-width:148px;padding:4px;border:1px solid #eceef2;border-radius:12px;background:#fff;box-shadow:0 8px 24px rgba(16,24,40,.16)}
.sp-kpi__period-menu[hidden]{display:none}
.sp-kpi__period-option{display:block;width:100%;padding:8px 12px;border:0;border-radius:8px;background:transparent;color:#374151;font:inherit;font-size:13px;font-weight:500;line-height:1.2;text-align:left;cursor:pointer}
.sp-kpi__period-option:hover,.sp-kpi__period-option.is-selected{background:#f3f4f6;color:#111}
.sp-kpi.is-period-loading .number{opacity:.4}
.sp-kpi__value-row{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;width:100%}
.sp-kpi__hero{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 8px;min-width:0}
.sp-kpi__of{font-size:14px;font-weight:500;color:#9aa3af}
.sp-kpi__pill{display:inline-flex;align-items:center;padding:4px 8px;border-radius:999px;background:#eef1f4;color:#6b7280;font-size:11px;font-weight:700;line-height:1;white-space:nowrap}
.sp-kpi__pill.is-up{background:#e7f7ed;color:#15803d}
.sp-kpi__pill.is-down{background:#fde8e8;color:#dc2626}
.sp-kpi__track{display:flex;align-items:center;gap:5px;width:100%;margin-top:16px}
.sp-kpi__seg{flex:1 1 0;height:10px;border-radius:999px;background:#f3e0d4}
.sp-kpi__seg.is-full{background:#f97316}
.sp-kpi__seg.is-partial{background:linear-gradient(90deg,#f97316 calc(var(--seg)*100%),#f3e0d4 calc(var(--seg)*100%))}
.sp-kpi__footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 12px;margin-top:auto;padding:11px 16px;background:#f6f7f9;border-top:1px solid #eceef2}
.sp-kpi__foot-item{display:inline-flex;align-items:center;gap:5px;min-width:0;font-size:12px;font-weight:500;color:#9aa3af}
.sp-kpi__foot-icon{display:inline-flex;color:#b0b7c3}
.sp-kpi__foot-icon svg{width:13px;height:13px}
.sp-kpi__foot-value{color:#111;font-weight:700}
.sp-kpi__foot-change.is-up .sp-kpi__foot-delta{color:#15803d}
.sp-kpi__foot-change.is-down .sp-kpi__foot-delta{color:#dc2626}
.sp-kpi-icon,.sp-kpi-hint,.sp-kpi__arrow,.sp-kpi__viz,.sp-kpi__more,.sp-kpi__trend{display:none!important}
`;

const CHART_PERIOD_CSS = `
.sp-chart__period{position:relative;z-index:3;display:inline-flex;align-items:center;flex-shrink:0}
.sp-chart__period-btn{display:inline-flex;align-items:center;gap:4px;height:28px;max-width:220px;padding:0 10px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;color:#6b7280;font:inherit;font-size:12px;font-weight:500;line-height:26px;cursor:pointer}
.sp-chart__period-btn:hover,.sp-chart__period.is-open .sp-chart__period-btn{border-color:#d1d5db;background:#fafafa;color:#374151}
.sp-chart__period-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-chart__period-caret{display:inline-flex;align-items:center;opacity:.7;transition:transform .15s ease}
.sp-chart__period-caret svg{width:10px;height:10px}
.sp-chart__period.is-open .sp-chart__period-caret{transform:rotate(180deg)}
.sp-chart__period-menu{position:fixed;z-index:1080;min-width:168px;padding:4px;border:1px solid #eceef2;border-radius:12px;background:#fff;box-shadow:0 8px 24px rgba(16,24,40,.16)}
.sp-chart__period-menu[hidden]{display:none}
.sp-chart__period-option{display:block;width:100%;padding:8px 12px;border:0;border-radius:8px;background:transparent;color:#374151;font:inherit;font-size:13px;font-weight:500;line-height:1.2;text-align:left;cursor:pointer}
.sp-chart__period-option:hover,.sp-chart__period-option.is-selected{background:#f3f4f6;color:#111}
.widget.sp-chart.is-period-loading .widget-body,.widget.dashboard-widget-box.is-period-loading .widget-body{opacity:.45;pointer-events:none}
`;

const HOURS_TABLE_CSS = `
.sp-dash-hours{grid-column:1/-1;width:100%;max-width:100%;min-width:0;overflow:visible}
body.staff-pro-alive #page-dashboard-view .dashboard-graph:has(.sp-dash-hours){display:flex;flex-direction:column;align-items:stretch;overflow:visible}
.sp-hours__toolbar{position:relative;z-index:6;overflow:visible}
.sp-hours__field{position:relative;min-width:188px}
.sp-hours__field .sp-dash-select__btn{min-width:188px}
.sp-hours__field .sp-dash-select__menu{left:0;right:auto;max-height:260px;overflow-y:auto}
.sp-dash-select__search{display:block;width:100%;margin:0 0 4px;padding:8px 12px;border:0;border-bottom:1px solid rgba(22,103,140,.18);border-radius:8px 8px 0 0;background:#fff;color:#16678c;font:inherit;font-size:13px}
.sp-hours__table-wrap{min-width:0;max-height:560px;overflow:auto}
.sp-hours__list{max-height:none!important;overflow:visible!important}
.sp-hours__table-head{position:sticky;top:0;z-index:2;background:#fff}
.sp-hours__table-head,.sp-hours__row-main,.sp-hours__group-head{width:100%;min-width:0!important;grid-template-columns:minmax(72px,1.2fr) minmax(56px,.8fr) repeat(2,minmax(48px,.55fr)) minmax(52px,.6fr) repeat(2,minmax(52px,.65fr)) minmax(64px,.75fr) minmax(56px,.65fr) minmax(64px,.75fr) minmax(44px,.5fr)!important}
.sp-hours--hide-salary.sp-hours--hide-ss .sp-hours__table-head,.sp-hours--hide-salary.sp-hours--hide-ss .sp-hours__row-main,.sp-hours--hide-salary.sp-hours--hide-ss .sp-hours__group-head{grid-template-columns:minmax(72px,1.2fr) minmax(56px,.8fr) repeat(2,minmax(48px,.55fr)) minmax(52px,.6fr) repeat(2,minmax(52px,.65fr)) minmax(44px,.5fr)!important}
.sp-hours--hide-salary:not(.sp-hours--hide-ss) .sp-hours__table-head,.sp-hours--hide-salary:not(.sp-hours--hide-ss) .sp-hours__row-main,.sp-hours--hide-salary:not(.sp-hours--hide-ss) .sp-hours__group-head{grid-template-columns:minmax(72px,1.2fr) minmax(56px,.8fr) repeat(2,minmax(48px,.55fr)) minmax(52px,.6fr) repeat(2,minmax(52px,.65fr)) minmax(56px,.65fr) minmax(44px,.5fr)!important}
.sp-hours--hide-ss:not(.sp-hours--hide-salary) .sp-hours__table-head,.sp-hours--hide-ss:not(.sp-hours--hide-salary) .sp-hours__row-main,.sp-hours--hide-ss:not(.sp-hours--hide-salary) .sp-hours__group-head{grid-template-columns:minmax(72px,1.2fr) minmax(56px,.8fr) repeat(2,minmax(48px,.55fr)) minmax(52px,.6fr) repeat(2,minmax(52px,.65fr)) minmax(64px,.75fr) minmax(64px,.75fr) minmax(44px,.5fr)!important}
.sp-hours__gross,.sp-hours__ss,.sp-hours__net{overflow:visible;text-align:right;text-overflow:unset;font-variant-numeric:tabular-nums}
`;

const PAYROLL_TABLE_CSS = `
.sp-dash-payroll .sp-payroll__table-head,.sp-dash-payroll .sp-payroll__row{display:grid!important;grid-template-columns:minmax(0,2.1fr) minmax(0,1.3fr) minmax(0,1.5fr) minmax(92px,.9fr)!important;justify-content:stretch!important;justify-items:start!important;align-items:center!important;column-gap:16px!important;width:100%!important;min-width:0!important;box-sizing:border-box!important;padding-left:4px!important;padding-right:4px!important}
.sp-dash-payroll .sp-payroll__row{appearance:none!important;margin:0!important;padding-top:12px!important;padding-bottom:12px!important;border:0!important;background:transparent!important;font:inherit!important;line-height:inherit!important;color:inherit!important;text-align:left!important;cursor:pointer}
.sp-dash-payroll .sp-payroll__table-head .sp-payroll__agent,.sp-dash-payroll .sp-payroll__table-head .sp-payroll__hours,.sp-dash-payroll .sp-payroll__table-head .sp-payroll__date,.sp-dash-payroll .sp-payroll__table-head .sp-payroll__status{display:block!important;width:100%;padding:0!important;background:transparent!important;font-size:inherit!important;font-weight:inherit!important;letter-spacing:inherit!important;text-transform:inherit!important;color:inherit!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sp-dash-payroll .sp-payroll__hours,.sp-dash-payroll .sp-payroll__date,.sp-dash-payroll .sp-payroll__status{justify-self:start!important;text-align:left}
`;

const PAYROLL_BOARD_CSS = `
body.staff-pro-alive #page-dashboard-view.sp-dash--payroll .layout-main-section,body.staff-pro-alive #page-dashboard-view.sp-dash--payroll .dashboard{overflow:visible}
.sp-payroll-board{display:flex;flex-direction:column;gap:16px;margin:0 0 24px;width:100%;max-width:100%;min-width:0;overflow:visible}
.sp-paydash__toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;position:relative;z-index:8;overflow:visible}
.sp-paydash__title{margin:0;font-size:22px;font-weight:700;letter-spacing:-.03em;color:#111}
.sp-paydash__actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;overflow:visible}
.sp-paydash__range{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 6px 0 14px;border:1px solid #e3e6ea;border-radius:999px;background:#fff;color:#111;overflow:visible}
.sp-paydash__range-icon{display:inline-flex;color:#6b7280}
.sp-paydash__range-icon svg{width:14px;height:14px}
.sp-paydash__range .sp-dash-select{min-width:0}
.sp-paydash__range .sp-dash-select__btn{height:36px;min-width:210px;padding:0 10px 0 0;border:0;background:transparent;box-shadow:none;font-size:13px;font-weight:500}
.sp-paydash__range .sp-dash-select__menu{z-index:1080;min-width:260px;max-height:280px;overflow-y:auto;right:auto}
.sp-paydash__dates{position:relative}
.sp-paydash__dates-btn{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;padding:0;border:1px solid #e3e6ea;border-radius:999px;background:#fff;color:#111;cursor:pointer}
.sp-paydash__dates-btn svg{width:16px;height:16px}
.sp-paydash__dates-btn:hover,.sp-paydash__dates.is-open .sp-paydash__dates-btn{background:#f7f8fa}
.sp-paydash__dates-menu{position:absolute;top:calc(100% + 6px);right:0;z-index:1080;display:flex;flex-direction:column;gap:8px;min-width:220px;padding:12px;border:1px solid #e3e6ea;border-radius:12px;background:#fff;box-shadow:0 8px 24px rgba(16,24,40,.08)}
.sp-paydash__dates-menu[hidden]{display:none}
.sp-paydash__dates-field{display:flex;flex-direction:column;gap:4px;margin:0;color:#6b7280;font-size:12px;font-weight:600}
.sp-paydash__dates-field input{height:34px;padding:0 10px;border:1px solid #e3e6ea;border-radius:8px;background:#fff;color:#111;font:inherit;font-size:13px;font-weight:500}
.sp-paydash__dates-apply{height:34px;border:0;border-radius:8px;background:#111;color:#fff;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.sp-paydash__export,.sp-paydash__filter-btn{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 14px;border:1px solid #e3e6ea;border-radius:999px;background:#fff;color:#111;font:inherit;font-size:13px;font-weight:500;cursor:pointer}
.sp-paydash__export svg,.sp-paydash__new svg{width:14px;height:14px}
.sp-paydash__new{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 16px;border:0;border-radius:999px;background:#f0c14a;color:#111;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.sp-paydash__new:hover{background:#e8b53a}
.sp-paydash__kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.sp-paydash__kpi{display:flex;align-items:center;gap:12px;min-height:88px;padding:16px 18px;border:1px solid #e3e6ea;border-radius:16px;background:#fff;box-shadow:0 1px 2px rgba(16,24,40,.04)}
.sp-paydash__kpi-icon{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:#f4f6f8;color:#0f1b2d;flex-shrink:0}
.sp-paydash__kpi-icon svg{width:18px;height:18px}
.sp-paydash__kpi-copy{display:flex;flex-direction:column;gap:4px;min-width:0}
.sp-paydash__kpi-value-row{display:flex;align-items:center;gap:8px}
.sp-paydash__kpi-value{font-size:22px;font-weight:700;letter-spacing:-.04em;line-height:1;color:#111}
.sp-paydash__kpi-change{display:inline-flex;align-items:center;gap:2px;font-size:12px;font-weight:600;color:#9aa3af}
.sp-paydash__kpi-change.is-up{color:#16a34a}
.sp-paydash__kpi-change.is-down{color:#ef4444}
.sp-paydash__kpi-label{font-size:13px;color:#6b7280}
.sp-paydash__charts{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:12px}
.sp-paydash__card{padding:18px 20px 16px;border:1px solid #e3e6ea;border-radius:16px;background:#fff;box-shadow:0 1px 2px rgba(16,24,40,.04);min-width:0}
.sp-paydash__card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:8px}
.sp-paydash__card-title{margin:0;font-size:15px;font-weight:600;color:#111}
.sp-paydash__card-total{margin:0;font-size:26px;font-weight:700;letter-spacing:-.04em;line-height:1.1;color:#111}
.sp-paydash__card-change{margin:6px 0 0;font-size:12px;font-weight:600;color:#16a34a}
.sp-paydash__card-change.is-down{color:#ef4444}
.sp-paydash__card-change.is-flat{color:#9aa3af}
.sp-paydash__legend{display:flex;align-items:center;gap:14px;color:#6b7280;font-size:12px;font-weight:500;white-space:nowrap}
.sp-paydash__legend i{display:inline-block;width:8px;height:8px;margin-right:6px;border-radius:50%;background:#f0c14a;vertical-align:middle}
.sp-paydash__legend i.is-bonus{background:#1f2937}
.sp-paydash__chart{width:100%;height:220px;margin-top:8px}
.sp-paydash__chart svg{width:100%;height:100%;display:block}
.sp-paydash__empty-chart{display:flex;align-items:center;justify-content:center;height:220px;color:#9aa3af;font-size:13px}
.sp-paydash__list-card{padding:16px 18px 10px;border:1px solid #e3e6ea;border-radius:16px;background:#fff;box-shadow:0 1px 2px rgba(16,24,40,.04)}
.sp-paydash__list-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.sp-paydash__list-title{margin:0;font-size:15px;font-weight:600;color:#111}
.sp-paydash__list-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.sp-paydash__search{position:relative;display:flex;align-items:center;flex:1 1 240px;min-width:220px;height:38px;padding:0 34px 0 36px;border:1px solid #e3e6ea;border-radius:999px;background:#f7f8fa}
.sp-paydash__search-icon{position:absolute;left:12px;display:inline-flex;color:#9aa3af}
.sp-paydash__search-input{width:100%;border:0;background:transparent;color:#111;font:inherit;font-size:13px;outline:none}
.sp-paydash__search-clear{position:absolute;right:8px;width:22px;height:22px;border:0;border-radius:50%;background:transparent;color:#9aa3af;font-size:16px;cursor:pointer}
.sp-paydash__filter{position:relative}
.sp-paydash__filter-menu{position:absolute;top:calc(100% + 6px);right:0;z-index:20;min-width:160px;padding:6px;border:1px solid #e3e6ea;border-radius:12px;background:#fff;box-shadow:0 8px 24px rgba(16,24,40,.08)}
.sp-paydash__filter-menu[hidden]{display:none}
.sp-paydash__filter-option{display:block;width:100%;padding:8px 10px;border:0;border-radius:8px;background:transparent;color:#111;font:inherit;font-size:13px;text-align:left;cursor:pointer}
.sp-paydash__filter-option:hover,.sp-paydash__filter-option.is-selected{background:#f4f6f8}
.sp-paydash__table-wrap{overflow-x:auto}
.sp-paydash__table-head,.sp-paydash__row{display:grid;grid-template-columns:28px minmax(150px,1.4fr) minmax(100px,.95fr) minmax(130px,.85fr) minmax(84px,.6fr) minmax(88px,.75fr) minmax(76px,.65fr) minmax(120px,.9fr) minmax(88px,.75fr) 36px;gap:12px;align-items:center;width:100%;min-width:1180px}
.sp-paydash--hide-ss .sp-paydash__table-head,.sp-paydash--hide-ss .sp-paydash__row{grid-template-columns:28px minmax(150px,1.4fr) minmax(100px,.95fr) minmax(130px,.85fr) minmax(84px,.6fr) minmax(88px,.75fr) minmax(76px,.65fr) minmax(88px,.75fr) 36px;min-width:1060px}
.sp-paydash__table-head{padding:10px 8px;color:#9aa3af;font-size:12px;font-weight:600}
.sp-paydash__row{padding:12px 8px;border:0;border-top:1px solid #eef1f4;background:transparent;font:inherit;font-size:13px;color:#111;text-align:left;cursor:pointer}
.sp-paydash__row:hover{background:#fafbfc}
.sp-paydash__check{width:16px;height:16px;margin:0;accent-color:#f0c14a}
.sp-paydash__agent{display:flex;align-items:center;gap:10px;min-width:0}
.sp-paydash__avatar{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;overflow:hidden;background:#eef2f6;flex-shrink:0}
.sp-paydash__avatar .sp-celebrations__avatar-img,.sp-paydash__avatar .sp-celebrations__avatar-fallback{width:100%;height:100%;font-size:11px}
.sp-paydash__name,.sp-paydash__dept,.sp-paydash__date{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-paydash__money{font-variant-numeric:tabular-nums;white-space:nowrap}
.sp-paydash__status{display:inline-flex;align-items:center;justify-content:center;min-height:22px;padding:2px 10px;border-radius:999px;background:#f3f4f6;color:#6b7280;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap}
.sp-paydash__status.is-paid{background:#e8f8ef;color:#16a34a}
.sp-paydash__status.is-pending{background:#fce8c8;color:#c9892e}
.sp-paydash__status.is-unpaid,.sp-paydash__status.is-ready{background:#fdecec;color:#ef4444}
.sp-paydash__more{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border:0;border-radius:8px;background:transparent;color:#9aa3af;cursor:pointer}
.sp-paydash__more svg{width:16px;height:16px}
.sp-paydash__empty{padding:28px 8px;text-align:center;color:#6b7280;font-size:13px}
.sp-paydash__list.is-loading{opacity:.55}
.sp-paydash__pager{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 4px 6px}
.sp-paydash__pager-label{font-size:13px;color:#6b7280}
.sp-paydash__pager-btn{height:32px;padding:0 12px;border:1px solid #e3e6ea;border-radius:8px;background:#fff;color:#111;font:inherit;font-size:13px;cursor:pointer}
.sp-paydash__pager-btn:disabled{opacity:.4;cursor:default}
@media (max-width:768px){
.sp-paydash__kpis{grid-template-columns:1fr}
.sp-paydash__charts{grid-template-columns:1fr}
.sp-paydash__toolbar{justify-content:stretch}
.sp-paydash__table-head{display:none}
.sp-paydash__row{grid-template-columns:1fr 1fr;min-width:0;gap:8px 12px}
}
`;

const LIST_META_CSS = `
.frappe-list .list-row-head > .level-right,
.frappe-list .list-row > .level-right,
.frappe-list .list-row-head .level-right,
.frappe-list .list-row .level-right,
.frappe-list .list-count,
.frappe-list .list-liked-by-me,
.frappe-list .list-row-activity,
.frappe-list .list-row-likes,
.result-list .list-row-head > .level-right,
.result-list .list-row > .level-right,
.result-list .list-count,
.result-list .list-row-activity,
.result-list .list-row-likes,
.page-container[id^="page-List/"] .list-row-head > .level-right,
.page-container[id^="page-List/"] .list-row > .level-right {
	display:none!important;
	width:0!important;
	min-width:0!important;
	max-width:0!important;
	padding:0!important;
	margin:0!important;
	overflow:hidden!important;
	visibility:hidden!important;
	pointer-events:none!important;
	border:0!important;
	flex:0 0 0!important;
}
.sp-agent-import-dialog .modal-dialog{max-width:960px}
.sp-agent-import-dialog .modal-body{max-height:min(70vh,720px);overflow:auto}
.sp-agent-import-dialog .section-head,
.sp-agent-import-dialog .frappe-control[data-fieldname="body"]> .clearfix,
.sp-agent-import-dialog .frappe-control[data-fieldname="body"]> .clearfix label,
.sp-agent-import-dialog .frappe-control[data-fieldname="body"]> label,
.sp-agent-import-dialog .frappe-control[data-fieldname="body"] .help-box{display:none}
.sp-agent-import{font-size:13px;color:#111}
.sp-agent-import__help,.sp-agent-import__hint{margin:0 0 12px;line-height:1.45;color:#6b7280}
.sp-agent-import__section{margin-bottom:12px}
.sp-agent-import__section-title{margin-bottom:6px;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#6b7280}
.sp-agent-import__chips{display:flex;flex-wrap:wrap;gap:6px}
.sp-agent-import__chip{display:inline-flex;align-items:center;padding:3px 8px;border-radius:999px;background:#eef2f6;color:#374151;font-size:12px}
.sp-agent-import__chip.is-required{background:#0f1b2d;color:#fff}
.sp-agent-import__actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:4px 0 12px}
.sp-agent-import__file-name{color:#6b7280}
.sp-agent-import__table-wrap{max-height:320px;overflow:auto;border:1px solid #e3e6ea;border-radius:8px}
.sp-agent-import__table{width:100%;margin:0;border-collapse:collapse;font-size:12px}
.sp-agent-import__table th,.sp-agent-import__table td{padding:7px 8px;border-bottom:1px solid #eef1f6;text-align:left;vertical-align:top;white-space:nowrap}
.sp-agent-import__table th{position:sticky;top:0;background:#f8fafc;font-weight:700}
.sp-agent-import-dialog .btn-primary{background:#11a5dd!important;border-color:#11a5dd!important;color:#fff!important}
`;

function inject_dash_css() {
	let style = document.getElementById("staff-pro-dash-css");
	if (!style) {
		style = document.createElement("style");
		style.id = "staff-pro-dash-css";
		document.head.appendChild(style);
	}
	if (style.textContent !== DASH_PILL_CSS) {
		style.textContent = DASH_PILL_CSS;
	}
	let listMetaStyle = document.getElementById("staff-pro-list-meta-css");
	if (!listMetaStyle) {
		listMetaStyle = document.createElement("style");
		listMetaStyle.id = "staff-pro-list-meta-css";
		document.head.appendChild(listMetaStyle);
	}
	if (listMetaStyle.textContent !== LIST_META_CSS) {
		listMetaStyle.textContent = LIST_META_CSS;
	}
	let kpiStyle = document.getElementById("staff-pro-kpi-css");
	if (!kpiStyle) {
		kpiStyle = document.createElement("style");
		kpiStyle.id = "staff-pro-kpi-css";
		document.head.appendChild(kpiStyle);
	}
	if (kpiStyle.textContent !== KPI_CARD_CSS) {
		kpiStyle.textContent = KPI_CARD_CSS;
	}
	let chartPeriodStyle = document.getElementById("staff-pro-chart-period-css");
	if (!chartPeriodStyle) {
		chartPeriodStyle = document.createElement("style");
		chartPeriodStyle.id = "staff-pro-chart-period-css";
		document.head.appendChild(chartPeriodStyle);
	}
	if (chartPeriodStyle.textContent !== CHART_PERIOD_CSS) {
		chartPeriodStyle.textContent = CHART_PERIOD_CSS;
	}
	let hoursStyle = document.getElementById("staff-pro-hours-css");
	if (!hoursStyle) {
		hoursStyle = document.createElement("style");
		hoursStyle.id = "staff-pro-hours-css";
		document.head.appendChild(hoursStyle);
	}
	if (hoursStyle.textContent !== HOURS_TABLE_CSS) {
		hoursStyle.textContent = HOURS_TABLE_CSS;
	}
	let payrollStyle = document.getElementById("staff-pro-payroll-css");
	if (!payrollStyle) {
		payrollStyle = document.createElement("style");
		payrollStyle.id = "staff-pro-payroll-css";
		document.head.appendChild(payrollStyle);
	}
	if (payrollStyle.textContent !== PAYROLL_TABLE_CSS) {
		payrollStyle.textContent = PAYROLL_TABLE_CSS;
	}
	let payrollBoardStyle = document.getElementById("staff-pro-payroll-board-css");
	if (!payrollBoardStyle) {
		payrollBoardStyle = document.createElement("style");
		payrollBoardStyle.id = "staff-pro-payroll-board-css";
		document.head.appendChild(payrollBoardStyle);
	}
	if (payrollBoardStyle.textContent !== PAYROLL_BOARD_CSS) {
		payrollBoardStyle.textContent = PAYROLL_BOARD_CSS;
	}
}

function patch_list_view_meta() {
	const proto = window.frappe?.views?.ListView?.prototype;
	if (!proto || proto._staff_pro_hide_list_meta) return;
	proto._staff_pro_hide_list_meta = true;

	proto.get_meta_html = function () {
		return "";
	};

	if (typeof proto.render_count === "function") {
		proto.render_count = function () {};
	}

	if (typeof proto.get_header_html_skeleton === "function") {
		const original = proto.get_header_html_skeleton;
		proto.get_header_html_skeleton = function (left = "", _right = "") {
			return original.call(this, left, "");
		};
	}
}

const HOURS_SORT_COLUMNS = [
	["employee_name", "Full Name"],
	["attendance_date", "Date"],
	["in_time", "In"],
	["out_time", "Out"],
	["working_hours", "Hours"],
	["status", "Status"],
	["shift", "Shift"],
	["daily_pay", "Gross"],
	["week_ss", "SS"],
	["net_daily_pay", "Net"],
];
const HOURS_DEFAULT_SORT = { field: "attendance_date", order: "desc" };

function hours_pay_fields() {
	return window.hrms?.role_access?.pay_fields
		? hrms.role_access.pay_fields()
		: { salary: true, ss: true, billing: true };
}

function hours_sort_columns() {
	const flags = hours_pay_fields();
	return HOURS_SORT_COLUMNS.filter(([field]) => {
		if (field === "daily_pay" || field === "net_daily_pay") return flags.salary;
		if (field === "week_ss") return flags.ss;
		return true;
	});
}

const kpi_sparkline_cache = {};
let kpi_sparkline_request = null;

const DASHBOARDS = {
	"Human Resource": {
		kicker: __("People"),
		subtitle: __("Add agents, see who's celebrating, and check upcoming payroll."),
		empty_text: __("Use the shortcuts above to add agents or open the roster."),
		create_label: __("Add Agent"),
		create_action: "add-agent",
		pills: [
			{ label: __("Add Agent"), icon: "userPlus", hue: "#11A5DD", action: "add-agent" },
			{ label: __("Import Agents"), icon: "upload", hue: "#11A5DD", action: "import-employee" },
			{ label: __("Agents"), icon: "users", hue: "#90BA93", route: ["List", "Employee", "Image"] },
			{ label: __("Who Is In"), icon: "clock", hue: "#11A5DD", route: ["in-out-today"] },
			{ label: __("New Hire Onboarding"), icon: "spark", hue: "#11A5DD", route: ["List", "Employee Onboarding"] },
			{ label: __("Offboarding"), icon: "userMinus", hue: "#16678C", route: ["List", "Employee Separation"] },
			{ label: __("Employee Requests"), icon: "inbox", hue: "#11A5DD", route: ["List", "HR Request"] },
			{ label: __("Concerns"), icon: "alert", hue: "#205B76", route: ["List", "Employee Grievance"] },
		],
	},
	"Data Analytics": {
		kicker: __("People"),
		subtitle: __("Headcount, hiring, and movement across the company."),
		empty_text: __("Add employees and these cards fill with live hiring, exits, and diversity."),
		create_label: __("Add Agent"),
		create_action: "add-agent",
		pills: [
			{ label: __("Add Agent"), icon: "userPlus", hue: "#11A5DD", action: "add-agent" },
			{ label: __("Agents"), icon: "users", hue: "#90BA93", route: ["List", "Employee", "Image"] },
			{ label: __("Headcount Analytics"), icon: "chart", hue: "#11A5DD", route: ["query-report", "Employee Analytics"] },
		],
	},
	Attendance: {
		kicker: __("Time"),
		subtitle: __("Today's hours, who's in, and the rest of the Time tools."),
		empty_text: __("Add an entry or clock in and today's hours show up here."),
		create_label: __("Add Entry"),
		create_action: "add-entry",
		pills: [
			{ label: __("Hours"), icon: "clock", hue: "#11A5DD", action: "scroll-hours" },
			{ label: __("List View"), icon: "list", hue: "#11A5DD", route: ["list-view"] },
			{ label: __("Day View"), icon: "calendar", hue: "#11A5DD", route: ["day-view"] },
			{ label: __("Attendance Calendar"), icon: "calendar", hue: "#11A5DD", route: ["List", "Attendance", "Calendar"] },
			{ label: __("Who Is In"), icon: "clock", hue: "#11A5DD", route: ["in-out-today"] },
			{ label: __("Punch Audit"), icon: "mapPin", hue: "#16678C", route: ["punch-audit"] },
			{ label: __("Clock In/Out"), icon: "check", hue: "#90BA93", action: "add-entry" },
			{ label: __("Approvals"), icon: "file", hue: "#16678C", route: ["approvals"] },
			{ label: __("Paid Time Off"), icon: "calendar", hue: "#90BA93", route: ["paid-time-off"] },
			{ label: __("PTO Balance"), icon: "chart", hue: "#11A5DD", route: ["query-report", "Employee Leave Balance"] },
		],
	},
	Payroll: {
		kicker: __("Payroll"),
		subtitle: __("Salary structures, payouts, and incentives at a glance."),
		empty_text: __("Create a salary structure and this page starts showing outflow and coverage."),
		create_label: __("New Salary Structure"),
		create_doctype: "Salary Structure",
		pills: [
			{ label: __("Pay Structure"), icon: "briefcase", hue: "#90BA93", route: ["List", "Salary Structure"] },
			{ label: __("Incentives"), icon: "spark", hue: "#11A5DD", route: ["List", "Employee Incentive"] },
		],
	},
	"SS and Taxes": {
		kicker: __("SS and Taxes"),
		subtitle: __("Social Security contributions by week, team, and agent."),
		empty_text: __("Run payroll and employee and employer SS amounts appear here."),
		create_label: __("Open Social Security"),
		create_doctype: "Salary Slip",
		pills: [
			{ label: __("Social Security"), icon: "file", hue: "#0f766e", route: ["query-report", "Social Security Deductions"] },
			{ label: __("SS Contribution Table"), icon: "briefcase", hue: "#11A5DD", route: ["List", "Social Security Contribution Table"] },
		],
	},
	Recruitment: {
		kicker: __("Talent"),
		subtitle: __("Open roles, pipeline health, and how fast you hire."),
		empty_text: __("Post a job opening and applicants, offers, and time-to-fill appear here."),
		create_label: __("New Job Opening"),
		create_action: "add-job",
		pills: [
			{ label: __("Open Positions"), icon: "briefcase", hue: "#11A5DD", route: ["List", "Job Opening"] },
			{ label: __("Candidates"), icon: "users", hue: "#11A5DD", route: ["List", "Job Applicant"] },
			{ label: __("Offer Letters"), icon: "spark", hue: "#90BA93", route: ["List", "Job Offer"] },
			{ label: __("Interviews"), icon: "calendar", hue: "#11A5DD", route: ["List", "Interview"] },
		],
	},
};

const LIST_EMPTY = {
	Employee: {
		title: __("No people on the roster yet"),
		text: __("Add your first employee and Staff Pro starts tracking headcount, hiring, and org structure."),
		button: __("Add Agent"),
		action: "add-agent",
	},
	Attendance: {
		title: __("No attendance recorded"),
		text: __("Mark today's attendance or import check-ins to see who is present, late, or away."),
		button: __("Add Entry"),
		action: "add-entry",
	},
	"Employee Checkin": {
		title: __("No check-ins yet"),
		text: __("The first check-in turns this list into a live time clock."),
		button: __("Add Entry"),
		action: "add-entry",
	},
	"Job Opening": {
		title: __("No open roles"),
		text: __("Create a job opening and the talent pipeline starts here."),
		button: __("New Job Opening"),
		action: "add-job",
	},
	"Salary Slip": {
		title: __("No salary slips yet"),
		text: __("Payroll runs on the schedule set in Payroll Settings. Slips land here after each run."),
		button: __("Open Payroll Entry"),
		route: ["List", "Payroll Entry"],
	},
	"Payroll Entry": {
		title: __("Payroll runs on a schedule"),
		text: __("Entries are created automatically every 10 days, or however often you set in Payroll Settings. You can still add one by hand if you need to."),
		button: __("Open Payroll Settings"),
		route: ["Form", "Payroll Settings"],
	},
};

const DASHBOARD_ALIASES = {
	Workforce: "Human Resource",
	People: "Human Resource",
	Time: "Attendance",
	Pay: "Payroll",
	Talent: "Recruitment",
	"SS and Taxes": "SS and Taxes",
};

function dashboard_name() {
	const route = frappe.get_route?.() || [];
	if (route[0] === "dashboard-view" || route[0] === "dashboard") {
		const name = route[1] || "";
		return DASHBOARD_ALIASES[name] || name;
	}
	return "";
}

function dashboard_config() {
	const name = dashboard_name();
	return DASHBOARDS[name] || {
		kicker: name || __("Dashboard"),
		subtitle: __("A live snapshot of this area."),
		empty_text: __("Add records and the numbers and charts will fill in."),
		create_label: __("Get started"),
		create_doctype: "Employee",
		pills: [],
	};
}

function escape_html(text) {
	const esc = frappe.utils && frappe.utils.escape_html;
	if (typeof esc === "function" && esc !== escape_html) return esc(text);
	return $("<div>").text(text || "").html();
}

function go(route, route_options) {
	if (!route) return;
	if (route_options && typeof route_options === "object") {
		frappe.route_options = Object.assign({}, frappe.route_options || {}, route_options);
	}
	if (typeof route === "string") {
		frappe.set_route(route);
		return;
	}
	frappe.set_route(...route);
}

function new_doc(doctype) {
	if (!doctype) return;
	if (frappe.new_doc) {
		frappe.new_doc(doctype);
		return;
	}
	frappe.set_route("Form", doctype, "new");
}

function start_action(cfg) {
	if (run_named_action(cfg.create_action)) return;
	if (cfg.create_doctype) {
		new_doc(cfg.create_doctype);
		return;
	}
	go(cfg.create_route);
}

function run_named_action(action) {
	if (action === "add-agent") {
		hrms.desk_simple.open_add_agent();
		return true;
	}
	if (action === "add-job") {
		hrms.desk_simple.open_add_job_opening();
		return true;
	}
	if (action === "add-entry") {
		open_hours_add_entry();
		return true;
	}
	return false;
}

function open_import_employee() {
	frappe.provide("hrms");
	if (typeof hrms.open_import_agents === "function") {
		hrms.open_import_agents();
		return;
	}
	const dialog = new frappe.ui.Dialog({
		title: __("Import Agents"),
		size: "large",
		fields: [{ fieldtype: "HTML", fieldname: "body" }],
	});
	dialog.$wrapper.addClass("sp-agent-import-dialog");
	dialog.show();
	$(dialog.fields_dict.body.wrapper).html(
		`<div class="sp-agent-import"><p>${escape_html(__("The import popup is still loading. Refresh this page and try again."))}</p></div>`,
	);
}

function is_import_agents_pill(node) {
	if (!node || !node.closest) return false;
	const pill = node.closest(".sp-dash-pill");
	if (!pill) return false;
	if (pill.getAttribute("data-action") === "import-employee") return true;
	const label = (pill.querySelector(".sp-dash-pill__label")?.textContent || pill.textContent || "")
		.replace(/\s+/g, " ")
		.trim();
	return label === "Import Agents" || label === __("Import Agents");
}

function bind_import_agents_intercept() {
	if (document.documentElement._spImportAgentsIntercept) return;
	document.documentElement._spImportAgentsIntercept = true;
	document.addEventListener(
		"click",
		(event) => {
			if (!is_import_agents_pill(event.target)) return;
			event.preventDefault();
			event.stopPropagation();
			event.stopImmediatePropagation();
			open_import_employee();
		},
		true,
	);
}

function open_hours_add_entry() {
	if (hrms.time?.show_add_entry_dialog) {
		const $panel = $(".sp-dash-hours").first();
		hrms.time.show_add_entry_dialog($panel.length ? hours_listview_stub($panel) : null);
		return;
	}
	hrms.time?.go_attendance_portal?.();
}

function open_inout_clock_entry($widget) {
	if (!hrms.time?.show_add_entry_dialog) {
		hrms.time?.go_attendance_portal?.();
		return;
	}
	const department = inout_department_value($widget);
	const preset = department && department !== inout_none_department() ? department : "";
	hrms.time.show_add_entry_dialog(
		{
			doctype: "Attendance",
			refresh() {
				load_inout($widget);
				const $hours = $(".sp-dash-hours").first();
				if ($hours.length) load_hours($hours);
				$(".sp-dash-home .sp-attendance-board").each(function () {
					load_attendance_board($(this));
				});
			},
			filter_area: {
				get() {
					return preset ? [["Attendance", "department", "=", preset]] : [];
				},
			},
			page: { wrapper: $widget, page_form: $widget.find(".sp-dash-panel__filters") },
		},
		{ department: preset },
	);
}

function run_pill(pill) {
	if (!pill) return;
	if (pill.action === "import-employee") {
		open_import_employee();
		return;
	}
	if (pill.action === "scroll-hours") {
		const node = document.querySelector(".sp-dash-hours");
		if (node) {
			node.scrollIntoView({ behavior: "smooth", block: "start" });
			return;
		}
		go(["dashboard-view", "Attendance"]);
		return;
	}
	if (pill.action === "add-entry" || pill.action === "add-agent" || pill.action === "add-job") {
		run_named_action(pill.action);
		return;
	}
	if (pill.url) {
		window.location.href = pill.url;
		return;
	}
	if (pill.doctype) {
		new_doc(pill.doctype);
		return;
	}
	go(pill.route, pill.route_options);
}

function page_root() {
	const route = frappe.get_route?.() || [];
	if (route[0] === "dashboard-view" || route[0] === "dashboard") {
		return $(
			"#page-dashboard-view, #page-dashboard, .page-container[data-page-route='dashboard-view'], .page-container[data-page-route='dashboard']"
		).first();
	}
	if (route[0] === "List") {
		return $(".page-container[id^='page-List/']").filter(":visible").first();
	}
	return $("#page-Workspaces").filter(":visible").first();
}

const CELEBRATION_PERIODS = {
	weekly: __("Weekly"),
	monthly: __("Monthly"),
	yearly: __("Yearly"),
};

const CELEBRATION_TYPES = {
	all: __("All"),
	birthday: __("Birthdays"),
	anniversary: __("Anniversaries"),
};

const ATTENDANCE_PAGE_SIZE = 10;
const PAYROLL_PAGE_SIZE = 10;
const PAYROLL_STATUS_FILTERS = [
	{ value: "all", label: __("All statuses") },
	{ value: "paid", label: __("Paid") },
	{ value: "pending", label: __("Pending") },
	{ value: "unpaid", label: __("Not Paid") },
];
const ATTENDANCE_STATUS_FILTERS = [
	{ value: "all", label: __("All Statuses") },
	{ value: "present", label: __("Present") },
	{ value: "late", label: __("Late") },
	{ value: "absent", label: __("Absent") },
];

function dash_select_html({ className, variant, label, options, value }) {
	const selected = options.find((opt) => opt.value === value) || options[0];
	return `
		<div class="sp-dash-select sp-dash-select--${escape_html(variant)}">
			<select class="${escape_html(className)}" tabindex="-1" aria-hidden="true">
				${options
					.map(
						(opt) =>
							`<option value="${escape_html(opt.value)}"${opt.value === selected.value ? " selected" : ""}>${escape_html(opt.label)}</option>`,
					)
					.join("")}
			</select>
			<button type="button" class="sp-dash-select__btn sp-dash-panel__select sp-dash-panel__select--${escape_html(variant)}" aria-haspopup="listbox" aria-expanded="false" aria-label="${escape_html(label)}">${escape_html(selected.label)}</button>
			<div class="sp-dash-select__menu" hidden role="listbox" aria-label="${escape_html(label)}">
				${options
					.map((opt) => {
						const isSelected = opt.value === selected.value;
						return `<button type="button" class="sp-dash-select__option${isSelected ? " is-selected" : ""}" role="option" data-value="${escape_html(opt.value)}" aria-selected="${isSelected ? "true" : "false"}">${escape_html(opt.label)}</button>`;
					})
					.join("")}
			</div>
		</div>
	`;
}

function close_dash_selects($except) {
	$(".sp-dash-select")
		.not($except || $())
		.each(function () {
			const $wrap = $(this);
			$wrap.removeClass("is-open");
			$wrap.find(".sp-dash-select__menu").prop("hidden", true);
			$wrap.find(".sp-dash-select__btn").attr("aria-expanded", "false");
			$wrap.children(".sp-dash-select__menu").css({ top: "", left: "", minWidth: "", position: "" });
		});
}

function place_dash_select_menu($wrap) {
	const $btn = $wrap.children(".sp-dash-select__btn");
	const $menu = $wrap.children(".sp-dash-select__menu");
	if (!$btn.length || !$menu.length || $menu.prop("hidden")) return;
	const rect = $btn[0].getBoundingClientRect();
	const width = Math.max(rect.width, 240);
	const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
	$menu.css({
		position: "fixed",
		top: rect.bottom + 6,
		left,
		right: "auto",
		minWidth: width,
		zIndex: 1080,
	});
	const menuH = $menu.outerHeight() || 0;
	if (rect.bottom + 6 + menuH > window.innerHeight - 8) {
		$menu.css("top", Math.max(8, rect.top - menuH - 6));
	}
}

function sync_dash_select_menu($wrap) {
	const $select = $wrap.children("select");
	const $btn = $wrap.children(".sp-dash-select__btn");
	const $menu = $wrap.children(".sp-dash-select__menu");
	const value = String($select.val() ?? "");
	const html = $select
		.find("option")
		.map(function () {
			const optValue = String($(this).attr("value") ?? $(this).val() ?? "");
			const optLabel = $(this).text();
			const selected = optValue === value;
			return `<button type="button" class="sp-dash-select__option${selected ? " is-selected" : ""}" role="option" data-value="${escape_html(optValue)}" aria-selected="${selected ? "true" : "false"}">${escape_html(optLabel)}</button>`;
		})
		.get()
		.join("");
	$menu.html(html);
	const selectedText = $select.find("option:selected").text();
	if (selectedText) $btn.text(selectedText);
}

function set_dash_select_options($select, options, keepValue = true) {
	const current = keepValue ? String($select.val() ?? "") : "";
	const values = options.map((opt) => String(opt.value));
	const selected = values.includes(current) ? current : String(options[0]?.value ?? "");
	$select.html(
		options
			.map(
				(opt) =>
					`<option value="${escape_html(opt.value)}"${String(opt.value) === selected ? " selected" : ""}>${escape_html(opt.label)}</option>`,
			)
			.join(""),
	);
	$select.val(selected);
	const $wrap = $select.closest(".sp-dash-select");
	if ($wrap.length) sync_dash_select_menu($wrap);
	return selected;
}

function bind_dash_selects($root) {
	$root.find(".sp-dash-select").each(function () {
		const $wrap = $(this);
		if ($wrap.data("sp-dash-select-bound")) return;
		$wrap.data("sp-dash-select-bound", true);

		const $select = $wrap.children("select");
		const $btn = $wrap.children(".sp-dash-select__btn");
		const $menu = $wrap.children(".sp-dash-select__menu");

		$btn.on("click", function (event) {
			event.preventDefault();
			event.stopPropagation();
			const willOpen = $menu.prop("hidden");
			close_dash_selects(willOpen ? $wrap : null);
			close_hours_quick_menus();
			close_attendance_filter_menus();
			close_payroll_filter_menus();
			close_payroll_date_menus();
			if (!willOpen) return;
			sync_dash_select_menu($wrap);
			bind_hours_select_search($wrap);
			$wrap.addClass("is-open");
			$menu.prop("hidden", false);
			$btn.attr("aria-expanded", "true");
			place_dash_select_menu($wrap);
			const $search = $menu.find(".sp-dash-select__search");
			if ($search.length) $search.trigger("focus");
			else $menu.find(".sp-dash-select__option.is-selected").trigger("focus");
		});

		$menu.on("click", ".sp-dash-select__option", function (event) {
			event.preventDefault();
			event.stopPropagation();
			const value = String($(this).attr("data-value"));
			$select.val(value).trigger("change");
			$btn.text($(this).text());
			$menu.find(".sp-dash-select__option").removeClass("is-selected").attr("aria-selected", "false");
			$(this).addClass("is-selected").attr("aria-selected", "true");
			close_dash_selects();
			$btn.trigger("focus");
		});

		$select.on("change.sp-dash-select", function () {
			sync_dash_select_menu($wrap);
		});

		$btn.on("keydown", function (event) {
			if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
				event.preventDefault();
				if ($menu.prop("hidden")) $btn.trigger("click");
			} else if (event.key === "Escape") {
				close_dash_selects();
			}
		});

		$menu.on("keydown", ".sp-dash-select__option", function (event) {
			const $options = $menu.find(".sp-dash-select__option");
			const index = $options.index(this);
			if (event.key === "ArrowDown") {
				event.preventDefault();
				$options.eq(Math.min(index + 1, $options.length - 1)).trigger("focus");
			} else if (event.key === "ArrowUp") {
				event.preventDefault();
				$options.eq(Math.max(index - 1, 0)).trigger("focus");
			} else if (event.key === "Escape") {
				event.preventDefault();
				close_dash_selects();
				$btn.trigger("focus");
			} else if (event.key === "Tab") {
				close_dash_selects();
			}
		});
	});

	if (!window.__spDashSelectDocBound) {
		window.__spDashSelectDocBound = true;
		$(document).on("click.sp-dash-select", () => close_dash_selects());
		$(document).on("keydown.sp-dash-select", (event) => {
			if (event.key === "Escape") close_dash_selects();
		});
	}
}

function upgrade_native_selects($root) {
	if (!$root?.length) return;
	$root
		.find("select")
		.not(".sp-dash-select select")
		.each(function () {
			const $select = $(this);
			if ($select.closest(".sp-dash-select, .modal, .modal-dialog, .grid-row, .form-in-grid").length) return;
			if ($select.attr("multiple") != null) return;
			if ($select.attr("size") && Number($select.attr("size")) > 1) return;
			if (!$select.find("option").length) return;

			const width = $select.outerWidth();
			const variant = $select.hasClass("sp-dash-panel__select--solid") ? "solid" : "outline";
			const selectedLabel = $select.find("option:selected").text() || $select.find("option").first().text();
			const label = $select.attr("aria-label") || $select.attr("title") || selectedLabel || __("Filter");

			$select.attr({ tabindex: "-1", "aria-hidden": "true" });
			$select.wrap(`<div class="sp-dash-select sp-dash-select--${escape_html(variant)}"></div>`);
			const $wrap = $select.parent();
			$(`
				<button type="button" class="sp-dash-select__btn sp-dash-panel__select sp-dash-panel__select--${escape_html(variant)}" aria-haspopup="listbox" aria-expanded="false" aria-label="${escape_html(label)}">${escape_html(selectedLabel)}</button>
				<div class="sp-dash-select__menu" hidden role="listbox" aria-label="${escape_html(label)}"></div>
			`).insertAfter($select);
			if (width > 40) {
				$wrap.children(".sp-dash-select__btn").css("min-width", `${Math.round(width)}px`);
			}
			sync_dash_select_menu($wrap);
			bind_dash_selects($wrap.parent());
		});
}

const TEAMS_ICON = "/assets/hrms/images/integrations/teams.svg";
const TEAMS_COLOR = "#5059C9";
const TEAMS_CHANNEL_STORAGE = "staff_pro_teams_channel";

let teamsChannelCache = null;

function celebration_empty_message(eventType) {
	if (eventType === "birthday") {
		return __("No upcoming birthdays in this period.");
	}
	if (eventType === "anniversary") {
		return __("No upcoming anniversaries in this period.");
	}
	return __("No upcoming birthdays or anniversaries in this period.");
}

function employee_initials(name) {
	return String(name || "")
		.trim()
		.split(/\s+/)
		.slice(0, 2)
		.map((part) => part[0] || "")
		.join("")
		.toUpperCase();
}

function celebration_avatar(row) {
	if (row.image) {
		return `<img class="sp-celebrations__avatar-img" src="${escape_html(row.image)}" alt="">`;
	}
	return `<span class="sp-celebrations__avatar-fallback">${escape_html(employee_initials(row.employee_name))}</span>`;
}

function celebration_type_label(row) {
	const isAnniversary = row.event_type === "anniversary";
	const icon = isAnniversary ? "🏅" : "🎂";
	let label = row.event_label || (isAnniversary ? __("Work Anniversary") : __("Birthday"));

	if (isAnniversary && row.years_completed) {
		label = __("{0} Year Work Anniversary", [row.years_completed]);
	}

	return `
		<span class="sp-celebrations__type sp-celebrations__type--${escape_html(row.event_type)}">
			<span class="sp-celebrations__type-icon" aria-hidden="true">${icon}</span>
			<span class="sp-celebrations__type-label">${escape_html(label)}</span>
		</span>
	`;
}

function parse_celebration_response(message) {
	if (Array.isArray(message)) {
		return { rows: message, fallback: false };
	}

	return {
		rows: message?.events || [],
		fallback: Boolean(message?.fallback),
	};
}

function celebration_first_name(name) {
	return String(name || "")
		.trim()
		.split(/\s+/)[0] || name;
}

function celebration_date_label(row) {
	if (row.event_date && typeof frappe.datetime?.str_to_user === "function") {
		return frappe.datetime.str_to_user(row.event_date);
	}
	return [row.day, row.month].filter(Boolean).join(" ");
}

function celebration_teams_title(row) {
	const name = row.employee_name || __("a teammate");
	if (row.event_type === "anniversary") {
		const years = row.years_completed
			? __("{0} Year Work Anniversary", [row.years_completed])
			: __("Work Anniversary");
		return `${years}, ${name}`;
	}
	return __("Happy Birthday, {0}", [name]);
}

function celebration_teams_message(row) {
	const name = row.employee_name || __("a teammate");
	const first = celebration_first_name(name);
	const when = celebration_date_label(row);
	const lines = [];

	if (row.event_type === "anniversary") {
		const years = row.years_completed
			? __("{0} Year Work Anniversary", [row.years_completed])
			: __("Work Anniversary");
		lines.push(`🏅 ${__("Please join us in celebrating {0}'s {1} on {2}!", [name, years, when])}`);
	} else {
		lines.push(`🎂 ${__("Let's wish {0} a happy birthday on {1}!", [name, when])}`);
	}

	if (row.subtitle) {
		lines.push("");
		lines.push(__("{0} is {1}.", [first, row.subtitle]));
	}

	lines.push("");
	if (row.event_type === "anniversary") {
		lines.push(__("Thank you for being part of the Staff Pro team. 🎉"));
	} else {
		lines.push(__("Drop a note and help us celebrate. 🎉"));
	}

	return lines.join("\n");
}

function read_local_teams_channel() {
	try {
		return JSON.parse(localStorage.getItem(TEAMS_CHANNEL_STORAGE) || "null") || {};
	} catch (error) {
		return {};
	}
}

function write_local_teams_channel(channel) {
	localStorage.setItem(
		TEAMS_CHANNEL_STORAGE,
		JSON.stringify({
			channel_name: channel.channel_name || "",
			webhook_url: channel.webhook_url || "",
		})
	);
}

function load_teams_channel(callback) {
	if (teamsChannelCache) {
		callback(teamsChannelCache);
		return;
	}

	const local = read_local_teams_channel();
	if (local.webhook_url) {
		teamsChannelCache = local;
		callback(local);
		return;
	}

	frappe.call({
		method: "hrms.hr.teams_announce.get_teams_channel",
		callback(r) {
			teamsChannelCache = r.message || {};
			if (teamsChannelCache.webhook_url) {
				write_local_teams_channel(teamsChannelCache);
			}
			callback(teamsChannelCache);
		},
		error() {
			callback(local);
		},
	});
}

function style_teams_dialog_button(dialog) {
	dialog.get_primary_btn().css({
		backgroundColor: TEAMS_COLOR,
		borderColor: TEAMS_COLOR,
		color: "#fff",
	});
}

function open_teams_announce_dialog(row) {
	if (!row) return;

	load_teams_channel((channel) => {
		const dialog = new frappe.ui.Dialog({
			title: __("Announce to Teams"),
			fields: [
				{
					fieldtype: "HTML",
					fieldname: "teams_help",
					options: `<p class="sp-teams-announce__help">${escape_html(
						__(
							"Set the Teams channel once, then send. In Teams: channel ••• → Workflows → “Post to a channel when a webhook request is received”, and paste the URL below."
						)
					)}</p>`,
				},
				{
					label: __("Teams channel"),
					fieldname: "channel_name",
					fieldtype: "Data",
					reqd: 1,
					default: channel.channel_name || "",
					placeholder: __("e.g. General"),
				},
				{
					label: __("Incoming webhook URL"),
					fieldname: "webhook_url",
					fieldtype: "Small Text",
					reqd: 1,
					default: channel.webhook_url || "",
				},
				{
					label: __("Message"),
					fieldname: "message",
					fieldtype: "Text",
					reqd: 1,
					default: celebration_teams_message(row),
				},
				{
					label: __("Remember this channel"),
					fieldname: "save_channel",
					fieldtype: "Check",
					default: 1,
				},
			],
			primary_action_label: __("Announce to Teams"),
			primary_action(values) {
				frappe.call({
					method: "hrms.hr.teams_announce.announce_to_teams",
					freeze: true,
					freeze_message: __("Posting to Teams..."),
					args: {
						message: values.message,
						webhook_url: values.webhook_url,
						channel_name: values.channel_name,
						title: celebration_teams_title(row),
						save_channel: values.save_channel ? 1 : 0,
					},
					callback() {
						const saved = {
							channel_name: values.channel_name,
							webhook_url: values.webhook_url,
						};
						teamsChannelCache = saved;
						if (values.save_channel) {
							write_local_teams_channel(saved);
						}
						dialog.hide();
						const destination = values.channel_name
							? __("Posted to {0}.", [values.channel_name])
							: __("Posted to Teams.");
						frappe.show_alert({ message: destination, indicator: "green" });
					},
				});
			},
		});
		dialog.$wrapper.addClass("sp-teams-announce-dialog");
		dialog.show();
		style_teams_dialog_button(dialog);
	});
}

function bind_celebration_rows($list, rows) {
	$list.find(".sp-celebrations__person").on("click", function () {
		const employee = $(this).closest(".sp-celebrations__row").data("employee");
		if (employee) frappe.set_route("Form", "Employee", employee);
	});

	$list.find(".sp-celebrations__announce").each(function (idx) {
		$(this).data("celebration", rows[idx]);
	});

	$list.find(".sp-celebrations__announce").on("click", function (e) {
		e.preventDefault();
		e.stopPropagation();
		open_teams_announce_dialog($(this).data("celebration"));
	});
}

function render_celebration_rows(rows, fallback = false, eventType = "all") {
	if (!rows.length) {
		return `
			<div class="sp-celebrations__empty">
				<p>${escape_html(celebration_empty_message(eventType))}</p>
			</div>
		`;
	}

	const fallbackNote = fallback
		? `<p class="sp-celebrations__fallback-note">${escape_html(__("None in this period. Next up:"))}</p>`
		: "";

	const rowsHtml = rows
		.map(
			(row) => `
			<div class="sp-celebrations__row sp-celebrations__row--${escape_html(row.event_type)}" data-employee="${escape_html(row.employee)}">
				<button type="button" class="sp-celebrations__person" aria-label="${escape_html(row.employee_name)}">
					<span class="sp-celebrations__avatar">${celebration_avatar(row)}</span>
					<span class="sp-celebrations__meta">
						<span class="sp-celebrations__name">${escape_html(row.employee_name)}</span>
						<span class="sp-celebrations__details">
							${celebration_type_label(row)}
							${row.subtitle ? `<span class="sp-celebrations__role">${escape_html(row.subtitle)}</span>` : ""}
						</span>
					</span>
					<span class="sp-celebrations__date">
						<span class="sp-celebrations__day">${escape_html(String(row.day))}</span>
						<span class="sp-celebrations__month">${escape_html(row.month)}</span>
					</span>
				</button>
				<button type="button" class="sp-celebrations__announce" title="${escape_html(__("Announce to Teams"))}" aria-label="${escape_html(__("Announce to Teams"))}">
					<img class="sp-celebrations__announce-icon" src="${escape_html(TEAMS_ICON)}" alt="">
					<span>${escape_html(__("Announce to Teams"))}</span>
				</button>
			</div>
		`
		)
		.join("");

	return `${fallbackNote}${rowsHtml}`;
}

function reload_celebrations($widget) {
	const period = $widget.find(".sp-celebrations__period").val() || "weekly";
	const eventType = $widget.find(".sp-celebrations__type-filter").val() || "all";
	load_celebrations($widget, period, eventType);
}

function load_celebrations($widget, period, eventType = "all") {
	const $list = $widget.find(".sp-celebrations__list");
	$list.addClass("is-loading");

	frappe.call({
		method: "hrms.hr.desk_dashboard.get_upcoming_celebrations",
		args: { period, event_type: eventType },
		callback(r) {
			$list.removeClass("is-loading");
			const { rows, fallback } = parse_celebration_response(r.message);
			$list.html(render_celebration_rows(rows, fallback, eventType));
			bind_celebration_rows($list, rows);
		},
		error() {
			$list.removeClass("is-loading");
			$list.html(`
				<div class="sp-celebrations__empty">
					<p>${escape_html(__("Could not load upcoming celebrations."))}</p>
				</div>
			`);
		},
	});
}

const KPI_HOURS_CARDS = new Set(["Hours Worked (This Week)"]);
const HIDDEN_HR_CHARTS = new Set([
	"Hours Worked",
	"Hours Worked Today",
	"Shift Assignment Breakup",
	"Shift Coverage",
	"Hiring vs Attrition Count",
	"Hiring vs Attrition",
	"Daily Pay",
	"Outgoing Salary",
	"Payroll Payouts",
	"Social Security Contributions",
]);
const PERCENT_LEGEND_CHARTS = new Set(["Floor Attendance"]);
const COMPOSITION_CHARTS = new Set([
	"Agents by Role",
	"Claims by Type",
	"Department Wise Employee Count",
	"Designation Wise Employee Count",
	"Employees by Branch",
	"Employees by Grade",
	"Employees by Type",
	"Floor Attendance",
	"Gender Diversity Ratio",
]);

function format_kpi_hours(value) {
	const hours = Number(value || 0);
	if (!hours) return "0h";
	const text = hours.toFixed(1);
	return `${text.endsWith(".0") ? text.slice(0, -2) : text}h`;
}

function apply_kpi_value_format($card) {
	const name = kpi_card_name($card);
	if (!KPI_HOURS_CARDS.has(name)) return;

	const $number = $card.find(".widget-content .number, .widget-body .number").first();
	if (!$number.length) return;

	const value = kpi_parse_number($number.text());
	if (value == null) return;

	const formatted = format_kpi_hours(value);
	if ($number.text().trim() !== formatted) {
		$number.text(formatted);
	}
}

function filter_hr_kpi_cards($root) {
	if (dashboard_name() !== "Human Resource") return;

	$root.find(".widget-group").filter(function () {
		const $group = $(this);
		if ($group.closest(".dashboard-graph").length) return false;
		return $group.find(kpi_card_selector()).length;
	}).remove();
}

function chart_widget_label($widget) {
	const $title = $widget.find(".widget-title").first();
	return (
		$title.find("[title]").attr("title") ||
		$title.attr("title") ||
		$title.text() ||
		""
	)
		.replace(/\s+/g, " ")
		.trim();
}

function filter_hr_charts($root) {
	if (dashboard_name() !== "Human Resource") return;

	$root.find(".dashboard-graph .widget.dashboard-widget-box, .dashboard-graph .chart-widget").each(function () {
		const $widget = $(this).closest(".widget");
		const label = chart_widget_label($widget);
		if (HIDDEN_HR_CHARTS.has(label) || label.startsWith("Hours Worked")) {
			freeze_charts_in($widget);
			$widget.remove();
		}
	});
}

function format_legend_percentages(values) {
	const total = values.reduce((sum, value) => sum + value, 0);
	if (!total) return values.map(() => "0%");

	const raw = values.map((value) => (value / total) * 100);
	const rounded = raw.map((value) => Math.round(value));
	let diff = 100 - rounded.reduce((sum, value) => sum + value, 0);
	const order = raw
		.map((value, index) => ({ index, frac: value - Math.floor(value) }))
		.sort((a, b) => (diff > 0 ? b.frac - a.frac : a.frac - b.frac));
	for (let i = 0; diff !== 0 && i < order.length; i++) {
		rounded[order[i].index] += diff > 0 ? 1 : -1;
		diff += diff > 0 ? -1 : 1;
	}
	return rounded.map((value) => `${Math.max(0, value)}%`);
}

function format_pie_legend_percentages($root) {
	$root.find(".dashboard-graph .widget.dashboard-widget-box, .dashboard-graph .chart-widget").each(function () {
		const $widget = $(this).closest(".widget");
		if (!PERCENT_LEGEND_CHARTS.has(chart_widget_label($widget))) return;

		const $values = $widget.find(".legend-dataset-value");
		if (!$values.length) return;

		const texts = $values
			.map(function () {
				return $(this).text().replace(/\s+/g, " ").trim();
			})
			.get();
		if (!texts.length || texts.some((text) => !text)) return;
		if (texts.every((text) => /%$/.test(text))) return;

		const numbers = texts.map((text) => kpi_parse_number(text) || 0);
		const labels = format_legend_percentages(numbers);
		$values.each(function (index) {
			if (labels[index] != null && $(this).text().trim() !== labels[index]) {
				$(this).text(labels[index]);
			}
		});
	});
}

const SP_CHART_COLORS = ["#7c5cfc", "#3ddc97", "#ff6b8a", "#ff9f43", "#5b9fff", "#90ba93", "#16678c"];

function sanitize_chart_color(value) {
	if (typeof value !== "string") return "";
	const color = value.trim();
	if (!color) return "";
	if (/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color)) return color;
	if (/^(rgb|hsl)a?\(/i.test(color)) return color;
	if (/^[a-z][a-z0-9-]*$/i.test(color)) return color;
	return "";
}

function collect_chart_colors(args) {
	const values = [];
	if (Array.isArray(args.colors)) values.push(...args.colors);
	else if (args.colors) values.push(args.colors);
	if (args.color) values.push(args.color);
	return values.map(sanitize_chart_color).filter(Boolean);
}

function sanitize_chart_series(values) {
	if (!Array.isArray(values)) return [];
	return values.map((value) => {
		const num = Number(value);
		return Number.isFinite(num) ? num : 0;
	});
}

function sanitize_chart_labels(labels) {
	if (!Array.isArray(labels)) return [];
	return labels.map((label) => (label == null ? "" : String(label)));
}

function sanitize_chart_data(data, colors) {
	if (!data || typeof data !== "object") {
		return { labels: [], datasets: [] };
	}
	const next = Object.assign({}, data);
	next.labels = sanitize_chart_labels(next.labels);
	if (!Array.isArray(next.datasets)) {
		next.datasets = [];
		return next;
	}
	next.datasets = next.datasets.map((dataset, index) => {
		if (!dataset || typeof dataset !== "object") {
			return { values: [] };
		}
		const color = sanitize_chart_color(dataset.color);
		const values = sanitize_chart_series(dataset.values);
		const row = Object.assign({}, dataset, { values });
		if (color) {
			row.color = color;
		} else {
			delete row.color;
			if (colors[index]) row.color = colors[index];
		}
		return row;
	});
	return next;
}

function apply_sp_chart_args(args) {
	const next = Object.assign({}, args || {});
	const incoming = collect_chart_colors(next);
	next.colors = incoming.length ? incoming.concat(SP_CHART_COLORS).slice(0, 8) : SP_CHART_COLORS.slice();
	if (!sanitize_chart_color(next.color)) delete next.color;
	if (next.data) next.data = sanitize_chart_data(next.data, next.colors);
	next.type = String(next.type || "bar").trim().toLowerCase() || "bar";
	next.barOptions = Object.assign({ spaceRatio: 0.62 }, next.barOptions || {});
	next.lineOptions = Object.assign({ hideDots: 1, regionFill: 1 }, next.lineOptions || {});
	next.axisOptions = Object.assign({ xIsSeries: 1, shortenYAxisNumbers: 1 }, next.axisOptions || {});
	next.tooltipOptions = Object.assign({}, next.tooltipOptions || {});
	return next;
}

function bind_chart_to_parent(parent, chart) {
	const el = typeof parent === "string" ? document.querySelector(parent) : parent;
	if (!el || !chart) return;
	el._spChart = chart;
	const widget = el.closest?.(".widget, .chart-widget, .dashboard-widget-box");
	if (widget) $(widget).data("sp-chart", chart);
}

function chart_from_node(node) {
	if (!node) return null;
	if (node._spChart) return node._spChart;
	const $widget = $(node).closest(".widget, .chart-widget, .dashboard-widget-box");
	const stored = $widget.data("sp-chart");
	if (stored) return stored;
	let found = null;
	$widget.find(".chart-container, .frappe-chart, .widget-body, .widget-chart-box").addBack().each(function () {
		if (this._spChart) found = this._spChart;
	});
	return found;
}

function freeze_chart_instance(chart) {
	if (!chart || chart.__sp_frozen) return;
	chart.__sp_frozen = true;
	try {
		chart.resizeObserver?.disconnect();
	} catch (error) {
		/* already gone */
	}
	try {
		if (chart.boundDrawFn) {
			window.removeEventListener("resize", chart.boundDrawFn);
			window.removeEventListener("orientationchange", chart.boundDrawFn);
		}
	} catch (error) {
		/* already gone */
	}
	try {
		chart.destroy?.();
	} catch (error) {
		/* already gone */
	}
	chart.draw = function () {};
}

function freeze_charts_in($root) {
	if (!$root?.length) return;
	$root.each(function () {
		const chart = $(this).data("sp-chart") || chart_from_node(this);
		if (chart) freeze_chart_instance(chart);
		$(this)
			.find(".chart-container, .frappe-chart, .widget-body, .widget-chart-box")
			.addBack()
			.each(function () {
				if (this._spChart) freeze_chart_instance(this._spChart);
			});
	});
}

function hide_replaced_chart($chart) {
	freeze_charts_in($chart);
	$chart.addClass("sp-chart-replaced");
}

function harden_chart_instance(chart) {
	if (!chart || chart.__sp_hardened) return chart;
	chart.__sp_hardened = true;
	if (typeof chart.draw === "function") {
		const origDraw = chart.draw.bind(chart);
		chart.draw = function (...drawArgs) {
			if (chart.__sp_frozen) return;
			try {
				return origDraw(...drawArgs);
			} catch (error) {
				if (error && error.name === "NotFoundError") return;
				if (error instanceof TypeError) return;
				throw error;
			}
		};
	}
	if (typeof chart.makeChartArea === "function") {
		const origMake = chart.makeChartArea.bind(chart);
		chart.makeChartArea = function (...makeArgs) {
			if (this.svg && this.container && this.svg.parentNode !== this.container) {
				this.svg = null;
			}
			return origMake(...makeArgs);
		};
	}
	return chart;
}

function patch_frappe_chart() {
	if (typeof frappe === "undefined" || !frappe.Chart || frappe.Chart.__sp_patched) return;

	const Orig = frappe.Chart;
	function StaffProChart(parent, args) {
		const chart = new Orig(parent, apply_sp_chart_args(args));
		harden_chart_instance(chart);
		bind_chart_to_parent(parent, chart);
		return chart;
	}
	StaffProChart.prototype = Orig.prototype;
	Object.assign(StaffProChart, Orig);
	StaffProChart.__sp_patched = true;
	frappe.Chart = StaffProChart;
}

function chart_color(index) {
	return SP_CHART_COLORS[index % SP_CHART_COLORS.length];
}

function parse_legend_items($widget) {
	const items = [];
	$widget.find(".legend-dataset-value").each(function () {
		const $value = $(this);
		if ($value.closest(".sp-bubbles, .sp-gauge").length) return;
		const raw = $value.text().replace(/\s+/g, " ").trim();
		const $row = $value.closest(".legend-dataset-label, .legend-item, .legend > div, .chart-legend > div");
		const label = $row
			.clone()
			.find(".legend-dataset-value, .legend-indicator")
			.remove()
			.end()
			.text()
			.replace(/\s+/g, " ")
			.trim();
		if (!label && !raw) return;
		items.push({
			label: label || raw,
			raw: raw || "",
			value: kpi_parse_number(raw) || 0,
		});
	});
	const unique = [];
	const seen = new Set();
	items.forEach((item) => {
		const key = `${item.label}|${item.raw}`;
		if (seen.has(key)) return;
		seen.add(key);
		unique.push(item);
	});
	return unique;
}

function is_composition_chart($widget, $chart) {
	if ($widget.find(".sp-bubbles, .sp-gauge").length) return true;
	if (COMPOSITION_CHARTS.has(chart_widget_label($widget))) return true;
	if ($chart.find(".pie-chart, .donut-chart, .percentage-graph, .pie, .donut").length) return true;
	if ($chart.find("path.pie-path, .pie-path, path[class*='pie']").length) return true;
	const type = String($widget.attr("data-chart-type") || $widget.data("chartType") || "").toLowerCase();
	return type === "pie" || type === "donut" || type === "percentage";
}

function chart_has_plotted_data($widget) {
	if ($widget.find(".sp-bubbles, .sp-gauge").length) return true;
	if (parse_legend_items($widget).some((item) => Number(item.value) > 0)) return true;
	const $live = $widget.find(".frappe-chart, .chart-container").not(".sp-chart-replaced");
	return Boolean(
		$live.find(
			"rect.bar, .bar, path.line-graph-path, path.area-path, path.pie-path, .pie-path, .dataset-units rect"
		).length
	);
}

function widget_chart_is_empty($widget) {
	if (chart_has_plotted_data($widget)) return false;
	const $body = $widget.find(".widget-body").first();
	if (!$body.length) return false;

	let text = "";
	$body.find("*").addBack().each(function () {
		if ($(this).closest(".sp-chart-replaced, .sp-empty-chart, .sp-bubbles, .sp-gauge").length) return;
		this.childNodes.forEach((node) => {
			if (node.nodeType === 3) text += ` ${node.textContent}`;
		});
	});
	return /no data/i.test(text.replace(/\s+/g, " ").trim());
}

function clear_empty_chart_overlay($widget, force = false) {
	if (!$widget?.length || (!$widget.data("sp-empty") && !$widget.find(".sp-empty-chart").length)) return;
	if ($widget.data("sp-chart-period-empty") && !force) return;
	$widget.removeData("sp-empty");
	$widget.find(".sp-empty-chart").remove();
	if (!$widget.find(".sp-bubbles, .sp-gauge").length) {
		$widget.find(".widget-body .sp-chart-replaced").removeClass("sp-chart-replaced");
	}
}

function bubble_slots(count) {
	if (count <= 1) return [{ x: 50, y: 50 }];
	if (count === 2) return [{ x: 38, y: 48 }, { x: 64, y: 52 }];
	if (count === 3) return [{ x: 36, y: 46 }, { x: 64, y: 38 }, { x: 62, y: 68 }];
	if (count === 4) return [{ x: 36, y: 44 }, { x: 62, y: 36 }, { x: 70, y: 64 }, { x: 46, y: 72 }];
	return [{ x: 34, y: 42 }, { x: 58, y: 32 }, { x: 72, y: 56 }, { x: 52, y: 74 }, { x: 28, y: 68 }, { x: 78, y: 78 }];
}

function composition_items_from_data(data) {
	const labels = data?.labels || [];
	const values = data?.datasets?.[0]?.values || [];
	return labels
		.map((label, index) => {
			const value = Number(values[index]) || 0;
			return {
				label: String(label || ""),
				raw: String(values[index] ?? 0),
				value,
			};
		})
		.filter((item) => item.label || item.value);
}

function render_composition_chart($widget, $chart, items) {
	items = Array.isArray(items) && items.length ? items : parse_legend_items($widget);
	if (!items.length) return false;

	const percents = format_legend_percentages(items.map((item) => item.value));
	const fingerprint = items.map((item, index) => `${item.label}:${percents[index]}`).join("|");
	if ($widget.data("sp-bubbles") === fingerprint && $widget.find(".sp-bubbles, .sp-gauge").length) {
		hide_replaced_chart($chart);
		$widget.find(".legend, .chart-legend").not(".sp-bubbles__legend").hide();
		return true;
	}

	$widget.find(".sp-bubbles, .sp-gauge").remove();
	hide_replaced_chart($chart);
	$widget.find(".legend, .chart-legend").hide();

	if (items.length === 1) {
		const pct = Math.max(0, Math.min(100, parseFloat(percents[0]) || 0));
		const color = chart_color(0);
		const radius = 42;
		const circ = Math.PI * radius;
		const dash = (pct / 100) * circ;
		const angle = Math.PI - (pct / 100) * Math.PI;
		const hx = 60 + radius * Math.cos(angle);
		const hy = 58 - radius * Math.sin(angle);
		$chart.after(`
			<div class="sp-gauge">
				<svg class="sp-gauge__svg" viewBox="0 0 120 78" aria-hidden="true">
					<path d="M18 58 A42 42 0 0 1 102 58" fill="none" stroke="var(--sp-chart-track)" stroke-width="10" stroke-linecap="round"></path>
					<path d="M18 58 A42 42 0 0 1 102 58" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${dash} ${circ}"></path>
					<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="6" fill="#fff" stroke="${color}" stroke-width="3"></circle>
				</svg>
				<div class="sp-gauge__value">${escape_html(items[0].raw || percents[0])}</div>
				<div class="sp-gauge__hint">${escape_html(items[0].label)}</div>
			</div>
		`);
		$widget.data("sp-bubbles", fingerprint);
		return true;
	}

	const ranked = items
		.map((item, index) => ({ ...item, percent: percents[index], color: chart_color(index), index }))
		.sort((a, b) => b.value - a.value);
	const slots = bubble_slots(ranked.length);
	const max = ranked[0]?.value || 1;
	const dots = ranked
		.map((item, index) => {
			const slot = slots[index] || { x: 50, y: 50 };
			const size = Math.round(46 + (item.value / max) * 78);
			return `<span class="sp-bubbles__dot" style="left:${slot.x}%;top:${slot.y}%;width:${size}px;height:${size}px;background:${item.color};z-index:${20 - index}">${escape_html(item.percent)}</span>`;
		})
		.join("");
	const legend = items
		.map((item, index) => {
			return `<div class="sp-bubbles__item"><i class="sp-bubbles__swatch" style="background:${chart_color(index)}"></i><span class="sp-bubbles__name">${escape_html(item.label)}</span><span class="sp-bubbles__value">${escape_html(item.raw || percents[index])}</span></div>`;
		})
		.join("");

	$chart.after(`
		<div class="sp-bubbles">
			<div class="sp-bubbles__canvas">${dots}</div>
			<div class="sp-bubbles__legend">${legend}</div>
		</div>
	`);
	$widget.data("sp-bubbles", fingerprint);
	return true;
}

function polish_axis_chart($chart) {
	const colors = SP_CHART_COLORS;
	$chart.find("rect.bar, .bar, .dataset-units rect").each(function (index) {
		const node = this;
		if (node.getAttribute("data-sp-bar")) return;
		node.setAttribute("data-sp-bar", "1");
		const width = parseFloat(node.getAttribute("width"));
		const x = parseFloat(node.getAttribute("x"));
		if (Number.isFinite(width) && width > 10) {
			const next = Math.max(7, width * 0.52);
			node.setAttribute("width", String(next));
			if (Number.isFinite(x)) node.setAttribute("x", String(x + (width - next) / 2));
		}
		node.setAttribute("rx", "8");
		node.setAttribute("ry", "8");
		const current = node.getAttribute("fill") || "";
		if (!current || /#5e64ff|#2490ef|#7cd6fd|#449cf0|#4463f0|#28a745|#cbd5e2/i.test(current)) {
			const group = node.closest("[data-dataset-index], .dataset-units, .dataset-bars");
			const dataset = Number(group?.getAttribute?.("data-dataset-index"));
			node.setAttribute("fill", colors[Number.isFinite(dataset) ? dataset : index % colors.length]);
		}
	});

	$chart.find("path.line-graph-path, .line-graph-path, path.area-path, .area-path").each(function (index) {
		const node = this;
		const color = colors[index % colors.length];
		if (node.classList.contains("area-path") || (node.getAttribute("class") || "").includes("area")) {
			node.setAttribute("fill", color);
			node.setAttribute("fill-opacity", "0.16");
			node.setAttribute("stroke", "none");
		} else {
			node.setAttribute("stroke", color);
			node.setAttribute("stroke-width", "2.5");
			node.setAttribute("stroke-linecap", "round");
			node.setAttribute("stroke-linejoin", "round");
		}
	});

	$chart.find(".legend-indicator, .legend-dot, .legend .indicator").each(function (index) {
		this.style.background = colors[index % colors.length];
		this.style.borderRadius = "50%";
	});
}

function remove_chart_filter_buttons($root) {
	if (!$root?.length) return;
	$root
		.find(
			".chart-widget .filter-chart, .dashboard-graph .filter-chart, .dashboard-widget-box .filter-chart, .widget-chart-box .filter-chart, #page-query-report .filter-chart, .report-wrapper .filter-chart"
		)
		.remove();
}

function theme_charts($root) {
	patch_frappe_chart();
	remove_chart_filter_buttons($root);
	if (!$root?.length) return;

	$root.find(".chart-widget, .dashboard-graph .widget, .widget-chart-box, .frappe-chart").each(function () {
		const $node = $(this);
		const $widget = $node.closest(".widget, .chart-widget, .dashboard-widget-box");
		const $chart = $node.hasClass("frappe-chart") ? $node : $widget.find(".frappe-chart, .chart-container").first();
		if (!$chart.length) return;
		if ($widget.hasClass("number-widget-box") || $widget.hasClass("sp-kpi")) return;

		if ($widget.length) {
			$widget.addClass("sp-chart");
			if ($widget.data("sp-chart-period-empty")) {
				$widget
					.find(".widget-body .chart-container, .widget-body .widget-chart-box, .widget-body .flex.justify-center")
					.addClass("sp-chart-replaced");
				return;
			}
			if (is_composition_chart($widget, $chart)) {
				if (render_composition_chart($widget, $chart)) {
					clear_empty_chart_overlay($widget);
					return;
				}
			} else {
				$widget.find(".sp-bubbles, .sp-gauge").remove();
				$chart.removeClass("sp-chart-replaced").show();
				$widget.removeData("sp-bubbles");
			}
		}
		polish_axis_chart($chart);
	});
}

const CHART_PERIODS = [
	{ value: "day", label: __("Today") },
	{ value: "week", label: __("This Week") },
	{ value: "month", label: __("This Month") },
	{ value: "custom", label: __("Custom") },
];

function chart_period_label(period, fallback) {
	const match = CHART_PERIODS.find((opt) => opt.value === period);
	return match ? match.label : fallback || __("This Month");
}

function dashboard_chart_name($widget) {
	return (
		$widget.data("sp-chart-doc") ||
		$widget.attr("data-chart-name") ||
		chart_widget_label($widget)
	);
}

function is_dashboard_chart_widget($widget) {
	if (!$widget?.length) return false;
	if ($widget.hasClass("number-widget-box") || $widget.hasClass("sp-kpi")) return false;
	if ($widget.closest(".sp-dash-home, .sp-dash-hours, .sp-dash-celebrations, .sp-dash-payroll, .sp-dash-inout").length) {
		return false;
	}
	if (!$widget.closest(".dashboard-graph").length) return false;
	return Boolean(
		$widget.find(".frappe-chart, .chart-container, .sp-bubbles, .sp-gauge, .sp-empty-chart").length ||
			$widget.hasClass("sp-chart")
	);
}

function chart_period_menu_html(selected) {
	return `<div class="sp-chart__period-menu" hidden role="listbox" aria-label="${escape_html(__("Period"))}">
		${CHART_PERIODS.map((opt) => {
			const isSelected = opt.value === selected;
			return `<button type="button" class="sp-chart__period-option${isSelected ? " is-selected" : ""}" role="option" data-value="${escape_html(opt.value)}" aria-selected="${isSelected ? "true" : "false"}">${escape_html(opt.label)}</button>`;
		}).join("")}
	</div>`;
}

function open_chart_period_menu($widget, $period) {
	let $menu = $widget.data("sp-chart-period-menu");
	if (!$menu || !$menu.length || !document.body.contains($menu[0])) {
		$menu = $(chart_period_menu_html($widget.data("sp-chart-period") || "month"));
		$(document.body).append($menu);
		$widget.data("sp-chart-period-menu", $menu);
		$menu.on("click", ".sp-chart__period-option", function (event) {
			event.preventDefault();
			event.stopPropagation();
			const value = String($(this).data("value"));
			if (value === "custom") {
				close_kpi_period_menus();
				open_chart_custom_dates($widget);
				return;
			}
			set_chart_period($widget, value);
		});
		$menu.on("click", (event) => event.stopPropagation());
	}

	const selected = $widget.data("sp-chart-period") || "month";
	$menu.find(".sp-chart__period-option").each(function () {
		const isSelected = String($(this).data("value")) === selected;
		$(this).toggleClass("is-selected", isSelected).attr("aria-selected", isSelected ? "true" : "false");
	});

	$period.addClass("is-open");
	$period.find(".sp-chart__period-btn").attr("aria-expanded", "true");
	$menu.prop("hidden", false);
	position_kpi_period_menu($period.find(".sp-chart__period-btn"), $menu);
}

function bind_chart_period_dropdown($widget, $period) {
	if ($period.data("sp-chart-period-bound")) return;
	$period.data("sp-chart-period-bound", true);

	$period.on("click mousedown", (event) => {
		event.preventDefault();
		event.stopPropagation();
	});

	$period.find(".sp-chart__period-btn").on("click", function (event) {
		event.preventDefault();
		event.stopPropagation();
		const willOpen = !$period.hasClass("is-open");
		close_kpi_period_menus();
		if (willOpen) open_chart_period_menu($widget, $period);
	});
}

function open_chart_custom_dates($widget) {
	const from =
		$widget.data("sp-chart-from") ||
		(frappe.datetime.month_start && frappe.datetime.month_start(frappe.datetime.get_today())) ||
		frappe.datetime.get_today();
	const to = $widget.data("sp-chart-to") || frappe.datetime.get_today();
	const dialog = new frappe.ui.Dialog({
		title: __("Custom dates"),
		fields: [
			{ fieldtype: "Date", fieldname: "from_date", label: __("From"), default: from, reqd: 1 },
			{ fieldtype: "Date", fieldname: "to_date", label: __("To"), default: to, reqd: 1 },
		],
		primary_action_label: __("Apply"),
		primary_action(values) {
			if (values.from_date && values.to_date && values.from_date > values.to_date) {
				frappe.show_alert({ message: __("From date cannot be after To date."), indicator: "orange" });
				return;
			}
			dialog.hide();
			set_chart_period($widget, "custom", values.from_date, values.to_date);
		},
	});
	dialog.show();
}

function set_chart_period($widget, period, from_date, to_date) {
	close_kpi_period_menus();
	if (!period) return;
	$widget.data("sp-chart-period", period);
	$widget.data("sp-chart-period-user", 1);
	if (from_date) $widget.data("sp-chart-from", from_date);
	if (to_date) $widget.data("sp-chart-to", to_date);
	$widget.find(".sp-chart__period-label").text(chart_period_display($widget));
	load_chart_period($widget, period, from_date, to_date);
}

function chart_period_display($widget) {
	const period = $widget.data("sp-chart-period") || "month";
	if (period === "custom") {
		const from = $widget.data("sp-chart-from");
		const to = $widget.data("sp-chart-to");
		if (from && to && frappe.datetime.str_to_user) {
			return `${frappe.datetime.str_to_user(from)} – ${frappe.datetime.str_to_user(to)}`;
		}
	}
	return chart_period_label(period);
}

function load_chart_period($widget, period, from_date, to_date) {
	const name = dashboard_chart_name($widget);
	if (!name) return;
	const requestId = Number($widget.data("sp-chart-period-request") || 0) + 1;
	$widget.data("sp-chart-period-request", requestId);
	$widget.addClass("is-period-loading");
	const args = { chart_name: name, period };
	if (period === "custom") {
		args.from_date = from_date || $widget.data("sp-chart-from");
		args.to_date = to_date || $widget.data("sp-chart-to");
	}
	frappe
		.xcall("hrms.hr.desk_dashboard.get_dashboard_chart_period", args)
		.then((res) => {
			if (Number($widget.data("sp-chart-period-request")) !== requestId) return;
			if (!res || res.supported === false) {
				frappe.show_alert({
					message: __("This chart cannot change period."),
					indicator: "orange",
				});
				return;
			}
			apply_chart_period_result($widget, res);
		})
		.catch(() => {
			if (Number($widget.data("sp-chart-period-request")) !== requestId) return;
			frappe.show_alert({
				message: __("Could not update this chart."),
				indicator: "red",
			});
		})
		.finally(() => {
			if (Number($widget.data("sp-chart-period-request")) === requestId) {
				$widget.removeClass("is-period-loading");
			}
		});
}

function apply_chart_period_result($widget, result) {
	if (result.chart_name) $widget.data("sp-chart-doc", result.chart_name);
	$widget.data("sp-chart-period", result.period);
	if (result.from_date) $widget.data("sp-chart-from", result.from_date);
	if (result.to_date) $widget.data("sp-chart-to", result.to_date);
	$widget.find(".sp-chart__period-label").text(result.label || chart_period_display($widget));

	if (result.empty) {
		show_chart_empty_state($widget);
		return;
	}

	replace_widget_chart($widget, result);
}

function show_chart_empty_state($widget) {
	clear_empty_chart_overlay($widget, true);
	freeze_charts_in($widget);
	$widget.find(".sp-bubbles, .sp-gauge").remove();
	$widget.removeData("sp-bubbles");
	const $body = $widget.find(".widget-body").first();
	if (!$body.length) return;
	$body.find(".chart-container, .widget-chart-box, .flex.justify-center").addClass("sp-chart-replaced");
	$body.find(".sp-empty-chart").remove();
	const cfg = dashboard_config();
	$body.append(`
		<div class="sp-empty-chart">
			${empty_state_card({
				title: __("Nothing to plot yet"),
				text: __("No records in this date range. Try another period."),
				button: cfg.create_label,
				size: "embed",
			})}
		</div>
	`);
	$widget.data("sp-empty", 1);
	$widget.data("sp-chart-period-empty", 1);
	$body.find(".sp-empty-list__btn").on("click", () => start_action(cfg));
}

function replace_widget_chart($widget, result) {
	clear_empty_chart_overlay($widget, true);
	$widget.removeData("sp-chart-period-empty");
	freeze_charts_in($widget);
	$widget.removeData("sp-chart");
	$widget.find(".sp-bubbles, .sp-gauge").remove();
	$widget.removeData("sp-bubbles");

	const $body = $widget.find(".widget-body").first();
	if (!$body.length) return;
	let $container = $body.find(".chart-container").first();
	if (!$container.length) {
		$container = $('<div class="chart-container"></div>');
		$body.prepend($container);
	}
	$container.removeClass("sp-chart-replaced").empty().show();

	const custom = result.custom_options || {};
	const type = String(custom.type || result.chart_type || "bar").toLowerCase();
	const items = composition_items_from_data(result.data);
	const isComposition =
		COMPOSITION_CHARTS.has(chart_widget_label($widget)) || ["pie", "donut"].includes(type);
	if (isComposition && render_composition_chart($widget, $container, items)) {
		return;
	}

	if (typeof frappe.Chart !== "function") return;
	new frappe.Chart(
		$container[0],
		apply_sp_chart_args(
			Object.assign(
				{
					data: result.data,
					type: type === "percentage" && !custom.type ? "bar" : type,
					height: Math.max(220, $container.height() || 240),
				},
				custom,
			),
		),
	);
	polish_axis_chart($container.find(".frappe-chart").add($container));
}

function ensure_chart_period_dropdown($widget) {
	if (!is_dashboard_chart_widget($widget)) return;
	if (!chart_widget_label($widget)) return;

	let $head = $widget.find(".widget-head").first();
	if (!$head.length) return;
	let $control = $head.find(".widget-control").first();
	if (!$control.length) {
		$control = $('<div class="widget-control"></div>');
		$head.append($control);
	}

	let $period = $widget.find(".sp-chart__period").first();
	if (!$period.length) {
		$period = $(`
			<div class="sp-chart__period">
				<button type="button" class="sp-chart__period-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="${escape_html(__("Change period"))}">
					<span class="sp-chart__period-label"></span>
					<span class="sp-chart__period-caret" aria-hidden="true">${ICONS.chevron}</span>
				</button>
			</div>
		`);
		$control.prepend($period);
		if (!$widget.data("sp-chart-period")) $widget.data("sp-chart-period", "month");
		bind_chart_period_dropdown($widget, $period);
	}

	$period.find(".sp-chart__period-label").text(chart_period_display($widget));

	if (!$widget.data("sp-chart-period-loaded")) {
		$widget.data("sp-chart-period-loaded", 1);
		load_chart_period($widget, $widget.data("sp-chart-period") || "month");
	}
}

function bind_chart_period_filters($root) {
	if (!$root?.length || !is_dashboard_view_route()) return;
	$root.find(".dashboard-graph .widget.dashboard-widget-box, .dashboard-graph .chart-widget").each(function () {
		ensure_chart_period_dropdown($(this).closest(".widget"));
	});
}

function reorder_hr_dashboard_layout($root) {
	if (dashboard_name() !== "Human Resource") {
		$root.find(".sp-dash-kpi-group").removeClass("sp-dash-kpi-group");
		return;
	}

	filter_hr_kpi_cards($root);
}

function close_attendance_filter_menus() {
	$(".sp-attendance__filter").removeClass("is-open");
	$(".sp-attendance__filter-menu").prop("hidden", true);
	$(".sp-attendance__filter-btn").attr("aria-expanded", "false");
}

function attendance_board_html() {
	const today = frappe.datetime.get_today();
	return `
		<section class="sp-attendance-board" aria-label="${escape_html(__("Attendance"))}">
			<div class="sp-attendance__head">
				<h2 class="sp-attendance__title">${escape_html(__("Attendance"))}</h2>
			</div>
			<div class="sp-attendance__kpis" aria-live="polite"></div>
			<div class="sp-attendance__card">
				<div class="sp-attendance__toolbar">
					<label class="sp-attendance__search">
						<span class="sp-attendance__search-icon" aria-hidden="true">${ICONS.search}</span>
						<input type="search" class="sp-attendance__search-input" placeholder="${escape_html(__("Search by name, role, department..."))}" autocomplete="off" />
						<button type="button" class="sp-attendance__search-clear" hidden aria-label="${escape_html(__("Clear search"))}">×</button>
					</label>
					<div class="sp-attendance__filter">
						<button type="button" class="sp-attendance__filter-btn" aria-haspopup="listbox" aria-expanded="false">
							${ICONS.sliders}
							<span>${escape_html(__("Filter"))}</span>
						</button>
						<div class="sp-attendance__filter-menu" hidden role="listbox" aria-label="${escape_html(__("Filter"))}">
							${ATTENDANCE_STATUS_FILTERS.map(
								(opt) =>
									`<button type="button" class="sp-attendance__filter-option${opt.value === "all" ? " is-selected" : ""}" data-value="${escape_html(opt.value)}" role="option" aria-selected="${opt.value === "all" ? "true" : "false"}">${escape_html(opt.label)}</button>`,
							).join("")}
						</div>
					</div>
					<div class="sp-attendance__toolbar-end">
						<div class="sp-attendance__field">
							${dash_select_html({
								className: "sp-attendance__department",
								variant: "outline",
								label: __("Department"),
								value: "",
								options: [{ value: "", label: __("All Departments") }],
							})}
						</div>
						<div class="sp-attendance__date">
							<span class="sp-attendance__date-icon" aria-hidden="true">${ICONS.calendar}</span>
							<span class="sp-attendance__date-label">${escape_html(moment(today).format("D MMM, YYYY"))}</span>
						</div>
					</div>
				</div>
				<div class="sp-attendance__table-wrap">
					<div class="sp-attendance__table-head">
						<span>${escape_html(__("Date"))}</span>
						<span>${escape_html(__("Employee"))}</span>
						<span>${escape_html(__("Role"))}</span>
						<span>${escape_html(__("Hours worked today"))}</span>
						<span>${escape_html(__("Status"))}</span>
						<span>${escape_html(__("Check In"))}</span>
						<span>${escape_html(__("Check Out"))}</span>
						<span>${escape_html(__("Over Time"))}</span>
					</div>
					<div class="sp-attendance__list"></div>
				</div>
				<div class="sp-attendance__pager">
					<button type="button" class="sp-attendance__pager-btn sp-attendance__prev">${escape_html(__("Previous"))}</button>
					<span class="sp-attendance__pager-label"></span>
					<button type="button" class="sp-attendance__pager-btn sp-attendance__next">${escape_html(__("Next"))}</button>
				</div>
			</div>
		</section>
	`;
}

function attendance_department_value($board) {
	return $board.find(".sp-attendance__department").val() || "";
}

function attendance_status_filter($board) {
	return $board.data("attendance-status") || "all";
}

function attendance_search_query($board) {
	return String($board.find(".sp-attendance__search-input").val() || "")
		.trim()
		.toLowerCase();
}

function attendance_department_options(payload) {
	const options = [{ value: "", label: __("All Departments") }];
	(payload.departments || []).forEach((name) => options.push({ value: name, label: name }));
	if ((payload.rows || []).some((row) => !row.department)) {
		options.push({ value: inout_none_department(), label: __("No Department") });
	}
	return options;
}

function matches_attendance_department(row, department) {
	if (!department) return true;
	if (department === inout_none_department()) return !row.department;
	return row.department === department;
}

function matches_attendance_status(row, status) {
	if (!status || status === "all") return true;
	if (status === "present") return row.status === "present" || row.status === "late";
	return row.status === status;
}

function matches_attendance_search(row, query) {
	if (!query) return true;
	const haystack = [row.employee_name, row.designation, row.department, row.hours_worked_label]
		.filter(Boolean)
		.join(" ")
		.toLowerCase();
	return haystack.includes(query);
}

function filtered_attendance_rows($board) {
	const department = attendance_department_value($board);
	const status = attendance_status_filter($board);
	const query = attendance_search_query($board);
	return ($board.data("attendance-rows") || []).filter(
		(row) =>
			matches_attendance_department(row, department) &&
			matches_attendance_status(row, status) &&
			matches_attendance_search(row, query),
	);
}

function format_attendance_change(value) {
	const number = Number(value || 0);
	if (!number) return { text: "0%", dir: "flat" };
	const abs = Math.abs(number);
	const shown = abs >= 10 || Number.isInteger(abs) ? String(Math.round(abs)) : abs.toFixed(1);
	return {
		text: `${number > 0 ? "+" : "-"}${shown}%`,
		dir: number > 0 ? "up" : "down",
	};
}

function render_attendance_kpis($board) {
	const kpis = $board.data("attendance-kpis") || {};
	const cards = [
		{ key: "total", label: __("Total Employee"), icon: "users", filter: "all" },
		{ key: "present", label: __("Present"), icon: "briefcase", filter: "present" },
		{ key: "absent", label: __("Absent"), icon: "clock", filter: "absent" },
		{ key: "paid_leave", label: __("Request Paid Leave"), icon: "wallet", filter: "paid_leave" },
	];
	$board.find(".sp-attendance__kpis").html(
		cards
			.map((card) => {
				const kpi = kpis[card.key] || { value: 0, change: 0 };
				const change = format_attendance_change(kpi.change);
				return `
					<button type="button" class="sp-attendance__kpi" data-filter="${escape_html(card.filter)}">
						<span class="sp-attendance__kpi-icon" aria-hidden="true">${ICONS[card.icon] || ICONS.users}</span>
						<span class="sp-attendance__kpi-copy">
							<span class="sp-attendance__kpi-value-row">
								<span class="sp-attendance__kpi-value">${escape_html(Number(kpi.value || 0).toLocaleString())}</span>
								${
									change.dir === "flat"
										? ""
										: `<span class="sp-attendance__kpi-change is-${change.dir}">${change.dir === "down" ? ICONS.arrowDown : ICONS.arrowUp}${escape_html(change.text)}</span>`
								}
							</span>
							<span class="sp-attendance__kpi-label">${escape_html(card.label)}</span>
						</span>
					</button>
				`;
			})
			.join(""),
	);
}

function render_attendance_rows(rows) {
	if (!rows.length) {
		return `
			<div class="sp-attendance__empty">
				<p>${escape_html(__("No attendance records for this filter."))}</p>
			</div>
		`;
	}

	return rows
		.map(
			(row) => `
			<button type="button" class="sp-attendance__row" data-employee="${escape_html(row.employee || "")}">
				<span class="sp-attendance__date-cell">${escape_html(row.date_label || "")}</span>
				<span class="sp-attendance__agent">
					<span class="sp-attendance__avatar">${celebration_avatar(row)}</span>
					<span class="sp-attendance__name">${escape_html(row.employee_name || row.employee || "")}</span>
				</span>
				<span class="sp-attendance__role">${escape_html(row.designation || "—")}</span>
				<span class="sp-attendance__hours">${escape_html(row.hours_worked_label || "0h")}</span>
				<span class="sp-attendance__status">
					<span class="sp-attendance__status-pill is-${escape_html(row.status || "absent")}">${escape_html(row.status_label || "")}</span>
				</span>
				<span>${escape_html(format_attendance_clock(row.in_time))}</span>
				<span>${escape_html(format_attendance_clock(row.out_time))}</span>
				<span>${escape_html(row.overtime_label || "0h")}</span>
			</button>
		`,
		)
		.join("");
}

function attendance_page_count(total) {
	return Math.max(1, Math.ceil(total / ATTENDANCE_PAGE_SIZE));
}

function render_attendance_panel($board) {
	const rows = filtered_attendance_rows($board);
	const pages = attendance_page_count(rows.length);
	let page = Number($board.data("attendance-page") || 1);
	if (page > pages) page = pages;
	if (page < 1) page = 1;
	$board.data("attendance-page", page);
	const start = (page - 1) * ATTENDANCE_PAGE_SIZE;
	const visible = rows.slice(start, start + ATTENDANCE_PAGE_SIZE);

	$board.find(".sp-attendance__list").html(render_attendance_rows(visible));
	$board.find(".sp-attendance__pager-label").text(__("Page {0} of {1}", [page, pages]));
	$board.find(".sp-attendance__prev").prop("disabled", page <= 1);
	$board.find(".sp-attendance__next").prop("disabled", page >= pages);
	$board.find(".sp-attendance__search-clear").prop("hidden", !attendance_search_query($board));

	$board.find(".sp-attendance__row").on("click", function () {
		const employee = $(this).data("employee");
		if (employee) frappe.set_route("Form", "Employee", employee);
	});
}

function set_attendance_status_filter($board, status, { rerender = true } = {}) {
	const next = ATTENDANCE_STATUS_FILTERS.some((opt) => opt.value === status) ? status : "all";
	$board.data("attendance-status", next);
	$board.data("attendance-page", 1);
	const selected = ATTENDANCE_STATUS_FILTERS.find((opt) => opt.value === next) || ATTENDANCE_STATUS_FILTERS[0];
	$board.find(".sp-attendance__filter-btn span").text(next === "all" ? __("Filter") : selected.label);
	$board.find(".sp-attendance__filter-option").each(function () {
		const active = String($(this).data("value")) === next;
		$(this).toggleClass("is-selected", active).attr("aria-selected", active ? "true" : "false");
	});
	if (rerender) render_attendance_panel($board);
}

function bind_attendance_board($board) {
	if (!$board.length || $board.data("sp-attendance-bound")) return;
	$board.data("sp-attendance-bound", true);
	$board.data("attendance-status", "all");
	$board.data("attendance-page", 1);
	bind_dash_selects($board);

	$board.find(".sp-attendance__department").on("change", function () {
		$board.data("attendance-page", 1);
		load_attendance_board($board);
	});
	$board.find(".sp-attendance__search-input").on("input", function () {
		$board.data("attendance-page", 1);
		render_attendance_panel($board);
	});
	$board.find(".sp-attendance__search-clear").on("click", function () {
		$board.find(".sp-attendance__search-input").val("");
		$board.data("attendance-page", 1);
		render_attendance_panel($board);
		$board.find(".sp-attendance__search-input").trigger("focus");
	});
	$board.find(".sp-attendance__filter-btn").on("click", function (event) {
		event.preventDefault();
		event.stopPropagation();
		const $wrap = $board.find(".sp-attendance__filter");
		const $menu = $board.find(".sp-attendance__filter-menu");
		const willOpen = $menu.prop("hidden");
		close_dash_selects();
		close_hours_quick_menus();
		close_attendance_filter_menus();
		if (!willOpen) return;
		$wrap.addClass("is-open");
		$menu.prop("hidden", false);
		$(this).attr("aria-expanded", "true");
	});
	$board.find(".sp-attendance__filter-option").on("click", function (event) {
		event.preventDefault();
		event.stopPropagation();
		set_attendance_status_filter($board, String($(this).data("value")));
		close_attendance_filter_menus();
	});
	$board.find(".sp-attendance__filter-menu").on("click", (event) => event.stopPropagation());
	$board.on("click", ".sp-attendance__kpi", function () {
		const filter = String($(this).data("filter") || "all");
		if (filter === "paid_leave") {
			go(["paid-time-off"]);
			return;
		}
		set_attendance_status_filter($board, filter);
	});
	$board.find(".sp-attendance__prev").on("click", function () {
		$board.data("attendance-page", Math.max(1, Number($board.data("attendance-page") || 1) - 1));
		render_attendance_panel($board);
	});
	$board.find(".sp-attendance__next").on("click", function () {
		$board.data("attendance-page", Number($board.data("attendance-page") || 1) + 1);
		render_attendance_panel($board);
	});
	$(document)
		.off("click.sp-attendance-filter")
		.on("click.sp-attendance-filter", close_attendance_filter_menus);

	load_attendance_board($board);
}

function load_attendance_board($board) {
	const $list = $board.find(".sp-attendance__list");
	$list.addClass("is-loading");
	const department = attendance_department_value($board);
	const args = { attendance_date: frappe.datetime.get_today() };
	if (department && department !== inout_none_department()) {
		args.department = department;
	}

	frappe.call({
		method: "hrms.hr.desk_dashboard.get_attendance_board",
		args,
		callback(r) {
			$list.removeClass("is-loading");
			const payload = r.message || {};
			$board.data("attendance-rows", payload.rows || []);
			$board.data("attendance-kpis", payload.kpis || {});
			if (payload.date_label) {
				$board.find(".sp-attendance__date-label").text(payload.date_label);
			}
			set_dash_select_options($board.find(".sp-attendance__department"), attendance_department_options(payload));
			render_attendance_kpis($board);
			render_attendance_panel($board);
		},
		error() {
			$list.removeClass("is-loading");
			$board.data("attendance-rows", []);
			$board.data("attendance-kpis", {});
			render_attendance_kpis($board);
			$list.html(`
				<div class="sp-attendance__empty">
					<p>${escape_html(__("Could not load attendance."))}</p>
				</div>
			`);
		},
	});
}

function inject_celebrations($root) {
	if (dashboard_name() !== "Human Resource") {
		$root.find(".sp-dash-home, .sp-dash-split, .sp-dash-celebrations, .sp-dash-payroll, .sp-dash-inout").remove();
		return;
	}

	const $existingHome = $root.find(".sp-dash-home");
	if (
		$existingHome.length &&
		$existingHome.find(".sp-attendance-board").length &&
		!$existingHome.find(".sp-attendance__export").length &&
		$existingHome.find(".sp-inout-dash__department").length &&
		$existingHome.find(".sp-clock-btn").length &&
		$existingHome.find(".sp-dash-payroll").length &&
		$existingHome.find(".sp-payroll__list").length &&
		$existingHome.find(".sp-absence__type-filter").length &&
		$existingHome.find(".sp-absence__book").length &&
		$existingHome.children(".sp-dash-inout").nextAll(".sp-dash-split").length &&
		$existingHome.find(".sp-inout-dash__table-head span").length >= 6
	) {
		return;
	}
	$existingHome.remove();
	$root.find(".sp-dash-split, .sp-dash-inout, .sp-dash-payroll").remove();

	const $pills = $root.find(".sp-dash-pills").first();
	if (!$pills.length) return;

	const $home = $(`
		<div class="sp-dash-home">
			${attendance_board_html()}
			<section class="sp-dash-split">
				<section class="sp-dash-panel sp-dash-celebrations" aria-label="${escape_html(__("Birthdays & Anniversaries"))}" style="grid-column: 1 / -1;">
					<div class="sp-dash-panel__head">
						<h2 class="sp-dash-panel__title">${escape_html(__("Birthdays & Anniversaries"))}</h2>
						<div class="sp-dash-panel__filters">
							<div class="sp-dash-panel__filter">
								${dash_select_html({
									className: "sp-celebrations__type-filter",
									variant: "solid",
									label: __("Type"),
									value: "all",
									options: [
										{ value: "all", label: CELEBRATION_TYPES.all },
										{ value: "birthday", label: CELEBRATION_TYPES.birthday },
										{ value: "anniversary", label: CELEBRATION_TYPES.anniversary },
									],
								})}
							</div>
							<div class="sp-dash-panel__filter">
								${dash_select_html({
									className: "sp-celebrations__period",
									variant: "outline",
									label: __("Period"),
									value: "weekly",
									options: [
										{ value: "weekly", label: CELEBRATION_PERIODS.weekly },
										{ value: "monthly", label: CELEBRATION_PERIODS.monthly },
										{ value: "yearly", label: CELEBRATION_PERIODS.yearly },
									],
								})}
							</div>
						</div>
					</div>
					<div class="sp-celebrations__list"></div>
				</section>
				<section class="sp-dash-panel sp-dash-payroll" aria-label="${escape_html(__("Upcoming Absences"))}">
					<div class="sp-dash-panel__head">
						<h2 class="sp-dash-panel__title">${escape_html(__("Upcoming Absences"))}</h2>
						<div class="sp-dash-panel__filters">
							<div class="sp-dash-panel__filter">
								${dash_select_html({
									className: "sp-absence__type-filter",
									variant: "solid",
									label: __("Type"),
									value: "all",
									options: [{ value: "all", label: __("All Types") }],
								})}
							</div>
							<div class="sp-dash-panel__filter">
								${dash_select_html({
									className: "sp-payroll__period",
									variant: "outline",
									label: __("Period"),
									value: "monthly",
									options: [
										{ value: "monthly", label: __("Monthly") },
										{ value: "weekly", label: __("Weekly") },
										{ value: "yearly", label: __("Yearly") },
									],
								})}
							</div>
							<button type="button" class="sp-inout-dash__open sp-absence__book">${escape_html(__("Book Time Off"))}</button>
						</div>
					</div>
					<div class="sp-payroll__table-wrap">
						<div class="sp-payroll__table-head">
							<span class="sp-payroll__agent">${escape_html(__("Agent"))}</span>
							<span class="sp-payroll__hours">${escape_html(__("Absence Type"))}</span>
							<span class="sp-payroll__date">${escape_html(__("Dates"))}</span>
							<span class="sp-payroll__status">${escape_html(__("Status"))}</span>
						</div>
						<div class="sp-payroll__list"></div>
					</div>
				</section>
			</section>
			<section class="sp-dash-panel sp-dash-inout" aria-label="${escape_html(__("Who Is In"))}">
				<div class="sp-dash-panel__head">
					<h2 class="sp-dash-panel__title">${escape_html(__("Who Is In"))}</h2>
					<div class="sp-dash-panel__filters">
						<div class="sp-dash-panel__filter">
							${dash_select_html({
								className: "sp-inout-dash__department",
								variant: "outline",
								label: __("Department"),
								value: "",
								options: [{ value: "", label: __("All Departments") }],
							})}
						</div>
						<button type="button" class="sp-clock-btn">${escape_html(__("CLOCK"))}</button>
						<div class="sp-dash-panel__filter">
							${hrms.ui.inout_toggle_html({ value: "IN" })}
						</div>
						<button type="button" class="sp-inout-dash__open">${escape_html(__("View all"))}</button>
					</div>
				</div>
				<div class="sp-inout-dash__totals" aria-live="polite"></div>
				<div class="sp-inout-dash__summary"></div>
				<div class="sp-inout-dash__table-wrap">
					<div class="sp-inout-dash__table-head">
						<span>${escape_html(__("Name"))}</span>
						<span>${escape_html(__("In / Out"))}</span>
						<span>${escape_html(__("Check In"))}</span>
						<span>${escape_html(__("Check Out"))}</span>
						<span>${escape_html(__("Job / Pto Code"))}</span>
						<span>${escape_html(__("Device ID"))}</span>
					</div>
					<div class="sp-inout-dash__list"></div>
				</div>
			</section>
		</div>
	`);

	$pills.after($home);

	const $split = $home.find(".sp-dash-split").first();
	const $inout_panel = $home.find(".sp-dash-inout").first();
	const $payroll_panel = $home.find(".sp-dash-payroll").first();
	if ($inout_panel.length && $split.length) {
		$inout_panel.insertBefore($split);
	}
	if ($payroll_panel.length && $split.length) {
		$payroll_panel.insertAfter($split);
	}

	bind_dash_selects($home);
	bind_attendance_board($home.find(".sp-attendance-board"));

	const $celebrations = $home.find(".sp-dash-celebrations");
	reload_celebrations($celebrations);
	$celebrations.find(".sp-celebrations__period, .sp-celebrations__type-filter").on("change", function () {
		reload_celebrations($celebrations);
	});

	const $payroll = $home.find(".sp-dash-payroll");
	reload_payroll($payroll);
	$payroll.find(".sp-payroll__period").on("change", function () {
		reload_payroll($payroll);
	});
	$payroll.find(".sp-absence__type-filter").on("change", function () {
		render_payroll_panel($payroll);
	});
	$payroll.find(".sp-absence__book").on("click", () => go(["paid-time-off"]));

	const $inout = $home.find(".sp-dash-inout");
	$inout.find(".sp-inout-dash__open").on("click", () => go(["in-out-today"]));
	$inout.find(".sp-clock-btn").on("click", () => open_inout_clock_entry($inout));
	$inout.find(".sp-inout-dash__department").on("change", function () {
		render_inout_panel($inout);
	});
	hrms.ui.bind_inout_toggle($inout.find(".sp-inout-toggle"), () => {
		render_inout_rows($inout);
	});
	load_inout($inout);
}

function format_hours(value) {
	const hours = Number(value || 0);
	if (!hours) return "—";
	return `${hours.toFixed(1)}h`;
}

function format_payroll_money(amount, currency) {
	if (amount == null || amount === "") return "—";
	const currency_code = currency || "";
	if (typeof format_currency === "function") {
		return format_currency(amount, currency_code);
	}
	if (frappe.utils && typeof frappe.utils.fmt_money === "function") {
		return frappe.utils.fmt_money(amount, null, currency_code);
	}
	const value = Number(amount);
	if (Number.isFinite(value)) {
		return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	}
	return String(amount);
}

function format_pay_amount(row) {
	return format_payroll_money(row.net_pay, row.currency);
}

function format_gross_amount(row) {
	if (row.gross_pay == null || row.gross_pay === "") return "—";
	return format_payroll_money(row.gross_pay, row.currency);
}

function format_ss_amount(row) {
	if (row.ss_contribution == null || row.ss_contribution === "") return "—";
	return format_payroll_money(row.ss_contribution, row.currency);
}

function render_payroll_rows(rows) {
	if (!rows.length) {
		return `
			<div class="sp-payroll__empty">
				<p>${escape_html(__("No upcoming absences for this period yet."))}</p>
			</div>
		`;
	}

	return rows
		.map(
			(row) => `
			<div class="sp-payroll__row" role="button" tabindex="0" data-employee="${escape_html(row.employee || "")}" data-leave="${escape_html(row.leave_application || "")}">
				<span class="sp-payroll__agent">
					<span class="sp-payroll__avatar">${celebration_avatar(row)}</span>
					<span class="sp-payroll__agent-meta">
						<span class="sp-payroll__name">${escape_html(row.employee_name)}</span>
						${row.subtitle ? `<span class="sp-payroll__subtitle">${escape_html(row.subtitle)}</span>` : ""}
					</span>
				</span>
				<span class="sp-payroll__hours">${escape_html(row.leave_type || __("—"))}</span>
				<span class="sp-payroll__date">${escape_html(row.date_label || "")}</span>
				<span class="sp-payroll__status sp-payroll__status--${escape_html(row.status_class || row.status || "open")}">
					<span class="sp-payroll__status-dot" aria-hidden="true"></span>
					<span class="sp-payroll__status-label">${escape_html(row.status_label || row.status || "")}</span>
				</span>
			</div>
		`
		)
		.join("");
}

function absence_type_value($widget) {
	return $widget.find(".sp-absence__type-filter").val() || "all";
}

function absence_type_options(rows) {
	const options = [{ value: "all", label: __("All Types") }];
	const types = Array.from(
		new Set(
			(rows || [])
				.map((row) => row.leave_type)
				.filter((type) => type != null && type !== ""),
		),
	);
	types.sort((a, b) => String(a).localeCompare(String(b)));
	return options.concat(types.map((type) => ({ value: type, label: type })));
}

function render_payroll_panel($widget) {
	const $list = $widget.find(".sp-payroll__list");
	const rows = $widget.data("absence-rows") || [];
	const type = absence_type_value($widget);
	const filtered = type === "all" ? rows : rows.filter((row) => row.leave_type === type);

	$list.html(render_payroll_rows(filtered));
	const open_absence_row = function () {
		const leaveApplication = $(this).data("leave");
		const employee = $(this).data("employee");
		if (leaveApplication) {
			frappe.set_route("Form", "Leave Application", leaveApplication);
			return;
		}
		if (employee) frappe.set_route("Form", "Employee", employee);
	};
	$list.find(".sp-payroll__row").on("click", open_absence_row);
	$list.find(".sp-payroll__row").on("keydown", function (event) {
		if (event.key === "Enter" || event.key === " ") {
			event.preventDefault();
			open_absence_row.call(this);
		}
	});
}

function reload_payroll($widget) {
	const period = $widget.find(".sp-payroll__period").val() || "monthly";
	load_payroll($widget, period);
}

function load_payroll($widget, period) {
	const $list = $widget.find(".sp-payroll__list");
	$list.addClass("is-loading");

	frappe.call({
		method: "hrms.hr.desk_dashboard.get_upcoming_absences",
		args: { period },
		callback(r) {
			$list.removeClass("is-loading");
			const rows = r.message?.rows || [];

			$widget.data("absence-rows", rows);

			const $typeSelect = $widget.find(".sp-absence__type-filter");
			if ($typeSelect.length) {
				set_dash_select_options($typeSelect, absence_type_options(rows));
			}

			render_payroll_panel($widget);
		},
		error() {
			$list.removeClass("is-loading");
			$widget.data("absence-rows", []);

			const $typeSelect = $widget.find(".sp-absence__type-filter");
			if ($typeSelect.length) {
				set_dash_select_options($typeSelect, [{ value: "all", label: __("All Types") }], true);
			}

			$list.html(`
				<div class="sp-payroll__empty">
					<p>${escape_html(__("Could not load upcoming absences."))}</p>
				</div>
			`);
		},
	});
}

function inout_status_label(row) {
	if (hrms.ui.late_status_label) {
		return hrms.ui.late_status_label(row);
	}
	if (row.late) return row.late_label ? `${__("LATE")} ${row.late_label}` : __("LATE");
	return row.status || __("OUT");
}

function inout_status_class(row) {
	if (row.late) return "is-late";
	if (row.status === "IN") return "is-in";
	return "is-out";
}

function render_inout_empty(message) {
	return `
		<div class="sp-inout-dash__empty">
			<p>${escape_html(message)}</p>
		</div>
	`;
}

function inout_none_department() {
	return "__none__";
}

function matches_inout_department(row, department) {
	if (!department) return true;
	if (department === inout_none_department()) return !row.department;
	return row.department === department;
}

function inout_department_value($widget) {
	return $widget.find(".sp-inout-dash__department").val() || "";
}

function inout_totals_from_rows(rows) {
	return {
		total: rows.length,
		in_count: rows.filter((row) => row.status === "IN").length,
		out_count: rows.filter((row) => row.status === "OUT").length,
		late: rows.filter((row) => row.late).length,
	};
}

function scoped_inout_rows($widget) {
	const department = inout_department_value($widget);
	return ($widget.data("inout-rows") || []).filter((row) => matches_inout_department(row, department));
}

function filtered_inout_rows($widget) {
	const status = hrms.ui.inout_toggle_value($widget.find(".sp-inout-toggle"));
	const rows = scoped_inout_rows($widget);
	return rows.filter((row) => row.status === status);
}

function inout_department_options(payload) {
	const options = [{ value: "", label: __("All Departments") }];
	(payload.departments || []).forEach((name) => options.push({ value: name, label: name }));
	if ((payload.details || []).some((row) => !row.department)) {
		options.push({ value: inout_none_department(), label: __("No Department") });
	}
	return options;
}

function render_inout_totals($widget) {
	const totals = inout_totals_from_rows(scoped_inout_rows($widget));
	$widget.find(".sp-inout-dash__totals").html(`
		<span><strong>${escape_html(__("Total"))}:</strong> ${totals.total}</span>
		<span><strong>${escape_html(__("IN"))}:</strong> ${totals.in_count}</span>
		<span><strong>${escape_html(__("OUT"))}:</strong> ${totals.out_count}</span>
		<span><strong>${escape_html(__("Late"))}:</strong> ${totals.late}</span>
	`);
}

function render_inout_summary($widget) {
	const $summary = $widget.find(".sp-inout-dash__summary");
	const department = inout_department_value($widget);
	const rows = ($widget.data("inout-summary") || []).filter((row) => {
		if (!department) return true;
		if (department === inout_none_department()) return row.department === __("No Department");
		return row.department === department;
	});

	if (!rows.length) {
		$summary.empty().hide();
		return;
	}

	$summary.html(hrms.ui.inout_summary_table_html(rows, escape_html)).show();
}

function render_inout_panel($widget) {
	render_inout_totals($widget);
	render_inout_summary($widget);
	render_inout_rows($widget);
}

function render_inout_rows($widget) {
	const $list = $widget.find(".sp-inout-dash__list");
	const rows = filtered_inout_rows($widget);
	if (!rows.length) {
		$list.html(render_inout_empty(__("No agents to show for this filter.")));
		return;
	}

	$list.html(
		rows
			.map(
				(row) => `
			<div class="sp-inout-dash__item">
				<button type="button" class="sp-inout-dash__row" data-employee="${escape_html(row.employee)}">
					<span class="sp-inout-dash__agent">
						<span class="sp-inout-dash__avatar">${celebration_avatar(row)}</span>
						<span class="sp-inout-dash__agent-meta">
							<span class="sp-inout-dash__name">${escape_html(row.employee_name || row.employee || "")}</span>
							${row.department ? `<span class="sp-inout-dash__dept">${escape_html(row.department)}</span>` : ""}
						</span>
					</span>
					<span class="sp-inout-dash__status-pill ${inout_status_class(row)}">${escape_html(inout_status_label(row))}</span>
					<span class="sp-inout-dash__time">${escape_html(format_attendance_clock(row.in_time))}</span>
					<span class="sp-inout-dash__time">${escape_html(format_attendance_clock(row.out_time))}</span>
					<span class="sp-inout-dash__pto">${escape_html(row.pto_code || "—")}</span>
					<span class="sp-inout-dash__device">${escape_html(row.device_id || "—")}</span>
				</button>
				${render_inout_notes(row)}
			</div>
		`
			)
			.join("")
	);

	$list.find(".sp-inout-dash__row").on("click", function () {
		const employee = $(this).data("employee");
		if (employee) frappe.set_route("Form", "Employee", employee);
	});
	if (hrms.time && typeof hrms.time.bind_adjustment_actions === "function") {
		hrms.time.bind_adjustment_actions($widget, () => load_inout($widget));
	}
}

function render_inout_notes(row) {
	const comments = (row.comments || [])
		.slice(0, 2)
		.map((comment) => {
			const text = hrms.time?.format_hours_comment
				? hrms.time.format_hours_comment(comment)
				: comment.content || "";
			return `<div class="sp-inout-dash__comment">${escape_html(text)}</div>`;
		})
		.join("");
	const adjustment = hrms.time?.render_adjustment_html ? hrms.time.render_adjustment_html(row.adjustment) : "";
	if (!comments && !adjustment) {
		return "";
	}
	return `<div class="sp-inout-dash__notes">${comments}${adjustment}</div>`;
}

function load_inout($widget) {
	const $list = $widget.find(".sp-inout-dash__list");
	$list.addClass("is-loading");

	frappe.call({
		method: "hrms.hr.page.in_out_today.in_out_today.get_in_out_today",
		callback(r) {
			$list.removeClass("is-loading");
			const payload = r.message || {};
			$widget.data("inout-rows", payload.details || []);
			$widget.data("inout-summary", payload.summary || []);
			set_dash_select_options($widget.find(".sp-inout-dash__department"), inout_department_options(payload));
			render_inout_panel($widget);
		},
		error() {
			$list.removeClass("is-loading");
			$widget.data("inout-rows", []);
			$widget.data("inout-summary", []);
			render_inout_totals($widget);
			$widget.find(".sp-inout-dash__summary").empty().hide();
			$list.html(render_inout_empty(__("Could not load today's timeclock.")));
		},
	});
}

function refresh_live_home_panels() {
	$(".sp-dash-hours").each(function () {
		load_hours($(this));
	});
	$(".sp-dash-home .sp-dash-inout").each(function () {
		load_inout($(this));
	});
	$(".sp-dash-home .sp-attendance-board").each(function () {
		load_attendance_board($(this));
	});
}

$(document).off("sp:hours-refresh.sp-dash").on("sp:hours-refresh.sp-dash", () => {
	refresh_live_home_panels();
});

$(document).off("page-change.sp-dash-live").on("page-change.sp-dash-live", () => {
	setTimeout(() => {
		if (dashboard_name() === "Human Resource") {
			refresh_live_home_panels();
		}
		if (hrms.in_out_today?.$body?.length && frappe.get_route?.()?.[0] === "in-out-today") {
			hrms.in_out_today.refresh();
		}
	}, 120);
});

function hide_attendance_charts($root) {
	if (dashboard_name() !== "Attendance") {
		$root.removeClass("sp-dash--hours");
		return;
	}
	$root.addClass("sp-dash--hours");
}

function hours_filter_state($panel) {
	return {
		from_date: $panel.find(".sp-hours__from").val() || frappe.datetime.get_today(),
		to_date: $panel.find(".sp-hours__to").val() || frappe.datetime.get_today(),
		employee: $panel.find(".sp-hours__employee").val() || "",
		department: $panel.find(".sp-hours__department").val() || "",
	};
}

function hours_employee_options($panel) {
	const department = $panel.find(".sp-hours__department").val() || "";
	return [
		{ value: "", label: __("All Agents") },
		...($panel.data("hours-employees") || [])
			.filter((row) => !department || row.department === department)
			.map((row) => ({
				value: row.name,
				label: row.employee_name || row.name,
			})),
	];
}

function hours_department_options($panel) {
	return [
		{ value: "", label: __("All Departments") },
		...($panel.data("hours-departments") || []).map((row) => ({
			value: row.name,
			label: row.name,
		})),
	];
}

function paint_hours_filter_selects($panel) {
	set_dash_select_options($panel.find(".sp-hours__department"), hours_department_options($panel));
	set_dash_select_options($panel.find(".sp-hours__employee"), hours_employee_options($panel));
	paint_hours_people($panel);
}

function close_hours_quick_menus() {
	$(".sp-hours__quick-wrap").removeClass("is-open");
	$(".sp-hours__quick-menu").prop("hidden", true);
	$(".sp-hours__quick-btn").attr("aria-expanded", "false");
}

function bind_hours_select_search($wrap) {
	const $select = $wrap.children("select");
	const $menu = $wrap.children(".sp-dash-select__menu");
	if (!$select.hasClass("sp-hours__employee") || !$menu.length) return;
	if ($menu.find(".sp-dash-select__search").length) return;

	const $search = $(
		`<input type="search" class="sp-dash-select__search" placeholder="${escape_html(__("Search agents"))}" autocomplete="off" />`,
	);
	$menu.prepend($search);
	$search.on("click", (event) => event.stopPropagation());
	$search.on("keydown", (event) => {
		if (event.key === "Escape") {
			event.preventDefault();
			close_dash_selects();
			$wrap.children(".sp-dash-select__btn").trigger("focus");
		} else if (event.key === "Enter") {
			event.preventDefault();
		}
	});
	$search.on("input", function () {
		const query = String(this.value || "").trim().toLowerCase();
		$menu.find(".sp-dash-select__option").each(function () {
			const value = String($(this).attr("data-value") || "");
			const text = String($(this).text() || "").toLowerCase();
			$(this).toggle(!query || !value || text.includes(query));
		});
	});
}

function local_hours_presets() {
	const today = frappe.datetime.get_today();
	const m = moment(today);
	const fmt = (value) => value.format("YYYY-MM-DD");
	return {
		today: [today, today],
		this_week: [fmt(m.clone().startOf("week")), fmt(m.clone().endOf("week"))],
		last_week: [fmt(m.clone().subtract(1, "week").startOf("week")), fmt(m.clone().subtract(1, "week").endOf("week"))],
		this_month: [fmt(m.clone().startOf("month")), fmt(m.clone().endOf("month"))],
		current_pay_period: [fmt(m.clone().startOf("week")), fmt(m.clone().endOf("week"))],
		previous_pay_period: [fmt(m.clone().subtract(1, "week").startOf("week")), fmt(m.clone().subtract(1, "week").endOf("week"))],
	};
}

function hours_date_label(value) {
	if (!value) return "";
	const parsed = moment(value);
	return parsed.isValid() ? parsed.format("MM-DD, ddd") : frappe.datetime.str_to_user(value);
}

function hours_sort_value(row, field) {
	switch (field) {
		case "employee_name":
			return String(row.employee_name || row.employee || "").toLowerCase();
		case "attendance_date":
			return row.attendance_date || "";
		case "in_time":
			return row.in_time || "";
		case "out_time":
			return row.out_time || "";
		case "working_hours":
			return row_working_hours(row);
		case "daily_pay":
			return Number(row.daily_pay || 0);
		case "week_ss":
			return Number(row.week_ss || 0);
		case "net_daily_pay":
			return Number(row.net_daily_pay || 0);
		case "status":
			return String(row.status || "").toLowerCase();
		case "shift":
			return String(row.shift || row.leave_type || "").toLowerCase();
		default:
			return "";
	}
}

function compare_hours_sort_values(left, right) {
	const empty_left = left == null || left === "";
	const empty_right = right == null || right === "";
	if (empty_left && empty_right) return 0;
	if (empty_left) return 1;
	if (empty_right) return -1;
	if (typeof left === "number" && typeof right === "number") return left - right;
	return String(left).localeCompare(String(right), undefined, {
		numeric: true,
		sensitivity: "base",
	});
}

function sort_hours_rows(rows, sort) {
	const field = sort?.field;
	if (!field) return rows.slice();
	const dir = sort.order === "asc" ? 1 : -1;
	return rows
		.map((row, index) => ({ row, index }))
		.sort((a, b) => {
			const cmp = compare_hours_sort_values(
				hours_sort_value(a.row, field),
				hours_sort_value(b.row, field),
			);
			if (cmp) return cmp * dir;
			return a.index - b.index;
		})
		.map((item) => item.row);
}

function hours_sort_state($panel) {
	return $panel.data("hours-sort") || { ...HOURS_DEFAULT_SORT };
}

function render_hours_table_head() {
	const buttons = hours_sort_columns().map(([field, label]) => {
		const active = field === HOURS_DEFAULT_SORT.field;
		return `
			<button type="button" class="sp-hours__sort${active ? " is-active" : ""}" data-sort="${escape_html(field)}" aria-sort="${active ? "descending" : "none"}" title="${escape_html(__("Sort by {0}", [__(label)]))}">
				<span class="sp-hours__sort-label">${escape_html(__(label))}</span>
				<span class="sp-hours__sort-icon" aria-hidden="true">${ICONS.sortDesc}</span>
			</button>`;
	}).join("");
	return `${buttons}<span></span>`;
}

function sync_hours_sort_ui($panel) {
	const sort = hours_sort_state($panel);
	$panel.find(".sp-hours__sort").each(function () {
		const $btn = $(this);
		const field = $btn.data("sort");
		const active = field === sort.field;
		const order = active ? sort.order : "desc";
		$btn.toggleClass("is-active", active);
		$btn.attr("aria-sort", active ? (order === "asc" ? "ascending" : "descending") : "none");
		$btn.find(".sp-hours__sort-icon").html(order === "asc" ? ICONS.sortAsc : ICONS.sortDesc);
	});
}

function hours_selected_employee($panel) {
	return $panel.find(".sp-hours__employee").val() || "";
}

function hours_people_rows($panel) {
	const department = $panel.find(".sp-hours__department").val() || "";
	const query = String($panel.find(".sp-hours__people-search").val() || "")
		.trim()
		.toLowerCase();
	return ($panel.data("hours-employees") || [])
		.filter((row) => !department || row.department === department)
		.filter((row) => {
			if (!query) return true;
			const label = hrms.time?.employee_label
				? hrms.time.employee_label(row)
				: row.employee_name || row.name;
			return String(label || "").toLowerCase().includes(query);
		})
		.sort((a, b) => {
			const left = hrms.time?.employee_label
				? hrms.time.employee_label(a)
				: a.employee_name || a.name || "";
			const right = hrms.time?.employee_label
				? hrms.time.employee_label(b)
				: b.employee_name || b.name || "";
			return left.localeCompare(right, undefined, { sensitivity: "base" });
		});
}

function paint_hours_people($panel) {
	const $list = $panel.find(".sp-hours__people-list");
	if (!$list.length) return;
	const selected = hours_selected_employee($panel);
	const people = hours_people_rows($panel);
	const rows = [
		`<button type="button" class="sp-hours__person${selected ? "" : " is-selected"}" data-employee="">
			<span class="sp-hours__person-index">0</span>
			<span class="sp-hours__person-name">${escape_html(__("All Agents"))}</span>
		</button>`,
	];
	people.forEach((row, index) => {
		const label = hrms.time?.employee_label
			? hrms.time.employee_label(row)
			: row.employee_name || row.name;
		rows.push(`
			<button type="button" class="sp-hours__person${row.name === selected ? " is-selected" : ""}" data-employee="${escape_html(row.name)}">
				<span class="sp-hours__person-index">${index + 1}</span>
				<span class="sp-hours__person-name">${escape_html(label)}</span>
			</button>`);
	});
	const query = String($panel.find(".sp-hours__people-search").val() || "").trim();
	if (!people.length && query) {
		rows.push(`<div class="sp-hours__people-empty">${escape_html(__("No agents match that name."))}</div>`);
	}
	const scroll = $list.scrollTop();
	$list.html(rows.join(""));
	$list.scrollTop(scroll);
}

function hours_person_money_cells(row) {
	const flags = hours_pay_fields();
	const parts = [];
	if (flags.salary) {
		parts.push(`<span>${escape_html(row ? format_hours_money(row.daily_pay) : "")}</span>`);
	}
	if (flags.ss) {
		parts.push(
			`<span>${escape_html(row && Number(row.ss_deduction) ? format_hours_money(row.ss_deduction) : row ? "—" : "")}</span>`,
		);
	}
	if (flags.salary) {
		parts.push(`<span>${escape_html(row ? format_hours_money(row.net_daily_pay) : "")}</span>`);
	}
	return parts.join("");
}

function render_hours_person_head() {
	const flags = hours_pay_fields();
	const labels = [__("Day"), __("Date"), __("In"), __("Out"), __("Hours"), __("Status"), __("Shift")];
	if (flags.salary) labels.push(__("Gross"));
	if (flags.ss) labels.push(__("SS"));
	if (flags.salary) labels.push(__("Net"));
	return labels.map((label) => `<span>${escape_html(label)}</span>`).join("") + "<span></span>";
}

function hours_dates_in_range($panel) {
	const dates = [];
	const start = moment($panel.find(".sp-hours__from").val());
	const end = moment($panel.find(".sp-hours__to").val());
	if (!start.isValid() || !end.isValid()) return dates;
	const cursor = start.clone();
	while (cursor.isSameOrBefore(end, "day")) {
		dates.push(cursor.format("YYYY-MM-DD"));
		cursor.add(1, "day");
	}
	return dates;
}

function render_hours_person_days($panel, rows) {
	const dates = hours_dates_in_range($panel);
	if (!dates.length) {
		return `<div class="sp-hours__empty"><p>${escape_html(__("Choose a valid date range."))}</p></div>`;
	}
	const by_date = {};
	(rows || []).forEach((row) => {
		const key = moment(row.attendance_date).isValid()
			? moment(row.attendance_date).format("YYYY-MM-DD")
			: "";
		if (!key) return;
		if (!by_date[key]) by_date[key] = [];
		by_date[key].push(row);
	});
	Object.values(by_date).forEach((dayRows) => {
		dayRows.sort((a, b) => String(a.in_time || "").localeCompare(String(b.in_time || "")));
	});
	const employee = hours_selected_employee($panel);
	const parts = [];
	dates.forEach((date, dayIndex) => {
		const dayRows = by_date[date] || [];
		const extra = Number(dayRows.find((row) => Number(row.adjustment_hours))?.adjustment_hours || 0);
		const last = Math.max(dayRows.length - 1, 0);
		if (!dayRows.length) {
			parts.push(render_hours_person_row(date, null, true, dayIndex, employee, 0));
		} else {
			dayRows.forEach((row, index) => {
				parts.push(
					render_hours_person_row(date, row, index === 0, dayIndex, employee, index === last ? extra : 0),
				);
			});
			parts.push(render_hours_person_notes(dayRows));
		}
		if (moment(date).day() === 6) {
			parts.push(render_hours_person_week($panel, date, by_date));
		}
	});
	return parts.join("");
}

function render_hours_person_row(date, row, showDay, dayIndex, employee, hoursExtra) {
	const when = moment(date);
	const name = row?.name || "";
	const hours = row ? row_working_hours(row) + Number(hoursExtra || 0) : 0;
	const actions = `<button type="button" class="sp-hours__link" data-act="add" data-date="${escape_html(date)}">${escape_html(__("add"))}</button>${
		name
			? `<button type="button" class="sp-hours__link" data-act="edit">${escape_html(__("edit"))}</button>
				<button type="button" class="sp-hours__link" data-act="del">${escape_html(__("del"))}</button>`
			: ""
	}`;
	return `
		<div class="sp-hours__person-row${dayIndex % 2 ? " is-alt" : ""}" data-name="${escape_html(name)}" data-kind="${escape_html(row?.kind || "")}" data-date="${escape_html(date)}" data-employee="${escape_html(employee || "")}" data-in-log="${escape_html(row?.in_log || "")}" data-out-log="${escape_html(row?.out_log || "")}">
			<span class="sp-hours__person-day">${showDay && when.isValid() ? escape_html(when.format("ddd")) : ""}</span>
			<span>${showDay && when.isValid() ? escape_html(when.format("MM/DD")) : ""}</span>
			<span>${escape_html(format_hours_clock(row?.in_time))}</span>
			<span>${escape_html(format_hours_clock(row?.out_time))}</span>
			<span>${escape_html(row ? format_hours_duration(hours) : "")}</span>
			<span>${escape_html(row ? __(row.status || "") : "")}</span>
			<span>${escape_html(row?.shift || "")}</span>
			${hours_person_money_cells(row)}
			<span class="sp-hours__row-actions">${actions}</span>
		</div>
		${row && hrms.time?.render_adjustment_html ? hrms.time.render_adjustment_html(row.adjustment) : ""}`;
}

function hours_day_total(dayRows) {
	const punches = (dayRows || []).reduce((sum, row) => sum + row_working_hours(row), 0);
	const extra = Number((dayRows || []).find((row) => Number(row.adjustment_hours))?.adjustment_hours || 0);
	return punches + extra;
}

function render_hours_person_notes(dayRows) {
	const source = dayRows.find((row) => (row.comments || []).length);
	if (!source) return "";
	const who = source.employee_label || source.employee_name || source.employee || "";
	const dayTotal = hours_day_total(dayRows);
	return (source.comments || [])
		.map((comment) => {
			const delta = hrms.time?.adjustment_delta?.(comment);
			const removable = delta != null && comment?.name && source.name;
			const nextHours = dayTotal - (delta || 0);
			const button = removable
				? `<button type="button" class="sp-hours__note-x" data-attendance="${escape_html(source.name)}" data-comment="${escape_html(comment.name)}" data-next-hours="${escape_html(nextHours)}" aria-label="${escape_html(__("Delete adjustment"))}">×</button>`
				: "";
			return `<div class="sp-hours__person-note"><span>${escape_html(__("{0} Note: {1}", [who, comment.content || ""]))}</span>${button}</div>`;
		})
		.join("");
}

function render_hours_person_week($panel, saturday, byDate) {
	const end = moment(saturday);
	const start = end.clone().startOf("week");
	let hours = 0;
	let pay = 0;
	let net = 0;
	let ss = 0;
	const seen = new Set();
	const cursor = start.clone();
	while (cursor.isSameOrBefore(end, "day")) {
		const key = cursor.format("YYYY-MM-DD");
		(byDate[key] || []).forEach((row) => {
			hours += row_working_hours(row);
			pay += Number(row.daily_pay || 0);
			net += Number(row.net_daily_pay || 0);
			if (!seen.has(key)) {
				seen.add(key);
				hours += Number(row.adjustment_hours || 0);
			}
			if (row.week_ss && !seen.has(`ss:${row.week_start || key}`)) {
				seen.add(`ss:${row.week_start || key}`);
				ss += Number(row.week_ss || 0);
			}
		});
		cursor.add(1, "day");
	}
	const flags = hours_pay_fields();
	return `<div class="sp-hours__person-week">
		<span>${escape_html(format_hours_duration(hours))}</span>
		${flags.salary ? `<span>${escape_html(format_hours_money(pay))}</span>` : ""}
		${flags.ss ? `<span>${escape_html(format_hours_money(ss))}</span>` : ""}
		${flags.salary ? `<span>${escape_html(format_hours_money(net))}</span>` : ""}
	</div>`;
}

function paint_hours_list($panel) {
	paint_hours_people($panel);
	const $list = $panel.find(".sp-hours__list");
	const employee = hours_selected_employee($panel);
	$panel.toggleClass("is-person", Boolean(employee));
	if (employee) {
		$panel.find(".sp-hours__table-head").html(render_hours_person_head());
		$list.html(render_hours_person_days($panel, $panel.data("hours-rows") || []));
		bind_hours_row_actions($panel, $list);
		return;
	}
	$panel.find(".sp-hours__table-head").html(render_hours_table_head());
	const rows = sort_hours_rows($panel.data("hours-rows") || [], hours_sort_state($panel));
	$list.html(render_hours_rows(rows, $panel.find(".sp-hours__group-by").is(":checked")));
	bind_hours_row_actions($panel, $list);
	sync_hours_sort_ui($panel);
}

function apply_quick_dates($panel, key) {
	const presets = $panel.data("hours-presets") || local_hours_presets();
	if (key === "custom") return;
	const range = presets[key];
	if (!range) return;
	$panel.find(".sp-hours__from").val(range[0]);
	$panel.find(".sp-hours__to").val(range[1]);
}

function normalize_hours_dates($panel) {
	const $from = $panel.find(".sp-hours__from");
	const $to = $panel.find(".sp-hours__to");
	const from = $from.val();
	const to = $to.val();
	if (from && to && from > to) {
		$to.val(from);
	}
}

function open_hours_date_picker(input) {
	if (!input?.showPicker) return;
	try {
		input.showPicker();
	} catch (error) {
		/* picker already open or not allowed */
	}
}

function hours_listview_stub($panel) {
	return {
		doctype: "Attendance",
		refresh() {
			load_hours($panel);
		},
		filter_area: {
			get() {
				const filters = hours_filter_state($panel);
				const rows = [
					["Attendance", "attendance_date", "Between", [filters.from_date, filters.to_date]],
				];
				if (filters.employee) rows.push(["Attendance", "employee", "=", filters.employee]);
				if (filters.department) rows.push(["Attendance", "department", "=", filters.department]);
				return rows;
			},
		},
		page: { wrapper: $panel, page_form: $panel.find(".sp-hours__toolbar") },
	};
}

function format_hours_clock(value) {
	if (!value && value !== 0) return "";
	if (hrms.time?.format_clock) {
		return hrms.time.format_clock(value) || String(value);
	}
	return frappe.datetime.str_to_user(value) || String(value);
}

function format_attendance_clock(value) {
	return format_hours_clock(value) || "—";
}

function format_hours_duration(value) {
	if (hrms.time?.format_hours) return hrms.time.format_hours(value);
	return value == null || value === "" ? "" : String(value);
}

function row_working_hours(row) {
	if (hrms.time?.hours_for_row) return hrms.time.hours_for_row(row);
	return Number(row?.working_hours || 0);
}

function format_hours_money(value) {
	return format_currency(Number(value || 0));
}

function render_hours_totals_text(totals) {
	const flags = hours_pay_fields();
	const parts = [
		__("Total Hours: {0}", [format_hours_duration(totals.total)]),
		__("Paid Hours: {0}", [format_hours_duration(totals.paid)]),
	];
	if (flags.salary) {
		parts.push(__("Gross: {0}", [format_hours_money(totals.daily_pay)]));
	}
	if (flags.ss) {
		parts.push(__("SS: {0}", [format_hours_money(totals.ss_deduction)]));
	}
	if (flags.salary) {
		parts.push(__("Net: {0}", [format_hours_money(totals.net_daily_pay)]));
	}
	if (flags.ss && Number(totals.tax_deduction || 0) > 0) {
		parts.push(__("Tax: {0}", [format_hours_money(totals.tax_deduction)]));
	}
	return parts.join("    ");
}

function format_hours_comment(comment) {
	if (hrms.time?.format_hours_comment) {
		return hrms.time.format_hours_comment(comment);
	}
	const when = moment(comment.creation);
	const time = when.isValid() ? when.format(hrms.time?.CLOCK_FORMAT || "h:mm A") : "";
	const date = when.isValid() ? when.format("MM/DD/YYYY") : "";
	const who = comment.comment_by || __("Admin");
	return __("Comment ({0}, {1}, {2}): {3}", [who, time, date, comment.content || ""]);
}

function render_hours_comments(comments) {
	if (!comments || !comments.length) return "";
	return comments
		.map(
			(comment) =>
				`<div class="sp-hours__comment">${escape_html(format_hours_comment(comment))}</div>`,
		)
		.join("");
}

function render_hours_row(row) {
	const kind = row.kind || "attendance";
	const is_lunch = kind === "lunch";
	const actions = is_lunch
		? ""
		: `<span class="sp-hours__row-actions">
					<button type="button" class="sp-hours__link" data-act="edit">${escape_html(__("edit"))}</button>
					<button type="button" class="sp-hours__link" data-act="del">${escape_html(__("del"))}</button>
				</span>`;
	return `
		<div class="sp-hours__row" data-name="${escape_html(row.name || "")}" data-kind="${escape_html(
			kind,
		)}" data-in-log="${escape_html(row.in_log || "")}" data-out-log="${escape_html(row.out_log || "")}">
			<div class="sp-hours__row-main">
				<span>${escape_html(row.employee_name || row.employee || "")}${
					row.is_floor_worker
						? `<span class="sp-floor-worker-badge" style="display:inline-block;margin-left:6px;padding:0 6px;border-radius:999px;background:#e7f6ec;color:#146c43;font-size:11px;font-weight:600;line-height:18px;vertical-align:middle;">floorworkers</span>`
						: ""
				}</span>
				<span>${escape_html(hours_date_label(row.attendance_date))}</span>
				<span>${escape_html(format_hours_clock(row.in_time))}</span>
				<span>${escape_html(format_hours_clock(row.out_time))}</span>
				<span>${escape_html(format_hours_duration(row_working_hours(row)))}</span>
				<span>${escape_html(__(row.status || ""))}</span>
				<span>${escape_html(row.shift || row.leave_type || row.job || "")}</span>
				${hours_pay_fields().salary ? `<span class="sp-hours__gross">${escape_html(format_hours_money(row.daily_pay))}</span>` : ""}
				${hours_pay_fields().ss ? `<span class="sp-hours__ss">${escape_html(
					Number(row.ss_deduction) ? format_hours_money(row.ss_deduction) : "—",
				)}</span>` : ""}
				${hours_pay_fields().salary ? `<span class="sp-hours__net">${escape_html(format_hours_money(row.net_daily_pay))}</span>` : ""}
				${actions || "<span class=\"sp-hours__row-actions\"></span>"}
			</div>
			${render_hours_comments(row.comments)}
			${hrms.time?.render_adjustment_html ? hrms.time.render_adjustment_html(row.adjustment) : ""}
		</div>`;
}

function hours_week_label(start, end) {
	const from = start ? moment(start) : null;
	const to = end ? moment(end) : null;
	if (from?.isValid() && to?.isValid()) {
		return __("Week of {0} – {1}", [from.format("MM-DD"), to.format("MM-DD")]);
	}
	return __("Week");
}

function group_hours_by_week(rows) {
	const weeks = [];
	const index = {};
	rows.forEach((row) => {
		const key = row.week_start || row.attendance_date || "";
		if (!index[key]) {
			index[key] = {
				start: row.week_start || key,
				end: row.week_end || key,
				rows: [],
				hours: 0,
				pay: 0,
				ss: 0,
				tax: 0,
				net: 0,
				seen_employees: {},
			};
			weeks.push(index[key]);
		}
		const week = index[key];
		week.rows.push(row);
		week.hours += row_working_hours(row);
		week.pay += Number(row.daily_pay || 0);
		const employee = row.employee || "";
		if (employee && !week.seen_employees[employee]) {
			week.seen_employees[employee] = true;
			week.ss += Number(row.week_ss || 0);
			week.tax += Number(row.week_tax || 0);
		}
		if (row.week_end) week.end = row.week_end;
	});
	weeks.forEach((week) => {
		week.net = week.pay - week.ss - week.tax;
	});
	return weeks;
}

function render_hours_date_groups(rows) {
	const groups = [];
	const index = {};
	rows.forEach((row) => {
		const key = row.attendance_date || "";
		if (!index[key]) {
			index[key] = { date: key, rows: [], hours: 0 };
			groups.push(index[key]);
		}
		index[key].rows.push(row);
		index[key].hours += row_working_hours(row);
	});
	return groups
		.map((group) => {
			const label = hours_date_label(group.date) || __("No date");
			return `
			<div class="sp-hours__date-group">
				<div class="sp-hours__date-head">
					<span>${escape_html(label)}</span>
					<span>${escape_html(format_hours_duration(group.hours))}</span>
				</div>
				${group.rows.map(render_hours_row).join("")}
			</div>`;
		})
		.join("");
}

function render_hours_week_group(week, group_by_date) {
	const inner = group_by_date
		? render_hours_date_groups(week.rows)
		: week.rows.map(render_hours_row).join("");
	return `
		<div class="sp-hours__week">
			<div class="sp-hours__group-head">
				<span class="sp-hours__group-label">${escape_html(hours_week_label(week.start, week.end))}</span>
				<span>${escape_html(format_hours_duration(week.hours))}</span>
				<span></span>
				<span></span>
				${hours_pay_fields().salary ? `<span class="sp-hours__gross">${escape_html(format_hours_money(week.pay))}</span>` : ""}
				${hours_pay_fields().ss ? `<span class="sp-hours__ss">${escape_html(format_hours_money(week.ss))}</span>` : ""}
				${hours_pay_fields().salary ? `<span class="sp-hours__net">${escape_html(format_hours_money(week.net))}</span>` : ""}
				<span></span>
			</div>
			${inner}
		</div>`;
}

function render_hours_rows(rows, group_by_date) {
	if (!rows.length) {
		return `<div class="sp-hours__empty"><p>${escape_html(__("No hours for this date range."))}</p></div>`;
	}
	return group_hours_by_week(rows)
		.map((week) => render_hours_week_group(week, group_by_date))
		.join("");
}

function bind_hours_row_actions($panel, $list) {
	$list.find(".sp-hours__link").on("click", function () {
		const $row = $(this).closest(".sp-hours__row, .sp-hours__person-row");
		const name = $row.attr("data-name");
		const in_log = $row.attr("data-in-log") || null;
		const out_log = $row.attr("data-out-log") || null;
		const kind = $row.attr("data-kind");
		const act = $(this).data("act");
		if (kind === "lunch") {
			return;
		}
		if (act === "add") {
		const employee = $row.attr("data-employee") || hours_selected_employee($panel);
		if (!employee) return;
		hrms.time?.show_add_entry_chooser?.(hours_listview_stub($panel), {
			employee,
			single_employee: true,
			attendance_date: $(this).attr("data-date") || $row.attr("data-date"),
		});
		return;
	}
	if (act === "edit") {
			if (hrms.time?.show_edit_entry_dialog) {
				hrms.time.show_edit_entry_dialog(hours_listview_stub($panel), name, {
					in_log,
					out_log,
				});
			}
			return;
		}
		frappe.confirm(__("Remove this hours entry?"), () => {
			frappe.call({
				method: "hrms.hr.doctype.attendance.attendance.cancel_hours_entry",
				args: { name, in_log, out_log },
				callback() {
					load_hours($panel);
				},
			});
		});
	});
	$list.find(".sp-hours__note-x").on("click", function (event) {
		event.preventDefault();
		event.stopPropagation();
		const $button = $(this);
		hrms.time?.confirm_reverse_adjustment?.({
			attendance: $button.attr("data-attendance"),
			comment: $button.attr("data-comment"),
			next_hours: Number($button.attr("data-next-hours")),
			on_done() {
				load_hours($panel);
			},
		});
	});
	if (hrms.time && typeof hrms.time.bind_adjustment_actions === "function") {
		hrms.time.bind_adjustment_actions($panel, () => load_hours($panel));
	}
}

function update_hours_title($panel) {
	const employee = hours_selected_employee($panel);
	const row = ($panel.data("hours-employees") || []).find((item) => item.name === employee);
	let label = __("All Agents");
	if (employee) {
		label =
			row && hrms.time?.employee_label
				? hrms.time.employee_label(row)
				: $panel.find(".sp-hours__employee option:selected").text() || employee;
	}
	$panel.find(".sp-dash-panel__title").text(label);
}

function load_hours($panel) {
	const filters = hours_filter_state($panel);
	const $list = $panel.find(".sp-hours__list");
	$list.addClass("is-loading");
	update_hours_title($panel);

	frappe.call({
		method: "hrms.hr.doctype.attendance.attendance.get_hours_rows",
		args: filters,
		callback(r) {
			$list.removeClass("is-loading");
			const rows = r.message?.rows || [];
			const totals = r.message?.totals || {};
			const seen_days = new Set();
			rows.forEach((row) => {
				const key = `${row.employee || ""}|${row.attendance_date || ""}`;
				if (seen_days.has(key)) return;
				seen_days.add(key);
				totals.total = Number(totals.total || 0) + Number(row.adjustment_hours || 0);
			});
			$panel.find(".sp-hours__totals").text(render_hours_totals_text(totals));
			$panel.data("hours-rows", rows);
			paint_hours_list($panel);
		},
		error() {
			$list.removeClass("is-loading");
			$panel.data("hours-rows", []);
			$list.html(`<div class="sp-hours__empty"><p>${escape_html(__("Could not load hours."))}</p></div>`);
		},
	});
}

function payroll_board_html() {
	return `
		<section class="sp-payroll-board${hours_pay_fields().ss ? "" : " sp-paydash--hide-ss"}" aria-label="${escape_html(__("Payroll"))}">
			<div class="sp-paydash__toolbar">
				<h2 class="sp-paydash__title">${escape_html(__("Payroll"))}</h2>
				<div class="sp-paydash__actions">
				<div class="sp-paydash__range">
					<span class="sp-paydash__range-icon" aria-hidden="true">${ICONS.calendar}</span>
					${dash_select_html({
						className: "sp-paydash__period",
						variant: "outline",
						label: __("Pay period"),
						options: [{ value: "", label: __("Pay period") }],
						value: "",
					})}
				</div>
				<div class="sp-paydash__dates">
					<button type="button" class="sp-paydash__dates-btn" aria-haspopup="dialog" aria-expanded="false" aria-label="${escape_html(__("Choose dates"))}">${ICONS.calendar}</button>
					<div class="sp-paydash__dates-menu" hidden>
						<label class="sp-paydash__dates-field">
							${escape_html(__("From"))}
							<input type="date" class="sp-paydash__from" />
						</label>
						<label class="sp-paydash__dates-field">
							${escape_html(__("To"))}
							<input type="date" class="sp-paydash__to" />
						</label>
						<button type="button" class="sp-paydash__dates-apply">${escape_html(__("Apply"))}</button>
					</div>
				</div>
				<button type="button" class="sp-paydash__export">${ICONS.download}<span>${escape_html(__("Export CSV"))}</span></button>
				<button type="button" class="sp-paydash__new">${ICONS.plus}<span>${escape_html(__("Run payroll"))}</span></button>
				</div>
			</div>
			<div class="sp-paydash__kpis" aria-live="polite"></div>
			<div class="sp-paydash__charts">
				<section class="sp-paydash__card" aria-label="${escape_html(__("Payroll Trend"))}">
					<div class="sp-paydash__card-head">
						<div>
							<h3 class="sp-paydash__card-title">${escape_html(__("Payroll Trend"))}</h3>
							<p class="sp-paydash__card-total sp-paydash__trend-total">—</p>
							<p class="sp-paydash__card-change sp-paydash__trend-change"></p>
						</div>
						<div class="sp-paydash__legend">
							<span><i></i>${escape_html(__("Salary"))}</span>
							<span><i class="is-bonus"></i>${escape_html(__("Bonus"))}</span>
						</div>
					</div>
					<div class="sp-paydash__trend-chart"></div>
				</section>
				<section class="sp-paydash__card" aria-label="${escape_html(__("Total Payroll"))}">
					<div class="sp-paydash__card-head">
						<div>
							<h3 class="sp-paydash__card-title">${escape_html(__("Total Payroll"))}</h3>
							<p class="sp-paydash__card-total sp-paydash__dept-total">—</p>
							<p class="sp-paydash__card-change sp-paydash__dept-change"></p>
						</div>
						<div class="sp-paydash__legend">
							<span><i></i>${escape_html(__("Salary"))}</span>
							<span><i class="is-bonus"></i>${escape_html(__("Bonus"))}</span>
						</div>
					</div>
					<div class="sp-paydash__dept-chart"></div>
				</section>
			</div>
			<section class="sp-paydash__list-card" aria-label="${escape_html(__("Payroll list"))}">
				<div class="sp-paydash__list-head">
					<h3 class="sp-paydash__list-title">${escape_html(__("Payroll list"))}</h3>
					<div class="sp-paydash__list-tools">
						<label class="sp-paydash__search">
							<span class="sp-paydash__search-icon" aria-hidden="true">${ICONS.search}</span>
							<input type="search" class="sp-paydash__search-input" placeholder="${escape_html(__("Search by name, role, department"))}" autocomplete="off" />
							<button type="button" class="sp-paydash__search-clear" hidden aria-label="${escape_html(__("Clear search"))}">×</button>
						</label>
						<div class="sp-paydash__filter">
							<button type="button" class="sp-paydash__filter-btn" aria-haspopup="listbox" aria-expanded="false">
								${ICONS.sliders}
								<span>${escape_html(__("Filter"))}</span>
							</button>
							<div class="sp-paydash__filter-menu" hidden role="listbox" aria-label="${escape_html(__("Filter"))}">
								${PAYROLL_STATUS_FILTERS.map(
									(opt) =>
										`<button type="button" class="sp-paydash__filter-option${opt.value === "all" ? " is-selected" : ""}" data-value="${escape_html(opt.value)}" role="option" aria-selected="${opt.value === "all" ? "true" : "false"}">${escape_html(opt.label)}</button>`,
								).join("")}
							</div>
						</div>
					</div>
				</div>
				<div class="sp-paydash__table-wrap">
					<div class="sp-paydash__table-head">
						<label><input type="checkbox" class="sp-paydash__check sp-paydash__check-all" aria-label="${escape_html(__("Select all"))}" /></label>
						<span>${escape_html(__("Full name"))}</span>
						<span>${escape_html(__("Department"))}</span>
						<span>${escape_html(__("Pay date"))}</span>
						<span>${escape_html(__("Status"))}</span>
						<span>${escape_html(__("Base salary"))}</span>
						<span>${escape_html(__("Bonuses"))}</span>
						${hours_pay_fields().ss ? `<span>${escape_html(__("Social Security"))}</span>` : ""}
						<span>${escape_html(__("Total salary"))}</span>
						<span></span>
					</div>
					<div class="sp-paydash__list"></div>
				</div>
				<div class="sp-paydash__pager">
					<button type="button" class="sp-paydash__pager-btn sp-paydash__prev">${escape_html(__("Previous"))}</button>
					<span class="sp-paydash__pager-label"></span>
					<button type="button" class="sp-paydash__pager-btn sp-paydash__next">${escape_html(__("Next"))}</button>
				</div>
			</section>
		</section>
	`;
}

function format_payroll_change(value) {
	const number = Number(value || 0);
	const abs = Math.abs(number);
	const shown = abs >= 10 || Number.isInteger(abs) ? String(Math.round(abs)) : abs.toFixed(1);
	return {
		text: `${number < 0 ? "-" : "+"}${shown}%`,
		dir: !number ? "flat" : number > 0 ? "up" : "down",
	};
}

function payroll_search_query($board) {
	return String($board.find(".sp-paydash__search-input").val() || "")
		.trim()
		.toLowerCase();
}

function payroll_status_filter($board) {
	return $board.data("payroll-status") || "all";
}

function payroll_row_status(row) {
	if (row.status === "ready") return "unpaid";
	return row.status || "pending";
}

function filtered_payroll_board_rows($board) {
	const status = payroll_status_filter($board);
	const query = payroll_search_query($board);
	return ($board.data("payroll-rows") || []).filter((row) => {
		if (status !== "all" && payroll_row_status(row) !== status) return false;
		if (!query) return true;
		const haystack = [row.employee_name, row.department_label, row.department, row.designation, row.status_label]
			.filter(Boolean)
			.join(" ")
			.toLowerCase();
		return haystack.includes(query);
	});
}

function selected_payroll_keys($board) {
	return new Set($board.data("payroll-selected") || []);
}

function payroll_row_key(row) {
	return row.salary_slip || `${row.employee || ""}:${row.pay_date || ""}`;
}

function render_payroll_board_kpis($board) {
	const kpis = $board.data("payroll-kpis") || {};
	const cards = [
		{ key: "total_salary", label: __("Total Salary"), icon: "wallet", money: true },
		{ key: "employees_paid", label: __("Employees Paid"), icon: "users" },
		{ key: "total_overtime", label: __("Total Overtime"), icon: "clock", money: true },
	];
	$board.find(".sp-paydash__kpis").html(
		cards
			.map((card) => {
				const kpi = kpis[card.key] || {};
				const change = format_payroll_change(kpi.change);
				const value =
					card.key === "employees_paid"
						? `${Number(kpi.value || 0).toLocaleString()} / ${Number(kpi.total || 0).toLocaleString()}`
						: kpi.formatted || format_payroll_money(kpi.value || 0, $board.data("payroll-currency"));
				return `
					<div class="sp-paydash__kpi">
						<span class="sp-paydash__kpi-icon" aria-hidden="true">${ICONS[card.icon] || ICONS.wallet}</span>
						<span class="sp-paydash__kpi-copy">
							<span class="sp-paydash__kpi-value-row">
								<span class="sp-paydash__kpi-value">${escape_html(value)}</span>
								<span class="sp-paydash__kpi-change is-${change.dir}">${change.dir === "down" ? ICONS.arrowDown : ICONS.arrowUp}${escape_html(change.text)}</span>
							</span>
							<span class="sp-paydash__kpi-label">${escape_html(card.label)}</span>
						</span>
					</div>
				`;
			})
			.join(""),
	);
}

function payroll_line_chart_svg(points) {
	const labels = points.map((point) => point.label);
	const salary = points.map((point) => Number(point.salary || 0));
	const bonus = points.map((point) => Number(point.bonus || 0));
	const w = 560;
	const h = 220;
	const pad = { l: 8, r: 8, t: 16, b: 28 };
	const innerW = w - pad.l - pad.r;
	const innerH = h - pad.t - pad.b;
	const max = Math.max(1, ...salary, ...bonus);
	const n = Math.max(labels.length, 1);
	const xAt = (i) => pad.l + (n <= 1 ? innerW / 2 : (i / (n - 1)) * innerW);
	const yAt = (v) => pad.t + innerH - (v / max) * innerH;
	const pathFor = (values) => values.map((value, i) => `${i ? "L" : "M"}${xAt(i).toFixed(1)},${yAt(value).toFixed(1)}`).join(" ");
	const ticks = labels
		.map((label, i) => `<text x="${xAt(i).toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="#9aa3af" font-size="11">${escape_html(label)}</text>`)
		.join("");
	const dots = salary
		.map((value, i) => `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(value).toFixed(1)}" r="3.2" fill="#f0c14a" />`)
		.join("");
	const bonusDots = bonus
		.map((value, i) => `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(value).toFixed(1)}" r="2.6" fill="#1f2937" />`)
		.join("");
	return `<svg class="sp-paydash__chart" viewBox="0 0 ${w} ${h}" role="img" aria-hidden="true"><path d="${pathFor(salary)}" fill="none" stroke="#f0c14a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="${pathFor(bonus)}" fill="none" stroke="#1f2937" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${dots}${bonusDots}${ticks}</svg>`;
}

function payroll_bar_chart_svg(items) {
	const w = 420;
	const h = 220;
	const pad = { l: 8, r: 8, t: 12, b: 28 };
	const innerW = w - pad.l - pad.r;
	const innerH = h - pad.t - pad.b;
	const max = Math.max(1, ...items.map((item) => Number(item.salary || 0) + Number(item.bonus || 0)));
	const groupW = innerW / Math.max(items.length, 1);
	const barW = Math.min(18, groupW * 0.28);
	const gap = 4;
	const bars = items
		.map((item, i) => {
			const salary = Number(item.salary || 0);
			const bonus = Number(item.bonus || 0);
			const cx = pad.l + groupW * i + groupW / 2;
			const salaryH = (salary / max) * innerH;
			const bonusH = (bonus / max) * innerH;
			const salaryX = cx - barW - gap / 2;
			const bonusX = cx + gap / 2;
			return `
				<rect x="${salaryX.toFixed(1)}" y="${(pad.t + innerH - salaryH).toFixed(1)}" width="${barW}" height="${Math.max(salaryH, 0).toFixed(1)}" rx="3" fill="#f0c14a"></rect>
				<rect x="${bonusX.toFixed(1)}" y="${(pad.t + innerH - bonusH).toFixed(1)}" width="${barW}" height="${Math.max(bonusH, 0).toFixed(1)}" rx="3" fill="#f8e3a3"></rect>
				<text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="#9aa3af" font-size="11">${escape_html(item.label || "")}</text>
			`;
		})
		.join("");
	return `<svg class="sp-paydash__chart" viewBox="0 0 ${w} ${h}" role="img" aria-hidden="true">${bars}</svg>`;
}

function render_payroll_board_charts($board) {
	const payload = $board.data("payroll-payload") || {};
	const changeLabel = payload.change_label || __("from last period");
	const trend = payload.trend || {};
	const departments = payload.departments || {};
	const trendChange = format_payroll_change(trend.change);
	const deptChange = format_payroll_change(departments.change);
	$board.find(".sp-paydash__trend-total").text(trend.formatted_total || "—");
	$board
		.find(".sp-paydash__trend-change")
		.attr("class", `sp-paydash__card-change sp-paydash__trend-change is-${trendChange.dir}`)
		.text(`${trendChange.text} ${changeLabel}`);
	const points = trend.points || [];
	$board
		.find(".sp-paydash__trend-chart")
		.html(points.length ? payroll_line_chart_svg(points) : `<div class="sp-paydash__empty-chart">${escape_html(__("No payroll trend yet."))}</div>`);

	$board.find(".sp-paydash__dept-total").text(departments.formatted_total || "—");
	$board
		.find(".sp-paydash__dept-change")
		.attr("class", `sp-paydash__card-change sp-paydash__dept-change is-${deptChange.dir}`)
		.text(`${deptChange.text} ${changeLabel}`);
	const items = departments.items || [];
	$board
		.find(".sp-paydash__dept-chart")
		.html(items.length ? payroll_bar_chart_svg(items) : `<div class="sp-paydash__empty-chart">${escape_html(__("No department totals yet."))}</div>`);
}

function render_payroll_board_rows(rows, selected) {
	if (!rows.length) {
		return `<div class="sp-paydash__empty"><p>${escape_html(__("No salary slips in this period."))}</p></div>`;
	}
	return rows
		.map((row) => {
			const key = payroll_row_key(row);
			const checked = selected.has(key) ? " checked" : "";
			return `
				<div class="sp-paydash__row" role="link" tabindex="0" data-key="${escape_html(key)}" data-slip="${escape_html(row.salary_slip || "")}" data-employee="${escape_html(row.employee || "")}">
					<span><input type="checkbox" class="sp-paydash__check"${checked} aria-label="${escape_html(__("Select row"))}" /></span>
					<span class="sp-paydash__agent">
						<span class="sp-paydash__avatar">${celebration_avatar(row)}</span>
						<span class="sp-paydash__name">${escape_html(row.employee_name || row.employee || "")}</span>
					</span>
					<span class="sp-paydash__dept">${escape_html(row.department_label || "—")}</span>
					<span class="sp-paydash__date">${escape_html(row.pay_date_label || "")}</span>
					<span class="sp-paydash__status is-${escape_html(payroll_row_status(row))}">${escape_html(row.status_label || "")}</span>
					<span class="sp-paydash__money">${escape_html(format_payroll_money(row.base_salary, row.currency))}</span>
					<span class="sp-paydash__money">${escape_html(format_payroll_money(row.bonus, row.currency))}</span>
					${hours_pay_fields().ss ? `<span class="sp-paydash__money">${escape_html(format_ss_amount(row))}</span>` : ""}
					<span class="sp-paydash__money">${escape_html(format_payroll_money(row.net_pay, row.currency))}</span>
					<span><button type="button" class="sp-paydash__more" aria-label="${escape_html(__("Open pay stub"))}">${ICONS.more}</button></span>
				</div>
			`;
		})
		.join("");
}

function payroll_page_count(total) {
	return Math.max(1, Math.ceil(total / PAYROLL_PAGE_SIZE));
}

function render_payroll_board_list($board) {
	const rows = filtered_payroll_board_rows($board);
	const pages = payroll_page_count(rows.length);
	let page = Number($board.data("payroll-page") || 1);
	if (page > pages) page = pages;
	if (page < 1) page = 1;
	$board.data("payroll-page", page);
	const start = (page - 1) * PAYROLL_PAGE_SIZE;
	const visible = rows.slice(start, start + PAYROLL_PAGE_SIZE);
	const selected = selected_payroll_keys($board);
	$board.find(".sp-paydash__list").html(render_payroll_board_rows(visible, selected));
	$board.find(".sp-paydash__pager-label").text(__("Page {0} of {1}", [page, pages]));
	$board.find(".sp-paydash__prev").prop("disabled", page <= 1);
	$board.find(".sp-paydash__next").prop("disabled", page >= pages);
	$board.find(".sp-paydash__search-clear").prop("hidden", !payroll_search_query($board));
	const allVisibleSelected = visible.length && visible.every((row) => selected.has(payroll_row_key(row)));
	$board.find(".sp-paydash__check-all").prop("checked", Boolean(allVisibleSelected));
}

function open_payroll_board_row(rowEl) {
	const slip = $(rowEl).data("slip");
	const employee = $(rowEl).data("employee");
	if (slip) {
		frappe.set_route("Form", "Salary Slip", slip);
		return;
	}
	if (employee) frappe.set_route("Form", "Employee", employee);
}

function export_payroll_board_csv($board) {
	const selected = selected_payroll_keys($board);
	const rows = filtered_payroll_board_rows($board).filter((row) => !selected.size || selected.has(payroll_row_key(row)));
	const header = hours_pay_fields().ss
		? ["Full name", "Department", "Pay date", "Status", "Base salary", "Bonuses", "Social Security", "Total salary"]
		: ["Full name", "Department", "Pay date", "Status", "Base salary", "Bonuses", "Total salary"];
	const lines = [
		header.join(","),
		...rows.map((row) =>
			[
				row.employee_name || row.employee || "",
				row.department_label || "",
				row.pay_date_label || "",
				row.status_label || "",
				row.base_salary ?? "",
				row.bonus ?? "",
				...(hours_pay_fields().ss ? [row.ss_contribution ?? ""] : []),
				row.net_pay ?? row.gross_pay ?? "",
			]
				.map((value) => `"${String(value).replace(/"/g, '""')}"`)
				.join(","),
		),
	];
	const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = "payroll-list.csv";
	link.click();
	URL.revokeObjectURL(url);
}

function close_payroll_filter_menus() {
	$(".sp-paydash__filter").removeClass("is-open");
	$(".sp-paydash__filter-menu").prop("hidden", true);
	$(".sp-paydash__filter-btn").attr("aria-expanded", "false");
}

function close_payroll_date_menus() {
	$(".sp-paydash__dates").removeClass("is-open");
	$(".sp-paydash__dates-menu").prop("hidden", true);
	$(".sp-paydash__dates-btn").attr("aria-expanded", "false");
}

function apply_payroll_custom_dates($board) {
	let from = String($board.find(".sp-paydash__from").val() || "");
	let to = String($board.find(".sp-paydash__to").val() || "");
	if (!from || !to) {
		frappe.msgprint(__("Select a From date and a To date"));
		return;
	}
	if (from > to) {
		const swap = from;
		from = to;
		to = swap;
		$board.find(".sp-paydash__from").val(from);
		$board.find(".sp-paydash__to").val(to);
	}
	const value = payroll_period_value(from, to);
	const $select = $board.find(".sp-paydash__period");
	if (!$select.find("option").filter(function () { return this.value === value; }).length) {
		const label = `${frappe.datetime.str_to_user(from)} – ${frappe.datetime.str_to_user(to)}`;
		$select.append(`<option value="${escape_html(value)}">${escape_html(label)}</option>`);
	}
	$select.val(value);
	const $wrap = $select.closest(".sp-dash-select");
	if ($wrap.length) sync_dash_select_menu($wrap);
	close_payroll_date_menus();
	load_payroll_board($board);
}

function set_payroll_status_filter($board, status, { rerender = true } = {}) {
	const next = PAYROLL_STATUS_FILTERS.some((opt) => opt.value === status) ? status : "all";
	$board.data("payroll-status", next);
	$board.data("payroll-page", 1);
	const selected = PAYROLL_STATUS_FILTERS.find((opt) => opt.value === next) || PAYROLL_STATUS_FILTERS[0];
	$board.find(".sp-paydash__filter-btn span").text(next === "all" ? __("Filter") : selected.label);
	$board.find(".sp-paydash__filter-option").each(function () {
		const active = String($(this).data("value")) === next;
		$(this).toggleClass("is-selected", active).attr("aria-selected", active ? "true" : "false");
	});
	if (rerender) render_payroll_board_list($board);
}

function bind_payroll_board($board) {
	if (!$board.length || $board.data("sp-payroll-board-bound")) return;
	$board.data("sp-payroll-board-bound", true);
	$board.data("payroll-status", "all");
	$board.data("payroll-page", 1);
	$board.data("payroll-selected", []);

	const reload = () => load_payroll_board($board);
	bind_dash_selects($board);
	$board.find(".sp-paydash__period").on("change", () => {
		close_payroll_date_menus();
		reload();
	});
	$board.find(".sp-paydash__dates-btn").on("click", function (event) {
		event.preventDefault();
		event.stopPropagation();
		const $wrap = $board.find(".sp-paydash__dates");
		const $menu = $board.find(".sp-paydash__dates-menu");
		const willOpen = $menu.prop("hidden");
		close_dash_selects();
		close_payroll_filter_menus();
		close_payroll_date_menus();
		if (!willOpen) return;
		const selected = selected_payroll_period($board);
		if (selected.from_date) $board.find(".sp-paydash__from").val(selected.from_date);
		if (selected.to_date) $board.find(".sp-paydash__to").val(selected.to_date);
		$wrap.addClass("is-open");
		$menu.prop("hidden", false);
		$(this).attr("aria-expanded", "true");
	});
	$board.find(".sp-paydash__dates-menu").on("click", (event) => event.stopPropagation());
	$board.find(".sp-paydash__from, .sp-paydash__to").on("click", function () {
		open_hours_date_picker(this);
	});
	$board.find(".sp-paydash__dates-apply").on("click", (event) => {
		event.preventDefault();
		event.stopPropagation();
		apply_payroll_custom_dates($board);
	});
	$board.find(".sp-paydash__new").on("click", () => run_payroll_for_board($board));
	$board.find(".sp-paydash__export").on("click", () => export_payroll_board_csv($board));
	$board.find(".sp-paydash__search-input").on("input", function () {
		$board.data("payroll-page", 1);
		render_payroll_board_list($board);
	});
	$board.find(".sp-paydash__search-clear").on("click", function () {
		$board.find(".sp-paydash__search-input").val("");
		$board.data("payroll-page", 1);
		render_payroll_board_list($board);
		$board.find(".sp-paydash__search-input").trigger("focus");
	});
	$board.find(".sp-paydash__filter-btn").on("click", function (event) {
		event.preventDefault();
		event.stopPropagation();
		const $wrap = $board.find(".sp-paydash__filter");
		const $menu = $board.find(".sp-paydash__filter-menu");
		const willOpen = $menu.prop("hidden");
		close_dash_selects();
		close_attendance_filter_menus();
		close_payroll_filter_menus();
		close_payroll_date_menus();
		if (!willOpen) return;
		$wrap.addClass("is-open");
		$menu.prop("hidden", false);
		$(this).attr("aria-expanded", "true");
	});
	$board.find(".sp-paydash__filter-option").on("click", function (event) {
		event.preventDefault();
		event.stopPropagation();
		set_payroll_status_filter($board, String($(this).data("value")));
		close_payroll_filter_menus();
	});
	$board.find(".sp-paydash__filter-menu").on("click", (event) => event.stopPropagation());
	$board.find(".sp-paydash__prev").on("click", function () {
		$board.data("payroll-page", Math.max(1, Number($board.data("payroll-page") || 1) - 1));
		render_payroll_board_list($board);
	});
	$board.find(".sp-paydash__next").on("click", function () {
		$board.data("payroll-page", Number($board.data("payroll-page") || 1) + 1);
		render_payroll_board_list($board);
	});
	$board.find(".sp-paydash__check-all").on("change", function () {
		const selected = selected_payroll_keys($board);
		const rows = filtered_payroll_board_rows($board);
		const page = Number($board.data("payroll-page") || 1);
		const visible = rows.slice((page - 1) * PAYROLL_PAGE_SIZE, page * PAYROLL_PAGE_SIZE);
		if (this.checked) visible.forEach((row) => selected.add(payroll_row_key(row)));
		else visible.forEach((row) => selected.delete(payroll_row_key(row)));
		$board.data("payroll-selected", Array.from(selected));
		render_payroll_board_list($board);
	});
	$board.on("click", ".sp-paydash__row", function (event) {
		if ($(event.target).is("input, .sp-paydash__check, .sp-paydash__more, .sp-paydash__more *")) return;
		open_payroll_board_row(this);
	});
	$board.on("keydown", ".sp-paydash__row", function (event) {
		if (event.key !== "Enter" && event.key !== " ") return;
		event.preventDefault();
		open_payroll_board_row(this);
	});
	$board.on("click", ".sp-paydash__more", function (event) {
		event.preventDefault();
		event.stopPropagation();
		open_payroll_board_row($(this).closest(".sp-paydash__row"));
	});
	$board.on("click", ".sp-paydash__check", function (event) {
		event.stopPropagation();
		const key = $(this).closest(".sp-paydash__row").data("key");
		const selected = selected_payroll_keys($board);
		if (this.checked) selected.add(key);
		else selected.delete(key);
		$board.data("payroll-selected", Array.from(selected));
	});
	$(document).off("click.sp-paydash-filter").on("click.sp-paydash-filter", () => {
		close_payroll_filter_menus();
		close_payroll_date_menus();
	});
	load_payroll_board($board);
}

function payroll_period_value(fromDate, toDate) {
	if (!fromDate || !toDate) return "";
	return `${fromDate}|${toDate}`;
}

function run_payroll_for_board($board) {
	const period = selected_payroll_period($board);
	if (!period.from_date || !period.to_date) {
		frappe.msgprint(__("Pick a pay period first."));
		return;
	}
	frappe.call({
		method: "hrms.hr.desk_simple.run_payroll",
		args: { from_date: period.from_date, to_date: period.to_date },
		freeze: true,
		freeze_message: __("Running payroll"),
		callback(response) {
			const result = response.message || {};
			if (result.failed) {
				frappe.msgprint({ title: __("Payroll"), message: result.error, indicator: "orange" });
				if (result.payroll_entry) frappe.set_route("Form", "Payroll Entry", result.payroll_entry);
				return;
			}
			frappe.show_alert({ message: result.message || __("Payroll submitted"), indicator: "green" });
			load_payroll_board($board);
		},
	});
}

function selected_payroll_period($board) {
	const raw = String($board.find(".sp-paydash__period").val() || "");
	if (!raw.includes("|")) return { from_date: "", to_date: "" };
	const [from_date, to_date] = raw.split("|");
	return { from_date: from_date || "", to_date: to_date || "" };
}

function paint_payroll_period_select($board, payload) {
	const $select = $board.find(".sp-paydash__period");
	if (!$select.length) return;
	const periods = payload.periods || [];
	const selected = payroll_period_value(payload.from_date, payload.to_date);
	const options = periods.map((period) => {
		const value = payroll_period_value(period.from_date, period.to_date);
		const label = period.current ? `${period.label} (${__("Current")})` : period.label;
		return { value, label };
	});
	if (selected && !options.some((opt) => opt.value === selected)) {
		options.unshift({
			value: selected,
			label: payload.period_label || selected,
		});
	}
	if (!options.length) {
		options.push({ value: "", label: __("Pay period") });
	}
	set_dash_select_options($select, options, false);
	$select.val(selected || options[0].value);
	const $wrap = $select.closest(".sp-dash-select");
	if ($wrap.length) sync_dash_select_menu($wrap);
}

function load_payroll_board($board) {
	const $list = $board.find(".sp-paydash__list");
	$list.addClass("is-loading");
	const selected = selected_payroll_period($board);
	const args = {};
	if (selected.from_date && selected.to_date) {
		args.from_date = selected.from_date;
		args.to_date = selected.to_date;
	}
	frappe.call({
		method: "hrms.hr.desk_dashboard.get_payroll_board",
		args,
		callback(r) {
			$list.removeClass("is-loading");
			const payload = r.message || {};
			$board.data("payroll-payload", payload);
			$board.data("payroll-rows", payload.rows || []);
			$board.data("payroll-kpis", payload.kpis || {});
			$board.data("payroll-currency", payload.currency || "");
			$board.data("payroll-page", 1);
			paint_payroll_period_select($board, payload);
			render_payroll_board_kpis($board);
			render_payroll_board_charts($board);
			render_payroll_board_list($board);
		},
		error() {
			$list.removeClass("is-loading");
			$board.data("payroll-payload", {});
			$board.data("payroll-rows", []);
			$board.data("payroll-kpis", {});
			render_payroll_board_kpis($board);
			render_payroll_board_charts($board);
			$list.html(`<div class="sp-paydash__empty"><p>${escape_html(__("Could not load payroll."))}</p></div>`);
		},
	});
}

function inject_payroll_board($root) {
	if (dashboard_name() !== "Payroll") {
		$root.removeClass("sp-dash--payroll");
		$root.find(".sp-payroll-board").remove();
		return;
	}

	$root.addClass("sp-dash--payroll");
	const $existing = $root.find(".sp-payroll-board");
	if ($existing.length && $existing.data("sp-payroll-board-v4")) {
		return;
	}
	$existing.remove();

	const $pills = $root.find(".sp-dash-pills").first();
	if (!$pills.length) return;

	const $board = $(payroll_board_html());
	$board.data("sp-payroll-board-v4", true);
	$pills.after($board);
	bind_payroll_board($board);
}

function inject_hours_board($root) {
	if (dashboard_name() !== "Attendance") {
		$root.removeClass("sp-dash--hours");
		$root.find(".sp-dash-hours").remove();
		return;
	}

	hide_attendance_charts($root);

	const $kpiGroup = $root.find(".dashboard-graph .widget-group").filter(function () {
		return $(this).find(".number-widget-box").length;
	}).first();
	const $existing = $root.find(".sp-dash-hours");
	if ($existing.length && $existing.data("sp-hours-select-v10")) {
		if ($kpiGroup.length && !$kpiGroup.next().is(".sp-dash-hours")) {
			$kpiGroup.after($existing);
		}
		return;
	}
	$existing.remove();

	const today = frappe.datetime.get_today();
	const $panel = $(`
		<section class="sp-dash-panel sp-dash-hours${hours_pay_fields().salary ? "" : " sp-hours--hide-salary"}${hours_pay_fields().ss ? "" : " sp-hours--hide-ss"}" aria-label="${escape_html(__("Hours"))}">
			<div class="sp-dash-panel__head">
				<h2 class="sp-dash-panel__title">${escape_html(__("All Agents"))}</h2>
				<div class="sp-hours__totals text-muted" aria-live="polite"></div>
			</div>
			<div class="sp-hours__toolbar">
				<button type="button" class="sp-hours__calendar" aria-label="${escape_html(__("Custom dates"))}">${ICONS.calendar}</button>
				<div class="sp-hours__quick-wrap">
					<button type="button" class="sp-hours__quick-btn sp-dash-panel__select sp-dash-panel__select--outline" aria-haspopup="listbox" aria-expanded="false">${escape_html(__("Quick Dates"))}</button>
					<div class="sp-hours__quick-menu" hidden>
						<button type="button" data-range="today">${escape_html(__("Today"))}</button>
						<button type="button" data-range="this_week">${escape_html(__("This Week"))}</button>
						<button type="button" data-range="last_week">${escape_html(__("Last Week"))}</button>
						<button type="button" data-range="this_month">${escape_html(__("This Month"))}</button>
						<hr />
						<button type="button" data-range="previous_pay_period">${escape_html(__("Previous Pay Period"))}</button>
						<button type="button" data-range="current_pay_period">${escape_html(__("Current Pay Period"))}</button>
						<button type="button" data-range="custom">${escape_html(__("Custom"))}</button>
					</div>
				</div>
				<div class="sp-hours__custom-dates">
					<label class="sp-dash-panel__filter">
						<span class="sr-only">${escape_html(__("From"))}</span>
						<input type="date" class="sp-hours__from" value="${escape_html(today)}" />
					</label>
					<label class="sp-dash-panel__filter">
						<span class="sr-only">${escape_html(__("To"))}</span>
						<input type="date" class="sp-hours__to" value="${escape_html(today)}" />
					</label>
				</div>
				<div class="sp-hours__field" data-field="employee">
					${dash_select_html({
						className: "sp-hours__employee",
						variant: "outline",
						label: __("All Agents"),
						options: [{ value: "", label: __("All Agents") }],
						value: "",
					})}
				</div>
				<div class="sp-hours__field" data-field="department">
					${dash_select_html({
						className: "sp-hours__department",
						variant: "outline",
						label: __("All Departments"),
						options: [{ value: "", label: __("All Departments") }],
						value: "",
					})}
				</div>
				<label class="sp-hours__group">
					<input type="checkbox" class="sp-hours__group-by" />
					<span>${escape_html(__("Group by Date"))}</span>
				</label>
			</div>
			<div class="sp-hours__table-bar">
				<button type="button" class="sp-hours__btn-green sp-hours__add-absence">${escape_html(__("Add Absence"))}</button>
				<button type="button" class="sp-hours__btn-green sp-hours__add-entry">${escape_html(__("Add Entry"))}</button>
				<button type="button" class="sp-hours__btn-green sp-hours__add-adjustment">${escape_html(__("Add Adjustment"))}</button>
			</div>
			<div class="sp-hours__split">
				<aside class="sp-hours__people">
					<div class="sp-hours__search">
						<input type="search" class="sp-hours__people-search" placeholder="${escape_html(__("Search By Name ..."))}" aria-label="${escape_html(__("Search by name"))}" />
					</div>
					<div class="sp-hours__people-list" role="listbox" aria-label="${escape_html(__("Agents"))}"></div>
				</aside>
				<div class="sp-hours__main">
					<div class="sp-hours__table-wrap">
						<div class="sp-hours__table-head">
							${render_hours_table_head()}
						</div>
						<div class="sp-hours__list"></div>
					</div>
				</div>
			</div>
		</section>
	`);

	const $graph = $root.find(".dashboard-graph").first();
	if ($kpiGroup.length) {
		$kpiGroup.after($panel);
	} else if ($graph.length) {
		$graph.after($panel);
	} else {
		$root.find(".sp-dash-pills").first().after($panel);
	}

	$panel.data("hours-presets", local_hours_presets());
	$panel.data("hours-range", "today");
	$panel.data("hours-sort", { ...HOURS_DEFAULT_SORT });
	$panel.data("sp-hours-select-v10", true);
	bind_dash_selects($panel);

	const reload = () => load_hours($panel);
	$panel.find(".sp-hours__employee").on("change", reload);
	$panel.find(".sp-hours__department").on("change", () => {
		set_dash_select_options($panel.find(".sp-hours__employee"), hours_employee_options($panel));
		paint_hours_people($panel);
		reload();
	});
	const close_hours_quick = () => {
		close_hours_quick_menus();
	};
	const mark_hours_range = (key) => {
		$panel.find(".sp-hours__quick-menu [data-range]").removeClass("is-selected");
		$panel.find(`.sp-hours__quick-menu [data-range="${key}"]`).addClass("is-selected");
	};
	const set_range = (key) => {
		$panel.data("hours-range", key);
		mark_hours_range(key);
		close_hours_quick();
		apply_quick_dates($panel, key);
		if (key !== "custom") reload();
	};
	$panel.find(".sp-hours__quick-btn").on("click", function (event) {
		event.stopPropagation();
		close_dash_selects();
		const $menu = $panel.find(".sp-hours__quick-menu");
		const $wrap = $panel.find(".sp-hours__quick-wrap");
		const willOpen = $menu.prop("hidden");
		close_hours_quick();
		if (!willOpen) return;
		mark_hours_range($panel.data("hours-range") || "today");
		$menu.prop("hidden", false);
		$(this).attr("aria-expanded", "true");
		$wrap.addClass("is-open");
	});
	$panel.find(".sp-hours__quick-menu [data-range]").on("click", function (event) {
		event.stopPropagation();
		set_range($(this).data("range"));
	});
	$(document).off("click.sp-hours-quick").on("click.sp-hours-quick", close_hours_quick);
	$panel.find(".sp-hours__calendar").on("click", () => {
		const from = $panel.find(".sp-hours__from").get(0);
		set_range("custom");
		from?.focus();
		open_hours_date_picker(from);
	});
	$panel.find(".sp-hours__from, .sp-hours__to").on("change", () => {
		$panel.data("hours-range", "custom");
		normalize_hours_dates($panel);
		reload();
	});
	$panel.find(".sp-hours__group-by").on("change", () => paint_hours_list($panel));
	$panel.on("click", ".sp-hours__sort", function () {
		const field = $(this).data("sort");
		if (!field) return;
		const current = hours_sort_state($panel);
		const order = current.field === field && current.order === "desc" ? "asc" : "desc";
		$panel.data("hours-sort", { field, order });
		paint_hours_list($panel);
	});
	$panel.on("click", ".sp-hours__person", function () {
		const employee = $(this).attr("data-employee") || "";
		$panel.find(".sp-hours__employee").val(employee).trigger("change");
	});
	$panel.on("input", ".sp-hours__people-search", () => paint_hours_people($panel));
	const selected_entry_opts = () => {
		const employee = hours_selected_employee($panel);
		return employee ? { employee, single_employee: true } : {};
	};
	$panel.find(".sp-hours__add-entry").on("click", () => {
		const opts = selected_entry_opts();
		if (opts.employee && hrms.time?.show_add_entry_chooser) {
			hrms.time.show_add_entry_chooser(hours_listview_stub($panel), opts);
			return;
		}
		open_hours_add_entry();
	});
	$panel.find(".sp-hours__add-absence").on("click", () => {
		if (hrms.time?.show_add_absence_dialog) {
			hrms.time.show_add_absence_dialog(hours_listview_stub($panel), selected_entry_opts());
		} else {
			frappe.new_doc("Leave Application");
		}
	});
	$panel.find(".sp-hours__add-adjustment").on("click", () => {
		if (hrms.time?.show_add_adjustment_dialog) {
			hrms.time.show_add_adjustment_dialog(hours_listview_stub($panel), selected_entry_opts());
		}
	});

	frappe.call({
		method: "hrms.hr.doctype.attendance.attendance.get_hours_date_presets",
		callback(r) {
			if (r.message) $panel.data("hours-presets", Object.assign(local_hours_presets(), r.message));
			apply_quick_dates($panel, $panel.data("hours-range") || "today");
			reload();
		},
		error() {
			apply_quick_dates($panel, "today");
			reload();
		},
	});
	frappe.call({
		method: "hrms.hr.doctype.attendance.attendance.get_hours_filter_options",
		callback(r) {
			$panel.data("hours-employees", r.message?.employees || []);
			$panel.data("hours-departments", r.message?.departments || []);
			paint_hours_filter_selects($panel);
		},
	});
}

function pills_signature(pills) {
	return (pills || [])
		.map((pill) =>
			[
				pill.label || "",
				pill.action || "",
				pill.doctype || "",
				pill.url || "",
				(pill.route || []).join("/"),
				JSON.stringify(pill.route_options || {}),
			].join("\t"),
		)
		.join("|");
}

function encode_pill(pill) {
	return JSON.stringify({
		action: pill.action || "",
		doctype: pill.doctype || "",
		url: pill.url || "",
		route: pill.route || null,
		route_options: pill.route_options || null,
		label: pill.label || "",
	});
}

function pill_from_button(btn) {
	if (!btn) return null;
	const raw = btn.getAttribute("data-pill");
	if (raw) {
		try {
			return JSON.parse(raw);
		} catch (e) {
			/* look up by label */
		}
	}
	const label = (btn.querySelector(".sp-dash-pill__label")?.textContent || btn.textContent || "")
		.replace(/\s+/g, " ")
		.trim();
	const dashboard = btn.closest(".sp-dash-pills")?.getAttribute("data-dashboard") || "";
	const cfg = DASHBOARDS[dashboard] || dashboard_config();
	const match = (cfg.pills || []).find((pill) => String(pill.label || "").trim() === label);
	if (match) return match;
	const action = btn.getAttribute("data-action") || "";
	return action ? { action } : null;
}

function bind_quick_action_clicks() {
	if (document.documentElement._spDashPillsDelegated) return;
	document.documentElement._spDashPillsDelegated = true;
	document.addEventListener(
		"click",
		(event) => {
			const btn = event.target?.closest?.(".sp-dash-pill");
			if (!btn) return;
			const pill = pill_from_button(btn);
			if (!pill) return;
			event.preventDefault();
			event.stopPropagation();
			event.stopImmediatePropagation();
			run_pill(pill);
		},
		true,
	);
}

function inject_quick_actions($root) {
	$root.find(".sp-dash-hero").remove();
	$root.removeClass("staff-pro-has-hero");
	bind_quick_action_clicks();

	const cfg = dashboard_config();
	const name = dashboard_name();
	const signature = pills_signature(cfg.pills);
	const $existing = $root.find(".sp-dash-pills").first();
	if ($existing.length && $existing.attr("data-dashboard") === name && $existing.attr("data-pills") === signature) {
		return;
	}
	$existing.remove();

	if (!$root.length) return;
	let $host = $root.find(".dashboard-view").first();
	if (!$host.length) $host = $root.find(".dashboard").first();
	if (!$host.length) $host = $root.find(".layout-main-section").first();
	if (!$host.length) $host = $root;

	const $pills = $(
		`<nav class="sp-dash-pills sp-dash-pills--v4" data-dashboard="${escape_html(name)}" data-pills="${escape_html(signature)}" aria-label="${escape_html(__("Quick actions"))}"></nav>`,
	);
	cfg.pills.forEach((pill) => {
		const $btn = $(`
			<button type="button" class="sp-dash-pill" data-action="${escape_html(pill.action || "")}">
				<span class="sp-dash-pill__icon" style="--sp-icon-accent:${pill.hue || "#90BA93"}">${ICONS[pill.icon] || ICONS.spark}</span>
				<span class="sp-dash-pill__label">${escape_html(pill.label)}</span>
			</button>
		`);
		$btn.attr("data-pill", encode_pill(pill));
		$pills.append($btn);
	});

	$host.prepend($pills);
}

function kpi_card_selector() {
	return ".number-widget-box, .number-card-container .widget, .number-widget-area .widget, .widget.number-widget-box";
}

function kpi_card_name($card) {
	return (
		$card.attr("data-widget-name") ||
		$card.attr("data-number-card-name") ||
		$card.data("widget-name") ||
		$card.data("sp-kpi-title") ||
		$card.find(".widget-title").first().text().trim() ||
		""
	);
}

function kpi_open_card($card) {
	const $clickable = $card.find("a, .widget-head, .number").first();
	if ($clickable.length) {
		$clickable.trigger("click");
		return;
	}
	$card.trigger("click");
}

function kpi_parse_number(text) {
	if (text == null) return null;
	const raw = String(text).replace(/,/g, "").trim();
	if (!raw) return null;
	const match = raw.match(/-?\d+(\.\d+)?/);
	if (!match) return null;
	let value = parseFloat(match[0]);
	if (/[kK]\b/.test(raw)) value *= 1000;
	if (/[mM]\b/.test(raw)) value *= 1000000;
	return Number.isFinite(value) ? value : null;
}

function kpi_parse_percent_text(text) {
	const raw = String(text || "");
	const match = raw.match(/(-?\d+(\.\d+)?)\s*%/);
	if (!match) return null;
	const value = parseFloat(match[1]);
	if (/↓|red-stat|decrease|−|–/.test(raw) && value > 0) return -value;
	if (/↑|green-stat|increase|\+/.test(raw)) return Math.abs(value);
	return value;
}

function kpi_synthesize_series($card) {
	const current = kpi_parse_number($card.find(".number").first().text()) || 0;
	const stats = $card.find(".card-stats, .percentage-stat-area").first().text();
	const pct = kpi_parse_percent_text(stats);
	const prev = pct == null || pct <= -100 ? Math.max(current * 0.72, 0) : current / (1 + pct / 100);
	const points = 6;
	const values = [];
	for (let i = 0; i < points; i++) {
		const t = i / (points - 1);
		const wobble = Math.sin(i * 1.7) * Math.abs(current - prev) * 0.08;
		values.push(Math.max(0, prev + (current - prev) * t + wobble));
	}
	values[values.length - 1] = current;
	return values;
}

function kpi_split_title(title) {
	const raw = String(title || "").replace(/\s+/g, " ").trim();
	const match = raw.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
	if (match) {
		return { title: match[1].trim() || raw, subtitle: match[2].trim() };
	}
	return { title: raw, subtitle: "" };
}

function kpi_default_subtitle($card) {
	const stats = $card.find(".card-stats, .percentage-stat-area").first().text().replace(/\s+/g, " ");
	const since = stats.match(/since\s+(.+)/i);
	if (since) return since[1].trim();
	const name = $card.data("sp-kpi-title") || kpi_card_name($card);
	if (/this month/i.test(name)) return __("This Month");
	if (/this week/i.test(name)) return __("This Week");
	if (/this year/i.test(name)) return __("This Year");
	if (/this quarter/i.test(name)) return __("This Quarter");
	if (/today/i.test(name)) return __("Today");
	return __("Current period");
}

const KPI_PERIODS = [
	{ value: "day", label: __("Today") },
	{ value: "week", label: __("This Week") },
	{ value: "month", label: __("This Month") },
	{ value: "year", label: __("This Year") },
];

function kpi_period_from_text(text) {
	const raw = String(text || "").toLowerCase();
	if (/\btoday\b|\bthis day\b/.test(raw)) return "day";
	if (/\bweek\b/.test(raw)) return "week";
	if (/\byear\b/.test(raw)) return "year";
	if (/\bmonth\b/.test(raw)) return "month";
	return "";
}

function kpi_period_label(period, fallback) {
	const match = KPI_PERIODS.find((opt) => opt.value === period);
	return match ? match.label : fallback || __("Current period");
}

function close_kpi_period_menus() {
	$(".sp-kpi__period, .sp-chart__period").removeClass("is-open");
	$(".sp-kpi__period-btn, .sp-chart__period-btn").attr("aria-expanded", "false");
	$(".sp-kpi__period-menu, .sp-chart__period-menu").prop("hidden", true);
}

function position_kpi_period_menu($btn, $menu) {
	const rect = $btn[0].getBoundingClientRect();
	const width = Math.max(rect.width, 148);
	$menu.css({
		position: "fixed",
		top: rect.bottom + 6,
		left: Math.min(rect.left, window.innerWidth - width - 8),
		minWidth: width,
	});
	const menuH = $menu.outerHeight() || 0;
	if (rect.bottom + 6 + menuH > window.innerHeight - 8) {
		$menu.css("top", Math.max(8, rect.top - menuH - 6));
	}
}

function kpi_period_menu_html(selected) {
	return `<div class="sp-kpi__period-menu" hidden role="listbox" aria-label="${escape_html(__("Period"))}">
		${KPI_PERIODS.map((opt) => {
			const isSelected = opt.value === selected;
			return `<button type="button" class="sp-kpi__period-option${isSelected ? " is-selected" : ""}" role="option" data-value="${escape_html(opt.value)}" aria-selected="${isSelected ? "true" : "false"}">${escape_html(opt.label)}</button>`;
		}).join("")}
	</div>`;
}

function open_kpi_period_menu($card, $sub) {
	let $menu = $card.data("sp-kpi-period-menu");
	if (!$menu || !$menu.length || !document.body.contains($menu[0])) {
		$menu = $(kpi_period_menu_html($card.data("sp-kpi-period")));
		$(document.body).append($menu);
		$card.data("sp-kpi-period-menu", $menu);
		$menu.on("click", ".sp-kpi__period-option", function (event) {
			event.preventDefault();
			event.stopPropagation();
			set_kpi_card_period($card, String($(this).data("value")));
		});
		$menu.on("click", (event) => event.stopPropagation());
	}

	const selected = $card.data("sp-kpi-period") || "";
	$menu.find(".sp-kpi__period-option").each(function () {
		const isSelected = String($(this).data("value")) === selected;
		$(this).toggleClass("is-selected", isSelected).attr("aria-selected", isSelected ? "true" : "false");
	});

	$sub.addClass("is-open");
	$sub.find(".sp-kpi__period-btn").attr("aria-expanded", "true");
	$menu.prop("hidden", false);
	position_kpi_period_menu($sub.find(".sp-kpi__period-btn"), $menu);
}

function bind_kpi_period_dropdown($card, $sub) {
	if ($sub.data("sp-kpi-period-bound")) return;
	$sub.data("sp-kpi-period-bound", true);

	$sub.on("click mousedown", (event) => {
		event.preventDefault();
		event.stopPropagation();
	});

	$sub.find(".sp-kpi__period-btn").on("click", function (event) {
		event.preventDefault();
		event.stopPropagation();
		const willOpen = !$sub.hasClass("is-open");
		close_kpi_period_menus();
		if (willOpen) open_kpi_period_menu($card, $sub);
	});

	if (!window.__spKpiPeriodDocBound) {
		window.__spKpiPeriodDocBound = true;
		$(document).on("click.sp-kpi-period", () => close_kpi_period_menus());
		$(document).on("keydown.sp-kpi-period", (event) => {
			if (event.key === "Escape") close_kpi_period_menus();
		});
		$(window).on("resize.sp-kpi-period scroll.sp-kpi-period", () => close_kpi_period_menus());
	}
}

function set_kpi_card_period($card, period) {
	close_kpi_period_menus();
	if (!period) return;
	if ($card.data("sp-kpi-period") === period && $card.data("sp-kpi-period-user")) {
		return;
	}
	$card.data("sp-kpi-period", period);
	$card.data("sp-kpi-period-user", 1);
	$card.find(".sp-kpi__period-label").text(kpi_period_label(period));
	load_kpi_card_period($card, period);
}

function load_kpi_card_period($card, period) {
	const name = kpi_card_name($card);
	if (!name) return;
	$card.addClass("is-period-loading");
	frappe
		.xcall("hrms.hr.desk_dashboard.get_number_card_period", {
			card_name: name,
			period,
		})
		.then((res) => {
			if (!res || res.supported === false) {
				frappe.show_alert({
					message: __("This card cannot change period."),
					indicator: "orange",
				});
				return;
			}
			apply_kpi_period_result($card, res);
		})
		.catch(() => {
			frappe.show_alert({
				message: __("Could not update this card."),
				indicator: "red",
			});
		})
		.finally(() => $card.removeClass("is-period-loading"));
}

function apply_kpi_period_result($card, result) {
	$card.data("sp-kpi-period", result.period);
	$card.data("sp-kpi-period-user", 1);
	$card.find(".sp-kpi__period-label").text(result.label || kpi_period_label(result.period));

	const $number = $card.find(".number").first();
	if ($number.length && result.formatted_value != null) {
		$number.text(result.formatted_value);
	}

	const $stats = kpi_stats_source($card);
	if ($stats.length && result.percent != null) {
		const pct = Number(result.percent) || 0;
		const sign = pct > 0 ? "↑" : pct < 0 ? "↓" : "";
		$stats
			.text(`${sign} ${Math.abs(pct)}%`.trim())
			.removeClass("green-stat red-stat")
			.toggleClass("green-stat", pct > 0)
			.toggleClass("red-stat", pct < 0);
	}

	const name = kpi_card_name($card);
	if (name && result.sparkline) {
		kpi_sparkline_cache[name] = result.sparkline;
		$card.removeData("sp-spark").removeData("sp-kpi-ratio");
	}

	sync_kpi_chrome($card);
}

function ensure_kpi_period_dropdown($card, subtitle) {
	let $sub = $card.children(".sp-kpi__sub");
	if (!$sub.length) {
		$sub = $('<div class="sp-kpi__sub"></div>');
		const $head = $card.find(".widget-head").first();
		if ($head.length) $head.after($sub);
		else $card.prepend($sub);
	}

	if (!$sub.hasClass("sp-kpi__period")) {
		const inferred = kpi_period_from_text(subtitle) || $card.data("sp-kpi-period") || "";
		if (!$card.data("sp-kpi-period")) $card.data("sp-kpi-period", inferred);
		$sub.addClass("sp-kpi__period");
		$sub.html(`
			<button type="button" class="sp-kpi__period-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="${escape_html(__("Change period"))}">
				<span class="sp-kpi__period-label"></span>
				<span class="sp-kpi__period-caret" aria-hidden="true">${ICONS.chevron}</span>
			</button>
		`);
		bind_kpi_period_dropdown($card, $sub);
	}

	const period = $card.data("sp-kpi-period");
	const label = kpi_period_label(period, subtitle);
	$sub.find(".sp-kpi__period-label").text(label);
	$sub.toggle(Boolean(label));
}

function kpi_stats_source($card) {
	return $card
		.find(
			".widget-content .card-stats, .widget-content .percentage-stat-area, .widget-body > .card-stats, .widget-body > .percentage-stat-area",
		)
		.first();
}

function kpi_format_trend(text) {
	const raw = String(text || "").replace(/\s+/g, " ").trim();
	if (!raw) return "";
	const pct = kpi_parse_percent_text(raw);
	if (pct == null) return raw;
	const abs = String(Math.abs(pct) % 1 ? Math.abs(pct).toFixed(1) : Math.abs(pct));
	if (pct > 0) return `↗ ${abs}%`;
	if (pct < 0) return `↘ ${abs}%`;
	return `${abs}%`;
}

function kpi_trend_payload($card) {
	const $source = kpi_stats_source($card);
	const text = $source.length ? $source.text().replace(/\s+/g, " ").trim() : "";
	const class_hint = [$source.attr("class"), $source.find(".green-stat, .red-stat, .grey-stat").attr("class")]
		.filter(Boolean)
		.join(" ");
	return {
		text,
		label: kpi_format_trend(text),
		tone: kpi_trend_class(`${class_hint} ${text}`),
	};
}

function kpi_is_percent_card($card) {
	const name = `${$card.data("sp-kpi-title") || ""} ${kpi_card_name($card)}`;
	const raw = $card.find(".number").first().text();
	return /%/.test(raw) || /percent|rate/i.test(name);
}

function kpi_progress_ratio($card, series) {
	const value = Math.abs(kpi_parse_number($card.find(".number").first().text()) || 0);
	if (kpi_is_percent_card($card)) {
		return Math.max(0, Math.min(1, value / 100));
	}
	if (value <= 0) return 0;
	const values = Array.isArray(series?.values) ? series.values.map((v) => Math.abs(Number(v) || 0)) : [];
	const peak = Math.max(...values, value, 0);
	if (peak <= 0) return 0.5;
	return Math.max(0.18, Math.min(0.82, value / (peak * 1.15)));
}

function kpi_segments_html(ratio, segments = 8) {
	const filled = Number(ratio || 0) * segments;
	const pills = [];
	for (let i = 0; i < segments; i++) {
		const leftover = Math.max(0, Math.min(1, filled - i));
		let cls = "is-empty";
		if (leftover >= 0.92) cls = "is-full";
		else if (leftover > 0.08) cls = "is-partial";
		pills.push(`<span class="sp-kpi__seg ${cls}" style="--seg:${leftover.toFixed(3)}"></span>`);
	}
	return `<div class="sp-kpi__track" aria-hidden="true">${pills.join("")}</div>`;
}

function request_kpi_sparklines(names) {
	const missing = names.filter((name) => name && kpi_sparkline_cache[name] === undefined);
	if (!missing.length) {
		return Promise.resolve(kpi_sparkline_cache);
	}

	if (kpi_sparkline_request) {
		return kpi_sparkline_request.then(() => request_kpi_sparklines(names));
	}

	missing.forEach((name) => {
		kpi_sparkline_cache[name] = null;
	});

	kpi_sparkline_request = frappe
		.xcall("hrms.hr.desk_dashboard.get_number_card_sparklines", {
			card_names: missing,
			points: 6,
		})
		.then((res) => {
			Object.entries(res || {}).forEach(([name, payload]) => {
				kpi_sparkline_cache[name] = payload || { values: [], kind: "bars" };
			});
			missing.forEach((name) => {
				if (!kpi_sparkline_cache[name]) {
					kpi_sparkline_cache[name] = { values: [], kind: "bars" };
				}
			});
			return kpi_sparkline_cache;
		})
		.catch(() => {
			missing.forEach((name) => {
				kpi_sparkline_cache[name] = { values: [], kind: "bars" };
			});
			return kpi_sparkline_cache;
		})
		.finally(() => {
			kpi_sparkline_request = null;
		});

	return kpi_sparkline_request;
}

function series_for_card($card, name) {
	const cached = name ? kpi_sparkline_cache[name] : null;
	if (cached && Array.isArray(cached.values) && cached.values.length) {
		return cached;
	}
	return { values: kpi_synthesize_series($card), kind: "bars" };
}

function kpi_trend_class(text) {
	const raw = String(text || "").toLowerCase();
	if (/\bgreen-stat\b|↑|↗|\bincrease|\+\s*\d/.test(raw)) return "is-up";
	if (/\bred-stat\b|↓|↘|\bdecrease|−|–/.test(raw)) return "is-down";
	return "";
}

function sync_kpi_copy($card) {
	const $title = $card.find(".widget-title").first();
	if (!$title.length) return;

	const $ellipsis = $title.find(".ellipsis").first();
	const $target = $ellipsis.length ? $ellipsis : $title;
	const current = $target.text().replace(/\s+/g, " ").trim();
	const stored = $card.data("sp-kpi-title");
	const original = /\(.*\)/.test(current) || !stored ? current : stored;
	$card.data("sp-kpi-title", original);

	const parts = kpi_split_title(original);
	if ($target.text().replace(/\s+/g, " ").trim() !== parts.title) {
		$target.text(parts.title);
	}
	if ($target.is("[title]")) {
		$target.attr("title", original);
	}

	const $label = $card.find(".widget-label").first();
	if ($label.length && !$label.children(".sp-kpi__info").length) {
		$label.append(`<span class="sp-kpi__info" aria-hidden="true">${ICONS.info}</span>`);
	}

	const subtitle = parts.subtitle || kpi_default_subtitle($card);
	ensure_kpi_period_dropdown($card, subtitle);
}

function kpi_content($card) {
	const $content = $card.find(".widget-content").first();
	return $content.length ? $content : $card.find(".widget-body").first();
}

function ensure_kpi_value_row($card) {
	const $content = kpi_content($card);
	const $number = $content.find(".number").first();
	if (!$number.length) return $();

	if ($number.parent().hasClass("sp-kpi__hero")) {
		return $number.closest(".sp-kpi__value-row");
	}

	const $row = $('<div class="sp-kpi__value-row"></div>');
	const $hero = $('<div class="sp-kpi__hero"></div>');
	$number.before($row);
	$hero.append($number);
	$hero.append('<span class="sp-kpi__of" hidden></span>');
	$row.append($hero);
	$row.append('<span class="sp-kpi__pill" hidden></span>');
	return $row;
}

function sync_kpi_value_meta($card) {
	const $row = ensure_kpi_value_row($card);
	if (!$row.length) return;

	const $of = $row.find(".sp-kpi__of");
	if (kpi_is_percent_card($card)) {
		$of.text(__("of 100%")).prop("hidden", false);
	} else {
		$of.text("").prop("hidden", true);
	}

	const trend = kpi_trend_payload($card);
	const $pill = $row.find(".sp-kpi__pill");
	$pill.removeClass("is-up is-down");
	if (trend.label) {
		$pill.text(trend.label).prop("hidden", false);
		if (trend.tone) $pill.addClass(trend.tone);
	} else {
		$pill.text("").prop("hidden", true);
	}
}

function render_kpi_track($card) {
	const $content = kpi_content($card);
	if (!$content.length) return;

	const series = series_for_card($card, kpi_card_name($card));
	const ratio = kpi_progress_ratio($card, series);
	const fingerprint = ratio.toFixed(3);
	if ($card.data("sp-kpi-ratio") === fingerprint && $content.children(".sp-kpi__track").length) {
		return;
	}
	$card.data("sp-kpi-ratio", fingerprint);

	const html = kpi_segments_html(ratio);
	const $existing = $content.children(".sp-kpi__track");
	if ($existing.length) {
		$existing.replaceWith(html);
	} else {
		const $row = $content.children(".sp-kpi__value-row");
		if ($row.length) $row.after(html);
		else $content.append(html);
	}
}

function sync_kpi_footer($card) {
	let $footer = $card.children(".sp-kpi__footer");
	if ($footer.find(".sp-kpi__more").length) {
		$footer.remove();
		$footer = $();
	}
	if (!$footer.length) {
		$footer = $(`
			<div class="sp-kpi__footer">
				<span class="sp-kpi__foot-item">
					<span class="sp-kpi__foot-icon">${ICONS.file}</span>
					<span class="sp-kpi__foot-label">${escape_html(__("Total"))}</span>
					<span class="sp-kpi__foot-sep">:</span>
					<b class="sp-kpi__foot-value sp-kpi__foot-total"></b>
				</span>
				<span class="sp-kpi__foot-item sp-kpi__foot-change">
					<span class="sp-kpi__foot-icon">${ICONS.chart}</span>
					<span class="sp-kpi__foot-label">${escape_html(__("Change"))}</span>
					<span class="sp-kpi__foot-sep">:</span>
					<b class="sp-kpi__foot-value sp-kpi__foot-delta"></b>
				</span>
			</div>
		`);
		$card.append($footer);
	}

	const value = $card.find(".number").first().text().replace(/\s+/g, " ").trim() || "0";
	$footer.find(".sp-kpi__foot-total").text(value);

	const trend = kpi_trend_payload($card);
	const $change = $footer.find(".sp-kpi__foot-change");
	$change.removeClass("is-up is-down");
	if (trend.label) {
		$change.find(".sp-kpi__foot-delta").text(trend.label);
		if (trend.tone) $change.addClass(trend.tone);
		$change.show();
	} else {
		$change.hide();
	}
}

function sync_kpi_chrome($card) {
	$card.children(".sp-kpi__arrow").remove();
	$card.find(".sp-kpi__viz").remove();
	$card.removeClass("sp-kpi--dark");
	apply_kpi_value_format($card);
	sync_kpi_copy($card);
	sync_kpi_value_meta($card);
	render_kpi_track($card);
	sync_kpi_footer($card);
}

function ensure_kpi_chrome($card) {
	$card.addClass("sp-kpi");

	const $head = $card.find(".widget-head").first();
	if ($head.length && !$head.children(".sp-kpi__report").length) {
		const $btn = $(
			`<button type="button" class="sp-kpi__report">${escape_html(__("View more"))}</button>`,
		);
		$btn.on("click", (e) => {
			e.preventDefault();
			e.stopPropagation();
			kpi_open_card($card);
		});
		$head.append($btn);
	}

	sync_kpi_chrome($card);
}

function theme_number_cards($root) {
	const $cards = $root.find(kpi_card_selector()).filter(function () {
		return !$(this).closest(".chart-widget, .dashboard-widget-box").length;
	});

	const names = [];
	$cards.each(function () {
		const $card = $(this);
		const name = kpi_card_name($card);
		if (name) names.push(name);
		if ($card.data("sp-themed")) {
			sync_kpi_chrome($card);
			return;
		}
		$card.data("sp-themed", 1);
		ensure_kpi_chrome($card);
	});

	const unique = [...new Set(names)];
	if (!unique.length) return;

	request_kpi_sparklines(unique).then(() => {
		$cards.each(function () {
			const $card = $(this);
			if ($card.data("sp-kpi-period-user")) return;
			const name = kpi_card_name($card);
			const payload = name ? kpi_sparkline_cache[name] : null;
			if (!payload || !payload.values || !payload.values.length) return;
			const fingerprint = `${payload.kind}:${payload.values.join(",")}`;
			if ($card.data("sp-spark") === fingerprint) return;
			$card.data("sp-spark", fingerprint);
			sync_kpi_chrome($card);
		});
	});

	if (dashboard_name() === "Human Resource") {
		filter_hr_kpi_cards($root);
	}
}

function clean_number_cards($root) {
	$root.find(".sp-kpi__value-row").each(function () {
		const $number = $(this).find(".number").first();
		if ($number.length) $(this).replaceWith($number);
	});
	$root.find(".sp-kpi__arrow, .sp-kpi__viz, .sp-kpi__footer, .sp-kpi__report, .sp-kpi__sub, .sp-kpi__info, .sp-kpi__track").remove();
	$(".sp-kpi__period-menu").remove();
	close_kpi_period_menus();
	$root.find(kpi_card_selector()).each(function () {
		$(this)
			.removeData("sp-themed")
			.removeData("sp-kpi-title")
			.removeData("sp-spark")
			.removeData("sp-kpi-ratio")
			.removeData("sp-kpi-period")
			.removeData("sp-kpi-period-user")
			.removeData("sp-kpi-period-menu")
			.removeClass("sp-kpi sp-kpi--dark is-period-loading");
	});
}

function enhance_empty_charts($root) {
	$root.find(".chart-widget, .dashboard-graph .widget, .widget-chart-box").each(function () {
		const $widget = $(this).closest(".widget");
		if (!$widget.length) return;
		if ($widget.hasClass("number-widget-box") || $widget.hasClass("sp-kpi")) return;
		if ($widget.data("sp-chart-period-empty")) return;

		if (chart_has_plotted_data($widget) || !widget_chart_is_empty($widget)) {
			clear_empty_chart_overlay($widget);
			return;
		}

		if ($widget.data("sp-empty") && $widget.find(".sp-empty-chart").length) return;

		$widget.data("sp-empty", 1);
		const cfg = dashboard_config();
		const $body = $widget.find(".widget-body").first();
		if (!$body.length) return;
		freeze_charts_in($widget);
		$body.find(".chart-container, .widget-chart-box, .flex.justify-center").addClass("sp-chart-replaced");
		$body.find(".sp-empty-chart").remove();
		$body.append(`
			<div class="sp-empty-chart">
				${empty_state_card({
					title: __("Nothing to plot yet"),
					text: cfg.empty_text,
					button: cfg.create_label,
					size: "embed",
				})}
			</div>
		`);
		$body.find(".sp-empty-list__btn").on("click", () => start_action(cfg));
	});
}

function enhance_page_empty() {
	const route = frappe.get_route?.() || [];
	const doctype = route[0] === "List" ? route[1] : "";
	const copy = LIST_EMPTY[doctype] || {
		title: __("Nothing here yet"),
		text: __("Create the first record and this list starts working for you."),
		button: __("Create"),
		doctype,
	};

	const selector = [
		".no-result",
		".list-empty-state",
		".empty-state",
		".empty-apps-state",
		".kanban-empty-state",
		"#hierarchy-empty-root",
	].join(", ");

	$(selector).each(function () {
		const $box = $(this);
		if ($box.closest(".sp-empty-chart, .sp-empty-list").length) return;
		if ($box.find(".sp-empty-list").length) return;
		if ($box.siblings(".sp-empty-list").length) return;
		if ($box.hasClass("sp-empty-list")) return;
		if (!$box.text().trim()) return;
		if ($box.closest(".modal, .grid-empty, .form-grid").length) return;

		const filtered = /filter/i.test($box.text());
		const current = filtered
			? {
					title: __("Nothing matches these filters"),
					text: __("Clear the filters to see every record, or create a new one."),
					button: __("Clear filters"),
					action: "clear-filters",
				}
			: copy;

		const $card = $(
			empty_state_card({
				title: current.title,
				text: current.text,
				button: current.button,
			})
		);
		$card.find(".sp-empty-list__btn").on("click", () => {
			if (current.action === "clear-filters") {
				cur_list?.filter_area?.clear?.();
				return;
			}
			if (run_named_action(copy.action)) return;
			if (copy.doctype) {
				new_doc(copy.doctype);
				return;
			}
			if (copy.route) {
				go(copy.route);
			}
		});
		$box.prepend($card);
		$box.children().not(".sp-empty-list").hide();
	});
}

const BPO_DASHBOARD_MENU = new Set([
	"Human Resource",
	"SS and Taxes",
	"Attendance",
	"Payroll",
	"Recruitment",
]);

const BPO_DASHBOARD_ORDER = [
	"Human Resource",
	"Attendance",
	"Payroll",
	"SS and Taxes",
	"Recruitment",
];

const BPO_DASHBOARD_LABELS = {
	"Human Resource": "People",
	"Attendance": "Time",
	"Recruitment": "Talent",
};

const DASHBOARD_MENU_ACTIONS = new Set(["Edit", "New", "Refresh All"]);

const HIDDEN_DASHBOARD_MENU = new Set([
	"Stock",
	"Buying",
	"Selling",
	"Project",
	"Projects",
	"CRM",
	"Accounts",
	"Accounting",
	"Asset",
	"Assets",
	"Manufacturing",
	"Payments",
	"Quality",
	"Support",
	"Website",
	"Home",
	"Invoicing",
	"Payables",
	"Receivables",
	"Financial Reports",
	"Performance",
	"Leaves",
	"Expense Claims",
	"Employee Lifecycle",
	"All",
]);

function dashboard_menu_label(name) {
	const mapped = BPO_DASHBOARD_LABELS[name] || name;
	return typeof __ === "function" ? __(mapped) : mapped;
}

function is_dashboard_view_route() {
	const route = frappe.get_route?.() || [];
	return route[0] === "dashboard-view" || route[0] === "dashboard";
}

function is_allowed_dashboard_menu_label(label) {
	const name = String(label || "").replace(/\s+/g, " ").trim();
	if (!name) return false;
	if (DASHBOARD_MENU_ACTIONS.has(name)) return true;
	if (name === __("Edit") || name === __("New") || name === __("Refresh All")) return true;
	if (BPO_DASHBOARD_MENU.has(name)) return true;
	return Object.values(BPO_DASHBOARD_LABELS).some((display) => name === display || name === __(display));
}

function is_hidden_dashboard_menu_label(label) {
	const name = String(label || "").replace(/\s+/g, " ").trim();
	if (!name || is_allowed_dashboard_menu_label(name)) return false;
	return HIDDEN_DASHBOARD_MENU.has(name);
}

function is_page_menu_parent(page, opts) {
	if (!page?.menu || !opts?.parent) return false;
	const parent = opts.parent;
	const parentEl = parent.jquery ? parent.get(0) : parent;
	const menuEl = page.menu.jquery ? page.menu.get(0) : page.menu;
	return Boolean(parentEl && menuEl && parentEl === menuEl);
}

function staff_pro_dashboard_set_dropdown() {
	this.page.clear_menu();

	this.page.add_menu_item(__("Edit"), () => {
		frappe.set_route("Form", "Dashboard", frappe.dashboard.dashboard_name);
	});
	this.page.add_menu_item(__("New"), () => {
		frappe.new_doc("Dashboard");
	});
	this.page.add_menu_item(__("Refresh All"), () => {
		this.chart_group && this.chart_group.widgets_list.forEach((chart) => chart.refresh());
		this.number_card_group && this.number_card_group.widgets_list.forEach((card) => card.render_card());
	});

	const current = this.dashboard_name;
	BPO_DASHBOARD_ORDER.filter((name) => name !== current).forEach((name) => {
		this.page.add_menu_item(dashboard_menu_label(name), () => frappe.set_route("dashboard-view", name), 1);
	});
}

function patch_page_menu_filter() {
	const Page = frappe.ui && frappe.ui.Page;
	if (!Page || Page.prototype._staff_pro_dash_menu) return;
	Page.prototype._staff_pro_dash_menu = true;

	const original = Page.prototype.add_dropdown_item;
	Page.prototype.add_dropdown_item = function (opts) {
		if (is_dashboard_view_route() && is_page_menu_parent(this, opts)) {
			const label = String(opts?.label || "").trim();
			if (!is_allowed_dashboard_menu_label(label)) {
				return $();
			}
			const display = dashboard_menu_label(label);
			if (display !== label) {
				opts = Object.assign({}, opts, { label: display });
			}
		}
		return original.call(this, opts);
	};

	if (typeof Page.prototype.build_dropdown_options === "function") {
		const original_build = Page.prototype.build_dropdown_options;
		Page.prototype.build_dropdown_options = function ($parent) {
			const options = original_build.call(this, $parent);
			if (!is_dashboard_view_route() || !$parent || !this.menu || !$parent.is(this.menu)) {
				return options;
			}
			return filter_dashboard_menu_options(options);
		};
	}
}

function filter_dashboard_menu_options(options) {
	if (!Array.isArray(options)) return options;
	return options
		.map((row) => {
			if (row && Array.isArray(row.options)) {
				const nested = filter_dashboard_menu_options(row.options);
				return nested.length ? Object.assign({}, row, { options: nested }) : null;
			}
			const label = String(row?.label || "").trim();
			if (!is_allowed_dashboard_menu_label(label)) return null;
			const display = dashboard_menu_label(label);
			return display === label ? row : Object.assign({}, row, { label: display });
		})
		.filter(Boolean);
}

function patch_live_dashboard_menu() {
	const dash = frappe.dashboard;
	if (!dash || typeof dash.set_dropdown !== "function") return;
	if (dash._staff_pro_dropdown) return;

	dash._staff_pro_dropdown = true;
	dash.set_dropdown = staff_pro_dashboard_set_dropdown;
	if (dash.dashboard_name) {
		dash.set_dropdown();
	}
}

function strip_hidden_dashboard_menu_items() {
	if (!is_dashboard_view_route()) return;

	const $store = frappe.dashboard?.page?.menu;
	if ($store?.length) {
		$store.find("li, a, button, .dropdown-item").each(function () {
			const label = ($(this).text() || "").replace(/\s+/g, " ").trim();
			if (is_hidden_dashboard_menu_label(label)) {
				$(this).closest("li").addBack("li").first().remove();
			}
		});
	}

	document.querySelectorAll(".es-menu .es-menu__item").forEach((el) => {
		const label = (
			el.querySelector(".es-menu__label")?.textContent ||
			el.textContent ||
			""
		)
			.replace(/\s+/g, " ")
			.trim();
		if (is_hidden_dashboard_menu_label(label)) {
			el.remove();
		}
	});
}

function install_dashboard_menu_filter() {
	patch_page_menu_filter();
	patch_live_dashboard_menu();
	strip_hidden_dashboard_menu_items();
}

function hide_frappe_dashboard_chrome($root) {
	if (!$root?.length) return;

	$root.find(".page-head").addClass("hidden hide").hide();
	$root.find(".widget-subtitle, .page-breadcrumbs, .breadcrumb").hide();
	remove_chart_filter_buttons($root);

	const page = frappe.dashboard?.page || frappe.container?.page;
	const label = dashboard_menu_label(dashboard_name()) || dashboard_config().kicker;
	if (page && typeof page.set_title === "function" && label) {
		page.set_title(label);
	}
	if (page && typeof page.hide_menu === "function") {
		page.hide_menu();
	}
}

function enhance() {
	if (document.body?._staff_pro_dash_enhancing) {
		clearTimeout(document.body._sp_dash_enhance_retry);
		document.body._sp_dash_enhance_retry = setTimeout(enhance, 120);
		return;
	}
	if (document.body) document.body._staff_pro_dash_enhancing = true;
	try {
	bind_import_agents_intercept();
	inject_dash_css();
	patch_list_view_meta();
	if (document.body && !document.body.classList.contains("staff-pro-alive")) {
		document.body.classList.add("staff-pro-alive");
	}
	install_dashboard_menu_filter();
	const $root = page_root();

	if (!is_dashboard_view_route()) {
		close_kpi_period_menus();
		$(".sp-kpi__period-menu, .sp-chart__period-menu").remove();
	}

	if ($root.length && is_dashboard_view_route()) {
		hide_frappe_dashboard_chrome($root);
		$root.find(".sp-dash-celebrations:not(.sp-dash-panel)").remove();
		inject_quick_actions($root);
		inject_payroll_board($root);
		inject_celebrations($root);
		reorder_hr_dashboard_layout($root);
		filter_hr_charts($root);
		format_pie_legend_percentages($root);
		theme_charts($root);
		inject_hours_board($root);
		upgrade_native_selects($root);
		$root.find(".sp-dash-start").remove();
		if (dashboard_name() !== "Attendance" && dashboard_name() !== "Payroll") {
			enhance_empty_charts($root);
		}
		bind_chart_period_filters($root);
	}

	theme_number_cards($(document.body));
	remove_chart_filter_buttons($(document.body));
	theme_charts($(document.body));
	enhance_page_empty();
	} finally {
		if (document.body) document.body._staff_pro_dash_enhancing = false;
	}
}

function watch() {
	bind_import_agents_intercept();
	bind_quick_action_clicks();
	patch_frappe_chart();
	enhance();
	const root = document.getElementById("body") || document.body;
	if (!root || root._staff_pro_dash_watch) return;
	root._staff_pro_dash_watch = true;

	let timer = null;
	const observer = new MutationObserver(() => {
		clearTimeout(timer);
		timer = setTimeout(enhance, 80);
	});
	observer.observe(root, { childList: true, subtree: true });
}

hrms.ui.dash_select_html = dash_select_html;
hrms.ui.bind_dash_selects = bind_dash_selects;
hrms.ui.set_dash_select_options = set_dash_select_options;
hrms.ui.refresh_desk_dashboard = enhance;

$(document).on("app_ready", watch);
$(document).on("page-change", () => setTimeout(enhance, 60));

if (typeof frappe !== "undefined" && document.body) {
	watch();
}
