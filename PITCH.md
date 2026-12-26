# DealDesk

**A restrained sales workspace for managing opportunities and using a guarded assistant to move deals forward while people stay in control.**

DealDesk combines a lightweight CRM directory, an interactive pipeline, deal creation and stage management, an assistant workspace, and a session activity trail. Assistant actions still pass through the repository's existing `assistant.agent.handle()` and guarded tools.

## Two-minute demo

1. Start with `.venv/bin/python app.py` and open `http://127.0.0.1:8000`.
2. Search the account directory and open Nordvik Cold Storage to show a verified account lookup.
3. Open Pipeline and move an opportunity between Discovery, Pilot and Negotiation. Watch the overview metrics update.
4. Create a sample opportunity and show it appear in the pipeline and account directory.
5. Open Assistant, ask about IBM Instana, then request a 15% discount. Explain why the assistant pauses for manager approval.
6. Approve or decline the request and show the audit entry in Activity.

## Interactions

- Search and filter accounts.
- Switch between overview, pipeline, account directory, assistant and activity views.
- Create demo opportunities and update their sales stage.
- Sort pipeline opportunities by value or account name.
- Run verified account and product lookups through the Python agent.
- Review and approve/decline a discount request above the standard limit.
- Inspect or clear the current session's activity log.

## Run locally

No additional packages are required. Use the existing environment:

```bash
.venv/bin/python app.py
```

Then open http://127.0.0.1:8000.

## Scope and limitations

This is a local portfolio prototype using fictional CRM data and a deterministic demo action adapter. It is not IBM software, does not use a live language model, has no user authentication, and does not send real emails or book external meetings. New opportunities, stage changes and activity are held in browser memory for the current session and reset on refresh. The selected account is a local demo workspace context, not proof of a real user's identity. Do not expose this development server to the public internet.

The existing security tests and protected source files remain unchanged. A production version would need authenticated roles, server-side identity, persistent database-backed deals and audit storage, a real model integration with strict tool boundaries, and a production approval workflow.
