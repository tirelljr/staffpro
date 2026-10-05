import { watch } from "vue"
import router from "@/router"
import { createResource } from "frappe-ui"

export const employeeResource = createResource({
	url: "hrms.api.get_current_employee_info",
	cache: "hrms:employee",
	onError(error) {
		if (error && error.exc_type === "AuthenticationError") {
			// Avoid fighting an in-flight kiosk portal login (session cookie not ready yet).
			if (window.location.pathname.includes("/login")) return
			if (window.frappe?.boot?.staff_pro_my_work) return
			router.push({ name: "Login" })
		}
	},
})

export function createEmployeeScopedResource(options, extraParams = {}) {
	const extras = typeof extraParams === "function" ? extraParams : () => extraParams
	const resource = createResource({
		...options,
		auto: false,
		makeParams(params) {
			const employee = employeeResource.data || {}
			return {
				employee: employee.name,
				...extras(employee),
				...(params || {}),
			}
		},
	})

	const load = () => {
		if (!employeeResource.data?.name) return
		resource.reload()
	}

	if (employeeResource.data?.name) {
		load()
	} else {
		const stop = watch(
			() => employeeResource.data?.name,
			(name) => {
				if (!name) return
				load()
				stop()
			}
		)
	}

	return resource
}
