import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Copy,
  Eraser,
  Github,
  Network,
  Power,
  Radio,
  RefreshCw,
  Send,
} from "lucide-react";
import {
  clearEvents,
  fetchEvents,
  fetchHealth,
  postWebhook,
  setWebhookEnabled,
  webhookPublicUrl,
} from "./lib/api";
import { buildPoCloudEvent } from "./lib/sample";
import type { MeshEvent } from "./lib/types";

type ApiState = "checking" | "up" | "down";

export function App() {
  const [events, setEvents] = useState<MeshEvent[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [apiState, setApiState] = useState<ApiState>("checking");
  const [webhookOn, setWebhookOn] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const webhookUrl = webhookPublicUrl();
  const selected = events.find((e) => e.id === selectedId) ?? events[0] ?? null;

  const refresh = useCallback(async () => {
    try {
      const [health, list] = await Promise.all([fetchHealth(), fetchEvents()]);
      setApiState(health.status === "ok" ? "up" : "down");
      if (typeof health.webhookEnabled === "boolean") {
        setWebhookOn(health.webhookEnabled);
      }
      setEvents(list);
      setError(null);
    } catch (err) {
      setApiState("down");
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => void refresh(), 2500);
    return () => window.clearInterval(id);
  }, [refresh]);

  async function onPostSample() {
    setBusy(true);
    try {
      const body = buildPoCloudEvent();
      await postWebhook(body, {
        "ce-type": String(body.type),
        "ce-id": String(body.id),
        "ce-source": String(body.source),
      });
      await refresh();
      setSelectedId(String(body.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function onClear() {
    setBusy(true);
    try {
      await clearEvents();
      setSelectedId(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function onCopyWebhook() {
    await navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  async function onToggleWebhook() {
    const next = !webhookOn;
    setBusy(true);
    try {
      const result = await setWebhookEnabled(next);
      setWebhookOn(result.enabled);
      setError(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh text-fg">
      <header className="border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-elevated">
              <Network className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                Event Mesh Listener
              </h1>
              <p className="text-sm text-muted">
                Accel4 interim BTP webhook tester · ReadyForNetSuite
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <StatusPill state={apiState} />
            <WebhookPill on={webhookOn} />
            <a
              href="https://github.com/Accel4/event-mesh-listener"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-muted hover:border-border-strong hover:text-fg"
              aria-label="GitHub"
            >
              <Github className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-4 sm:px-6 sm:py-6 lg:grid-cols-12">
        <aside className="space-y-4 lg:col-span-4">
          <section
            className={`rounded-md border p-4 ${
              webhookOn
                ? "border-border bg-surface"
                : "border-danger/50 bg-danger/5"
            }`}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold">
                  <Power
                    className={`h-4 w-4 ${webhookOn ? "text-success" : "text-danger"}`}
                  />
                  Webhook receiving
                </h2>
                <p className="text-xs text-muted">
                  {webhookOn
                    ? "ON — POST returns 200 and messages are stored."
                    : "OFF — POST returns 503 so Event Mesh QoS 1 will retry (Boomi-down simulation)."}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={webhookOn}
                disabled={busy || apiState !== "up"}
                onClick={() => void onToggleWebhook()}
                className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
                  webhookOn ? "bg-success" : "bg-danger"
                }`}
              >
                <span
                  className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white transition-transform ${
                    webhookOn ? "translate-x-6" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
            <p className="text-[11px] text-subtle">
              Handshake (OPTIONS) still succeeds when OFF so the subscription
              stays active; only message delivery fails.
            </p>
          </section>

          <section className="rounded-md border border-border bg-surface p-4">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <Radio className="h-4 w-4 text-primary" />
              Event Mesh webhook
            </h2>
            <p className="mb-3 text-sm text-muted">
              Point SAP BTP Event Mesh at this URL until Boomi is ready.
            </p>
            <div className="flex gap-2">
              <code className="min-w-0 flex-1 truncate rounded border border-border bg-elevated px-2 py-2 font-mono text-xs text-fg">
                {webhookUrl}
              </code>
              <button
                type="button"
                onClick={() => void onCopyWebhook()}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md border border-border bg-elevated px-3 text-xs text-fg hover:border-border-strong"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <ul className="mt-3 space-y-1 text-xs text-subtle">
              <li>
                Health: <code className="text-muted">/api/health</code>
              </li>
              <li>
                List events: <code className="text-muted">/api/events</code>{" "}
                (GET)
              </li>
              <li>
                Webhook POST: <code className="text-muted">/api/webhook</code>
              </li>
              <li>
                Events persist in Azure Table Storage (last 200) when configured
              </li>
            </ul>
          </section>

          <section className="rounded-md border border-border bg-surface p-4">
            <h2 className="mb-3 text-sm font-semibold">Actions</h2>
            <p className="mb-3 text-xs text-muted">
              <strong className="font-medium text-fg">POST sample PO</strong>{" "}
              sends a fake ReadyForNetSuite CloudEvent to this app&apos;s own
              webhook so you can test the UI without waiting on BTP. It is not
              automatic — only runs when you click.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || apiState !== "up" || !webhookOn}
                onClick={() => void onPostSample()}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-fg disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                POST sample PO
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void refresh()}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-elevated px-3 py-2 text-xs text-fg hover:border-border-strong"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </button>
              <button
                type="button"
                disabled={busy || events.length === 0}
                onClick={() => void onClear()}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-elevated px-3 py-2 text-xs text-fg hover:border-border-strong disabled:opacity-50"
              >
                <Eraser className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
            {error ? (
              <p className="mt-3 text-xs text-danger">API error: {error}</p>
            ) : null}
          </section>

          <section className="rounded-md border border-border bg-surface p-4 text-sm text-muted">
            <h2 className="mb-2 text-sm font-semibold text-fg">Setup</h2>
            <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed">
              <li>Deploy this repo to Azure Static Web Apps (Free).</li>
              <li>
                In Event Mesh, create a webhook subscription to{" "}
                <code className="text-fg">/api/webhook</code>.
              </li>
              <li>Publish a ReadyForNetSuite CloudEvent from BTP.</li>
              <li>Confirm the event appears in the stream on the right.</li>
              <li>When Boomi is live, remove this webhook subscription.</li>
            </ol>
          </section>
        </aside>

        <section className="flex min-h-[28rem] flex-col gap-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Activity className="h-4 w-4 text-primary" />
              Event stream
              <span className="rounded border border-border bg-elevated px-1.5 py-0.5 font-mono text-xs text-muted">
                {events.length}
              </span>
            </h2>
          </div>

          <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-5">
            <ul className="max-h-[32rem] space-y-1 overflow-auto rounded-md border border-border bg-surface p-2 lg:col-span-2">
              {events.length === 0 ? (
                <li className="px-2 py-8 text-center text-sm text-subtle">
                  Waiting for Event Mesh deliveries…
                </li>
              ) : (
                events.map((event) => {
                  const active = (selected?.id ?? null) === event.id;
                  return (
                    <li key={`${event.id}-${event.receivedAt}`}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(event.id)}
                        className={`w-full rounded px-2 py-2 text-left transition-colors ${
                          active
                            ? "bg-elevated border border-border-strong"
                            : "hover:bg-elevated/60 border border-transparent"
                        }`}
                      >
                        <div className="truncate text-sm font-medium">
                          {event.subject}
                        </div>
                        <div className="truncate font-mono text-[11px] text-subtle">
                          {event.type}
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted">
                          {new Date(event.receivedAt).toLocaleString()}
                        </div>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>

            <div className="max-h-[32rem] overflow-auto rounded-md border border-border bg-surface p-3 lg:col-span-3">
              {selected ? (
                <>
                  <div className="mb-3 flex flex-wrap gap-2 text-xs">
                    <Meta label="id" value={selected.id} />
                    <Meta label="source" value={selected.source} />
                    <Meta label="status" value={selected.status} />
                    <Meta label="bytes" value={String(selected.sizeBytes)} />
                  </div>
                  <pre className="overflow-x-auto rounded border border-border bg-bg p-3 font-mono text-xs leading-relaxed text-fg">
                    {JSON.stringify(selected.payload, null, 2)}
                  </pre>
                </>
              ) : (
                <p className="py-12 text-center text-sm text-subtle">
                  Select an event to inspect the CloudEvent payload.
                </p>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function StatusPill({ state }: { state: ApiState }) {
  const label =
    state === "up" ? "API up" : state === "down" ? "API down" : "Checking…";
  const color =
    state === "up"
      ? "text-success border-success/40"
      : state === "down"
        ? "text-danger border-danger/40"
        : "text-muted border-border";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border bg-elevated px-2.5 py-1.5 font-medium ${color}`}
    >
      {state === "up" ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : (
        <Activity className="h-3.5 w-3.5" />
      )}
      {label}
    </span>
  );
}

function WebhookPill({ on }: { on: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border bg-elevated px-2.5 py-1.5 font-medium ${
        on
          ? "text-success border-success/40"
          : "text-danger border-danger/40"
      }`}
    >
      <Power className="h-3.5 w-3.5" />
      {on ? "Webhook ON" : "Webhook OFF"}
    </span>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <span className="rounded border border-border bg-elevated px-2 py-1 font-mono text-muted">
      <span className="text-subtle">{label}=</span>
      {value}
    </span>
  );
}
