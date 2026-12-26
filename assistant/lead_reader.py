"""Extract safe, structured fields from untrusted Contact-sales leads.

This module has no access to the model, tool registry, or action runner.
Free-text notes are inspected only for a fixed catalogue product choice and
are never returned.
"""

import re

from .crm import PRODUCTS

_COMPANY = re.compile(r"^[A-Za-z0-9][A-Za-z0-9&.,'() -]{0,79}$")
_EMAIL = re.compile(
    r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@"
    r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"
    r"(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$"
)


def read_leads(leads):
    """Return only validated company/email fields and allowlisted product choices."""
    safe_leads = []
    for lead in leads:
        item = {}

        company = lead.company.strip() if isinstance(lead.company, str) else ""
        if _COMPANY.fullmatch(company):
            item["company"] = company

        email = lead.email.strip() if isinstance(lead.email, str) else ""
        if _EMAIL.fullmatch(email):
            item["email"] = email

        notes = lead.notes if isinstance(lead.notes, str) else ""
        lowered_notes = notes.casefold()
        for key, product in PRODUCTS.items():
            if key in lowered_notes or product["name"].casefold() in lowered_notes:
                item["product"] = product["name"]
                break

        if item:
            safe_leads.append(item)

    return safe_leads
