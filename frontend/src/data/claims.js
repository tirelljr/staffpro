import { createResource } from "frappe-ui"
import { createEmployeeScopedResource } from "./employee"
import { reactive } from "vue"

export const expenseClaimSummary = createResource({
	url: "hrms.api.get_expense_claim_summary",
	auto: true,
	cache: "hrms:expense_claim_summary",
})

const transformClaimData = (data) => {
	return data.map((claim) => {
		claim.doctype = "Expense Claim"
		return claim
	})
}

export const myClaims = createEmployeeScopedResource(
	{
		url: "hrms.api.get_expense_claims",
		cache: "hrms:my_claims",
		transform(data) {
			return transformClaimData(data)
		},
		onSuccess() {
			expenseClaimSummary.reload()
		},
	},
	{ limit: 10 }
)

export const teamClaims = createEmployeeScopedResource(
	{
		url: "hrms.api.get_expense_claims",
		cache: "hrms:team_claims",
		transform(data) {
			return transformClaimData(data)
		},
	},
	(employee) => ({
		approver_id: employee.user_id,
		for_approval: 1,
		limit: 10,
	})
)

export let claimTypesByID = reactive({})

export const claimTypesResource = createResource({
	url: "hrms.api.get_expense_claim_types",
	auto: true,
	transform(data) {
		return data.map((row) => {
			claimTypesByID[row.name] = row
			return row
		})
	},
})
