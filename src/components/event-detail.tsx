import {
  Braces,
  ClipboardCopy,
  Database,
  FileJson,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { severityLabel, shortTopic } from "@/lib/events";
import { useListenerStore } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";

export function EventDetail() {
  const selectedId = useListenerStore((s) => s.selectedId);
  const events = useListenerStore((s) => s.events);
  const event = events.find((e) => e.id === selectedId) ?? events[0] ?? null;

  if (!event) {
    return (
      <section className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-border bg-surface p-6 text-center">
        <FileJson className="h-8 w-8 text-subtle" />
        <p className="mt-3 text-sm font-medium text-fg">No event selected</p>
        <p className="mt-1 max-w-xs text-xs text-muted">
          Select an event from the stream to inspect CloudEvents headers and
          payload.
        </p>
      </section>
    );
  }

  const json = JSON.stringify(event.payload, null, 2);

  return (
    <section className="flex min-h-0 flex-col rounded-xl border border-border bg-surface">
      <div className="border-b border-border p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Braces className="h-4 w-4 shrink-0 text-primary" />
              <h2 className="truncate text-sm font-semibold tracking-tight text-fg">
                {event.subject}
              </h2>
            </div>
            <p className="mt-1 font-mono text-[11px] text-subtle break-all">
              {event.id}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(json);
                toast.success("Payload copied");
              } catch {
                toast.error("Could not copy");
              }
            }}
          >
            <ClipboardCopy className="h-3.5 w-3.5" />
            Copy
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge variant="primary">{severityLabel(event.severity)}</Badge>
          <Badge>{event.status}</Badge>
          <Badge className="normal-case tracking-normal">
            {event.sizeBytes} B
          </Badge>
        </div>
      </div>

      <div className="grid gap-0 border-b border-border sm:grid-cols-2">
        <Meta label="Received" value={formatDateTime(event.receivedAt)} />
        <Meta label="Source" value={event.source} mono />
        <Meta label="Type" value={event.type} mono />
        <Meta label="Topic" value={shortTopic(event.topic)} mono />
      </div>

      <div className="flex items-center gap-2 border-b border-border px-4 py-2">
        <Database className="h-3.5 w-3.5 text-muted" />
        <span className="text-xs font-medium tracking-wide text-muted uppercase">
          CloudEvents payload
        </span>
      </div>

      <pre className="min-h-48 flex-1 overflow-auto p-4 font-mono text-[11px] leading-relaxed text-muted sm:text-xs">
        <code className="text-fg/90">{json}</code>
      </pre>
    </section>
  );
}

function Meta({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="border-border px-4 py-3 sm:border-r sm:odd:border-b-0 sm:even:border-r-0 sm:[&:nth-child(-n+2)]:border-b">
      <p className="text-[10px] font-medium tracking-wide text-subtle uppercase">
        {label}
      </p>
      <p
        className={
          mono
            ? "mt-1 break-all font-mono text-[11px] text-fg"
            : "mt-1 text-sm text-fg"
        }
        title={value}
      >
        {value}
      </p>
    </div>
  );
}
