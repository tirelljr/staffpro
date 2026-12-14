import { computed, watch } from "vue"
import { createResource } from "frappe-ui"
import { createEmployeeScopedResource, employeeResource } from "./employee"

export const JOB_LETTER_READY_STATUSES = ["Resolved", "Approved"]
const JOB_LETTER_HIDDEN_STATUSES = ["Rejected", "Cancelled"]

export function canDownloadJobLetter(doc) {
	return (
		doc?.request_type === "Job Letter" &&
		Boolean(doc?.name) &&
		!JOB_LETTER_HIDDEN_STATUSES.includes(doc?.status)
	)
}

const transformRequestData = (data) => {
	return (data || []).map((request) => {
		request.doctype = "HR Request"
		return request
	})
}

export const hrRequestSummary = createResource({
	url: "hrms.api.get_hr_request_summary",
	auto: false,
	cache: "hrms:hr_request_summary",
})

function loadHrRequestSummary() {
	if (!employeeResource.data?.name) return
	hrRequestSummary.reload()
}

if (employeeResource.data?.name) {
	loadHrRequestSummary()
} else {
	const stopSummaryWatch = watch(
		() => employeeResource.data?.name,
		(name) => {
			if (!name) return
			loadHrRequestSummary()
			stopSummaryWatch()
		}
	)
}

export const myHRRequests = createEmployeeScopedResource(
	{
		url: "hrms.api.get_hr_requests",
		cache: "hrms:my_hr_requests",
		transform(data) {
			return transformRequestData(data)
		},
		onSuccess() {
			hrRequestSummary.reload()
			myJobLetters.reload()
		},
	},
	{ limit: 10 }
)

export const myJobLetters = createEmployeeScopedResource(
	{
		url: "hrms.api.get_hr_requests",
		cache: "hrms:my_job_letters",
		transform(data) {
			return transformRequestData(data)
		},
	},
	{ request_type: "Job Letter", limit: 10 }
)

export const hrRequestTypes = createResource({
	url: "hrms.api.get_hr_request_types",
	auto: true,
	cache: "hrms:hr_request_types",
})

export const approvedJobLetters = computed(() =>
	(myJobLetters.data || []).filter(
		(request) =>
			request?.request_type === "Job Letter" &&
			JOB_LETTER_READY_STATUSES.includes(request?.status)
	)
)
