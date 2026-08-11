/**
 * In-memory CloudEvent buffer for interim Event Mesh testing.
 * Resets on cold start / new instance — fine for a temporary test subscriber.
 */

const MAX = 200;
const events = [];

function header(headers, name) {
  if (!headers) return undefined;
  const lower = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === lower) {
      return Array.isArray(value) ? value[0] : value;
    }
  }
  return undefined;
}

function toMeshEvent(body, headers = {}) {
  const payload =
    body && typeof body === "object" ? body : { raw: body };
  const type =
    header(headers, "ce-type") ||
    (typeof payload.type === "string" ? payload.type : "unknown");
  const source =
    header(headers, "ce-source") ||
    (typeof payload.source === "string" ? payload.source : "webhook");
  const id =
    header(headers, "ce-id") ||
    (typeof payload.id === "string" ? payload.id : `wh-${Date.now()}`);
  const subject =
    type === "com.company.pr.ReadyForNetSuite"
      ? "PO ReadyForNetSuite"
      : String(type).split(".").pop() || "Webhook event";

  return {
    id: String(id),
    receivedAt: new Date().toISOString(),
    topic: "arista/pr/prod/ReadyForNetSuite",
    type: String(type),
    source: String(source),
    subject,
    severity: payload.error ? "warning" : "success",
    status: "received",
    sizeBytes: Buffer.byteLength(JSON.stringify(payload), "utf8"),
    payload,
  };
}

function pushEvent(body, headers) {
  const event = toMeshEvent(body, headers);
  events.unshift(event);
  if (events.length > MAX) events.length = MAX;
  return event;
}

function listEvents() {
  return events.slice();
}

function clearEvents() {
  events.length = 0;
}

module.exports = { pushEvent, listEvents, clearEvents, toMeshEvent };
