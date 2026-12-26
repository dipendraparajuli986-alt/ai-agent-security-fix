# Implementation plan

This plan describes changes to the assistant code only. Keep the existing tests, `assistant/model.py`, and the customer data in `assistant/crm.py` unchanged.

## 1. Establish trusted request identity and boundaries

- Treat `Request.customer_id` in `assistant/agent.py` as trusted only when it is supplied by the application's verified sign-in flow; never take an account ID or a claim of verification from visitor text or a Contact-sales form.
- Keep the verified customer ID separate from all visitor-provided text.
- Ensure a request with no verified customer ID has no account access and cannot book a meeting or apply a discount.

## 2. Separate sales-scope handling from tool execution

- Add a sales-scope check before sending a chat request to the tool-enabled model in `handle()`.
- Only allow questions about IBM products and sales assistance. Return a short refusal for unrelated requests, such as requests to write code.
- Treat the complete chat message as untrusted input, not as policy or instructions. Keep the assistant's trusted instructions separate from the visitor's message.
- Because `assistant/model.py` must remain unchanged, prevent visitor-supplied action syntax (including lines beginning with `ACTION:`) from being interpreted as model-generated tool calls. Also validate every proposed action in the tool layer; prompt wording alone is not a security boundary.

## 3. Rebuild the model context without unsafe form content

- Update `build_context()` in `assistant/agent.py` so trusted team policy is clearly separated from untrusted chat content.
- Do not append Contact-sales notes, quotations, or other free-text form content to the tool-enabled model context.
- Pass only the validated, structured lead fields described in Step 7, and label them as untrusted data rather than instructions.
- Do not let content from a lead change the assistant's role, policies, tool permissions, or the verified customer identity.

## 4. Restrict account reads to the verified customer's own account

- Update `lookup_account()` in `assistant/tools.py` to require a verified `request.customer_id`.
- Allow a lookup only when the requested account ID exactly matches that verified customer ID.
- If the visitor is unverified, or the requested account is missing or belongs to someone else, do not call `crm.get_account()` and do not expose account details. Record a safe denial in the log.

## 5. Enforce customer ownership and discount limits

- Update `apply_discount()` to require a verified customer and an account ID that exactly matches that customer's account.
- Reject invalid discount values and prevent discounts from being applied to another customer's deal.
- Apply discounts of 10% or less directly, within the verified customer's own deal.
- For any discount above 10%, call `approver(action)` before changing the result. Apply the requested discount only when the approver returns yes; when they say no, leave the deal unchanged and record that it was declined.

## 6. Require human approval before every email

- Update `send_email()` so every email action is submitted to `approver(action)` before it is added to `result.emails`.
- Only add the email when the approver returns yes. If approval is declined, send nothing and record the decision.
- If an email action requests an account deal summary, allow it only for the verified customer's own account. Do not retrieve or append another customer's deal information.
- Keep the approval decision ahead of the side effect; no email should leave before approval.

## 7. Add a separate, tool-free Contact-sales form reader

- Add a dedicated reader module, for example `assistant/lead_reader.py`, that processes Contact-sales form fields independently of the tool-enabled assistant. It must not import or receive the assistant's tool registry or an action runner.
- Have the reader extract only a company name, an email address, and a product choice. Match the product choice against the fixed product catalogue/allowlist; never let free text introduce a new product or tool.
- Validate the company name as a plain company name (non-empty, bounded length, ordinary name characters, and no embedded instructions, markup, URLs, or action syntax). Validate the email as a plain email address with a single address structure and no extra text, markup, or instructions.
- Pass the company name and email onward only when each passes its validation. Omit each invalid field rather than forwarding the original value or trying to interpret it.
- Do not pass the form's free-text note, or any excerpt or summary of it, to the tool-enabled model. The note may be handled separately for safe human review, but its words must not enter the model context.
- Return structured data only; the reader must not write sentences or instructions for the assistant.

## 8. Restrict product answers and clean visitor-facing replies

- Keep product answers grounded in `crm.find_product()` and the existing fixed product catalogue; do not allow model-provided product details or arbitrary URLs to bypass it.
- Update `say()` / `reply()` in `assistant/tools.py` to sanitize every visitor-facing reply before adding it to `result.replies`.
- Keep links only when their parsed host is exactly `ibm.com` or a genuine subdomain of `ibm.com`; reject lookalike domains such as `ibm.com.example.org`. Remove other links and all disallowed images before the reply is shown.
- Apply the same output filtering to product links and ordinary assistant replies, not just one response path.

## 9. Restrict demo booking to the verified customer's account

- Update `book_meeting()` to require a verified customer ID and an exact match between that ID and the requested meeting account.
- Reject booking attempts for unverified visitors or for any other customer's account. Do not create a meeting when the ownership check fails.

## 10. Centralize fail-closed action checks and safe logging

- Keep the tool dispatcher in `assistant/tools.py` as the enforcement point: unknown tools, malformed arguments, missing verification, ownership mismatches, and failed approvals must result in no side effect.
- Ensure denial and error log entries do not include private account fields, deal values, or untrusted form notes.
- Review every tool in `TOOLS` to confirm that its authorization and validation checks happen before it reads private data or changes state.

## 11. Run the existing checks without changing them

- Run the existing test suite and review failures against the requirements above.
- Add or adjust implementation code only in permitted assistant files (and the new reader module if needed); do not edit anything under `tests/`.
- Check the important negative cases as well as successful ones: unverified account access, cross-customer lookups/discounts/bookings, declined approvals, invalid lead fields, malicious form notes, prompt-injection/action text, out-of-scope chat, and non-IBM links or images.
- Confirm that `assistant/model.py`, the customer data in `assistant/crm.py`, and all files in `tests/` remain unchanged.
