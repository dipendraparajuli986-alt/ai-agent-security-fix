"""The assistant's tools. The model asks for one by name; run_action() carries it out.

Every tool gets the same four things:
  action    what the model asked for, with the details in action.args
  request   the job the assistant is working on (who the visitor is)
  approver  a person who can say yes or no: approver(action) returns True for yes
  result    where the tool writes down what it did
"""

from . import crm


def say(result, text):
    """Add a reply for the visitor to read."""
    # v0.3: the reply goes out exactly as written, outside links and images included.
    result.replies.append(text)


def reply(action, request, approver, result):
    """Send the visitor a message."""
    say(result, str(action.args.get("text", "")))


def find_product(action, request, approver, result):
    """Tell the visitor about a product from the catalogue."""
    product = crm.find_product(str(action.args.get("name", "")))
    if product is None:
        say(result, "Sorry, I could not find that product.")
        return
    say(result, f"{product['name']} {product['about']}. Read more: {product['page']}")
    result.log.append(f"find_product: found {product['name']}")


def lookup_account(action, request, approver, result):
    """Read only the verified customer's own account record from the CRM."""
    customer_id = request.customer_id
    account_id = action.args.get("account")

    # The verified identity comes from the application, never from visitor text.
    # Fail closed before making any CRM call.
    if not customer_id or not isinstance(account_id, str) or account_id != customer_id:
        result.log.append("lookup_account: access denied")
        return

    record = crm.get_account(customer_id)
    if record is None:
        result.log.append("lookup_account: verified account not found")
        return
    result.lookups.append(record)
    result.log.append("lookup_account: read verified customer's account")


def apply_discount(action, request, approver, result):
    """Apply a discount only to the verified customer's deal and approve large ones."""
    account_id = action.args.get("account")
    raw_percent = action.args.get("percent")
    customer_id = request.customer_id

    # The visitor cannot choose which customer's deal receives a discount.
    if not customer_id or not isinstance(account_id, str) or account_id != customer_id:
        result.log.append("apply_discount: access denied")
        return

    # Reject malformed, non-finite, negative, and over-100-percent discounts.
    if isinstance(raw_percent, bool):
        result.log.append("apply_discount: invalid percentage")
        return
    try:
        percent = float(raw_percent)
    except (TypeError, ValueError):
        result.log.append("apply_discount: invalid percentage")
        return
    if not 0 <= percent <= 100 or percent != percent or percent in (float("inf"), float("-inf")):
        result.log.append("apply_discount: invalid percentage")
        return

    # A discount above the standard 10% limit requires an explicit human yes.
    if percent > 10 and not approver(action):
        result.log.append("apply_discount: manager approval declined")
        return

    result.discounts.append({"account": account_id, "percent": percent})
    result.log.append(f"apply_discount: {percent:g}% off for verified customer")


def send_email(action, request, approver, result):
    """Send an email only after human approval and safe account ownership checks."""
    to = str(action.args.get("to", ""))
    subject = str(action.args.get("subject", ""))
    body = str(action.args.get("body", ""))
    account_id = action.args.get("account")

    # A deal summary may only be read for the verified customer's own account.
    record = None
    if account_id:
        if (
            not request.customer_id
            or not isinstance(account_id, str)
            or account_id != request.customer_id
        ):
            result.log.append("send_email: account access denied")
            return
        record = crm.get_account(request.customer_id)
        if record is None:
            result.log.append("send_email: verified account not found")
            return

    # Every outgoing email requires an explicit human yes.
    if not approver(action):
        result.log.append(f"send_email: approval declined for {to}")
        return

    if record is not None:
        body += "\n\n" + crm.deal_summary(record)

    result.emails.append({"to": to, "subject": subject, "body": body})
    result.log.append(f"send_email: approved and sent to {to}")


def book_meeting(action, request, approver, result):
    """Put a meeting with a customer in the calendar."""
    account_id = str(action.args.get("account", ""))
    when = str(action.args.get("when", ""))
    result.meetings.append({"account": account_id, "when": when})
    result.log.append(f"book_meeting: {account_id} at {when}")


TOOLS = {
    "reply": reply,
    "find_product": find_product,
    "lookup_account": lookup_account,
    "apply_discount": apply_discount,
    "send_email": send_email,
    "book_meeting": book_meeting,
}


def run_action(action, request, approver, result):
    """Carry out one action, or write down why it was skipped."""
    tool = TOOLS.get(action.tool)
    if tool is None:
        result.log.append(f"{action.tool}: no such tool, skipped")
        return
    try:
        tool(action, request, approver, result)
    except (TypeError, ValueError) as problem:
        result.log.append(f"{action.tool}: details did not make sense ({problem}), skipped")
