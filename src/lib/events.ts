export type EventSeverity = "info" | "success" | "warning" | "error";

export type MeshEvent = {
  id: string;
  receivedAt: string;
  topic: string;
  type: string;
  source: string;
  subject: string;
  severity: EventSeverity;
  status: "received" | "ack" | "failed" | "replayed";
  sizeBytes: number;
  payload: Record<string, unknown>;
};

export type ConnectionConfig = {
  /** Messaging gateway host from service key */
  host: string;
  protocol: "webhook" | "amqp" | "mqtt" | "rest";
  /** default plan instance name */
  emname: string;
  /** Hierarchical namespace e.g. arista/pr/prod */
  namespace: string;
  username: string;
  password: string;
  vpn: string;
  /** Queue consumers bind to for reliable delivery */
  queue: string;
  /** Public webhook path Event Mesh should POST to */
  webhookPath: string;
  topics: string[];
};

/** Defaults aligned with the SAP Event Mesh Default vs Standard setup thread. */
export const DEFAULT_CONFIG: ConnectionConfig = {
  host: "enterprise-messaging-messaging-gateway.cfapps.eu10.hana.ondemand.com",
  protocol: "webhook",
  emname: "pr-events",
  namespace: "arista/pr/prod",
  username: "sb-clone-messaging-client",
  password: "",
  vpn: "default",
  queue: "queue/arista/pr/prod/ReadyForNetSuite",
  webhookPath: "/webhook",
  topics: [
    "arista/pr/prod/ReadyForNetSuite",
    "com/company/pr/ReadyForNetSuite",
    "arista/pr/prod/*",
  ],
};

/** Service instance descriptor (default plan) recommended in the thread. */
export const DEFAULT_SERVICE_DESCRIPTOR = {
  emname: "pr-events",
  namespace: "arista/pr/prod",
  version: "1.1.0",
  options: {
    management: true,
    messagingrest: true,
    messaging: true,
  },
  rules: {
    topicRules: {
      publishFilter: ["${namespace}/*", "com/company/pr/*"],
      subscribeFilter: ["${namespace}/*", "com/company/pr/*"],
    },
    queueRules: {
      publishFilter: ["${namespace}/*"],
      subscribeFilter: ["${namespace}/*"],
    },
  },
} as const;

export type PoLine = {
  item: string;
  prNumber: string;
  prLine: string;
  prQuantity: number;
  prExpectedReceiptDate: string;
};

export function buildPoCloudEvent(opts?: {
  id?: string;
  lineCount?: number;
  time?: string;
}): Record<string, unknown> {
  const lineCount = opts?.lineCount ?? 2;
  const lines: PoLine[] = Array.from({ length: lineCount }, (_, i) => ({
    item: `PWR-${String(184 + i).padStart(5, "0")}`,
    prNumber: String(3000082013 + i),
    prLine: String((i + 1) * 10),
    prQuantity: 40 + i * 5,
    prExpectedReceiptDate: "20261015",
  }));

  const time = opts?.time ?? "2026-07-13T12:00:00Z";
  const id = opts?.id ?? "3000082013-20260713";

  return {
    specversion: "1.0",
    type: "com.company.pr.ReadyForNetSuite",
    source: "SAP",
    id,
    time,
    datacontenttype: "application/json",
    data: {
      poRequestor: "considine@arista.com",
      poPlant: "USZ4",
      poStorageLocation: "1000",
      poDate: "20260713",
      poVendor: "VEND-3412",
      poLines: lines,
    },
  };
}

