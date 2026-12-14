"""Display labels for workspace sidebar items — BPO call center terminology."""

# Maps link_to (DocType, Page, Report, Dashboard) to user-facing label.
LINK_LABELS: dict[str, str] = {
	"Employee": "Agents",
	"in-out-today": "Who Is In",
	"punch-audit": "Punch Audit",
	"holiday-work-list": "Holiday Work List",
	"list-view": "List View",
	"day-view": "Day View",
	"organizational-chart": "Team Structure",
	"paid-time-off": "Paid Time Off",
	"agent-filesystem": "Filesystem",
	"Document Category": "Document Categories",
	"TD4 Form": "TD4 Forms",
	"floor-map": "Floor Map",
	"Office Floor": "Floors",
	"Cubicle": "Cubicles",
	"Employee Onboarding": "New Hire Onboarding",
	"Employee Separation": "Offboarding",
	"Employee Grievance": "Concerns & Escalations",
	"HR Request": "Employee Requests",
	"HR Request Type": "Request Types",
	"Employee Exits": "Agent Exits",
	"Employee Birthday": "Team Birthdays",
	"Employee Information": "Agent Directory",
	"Employee Analytics": "Headcount Analytics",
	"Employee Grade": "Campaign",
	"Employee Skill Map": "Skills & Certifications",
	"Grievance Type": "Concern Types",
	"Training Program": "Training Programs",
	"Training Event": "Training Sessions",
	"Training Feedback": "Training Evaluations",
	"Training Result": "Training Results",
	"Designation": "Job Titles",
	"departments": "Departments",
	"overtime-rules": "Overtime Rules",
	"approvals": "Approvals",
	"Employee Checkin": "Clock In/Out",
	"Attendance Request": "Schedule Correction",
	"Shift Request": "Shift Swap",
	"Leave Application": "Time Off Request",
	"Leave Encashment": "PTO Cash-out",
	"Leave Control Panel": "Time Off Control",
	"Leave Policy Assignment": "PTO Policy Setup",
	"Leave Allocation": "PTO Allocation",
	"Overtime Slip": "Overtime",
	"Monthly Attendance Sheet": "Monthly Attendance",
	"Shift Attendance": "Shift Coverage",
	"Employee Leave Balance": "PTO Balance",
	"Employee Leave Balance Summary": "PTO Summary",
	"Employees working on a holiday": "Holiday Coverage",
	"Employee Hours Utilization Based On Timesheet": "Agent Utilization",
	"Job Opening": "Open Positions",
	"Job Applicant": "Candidates",
	"Interview": "Interviews",
	"Job Offer": "Offer Letters",
	"Appointment Letter": "Hire Letters",
	"Goal": "Performance Goals",
	"Appraisal Cycle": "Review Cycle",
	"Appraisal": "Performance Reviews",
	"Employee Performance Feedback": "QA Feedback",
	"Employee Promotion": "Promotions",
	"Job Requisition": "Headcount Request",
	"Staffing Plan": "Workforce Plan",
	"Employee Referral": "Refer a Candidate",
	"Recruitment Analytics": "Hiring Analytics",
	"Appraisal Overview": "Review Overview",
	"Payroll Entry": "Run Payroll",
	"paystubs": "Paystubs",
	"Salary Structure Assignment": "Pay Rate Setup",
	"Salary Slip": "Current Pay Stubs",
	"Additional Salary": "Bonuses",
	"Bonus Type": "Bonus Types",
	"Salary Withholding": "Pay Holds",
	"Expense Claim": "Reimbursements",
	"Employee Advance": "Cash Advances",
	"Shift Assignment": "Shift Schedule",
	"Shift Type": "Shift Templates",
	"Shift Location": "Work Site",
	"Shift Schedule": "Shift Patterns",
	"Employee Incentive": "Incentives",
	"Salary Structure": "Pay Structure",
	"Salary Component": "Pay Components",
	"Salary Register": "Pay Register",
	"Interview Type": "Interview Types",
	"Job Opening Template": "Position Templates",
	"Appointment Letter Template": "Hire Letter Templates",
	"Job Offer Term Template": "Offer Term Templates",
	"Appraisal Template": "Review Templates",
	"Employee Feedback Criteria": "QA Scorecard Criteria",
	"Employee Lifecycle": "Agent Lifecycle",
	"Employee CTC Break-up": "Agent Hourly Breakdown",
	"Employee Tax Exemption Sub Category": "Exemption Sub Category",
	"Employee Tax Adjustment": "Tax Period Adjustments",
	"Employee Tax Exemption Proof Submission": "Tax Exemption Proof",
	"Employee Tax Exemption Declaration": "Tax Exemption Declaration",
	"Employee Benefit Application": "Benefits Enrollment",
	"Employee Benefit Claim": "Benefits Claims",
	"Customer": "Clients",
	"Client Invoice": "Client Invoices",
	"Sales Invoice": "Posted Invoices",
	"Accounts Receivable": "Outstanding Invoices",
	"Payment Entry": "Record Payment",
}

