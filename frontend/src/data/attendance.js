import { createEmployeeScopedResource } from "./employee"

import dayjs from "@/utils/dayjs"
import { formatClock } from "@/utils/formatters"


export const getDates = (shift) => {
	const fromDate = dayjs(shift.from_date).format("D MMM")
	const toDate = shift.to_date ? dayjs(shift.to_date).format("D MMM") : "Ongoing"
	return fromDate == toDate ? fromDate : `${fromDate} - ${toDate}`
}

export const getTotalDays = (shift) => {
	if (!shift.to_date) return null
	const toDate = dayjs(shift.to_date)
	const fromDate = dayjs(shift.from_date)
	return toDate.diff(fromDate, "d") + 1
}

export const getShiftDates = (shift) => {
	const startDate = dayjs(shift.start_date).format("D MMM")
	const endDate = shift.end_date ? dayjs(shift.end_date).format("D MMM") : "Ongoing"
	return startDate == endDate ? startDate : `${startDate} - ${endDate}`
}

export const getTotalShiftDays = (shift) => {
	if (!shift.end_date) return null
	const end_date = dayjs(shift.end_date)
	const start_date = dayjs(shift.start_date)
	return end_date.diff(start_date, "d") + 1
}

export const getShiftTiming = (shift) => {
	return `${formatClock(shift.start_time)} - ${formatClock(shift.end_time)}`
}

const transformShiftRequests = (data) =>
	data.map((request) => {
		request.doctype = "Shift Request"
		request.shift_dates = getDates(request)
		request.total_shift_days = getTotalDays(request)
		return request
	})

export const myAttendanceRequests = createEmployeeScopedResource(
	{
		url: "hrms.api.get_attendance_requests",
		cache: "hrms:my_attendance_requests",
		transform(data) {
			return transformAttendanceRequests(data)
		},
	},
	{ limit: 10 }
)
const transformAttendanceRequests = (data) => {
		return data.map((request) => {
			request.doctype = "Attendance Request"
			request.attendance_dates = getDates(request)
			request.total_attendance_days = getTotalDays(request)
			return request
		})
}
export const myShiftRequests = createEmployeeScopedResource(
	{
		url: "hrms.api.get_shift_requests",
		cache: "hrms:my_shift_requests",
		transform(data) {
			return transformShiftRequests(data)
		},
	},
	{ limit: 10 }
)

export const teamShiftRequests = createEmployeeScopedResource(
	{
		url: "hrms.api.get_shift_requests",
		cache: "hrms:team_shift_requests",
		transform(data) {
			return transformShiftRequests(data)
		},
	},
	(employee) => ({
		approver_id: employee.user_id,
		for_approval: 1,
		limit: 10,
	})
)
export const teamAttendanceRequests = createEmployeeScopedResource(
	{
		url: "hrms.api.get_attendance_requests",
		cache: "hrms:team_attendance_requests",
		transform: (data) => {
			return transformAttendanceRequests(data)
		},
	},
	{ for_approval: 1, limit: 10 }
)
