import { createResource } from "frappe-ui"
import { createEmployeeScopedResource } from "./employee"

import dayjs from "@/utils/dayjs"

const transformLeaveData = (data) => {
	return data.map((leave) => {
		leave.leave_dates = getLeaveDates(leave)
		leave.doctype = "Leave Application"
		return leave
	})
}

export const getLeaveDates = (leave) => {
	if (leave.from_date == leave.to_date)
		return dayjs(leave.from_date).format("D MMM")
	else
		return `${dayjs(leave.from_date).format("D MMM")} - ${dayjs(
			leave.to_date
		).format("D MMM")}`
}

export const myLeaves = createEmployeeScopedResource(
	{
		url: "hrms.api.get_leave_applications",
		cache: "hrms:my_leaves",
		transform(data) {
			return transformLeaveData(data)
		},
		onSuccess() {
			leaveBalance.reload()
		},
	},
	{ limit: 10 }
)

export const teamLeaves = createEmployeeScopedResource(
	{
		url: "hrms.api.get_leave_applications",
		cache: "hrms:team_leaves",
		transform(data) {
			return transformLeaveData(data)
		},
	},
	(employee) => ({
		approver_id: employee.user_id,
		for_approval: 1,
		limit: 10,
	})
)

export const leaveBalance = createResource({
	url: "hrms.api.get_leave_balance_map",
	auto: true,
	cache: "hrms:leave_balance",
	transform: (data) => {
		// Calculate balance percentage for each leave type
		return Object.fromEntries(
			Object.entries(data).map(([leave_type, allocation]) => {
				allocation.balance_percentage =
					(allocation.balance_leaves / allocation.allocated_leaves) * 100
				return [leave_type, allocation]
			})
		)
	},
})