# Section headers and items keyed by their current sidebar label.
LABEL_LABELS: dict[str, str] = {
	"In / Out today": "Who Is In",
	"Leave Admin": "Time Off Admin",
	"Planning": "Workforce Planning",
	"Leave Balance": "PTO Balance",
	"Leave Balance Summary": "PTO Summary",
	"Employees Working on a Holiday": "Holiday Coverage",
	"Employee Hours Utilization": "Agent Utilization",
	"Job Portal": "Careers Portal",
	"Organizational Chart": "Team Structure",
	"Exemption Declaration": "Tax Exemption Declaration",
	"Exemption Submission Proof": "Tax Exemption Proof",
	"Exemption Proof Submission": "Tax Exemption Proof",
	"Benefit Application": "Benefits Enrollment",
	"Benefit Claim": "Benefits Claims",
	"Tax & Benefits": "Tax & Benefits",
	"Accounting Entries": "Accounting",
	"Unpaid Expense Claim": "Unpaid Reimbursements",
	"Income Tax Computation": "Tax Computation",
	"Income Tax Deductions": "Tax Deductions",
	"Social Security Deductions": "Social Security",
	"Social Security Contribution Table": "SS Contribution Table",
	"Expense Claim Type": "Reimbursement Types",
	"Accounts Receivable": "Outstanding Invoices",
	"Payment Entry": "Record Payment",
	"Customer": "Clients",
	"Sales Invoice": "Posted Invoices",
	"Pay Stubs": "Current Pay Stubs",
	"Bonuses & Adjustments": "Bonuses",
}


# ERPNext accounting leftovers — not used in the call-center BPO Finance sidebar.
HIDDEN_SIDEBAR_LINKS = frozenset(
	{
		"Account",
		"Accounts",
		"Accounts Payable",
		"Accounts Settings",
		"Cost Center",
		"General Ledger",
		"Journal Entry",
		"Profit and Loss Statement",
		"Purchase Invoice",
		"Supplier",
		"Trial Balance",
		"bank-reconciliation-tool",
		"Travel Request",
		"Travel Itinerary",
		"Travel Request Costing",
		"Purpose of Travel",
		"Vehicle Log",
		"Vehicle Service",
		"Vehicle Service Item",
		"Vehicle Expenses",
		"Vehicle",
		"Driver",
		"Lead",
		"Opportunity",
		"Quotation",
		"Sales Order",
		"Purchase Order",
		"Item",
		"Stock Entry",
		"BOM",
		"Work Order",
		"Asset",
		"Issue",
		"Project",
		"Blog Post",
		"Newsletter",
		"Webhook",
		"Connected App",
		"Integration Request",
		"Social Login Key",
		"LDAP Settings",
		"OAuth Client",
		"Google Settings",
		"Delivery Trip",
		"Bank Transaction",
		"Manufacturing",
		"Quality Inspection",
		"Serial No",
		"Batch",
		"Warehouse",
		"Material Request",
		"Purchase Receipt",
		"Delivery Note",
		"Pick List",
		"Subscription",
		"Loyalty Program",
		"Campaign",
		"Email Campaign",
		"Holiday List Assignment",
		"Timesheet",
		"Activity Type",
		"Employee Attendance Tool",
		"Accrued Earnings Report",
		"Overtime Type",
		"Leave Encashment",
		"Employee Leave Balance",
	}
)

