"""Record ERPNext's user-email patch before migrate so boot can finish.

Employee.user_id is a username (Data), not a Link to User. ERPNext's
rename_employee_preferred_user_email patch calls get_all with user_id.email,
which Frappe cannot parse, and migrate exits before gunicorn starts.
"""

from __future__ import annotations

import hashlib
import json
import os
import sys
from datetime import datetime
from pathlib import Path

PATCH = "erpnext.patches.v17_0.rename_employee_preferred_user_email"


def _connect(cfg: dict):
	try:
		import pymysql
	except ImportError:  # pragma: no cover
		import MySQLdb as pymysql

	return pymysql.connect(
		host=os.environ.get("DB_HOST") or cfg.get("db_host") or "127.0.0.1",
		port=int(os.environ.get("DB_PORT") or cfg.get("db_port") or 3306),
		user=cfg.get("db_user") or cfg.get("db_name"),
		password=cfg["db_password"],
		database=cfg["db_name"],
		autocommit=True,
	)


def _columns(cur, table: str) -> set[str]:
	cur.execute("SHOW TABLES LIKE %s", (table,))
	if not cur.fetchone():
		return set()
	cur.execute(f"SHOW COLUMNS FROM `{table}`")
	return {row[0] for row in cur.fetchall()}


def _fill_preferred_email(cur) -> None:
	emp_cols = _columns(cur, "tabEmployee")
	needed = {"prefered_contact_email", "prefered_email", "user_id"}
	if not needed <= emp_cols or not _columns(cur, "tabUser"):
		print("Employee contact fields are not ready; skip email backfill", flush=True)
		return

	cur.execute(
		"""
		UPDATE `tabEmployee`
		SET prefered_contact_email = 'User Email'
		WHERE prefered_contact_email = 'User ID'
		"""
	)
	print(f"Renamed User ID contact preference on {cur.rowcount} employees", flush=True)

	cur.execute(
		"""
		UPDATE `tabEmployee` e
		INNER JOIN `tabUser` u ON u.name = e.user_id
		SET e.prefered_email = u.email
		WHERE e.prefered_contact_email = 'User Email'
		  AND IFNULL(u.email, '') != ''
		"""
	)
	print(f"Set preferred email from user id on {cur.rowcount} employees", flush=True)

	cur.execute(
		"""
		UPDATE `tabEmployee` e
		INNER JOIN `tabUser` u ON u.username = e.user_id
		SET e.prefered_email = u.email
		WHERE e.prefered_contact_email = 'User Email'
		  AND IFNULL(e.prefered_email, '') = ''
		  AND IFNULL(u.username, '') != ''
		  AND IFNULL(u.email, '') != ''
		"""
	)
	print(f"Set preferred email from username on {cur.rowcount} employees", flush=True)


def _record_patch(cur) -> None:
	cols = _columns(cur, "tabPatch Log")
	if "patch" not in cols:
		print("Patch Log is not ready; migrate will run the user-email patch itself", flush=True)
		return

	cur.execute("SELECT name FROM `tabPatch Log` WHERE patch = %s LIMIT 1", (PATCH,))
	if cur.fetchone():
		print("User email patch is already recorded", flush=True)
		return

	now = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S.%f")
	values = {
		"name": hashlib.sha1(PATCH.encode()).hexdigest()[:10],
		"creation": now,
		"modified": now,
		"modified_by": "Administrator",
		"owner": "Administrator",
		"docstatus": 0,
		"idx": 0,
		"patch": PATCH,
		"skipped": 0,
	}
	insert_cols = [column for column in values if column in cols]
	placeholders = ", ".join(["%s"] * len(insert_cols))
	column_sql = ", ".join(f"`{column}`" for column in insert_cols)
	cur.execute(
		f"INSERT INTO `tabPatch Log` ({column_sql}) VALUES ({placeholders})",
		[values[column] for column in insert_cols],
	)
	print(f"Recorded {PATCH} so migrate can continue", flush=True)


def skip_user_email_patch(site: str) -> int:
	cfg_path = Path("sites") / site / "site_config.json"
	if not cfg_path.exists():
		print(f"No site config at {cfg_path}; skip user-email patch guard", flush=True)
		return 0

	cfg = json.loads(cfg_path.read_text())
	conn = _connect(cfg)
	try:
		with conn.cursor() as cur:
			_fill_preferred_email(cur)
			_record_patch(cur)
	finally:
		conn.close()
	return 0


if __name__ == "__main__":
	site = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("SITE_NAME")
	if not site:
		print("SITE_NAME is required", file=sys.stderr, flush=True)
		raise SystemExit(1)
	raise SystemExit(skip_user_email_patch(site))
