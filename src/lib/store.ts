import { create } from "zustand";
import {
  type ConnectionConfig,
  type MeshEvent,
  DEFAULT_CONFIG,
  createMeshEvent,
  meshEventFromWebhook,
  seedEvents,
} from "./events";

export type ConnectionState =
  | "disconnected"
  | "connecting"
  | "connected"
  | "error";

type ListenerStore = {
  config: ConnectionConfig;
  connection: ConnectionState;
  errorMessage: string | null;
  events: MeshEvent[];
  selectedId: string | null;
  filter: string;
  severityFilter: "all" | MeshEvent["severity"];
  autoScroll: boolean;
  demoMode: boolean;
  webhookHits: number;
  setConfig: (patch: Partial<ConnectionConfig>) => void;
  setFilter: (value: string) => void;
  setSeverityFilter: (value: ListenerStore["severityFilter"]) => void;
  setSelectedId: (id: string | null) => void;
  setAutoScroll: (value: boolean) => void;
  setDemoMode: (value: boolean) => void;
  connect: () => void;
  disconnect: () => void;
  clearEvents: () => void;
  pushEvent: (event?: MeshEvent) => void;
  ingestWebhook: (
    body: unknown,
    headers?: Record<string, string | undefined>,
  ) => MeshEvent;
  ackEvent: (id: string) => void;
  replayEvent: (id: string) => void;
};

let streamTimer: ReturnType<typeof setInterval> | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;

function stopTimers() {
  if (streamTimer) {
    clearInterval(streamTimer);
    streamTimer = null;
  }
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

export const useListenerStore = create<ListenerStore>((set, get) => ({
  config: DEFAULT_CONFIG,
  connection: "disconnected",
  errorMessage: null,
  events: seedEvents(8),
  selectedId: null,
  filter: "",
  severityFilter: "all",
  autoScroll: true,
  demoMode: true,
  webhookHits: 0,

  setConfig: (patch) =>
    set((s) => ({ config: { ...s.config, ...patch } })),

  setFilter: (filter) => set({ filter }),
  setSeverityFilter: (severityFilter) => set({ severityFilter }),
  setSelectedId: (selectedId) => set({ selectedId }),
  setAutoScroll: (autoScroll) => set({ autoScroll }),
  setDemoMode: (demoMode) => set({ demoMode }),

  connect: () => {
    const { demoMode, config } = get();
    stopTimers();
    set({ connection: "connecting", errorMessage: null });

    window.setTimeout(() => {
      if (!demoMode && !config.password && config.protocol !== "webhook") {
        set({
          connection: "error",
          errorMessage:
            "Missing credentials. Enable Demo Mode, or provide messaging password / use webhook protocol.",
        });
        return;
      }

      set({ connection: "connected", errorMessage: null });

      // Poll server webhook buffer when connected (real POSTs from Event Mesh)
      pollTimer = setInterval(() => {
        if (get().connection !== "connected") return;
        void fetch("/api/webhook/events")
          .then((r) => (r.ok ? r.json() : null))
          .then((data: { events?: MeshEvent[] } | null) => {
            if (!data?.events?.length) return;
            set((s) => {
              const known = new Set(s.events.map((e) => e.id));
              const fresh = data.events!.filter((e) => !known.has(e.id));
              if (!fresh.length) return s;
              return {
                events: [...fresh, ...s.events].slice(0, 200),
                webhookHits: s.webhookHits + fresh.length,
                selectedId: s.selectedId ?? fresh[0]!.id,
              };
            });
          })
          .catch(() => {
            /* ignore poll errors in demo */
          });
      }, 1500);

      if (demoMode) {
        streamTimer = setInterval(() => {
          if (get().connection !== "connected") return;
          if (Math.random() > 0.45) return;
          get().pushEvent();
        }, 2400);
      }
    }, 700);
  },

  disconnect: () => {
    stopTimers();
    set({ connection: "disconnected", errorMessage: null });
  },

  clearEvents: () => set({ events: [], selectedId: null }),

  pushEvent: (event) => {
    const next = event ?? createMeshEvent();
    set((s) => ({
      events: [next, ...s.events].slice(0, 200),
      selectedId: s.selectedId ?? next.id,
    }));
  },

  ingestWebhook: (body, headers) => {
    const next = meshEventFromWebhook(body, headers);
    set((s) => ({
      events: [next, ...s.events].slice(0, 200),
      selectedId: next.id,
      webhookHits: s.webhookHits + 1,
    }));
    return next;
  },

  ackEvent: (id) =>
    set((s) => ({
      events: s.events.map((e) =>
        e.id === id ? { ...e, status: "ack" as const } : e,
      ),
    })),

  replayEvent: (id) => {
    const existing = get().events.find((e) => e.id === id);
    if (!existing) return;
    const replayed = createMeshEvent({
      ...existing,
      id: undefined,
      status: "replayed",
      receivedAt: new Date().toISOString(),
    });
    set((s) => ({
      events: [replayed, ...s.events].slice(0, 200),
      selectedId: replayed.id,
    }));
  },
}));

export function selectFilteredEvents(state: {
  events: MeshEvent[];
  filter: string;
  severityFilter: "all" | MeshEvent["severity"];
}): MeshEvent[] {
  const q = state.filter.trim().toLowerCase();
  return state.events.filter((e) => {
    if (state.severityFilter !== "all" && e.severity !== state.severityFilter) {
      return false;
    }
    if (!q) return true;
    return (
      e.topic.toLowerCase().includes(q) ||
      e.type.toLowerCase().includes(q) ||
      e.subject.toLowerCase().includes(q) ||
      e.source.toLowerCase().includes(q) ||
      JSON.stringify(e.payload).toLowerCase().includes(q)
    );
  });
}