HIDDEN_SIDEBAR_LABELS = frozenset(
	{
		"Home",
		"Chart of Accounts",
		"Chart of Cost Centers",
		"Receivables",
		"Payables",
		"Credit Note",
		"Debit Note",
		"Supplier",
		"Purchase Invoice",
		"Accounts Payable",
		"Journal Entry",
		"Bank Reconciliation Tool",
		"General Ledger",
		"Profit and Loss Statement",
		"Trial Balance",
		"Accounts Settings",
		"Travel",
		"Fleet",
		"Travel Request",
		"Purpose of Travel",
		"Vehicle Log",
		"Vehicle Expenses",
		"Fleet Expenses",
		"Fleet Logs",
		"Integrations",
		"Webhook",
		"Connected App",
		"Social Login Key",
		"LDAP Settings",
		"OAuth Client",
		"Google Settings",
		"Lead",
		"Opportunity",
		"Quotation",
		"Sales Order",
		"Purchase Order",
		"Item",
		"Stock",
		"Manufacturing",
		"Asset",
		"CRM",
		"Support",
		"Buying",
		"Selling",
		"Blog Post",
		"Newsletter",
		"Holiday List Assignment",
		"Timesheet",
		"Activity Type",
		"Bulk Attendance",
		"Accrued Earnings",
		"PTO Cash-out",
		"Leave Encashment",
		"PTO Balance",
		"Leave Balance",
		"Employee Leave Balance",
	}
)


def apply_bpo_label(row: dict) -> dict:
	"""Return a copy of a sidebar row with BPO-friendly label when mapped."""
	data = dict(row)
	link_to = (data.get("link_to") or "").strip()
	label = (data.get("label") or "").strip()

	if label == "Floor Workers":
		return data

	if link_to and link_to in LINK_LABELS:
		data["label"] = LINK_LABELS[link_to]
	elif label in LABEL_LABELS:
		data["label"] = LABEL_LABELS[label]

	return data


def _is_hidden_row(row: dict) -> bool:
	link_to = (row.get("link_to") or "").strip()
	label = (row.get("label") or "").strip()
	return link_to in HIDDEN_SIDEBAR_LINKS or label in HIDDEN_SIDEBAR_LABELS


def apply_bpo_labels(rows: list[dict]) -> list[dict]:
	out = []
	for row in rows:
		if _is_hidden_row(row):
			continue
		out.append(apply_bpo_label(row))
	return _drop_empty_sections(out)


def _drop_empty_sections(rows: list[dict]) -> list[dict]:
	kept: list[dict] = []
	i = 0
	while i < len(rows):
		row = rows[i]
		if row.get("type") == "Section Break":
			children = []
			j = i + 1
			while j < len(rows) and rows[j].get("child"):
				children.append(rows[j])
				j += 1
			if children:
				kept.append(row)
				kept.extend(children)
			i = j
			continue
		kept.append(row)
		i += 1
	return kept


def get_sidebar_label_maps() -> dict:
	"""Maps consumed by desk JS to rewrite sidebar labels at runtime."""
	by_label = dict(LABEL_LABELS)
	for link_to, new_label in LINK_LABELS.items():
		by_label.setdefault(link_to, new_label)
	return {
		"by_link": LINK_LABELS,
		"by_label": by_label,
		"hidden_links": sorted(HIDDEN_SIDEBAR_LINKS),
		"hidden_labels": sorted(HIDDEN_SIDEBAR_LABELS),
	}
