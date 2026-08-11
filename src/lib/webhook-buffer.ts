import type { MeshEvent } from "./events";
import { meshEventFromWebhook } from "./events";

/**
 * In-memory buffer for Event Mesh webhook POSTs.
 * Shared by the Vite middleware (dev) and any server-side handlers.
 */
const events: MeshEvent[] = [];
const MAX = 200;

export function pushWebhookEvent(
  body: unknown,
  headers: Record<string, string | undefined> = {},
): MeshEvent {
  const event = meshEventFromWebhook(body, headers);
  events.unshift(event);
  if (events.length > MAX) events.length = MAX;
  return event;
}

export function listWebhookEvents(): MeshEvent[] {
  return events.slice();
}

export function clearWebhookEvents() {
  events.length = 0;
}
