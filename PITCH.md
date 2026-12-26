# DealDesk

**A sales command center where an AI assistant can move deals forward, while people stay in control of sensitive actions.**

DealDesk brings a lightweight account workspace, product assistance, deal lookups, approval checkpoints and an activity trail into one browser dashboard. It is built on the repository's existing Python sales assistant: requests still pass through `assistant.agent.handle()` and the guarded tools in `assistant/tools.py`.

## Two-minute demo

1. Start the app with `python app.py` and open `http://127.0.0.1:8000`.
2. Select an account and choose **View account details** to show a CRM lookup.
3. Ask the assistant about IBM Instana to demonstrate a catalogue lookup.
4. Request a 15% discount. Show that the action pauses for a human approval decision.
5. Approve it and point to the resulting activity entry.

## Run locally

No additional packages are required. Use the Python environment already set up for this repository:

```bash
.venv/bin/python app.py
```

Then open http://127.0.0.1:8000.

## Scope and limitations

This is a local portfolio prototype using the repository's fictional CRM and deterministic demo action adapter. It is not IBM software, does not use a live language model, has no user authentication, and does not send real emails or book external meetings. The selected account is a local demo workspace context, not proof of a real user's identity. Do not expose this development server to the public internet.

The existing security tests and protected source files remain unchanged. A production version would need authenticated roles, server-side identity, persistent audit storage, a real model integration with strict tool boundaries, and real approval workflows.
