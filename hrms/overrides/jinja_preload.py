# Copyright (c) 2026, Staff Pro BPO and Contributors
# License: GNU General Public License v3. See license.txt

"""Finish Jinja2's import before desk requests run.

Python 3.14 raises `_DeadlockError` when two threads first-import Jinja2 at
the same time. Opening any form does that: ERPNext registers a timeline hook
for every DocType, and loading Call Log pulls in Address, which imports Jinja2.
"""

from __future__ import annotations

import importlib
import threading
import time

_ready = False
_lock = threading.Lock()

_CALL_LOG_MODULE = "erpnext.telephony.doctype.call_log.call_log"


def preload_jinja() -> None:
	"""Import Jinja2, then Call Log, on one thread."""
	global _ready
	if _ready:
		return

	with _lock:
		if _ready:
			return
		_import_module("jinja2")
		_import_module("jinja2.exceptions")
		try:
			_import_module(_CALL_LOG_MODULE)
		except Exception as exc:
			if _is_import_deadlock(exc):
				raise
		_ready = True


def _import_module(name: str) -> None:
	last_error: BaseException | None = None
	for attempt in range(5):
		try:
			importlib.import_module(name)
			return
		except Exception as exc:
			if not _is_import_deadlock(exc):
				raise
			last_error = exc
			time.sleep(0.05 * (attempt + 1))
	if last_error:
		raise last_error


def _is_import_deadlock(exc: BaseException) -> bool:
	return type(exc).__name__ == "_DeadlockError" or "deadlock detected by _ModuleLock" in str(exc)
