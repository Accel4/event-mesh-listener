import {
  Cable,
  CircleStop,
  Loader2,
  PlugZap,
  Radio,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { buildPoCloudEvent } from "@/lib/events";
import { useListenerStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function ConnectionPanel() {
  const config = useListenerStore((s) => s.config);
  const connection = useListenerStore((s) => s.connection);
  const errorMessage = useListenerStore((s) => s.errorMessage);
  const demoMode = useListenerStore((s) => s.demoMode);
  const webhookHits = useListenerStore((s) => s.webhookHits);
  const setConfig = useListenerStore((s) => s.setConfig);
  const setDemoMode = useListenerStore((s) => s.setDemoMode);
  const connect = useListenerStore((s) => s.connect);
  const disconnect = useListenerStore((s) => s.disconnect);
  const ingestWebhook = useListenerStore((s) => s.ingestWebhook);

  const isLive = connection === "connected";
  const isBusy = connection === "connecting";

  async function postSampleWebhook() {
    const payload = buildPoCloudEvent({
      id: `test-${Date.now()}`,
      lineCount: 2,
      time: new Date().toISOString(),
    });
    try {
      const res = await fetch(config.webhookPath || "/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ce-type": "com.company.pr.ReadyForNetSuite",
          "ce-source": "SAP",
          "ce-id": String(payload.id),
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { event?: unknown; status?: string };
      if (data.event && typeof data.event === "object") {
        // UI will also pick it up via poll; ingest immediately for snappy UX
        ingestWebhook(payload, {
          "ce-type": "com.company.pr.ReadyForNetSuite",
          "ce-source": "SAP",
        });
      }
      toast.success("Webhook accepted (200)");
    } catch {
      // Fallback: client-only ingest if middleware not available
      ingestWebhook(payload, {
        "ce-type": "com.company.pr.ReadyForNetSuite",
        "ce-source": "SAP",
      });
      toast.message("Ingested locally (webhook server unreachable)");
    }
  }

  return (
    <section className="w-full min-w-0 rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 shrink-0 text-primary" />
            <h2 className="text-sm font-semibold tracking-tight text-fg">
              Connection
            </h2>
          </div>
          <p className="mt-1 text-xs text-muted">
            BTP Event Mesh · webhook test subscriber for Boomi / NetSuite
          </p>
        </div>
        <StatusBadge state={connection} />
      </div>

      <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-border bg-elevated/60 px-3 py-2.5">
        <div className="min-w-0">
          <p className="text-sm font-medium text-fg">Demo mode</p>
          <p className="text-xs text-muted">
            Stream sample ReadyForNetSuite PO CloudEvents
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={demoMode}
          onClick={() => setDemoMode(!demoMode)}
          className={cn(
            "relative h-7 w-12 shrink-0 rounded-full transition-colors duration-150",
            demoMode ? "bg-primary" : "bg-border-strong",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-fg transition-transform duration-150",
              demoMode ? "translate-x-5 bg-primary-fg" : "translate-x-0",
            )}
          />
        </button>
      </div>

      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <Field label="Instance (emname)">
          <Input
            value={config.emname}
            onChange={(e) => setConfig({ emname: e.target.value })}
            disabled={isLive || isBusy}
            spellCheck={false}
          />
        </Field>
        <Field label="Namespace">
          <Input
            value={config.namespace}
            onChange={(e) => setConfig({ namespace: e.target.value })}
            disabled={isLive || isBusy}
            spellCheck={false}
          />
        </Field>
        <Field label="Protocol">
          <select
            value={config.protocol}
            onChange={(e) =>
              setConfig({
                protocol: e.target.value as ConnectionConfigProtocol,
              })
            }
            disabled={isLive || isBusy}
            className="flex h-10 w-full min-w-0 rounded-sm border border-border bg-surface px-3 text-sm text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <option value="webhook">Webhook (HTTP POST)</option>
            <option value="rest">REST</option>
            <option value="amqp">AMQP 1.0</option>
            <option value="mqtt">MQTT</option>
          </select>
        </Field>
        <Field label="Webhook path">
          <Input
            value={config.webhookPath}
            onChange={(e) => setConfig({ webhookPath: e.target.value })}
            disabled={isLive || isBusy}
            spellCheck={false}
          />
        </Field>
        <Field label="Queue">
          <Input
            value={config.queue}
            onChange={(e) => setConfig({ queue: e.target.value })}
            disabled={isLive || isBusy}
            spellCheck={false}
          />
        </Field>
        <Field label="Messaging host">
          <Input
            value={config.host}
            onChange={(e) => setConfig({ host: e.target.value })}
            disabled={isLive || isBusy}
            spellCheck={false}
          />
        </Field>
        <Field label="Username">
          <Input
            value={config.username}
            onChange={(e) => setConfig({ username: e.target.value })}
            disabled={isLive || isBusy}
            spellCheck={false}
          />
        </Field>
        <Field label="Password">
          <Input
            type="password"
            value={config.password}
            onChange={(e) => setConfig({ password: e.target.value })}
            disabled={isLive || isBusy || demoMode}
            placeholder={demoMode ? "Not required in demo mode" : "••••••••"}
            autoComplete="off"
          />
        </Field>
      </div>

      <div className="mt-4 min-w-0">
        <Label>Topic filters</Label>
        <ul className="mt-2 space-y-1.5">
          {config.topics.map((topic) => (
            <li
              key={topic}
              className="truncate rounded-sm border border-border bg-elevated/40 px-2.5 py-1.5 font-mono text-[11px] text-muted"
              title={topic}
            >
              {topic}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-subtle">
          Webhook hits buffered:{" "}
          <span className="font-mono text-muted tabular-nums">{webhookHits}</span>
          {" · "}
          Point Event Mesh webhook at{" "}
          <code className="font-mono text-primary">/webhook</code> (or run{" "}
          <code className="font-mono">scripts/eventmesh_subscriber.py</code> on
          port 5600).
        </p>
      </div>

      {errorMessage ? (
        <p className="mt-3 rounded-sm border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
          {errorMessage}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {isLive ? (
          <Button variant="danger" onClick={disconnect} className="min-w-28">
            <CircleStop className="h-4 w-4" />
            Disconnect
          </Button>
        ) : (
          <Button onClick={connect} disabled={isBusy} className="min-w-28">
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PlugZap className="h-4 w-4" />
            )}
            {isBusy ? "Connecting…" : "Connect"}
          </Button>
        )}
        <Button variant="secondary" onClick={postSampleWebhook}>
          <Send className="h-4 w-4" />
          POST sample PO
        </Button>
        <Button
          variant="ghost"
          disabled={!isLive}
          onClick={() => useListenerStore.getState().pushEvent()}
        >
          <Cable className="h-4 w-4" />
          Inject
        </Button>
      </div>
    </section>
  );
}

type ConnectionConfigProtocol = "webhook" | "amqp" | "mqtt" | "rest";

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function StatusBadge({
  state,
}: {
  state: "disconnected" | "connecting" | "connected" | "error";
}) {
  if (state === "connected") {
    return (
      <Badge variant="success" className="gap-1.5 normal-case tracking-normal">
        <span className="live-dot h-1.5 w-1.5 rounded-full bg-success" />
        Live
      </Badge>
    );
  }
  if (state === "connecting") {
    return (
      <Badge variant="info" className="normal-case tracking-normal">
        Connecting
      </Badge>
    );
  }
  if (state === "error") {
    return (
      <Badge variant="danger" className="normal-case tracking-normal">
        Error
      </Badge>
    );
  }
  return (
    <Badge variant="default" className="normal-case tracking-normal">
      Offline
    </Badge>
  );
}
