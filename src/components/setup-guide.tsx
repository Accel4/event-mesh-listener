import { BookOpen, Copy, Layers } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DEFAULT_SERVICE_DESCRIPTOR } from "@/lib/events";

export function SetupGuide() {
  const descriptor = JSON.stringify(DEFAULT_SERVICE_DESCRIPTOR, null, 2);

  return (
    <section className="rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <Layers className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-semibold tracking-tight text-fg">
          Default vs Standard plans
        </h2>
      </div>
      <p className="mb-3 text-xs leading-relaxed text-muted">
        From your Event Mesh setup thread: the plans are complementary, not
        alternatives. You normally need both.
      </p>

      <div className="grid gap-2 sm:grid-cols-2">
        <PlanCard
          title="default"
          badge="Service instance"
          points={[
            "Actual message broker / client",
            "Queues, topics, subscriptions",
            "AMQP / MQTT / REST protocols",
            "Bandwidth-priced (CPEA)",
          ]}
        />
        <PlanCard
          title="standard (Application)"
          badge="Subscription UI"
          points={[
            "Event Mesh web cockpit",
            "Create queues & webhooks visually",
            "Monitor resource units",
            "Assign role collections to users",
          ]}
        />
      </div>

      <div className="mt-4 rounded-lg border border-border bg-elevated/40 p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-3.5 w-3.5 text-muted" />
            <span className="text-xs font-medium tracking-wide text-muted uppercase">
              default plan service descriptor
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(descriptor);
                toast.success("Descriptor copied");
              } catch {
                toast.error("Copy failed");
              }
            }}
          >
            <Copy className="h-3.5 w-3.5" />
            Copy
          </Button>
        </div>
        <pre className="max-h-40 overflow-auto font-mono text-[10px] leading-relaxed text-muted sm:text-[11px]">
          <code className="text-fg/90">{descriptor}</code>
        </pre>
      </div>

      <ul className="mt-3 space-y-1.5 text-xs text-muted">
        <li>
          <span className="text-fg">Auth error?</span> Assign{" "}
          <code className="font-mono text-[11px] text-primary">
            Enterprise Messaging Administrator
          </code>{" "}
          (and Developer/Display) in Security → Users, then re-login.
        </li>
        <li>
          <span className="text-fg">PO volume (500–1k/week):</span> estimated{" "}
          {"<0.2"} GB/month → cents to a few €; default 200 resource units is
          plenty.
        </li>
        <li>
          <span className="text-fg">Boomi later:</span> use a queue subscription;
          for now this app (or{" "}
          <code className="font-mono text-[11px]">
            scripts/eventmesh_subscriber.py
          </code>
          ) is the test consumer.
        </li>
      </ul>
    </section>
  );
}

function PlanCard({
  title,
  badge,
  points,
}: {
  title: string;
  badge: string;
  points: string[];
}) {
  return (
    <div className="rounded-lg border border-border bg-elevated/30 p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <p className="text-sm font-medium text-fg">{title}</p>
        <Badge className="normal-case tracking-normal">{badge}</Badge>
      </div>
      <ul className="space-y-1 text-xs text-muted">
        {points.map((p) => (
          <li key={p}>· {p}</li>
        ))}
      </ul>
    </div>
  );
}
