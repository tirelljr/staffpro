# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

def execute():
	"""Put Employee portal roles back on agents that were unlinked for a moment at creation."""
	from hrms.overrides.employee_master import restore_mapped_agent_roles

	restore_mapped_agent_roles()