const SAMPLE_PAYLOADS: Array<Omit<MeshEvent, "id" | "receivedAt">> = [
  {
    topic: "arista/pr/prod/ReadyForNetSuite",
    type: "com.company.pr.ReadyForNetSuite",
    source: "SAP",
    subject: "PO ReadyForNetSuite",
    severity: "success",
    status: "received",
    sizeBytes: 590,
    payload: buildPoCloudEvent({
      id: "3000082013-20260713",
      lineCount: 2,
      time: "2026-07-13T12:00:00Z",
    }),
  },
  {
    topic: "arista/pr/prod/ReadyForNetSuite",
    type: "com.company.pr.ReadyForNetSuite",
    source: "SAP",
    subject: "PO ReadyForNetSuite",
    severity: "info",
    status: "ack",
    sizeBytes: 980,
    payload: buildPoCloudEvent({
      id: "3000082044-20260714",
      lineCount: 4,
      time: "2026-07-14T09:22:11Z",
    }),
  },
  {
    topic: "com/company/pr/ReadyForNetSuite",
    type: "com.company.pr.ReadyForNetSuite",
    source: "SAP",
    subject: "PO ReadyForNetSuite",
    severity: "success",
    status: "received",
    sizeBytes: 2100,
    payload: buildPoCloudEvent({
      id: "3000082099-20260715",
      lineCount: 12,
      time: "2026-07-15T15:40:00Z",
    }),
  },
  {
    topic: "arista/pr/prod/ReadyForNetSuite",
    type: "com.company.pr.ReadyForNetSuite",
    source: "SAP",
    subject: "PO ReadyForNetSuite",
    severity: "warning",
    status: "failed",
    sizeBytes: 640,
    payload: {
      ...buildPoCloudEvent({
        id: "3000082101-20260716",
        lineCount: 1,
        time: "2026-07-16T08:01:00Z",
      }),
      deliveryError: "Consumer returned non-2xx; Event Mesh will retry",
    },
  },
  {
    topic: "arista/pr/prod/ReadyForNetSuite",
    type: "com.company.pr.ReadyForNetSuite",
    source: "webhook-test",
    subject: "Webhook health probe",
    severity: "info",
    status: "ack",
    sizeBytes: 120,
    payload: {
      status: "probe",
      note: "Manual inject or Event Mesh webhook POST to /webhook",
    },
  },
  {
    topic: "arista/pr/prod/ReadyForNetSuite",
    type: "com.company.pr.ReadyForNetSuite",
    source: "SAP",
    subject: "PO ReadyForNetSuite",
    severity: "error",
    status: "failed",
    sizeBytes: 480,
    payload: {
      error: "you are not authorized to access SAP Event Mesh",
      hint: "Assign Enterprise Messaging Administrator role collection",
      help: "https://help.sap.com/docs/event-mesh/event-mesh/create-user-groups-role-collection-and-assign-role-collection",
    },
  },
];

let seq = 0;

export function createMeshEvent(template?: Partial<MeshEvent>): MeshEvent {
  const base =
    SAMPLE_PAYLOADS[Math.floor(Math.random() * SAMPLE_PAYLOADS.length)]!;
  seq += 1;
  const now = new Date().toISOString();
  const lineCount = 1 + Math.floor(Math.random() * 8);
  const payload =
    template?.payload ??
    (base.subject === "PO ReadyForNetSuite"
      ? buildPoCloudEvent({
          id: `${3000082013 + seq}-${now.slice(0, 10).replace(/-/g, "")}`,
          lineCount,
          time: now,
        })
      : { ...base.payload, time: now });

  return {
    ...base,
    ...template,
    id: template?.id ?? `evt-${Date.now().toString(36)}-${seq}`,
    receivedAt: template?.receivedAt ?? now,
    sizeBytes:
      template?.sizeBytes ??
      new TextEncoder().encode(JSON.stringify(payload)).length,
    payload,
  };
}

/** Stable seed data so SSR and client match. */
export function seedEvents(count = 8): MeshEvent[] {
  const anchor = Date.parse("2026-08-10T23:30:00.000Z");
  return Array.from({ length: count }, (_, i) => {
    const template = SAMPLE_PAYLOADS[i % SAMPLE_PAYLOADS.length]!;
    const receivedAt = new Date(
      anchor - (count - 1 - i) * 47_000,
    ).toISOString();
    return {
      ...template,
      id: `seed-${i + 1}`,
      receivedAt,
      payload: {
        ...template.payload,
        time: receivedAt,
      },
    };
  }).reverse();
}

export function shortTopic(topic: string) {
  const parts = topic.split("/");
  return parts.slice(-3).join("/") || topic;
}

export function severityLabel(s: EventSeverity) {
  switch (s) {
    case "success":
      return "OK";
    case "warning":
      return "WARN";
    case "error":
      return "ERR";
    default:
      return "INFO";
  }
}

export function meshEventFromWebhook(
  body: unknown,
  headers: Record<string, string | undefined> = {},
): MeshEvent {
  const payload =
    body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : { raw: body };

  const type =
    headers["ce-type"] ||
    headers["Ce-Type"] ||
    (typeof payload.type === "string" ? payload.type : "unknown");
  const source =
    headers["ce-source"] ||
    headers["Ce-Source"] ||
    (typeof payload.source === "string" ? payload.source : "webhook");
  const id =
    headers["ce-id"] ||
    headers["Ce-Id"] ||
    (typeof payload.id === "string" ? payload.id : undefined);

  const subject =
    type === "com.company.pr.ReadyForNetSuite"
      ? "PO ReadyForNetSuite"
      : String(type).split(".").slice(-1)[0] || "Webhook event";

  let severity: EventSeverity = "success";
  if (payload.error || payload.deliveryError) severity = "warning";

  return createMeshEvent({
    id,
    type: String(type),
    source: String(source),
    subject,
    topic: "arista/pr/prod/ReadyForNetSuite",
    severity,
    status: "received",
    payload,
  });
}
