import {
  CheckCheck,
  Eraser,
  Filter,
  RotateCcw,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  severityLabel,
  shortTopic,
  type EventSeverity,
  type MeshEvent,
} from "@/lib/events";
import { selectFilteredEvents, useListenerStore } from "@/lib/store";
import { cn, formatTime } from "@/lib/utils";

export function EventStream() {
  const events = useListenerStore((s) => s.events);
  const selectedId = useListenerStore((s) => s.selectedId);
  const filter = useListenerStore((s) => s.filter);
  const severityFilter = useListenerStore((s) => s.severityFilter);
  const connection = useListenerStore((s) => s.connection);
  const setFilter = useListenerStore((s) => s.setFilter);
  const setSeverityFilter = useListenerStore((s) => s.setSeverityFilter);
  const setSelectedId = useListenerStore((s) => s.setSelectedId);
  const clearEvents = useListenerStore((s) => s.clearEvents);
  const ackEvent = useListenerStore((s) => s.ackEvent);
  const replayEvent = useListenerStore((s) => s.replayEvent);

  const list = selectFilteredEvents({
    ...useListenerStore.getState(),
    events,
    filter,
    severityFilter,
  });

  return (
    <section className="flex min-h-0 flex-1 flex-col rounded-xl border border-border bg-surface">
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-fg">
            Event stream
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            {list.length} shown · {events.length} buffered
            {connection === "connected" ? " · listening" : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[12rem] flex-1 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-subtle" />
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter topic, type, payload…"
              className="h-9 pl-8"
            />
          </div>
          <div className="flex items-center gap-1 rounded-sm border border-border bg-elevated/40 p-0.5">
            {(
              [
                ["all", "All"],
                ["info", "Info"],
                ["success", "OK"],
                ["warning", "Warn"],
                ["error", "Err"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setSeverityFilter(value)}
                className={cn(
                  "rounded-sm px-2 py-1 text-[11px] font-medium transition-colors",
                  severityFilter === value
                    ? "bg-elevated text-fg"
                    : "text-muted hover:text-fg",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={clearEvents}
            title="Clear buffer"
          >
            <Eraser className="h-3.5 w-3.5" />
            Clear
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {list.length === 0 ? (
          <div className="flex h-full min-h-48 flex-col items-center justify-center gap-2 px-6 text-center">
            <Filter className="h-8 w-8 text-subtle" />
            <p className="text-sm font-medium text-fg">No events match</p>
            <p className="max-w-sm text-xs text-muted">
              Connect in demo mode to stream sample S/4HANA CloudEvents, or
              clear filters.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {list.map((event) => (
              <EventRow
                key={event.id}
                event={event}
                selected={event.id === selectedId}
                onSelect={() => setSelectedId(event.id)}
                onAck={() => ackEvent(event.id)}
                onReplay={() => replayEvent(event.id)}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function EventRow({
  event,
  selected,
  onSelect,
  onAck,
  onReplay,
}: {
  event: MeshEvent;
  selected: boolean;
  onSelect: () => void;
  onAck: () => void;
  onReplay: () => void;
}) {
  return (
    <li>
      <div
        role="button"
        tabIndex={0}
        onClick={onSelect}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect();
          }
        }}
        className={cn(
          "animate-slide-in flex w-full flex-col gap-2 px-4 py-3 text-left transition-colors duration-150 sm:flex-row sm:items-center sm:gap-4",
          selected ? "bg-primary/8" : "hover:bg-elevated/50",
        )}
      >
        <div className="flex w-full items-start gap-3 sm:w-auto sm:items-center">
          <SeverityDot severity={event.severity} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-muted tabular-nums">
                {formatTime(event.receivedAt)}
              </span>
              <Badge variant={severityVariant(event.severity)}>
                {severityLabel(event.severity)}
              </Badge>
              <Badge variant="default" className="normal-case tracking-normal">
                {event.status}
              </Badge>
            </div>
            <p className="mt-1 truncate text-sm font-medium text-fg">
              {event.subject}
            </p>
            <p className="truncate font-mono text-[11px] text-subtle">
              {shortTopic(event.topic)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1 self-end sm:self-center">
          <Button
            variant="ghost"
            size="icon"
            title="Acknowledge"
            onClick={(e) => {
              e.stopPropagation();
              onAck();
            }}
          >
            <CheckCheck className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Replay"
            onClick={(e) => {
              e.stopPropagation();
              onReplay();
            }}
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </li>
  );
}

function SeverityDot({ severity }: { severity: EventSeverity }) {
  return (
    <span
      className={cn(
        "mt-1.5 h-2 w-2 shrink-0 rounded-full sm:mt-0",
        severity === "success" && "bg-success",
        severity === "warning" && "bg-warning",
        severity === "error" && "bg-danger",
        severity === "info" && "bg-info",
      )}
    />
  );
}

function severityVariant(
  s: EventSeverity,
): "success" | "warning" | "danger" | "info" {
  if (s === "success") return "success";
  if (s === "warning") return "warning";
  if (s === "error") return "danger";
  return "info";
}
