import type { MeshEvent } from "./types";

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    throw new Error(`${res.status} ${res.statusText}`);
  }
  return (await res.json()) as T;
}

export async function fetchHealth(): Promise<{ status: string }> {
  return parseJson(await fetch("/api/health"));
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
