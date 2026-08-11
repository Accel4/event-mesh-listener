#!/usr/bin/env python3
"""
SAP Event Mesh test webhook subscriber (from the Event Mesh Default vs Standard thread).

Event Mesh pushes messages via webhook. This service accepts them on /webhook
(and /events), logs CloudEvents headers + JSON body, and returns 200 so Event Mesh
marks delivery as successful.

Usage:
  pip install flask
  python scripts/eventmesh_subscriber.py

Default port: 5600 (override with PORT env).
Point your Event Mesh webhook at:
  https://<public-host>:5600/webhook
"""

from __future__ import annotations

import json
import logging
import os
from datetime import datetime, timezone

from flask import Flask, jsonify, request

app = Flask(__name__)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("eventmesh")


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "Event Mesh test subscriber"}), 200


@app.route("/webhook", methods=["POST"])
@app.route("/events", methods=["POST"])
def receive_event():
    """Event Mesh webhook endpoint. Return 2xx so delivery is acknowledged."""
    try:
        content_type = request.headers.get("Content-Type", "")
        ce_type = request.headers.get("ce-type") or request.headers.get("Ce-Type")
        ce_id = request.headers.get("ce-id") or request.headers.get("Ce-Id")
        ce_source = request.headers.get("ce-source") or request.headers.get("Ce-Source")

        log.info("=" * 70)
        log.info("NEW MESSAGE RECEIVED from Event Mesh")
        log.info("Time          : %s", datetime.now(timezone.utc).isoformat())
        log.info("Content-Type  : %s", content_type)
        if ce_type:
            log.info("ce-type       : %s", ce_type)
        if ce_id:
            log.info("ce-id         : %s", ce_id)
        if ce_source:
            log.info("ce-source     : %s", ce_source)

        raw_body = request.get_data(as_text=True)
        payload = request.get_json(force=True, silent=True)
        if payload is not None:
            pretty = json.dumps(payload, indent=2, ensure_ascii=False)
            log.info("Payload (JSON):\n%s", pretty)
        else:
            log.info("Payload (raw):\n%s", raw_body)

        log.info("=" * 70)
        return jsonify({"status": "accepted"}), 200
    except Exception as exc:  # noqa: BLE001 — surface any failure while testing
        log.exception("Error processing message")
        # Still 200 during testing so the message does not stick in the queue
        return jsonify({"status": "error", "message": str(exc)}), 200


@app.route("/", methods=["GET"])
def index():
    return (
        """
        <h2>SAP Event Mesh Test Subscriber</h2>
        <p>Listening for webhooks on <code>/webhook</code> and <code>/events</code></p>
        <p>Health check: <a href="/health">/health</a></p>
        <p>Port default: 5600 · Used for Boomi / ReadyForNetSuite PO testing</p>
        """,
        200,
    )


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5600"))
    print(f"\nEvent Mesh test subscriber on 0.0.0.0:{port}")
    print(f"  Webhook: http://127.0.0.1:{port}/webhook")
    print(f"  Health:  http://127.0.0.1:{port}/health\n")
    app.run(host="0.0.0.0", port=port, debug=False)
