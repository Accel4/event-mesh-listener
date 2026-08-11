export type MeshEvent = {
  id: string;
  receivedAt: string;
  topic: string;
  type: string;
  source: string;
  subject: string;
  severity: "info" | "success" | "warning" | "error";
  status: "received" | "ack" | "failed" | "replayed";
  sizeBytes: number;
  payload: Record<string, unknown>;
};
