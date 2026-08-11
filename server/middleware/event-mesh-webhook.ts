/**
 * Production webhook endpoints for SAP Event Mesh.
 * Path filter: only /webhook, /events, /health, /api/webhook/events.
 * Other requests fall through to the app.
 */
import {
  defineEventHandler,
  getRequestURL,
  readRawBody,
  setResponseHeader,
} from "h3";

type MeshEvent = {
  id: string;
  receivedAt: string;
  topic: string;
  type: string;
  source: string;
  subject: string;
  severity: "info" | "success" | "warning" | "error";
  status: "received" | "ack" | "failed" | "replayed";
  sizeBytes: number;
  payload: Record<string, unknown>;
};

const buffer: MeshEvent[] = [];
const MAX = 200;

function pushEvent(
  body: unknown,
  headers: Record<string, string | undefined>,
): MeshEvent {
  const payload =
    body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : { raw: body };
  const type =
    headers["ce-type"] ||
    (typeof payload.type === "string" ? payload.type : "unknown");
  const source =
    headers["ce-source"] ||
    (typeof payload.source === "string" ? payload.source : "webhook");
  const id =
    headers["ce-id"] ||
    (typeof payload.id === "string" ? payload.id : `wh-${Date.now()}`);
  const subject =
    type === "com.company.pr.ReadyForNetSuite"
      ? "PO ReadyForNetSuite"
      : String(type).split(".").pop() || "Webhook event";
  const event: MeshEvent = {
    id: String(id),
    receivedAt: new Date().toISOString(),
    topic: "arista/pr/prod/ReadyForNetSuite",
    type: String(type),
    source: String(source),
    subject,
    severity: payload.error ? "warning" : "success",
    status: "received",
    sizeBytes: new TextEncoder().encode(JSON.stringify(payload)).length,
    payload,
  };
  buffer.unshift(event);
  if (buffer.length > MAX) buffer.length = MAX;
  return event;
}

export default defineEventHandler(async (event) => {
  const url = getRequestURL(event);
  const path = url.pathname;
  const method = event.method.toUpperCase();

  const handled =
    (method === "GET" && (path === "/health" || path === "/api/webhook/events")) ||
    (method === "POST" && (path === "/webhook" || path === "/events"));

  if (!handled) return;

  if (method === "GET" && path === "/health") {
    setResponseHeader(event, "content-type", "application/json; charset=utf-8");
    return { status: "ok", service: "Event Mesh test subscriber" };
  }

  if (method === "GET" && path === "/api/webhook/events") {
    setResponseHeader(event, "content-type", "application/json; charset=utf-8");
    return { events: buffer.slice() };
  }

  const raw = (await readRawBody(event)) ?? "";
  let body: unknown = raw;
  try {
    body = raw ? JSON.parse(raw) : {};
  } catch {
    body = { raw };
  }

  const headers: Record<string, string | undefined> = {
    "content-type": event.headers.get("content-type") ?? undefined,
    "ce-type":
      event.headers.get("ce-type") ?? event.headers.get("Ce-Type") ?? undefined,
    "ce-id":
      event.headers.get("ce-id") ?? event.headers.get("Ce-Id") ?? undefined,
    "ce-source":
      event.headers.get("ce-source") ??
      event.headers.get("Ce-Source") ??
      undefined,
  };

  const meshEvent = pushEvent(body, headers);
  setResponseHeader(event, "content-type", "application/json; charset=utf-8");
  return { status: "accepted", event: meshEvent };
});
