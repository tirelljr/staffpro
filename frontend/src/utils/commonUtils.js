import { toast } from "frappe-ui"

export async function downloadApiPdf(method, params, filename) {
	const headers = {
		"X-Frappe-Site-Name": window.location.hostname,
		"Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
	}
	if (window.csrf_token) {
		headers["X-Frappe-CSRF-Token"] = window.csrf_token
	}

	const response = await fetch(`/api/method/${method}`, {
		method: "POST",
		credentials: "same-origin",
		headers,
		body: new URLSearchParams(params),
	})
	const blob = await response.blob()
	const contentType = `${response.headers.get("Content-Type") || ""} ${blob.type}`.toLowerCase()
	if (!response.ok || contentType.includes("text/html") || contentType.includes("application/json")) {
		throw new Error("Could not download the PDF.")
	}

	const disposition = response.headers.get("Content-Disposition") || ""
	const match = disposition.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i)
	const downloadName = match ? decodeURIComponent(match[1] || match[2]) : filename || "document.pdf"
	const url = URL.createObjectURL(blob)
	const link = document.createElement("a")
	link.href = url
	link.download = downloadName
	document.body.appendChild(link)
	link.click()
	link.remove()
	setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export function useDownloadPDF() {
	async function downloadPDF({ doctype, docname, filename = null, print_format = null }) {
		
		const headers = {
			"X-Frappe-Site-Name": window.location.hostname,
		}
		if (window.csrf_token) {
			headers["X-Frappe-CSRF-Token"] = window.csrf_token
		}

		fetch("/api/method/hrms.api._download_pdf", {
			method: "POST",
			headers,
			body: new URLSearchParams({
				doctype,
				docname,
				...(print_format ? { print_format } : {}),
			}),
			responseType: "blob",
		}).then((response) => {
				if (response.ok) {
					return response.blob()
				} else {
					toast({
						title: "Download Failed",
						text: `Error downloading PDF`,
						type: "error",
						icon: "alert-circle",
						position: "bottom-center",
						iconClasses: "text-red-500",
					})
				}
			})
			.then((blob) => {
				if (!blob) return
				const blobUrl = window.URL.createObjectURL(blob)
				const link = document.createElement("a")
				link.href = blobUrl
				link.download = `${filename || docname}.pdf`
				link.click()
				setTimeout(() => {
					window.URL.revokeObjectURL(blobUrl)
				}, 3000)
			})
			.catch((error) => {
				toast({
					title: __("Error"),
					text: __("Error downloading PDF", [__(error)]),
					icon: "alert-circle",
					position: "bottom-center",
					iconClasses: "text-red-500",
				})
			})
	}

	return {
		downloadPDF,
	}
}
