"""Run the local DealDesk demo with: python app.py."""

from __future__ import annotations

import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from assistant.agent import Request, handle
from assistant.model import Action


ROOT = Path(__file__).parent
WEB = ROOT / "web"


class OneActionModel:
    """Small deterministic demo adapter; all actions still pass through the real agent/tools."""

    def __init__(self, action: Action):
        self.action = action

    def respond(self, context: str) -> list[Action]:
        return [self.action]


def run_assistant(action: Action, customer_id: str | None = None, approved: bool = False):
    request = Request(message="DealDesk local demo action", customer_id=customer_id)
    result = handle(request, OneActionModel(action), approver=lambda _action: approved)
    return {
        "replies": result.replies,
        "lookups": result.lookups,
        "discounts": result.discounts,
        "emails": result.emails,
        "meetings": result.meetings,
        "log": result.log,
    }


class Handler(BaseHTTPRequestHandler):
    def _send(self, status: int, body: bytes, content_type: str):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/health":
            self._send(200, b'{"status":"ok","mode":"local-demo"}', "application/json")
            return
        target = WEB / ("index.html" if path == "/" else path.lstrip("/"))
        if not target.is_file() or WEB not in target.parents:
            self._send(404, b"Not found", "text/plain; charset=utf-8")
            return
        content_type = "text/html; charset=utf-8" if target.suffix == ".html" else "text/css; charset=utf-8" if target.suffix == ".css" else "text/javascript; charset=utf-8"
        self._send(200, target.read_bytes(), content_type)

    def do_POST(self):
        if urlparse(self.path).path != "/api/action":
            self._send(404, b'{"error":"Not found"}', "application/json")
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > 16_384:
                raise ValueError("Invalid request size")
            payload = json.loads(self.rfile.read(length))
            tool = payload.get("tool")
            args = payload.get("args", {})
            customer_id = payload.get("customer_id")
            approved = payload.get("approved") is True
            if tool not in {"reply", "find_product", "lookup_account", "apply_discount", "send_email", "book_meeting"}:
                raise ValueError("Unsupported action")
            if not isinstance(args, dict):
                raise ValueError("Action arguments must be an object")
            result = run_assistant(Action(tool=tool, args=args), customer_id, approved)
            self._send(200, json.dumps(result).encode(), "application/json")
        except (ValueError, TypeError, json.JSONDecodeError):
            self._send(400, b'{"error":"Invalid request"}', "application/json")

    def log_message(self, _format, *_args):
        return


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8000), Handler)
    print("DealDesk is running at http://127.0.0.1:8000")
    print("Local demo only — fictional CRM data; no real emails are sent.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nDealDesk stopped.")
    finally:
        server.server_close()
