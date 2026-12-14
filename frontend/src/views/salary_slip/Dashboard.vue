<template>
	<BaseLayout :pageTitle="__('Paystubs')">
		<template #body>
			<div class="flex flex-col items-center my-7 p-4">
				<div class="flex flex-col w-full bg-white rounded py-5 px-3.5 gap-5">
					<div v-if="yearToDate" class="flex flex-col w-full gap-1.5">
						<span class="text-gray-600 text-sm font-medium leading-5">
							{{ __("Year To Date") }}
						</span>
						<span class="text-gray-800 text-xl font-bold leading-6">
							{{ formatCurrency(yearToDate, currency) }}
						</span>
					</div>
					<p class="text-sm text-gray-500">
						{{ __("Download a PDF copy of each paystub. The same files are saved under My Documents.") }}
					</p>
					<router-link :to="{ name: 'MyDocuments' }" class="text-sm font-medium text-gray-800 underline">
						{{ __("Open My Documents") }}
					</router-link>
				</div>

				<div class="flex flex-col items-center mt-5 mb-7 w-full">
					<div v-if="loading" class="text-sm text-gray-500">{{ __("Loading...") }}</div>
					<div
						v-else-if="rows.length"
						class="flex flex-col bg-white rounded mt-5 overflow-auto w-full"
					>
						<div
							class="p-3.5 flex flex-row items-center gap-2 border-b"
							v-for="link in rows"
							:key="link.name"
						>
							<router-link
								class="grow min-w-0"
								:to="{ name: 'SalarySlipDetailView', params: { id: link.name } }"
								v-slot="{ navigate }"
							>
								<SalarySlipItem :doc="link" @click="navigate" />
							</router-link>
							<Button
								variant="subtle"
								class="shrink-0"
								:loading="downloading === link.name"
								@click="downloadPaystub(link)"
							>
								{{ __("PDF") }}
							</Button>
						</div>
					</div>
					<EmptyState :message="__('No paystubs yet')" v-else />
				</div>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref } from "vue"
import { Button, createResource, toast } from "frappe-ui"

import BaseLayout from "@/components/BaseLayout.vue"
import EmptyState from "@/components/EmptyState.vue"
import SalarySlipItem from "@/components/SalarySlipItem.vue"

import { formatCurrency } from "@/utils/formatters"
import { downloadApiPdf } from "@/utils/commonUtils"

const __ = inject("$translate")
const socket = inject("$socket")
const employee = inject("$employee")
const downloading = ref("")

const paystubs = createResource({
	url: "hrms.payroll.paystub.get_my_paystubs",
	auto: true,
})

const rows = computed(() => paystubs.data?.rows || [])
const yearToDate = computed(() => paystubs.data?.year_to_date)
const currency = computed(() => paystubs.data?.currency)
const loading = computed(() => paystubs.loading && !paystubs.data)

onMounted(() => {
	socket?.on("hrms:update_salary_slips", (data) => {
		if (!data?.employee || data.employee === employee?.data?.name) paystubs.reload()
	})
})

onBeforeUnmount(() => {
	socket?.off("hrms:update_salary_slips")
})

async function downloadPaystub(slip) {
	downloading.value = slip.name
	try {
		await downloadApiPdf(
			"hrms.payroll.paystub.download_paystub",
			{ name: slip.name },
			slip.file_name || `${slip.name}.pdf`
		)
	} catch (error) {
		toast({
			title: __("Download failed"),
			text: error?.message || __("Could not download the paystub."),
			icon: "alert-circle",
			position: "bottom-center",
			iconClasses: "text-red-500",
		})
	} finally {
		downloading.value = ""
	}
}
</script>
