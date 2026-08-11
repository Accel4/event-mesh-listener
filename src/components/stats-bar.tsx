import { Activity, AlertTriangle, CheckCircle2, Inbox } from "lucide-react";
import { useListenerStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function StatsBar() {
  const events = useListenerStore((s) => s.events);
  const connection = useListenerStore((s) => s.connection);

  const ok = events.filter((e) => e.severity === "success").length;
  const warn = events.filter((e) => e.severity === "warning").length;
  const err = events.filter((e) => e.severity === "error").length;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat
        icon={<Activity className="h-4 w-4" />}
        label="Connection"
        value={connection === "connected" ? "Live" : connection}
        accent={connection === "connected" ? "text-success" : "text-muted"}
      />
      <Stat
        icon={<Inbox className="h-4 w-4" />}
        label="Buffered"
        value={String(events.length)}
        accent="text-fg"
      />
      <Stat
        icon={<CheckCircle2 className="h-4 w-4" />}
        label="OK / Info"
        value={String(ok + events.filter((e) => e.severity === "info").length)}
        accent="text-success"
      />
      <Stat
        icon={<AlertTriangle className="h-4 w-4" />}
        label="Warn / Error"
        value={String(warn + err)}
        accent={err > 0 ? "text-danger" : warn > 0 ? "text-warning" : "text-muted"}
      />
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3">
      <div className="flex items-center gap-2 text-muted">
        {icon}
        <span className="text-[11px] font-medium tracking-wide uppercase">
          {label}
        </span>
      </div>
      <p
        className={cn(
          "mt-1.5 text-xl font-semibold tracking-tight tabular-nums capitalize",
          accent,
        )}
      >
        {value}
      </p>
    </div>
  );
}
