import type { MeshEvent } from "./types";

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `${res.status} ${res.statusText}${text ? `: ${text}` : ""}`,
    );
  }
  return (await res.json()) as T;
}

export type Health = {
  status: string;
  storage?: string;
  webhookEnabled?: boolean;
};

export type WebhookStatus = {
  enabled: boolean;
  storage?: string;
  whenOff?: string;
  note?: string;
};

export async function fetchHealth(): Promise<Health> {
  return parseJson(await fetch("/api/health"));
}

export async function fetchWebhookStatus(): Promise<WebhookStatus> {
  return parseJson(
    await fetch("/api/webhook/status", { cache: "no-store" }),
  );
}

export async function setWebhookEnabled(
  enabled: boolean,
): Promise<WebhookStatus> {
  return parseJson(
    await fetch("/api/webhook/status", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ enabled }),
    }),
  );
}

export async function fetchEvents(): Promise<MeshEvent[]> {
  const data = await parseJson<{ events: MeshEvent[] }>(
    await fetch("/api/webhook/events", { cache: "no-store" }),
  );
  return data.events ?? [];
}

export async function postWebhook(
  body: unknown,
  headers?: Record<string, string>,
): Promise<unknown> {
  return parseJson(
    await fetch("/api/webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...headers,
      },
      body: JSON.stringify(body),
    }),
  );
}

export async function clearEvents(): Promise<void> {
  await parseJson(await fetch("/api/webhook/events", { method: "DELETE" }));
}

/** Public webhook URL for Event Mesh (same origin on SWA). */
export function webhookPublicUrl(): string {
  if (typeof window === "undefined") return "/api/webhook";
  return `${window.location.origin}/api/webhook`;
}
