/**
 * Event buffer: Azure Table Storage when AZURE_STORAGE_CONNECTION_STRING
 * (or AzureWebJobsStorage) is set; otherwise in-memory (local only).
 */

const { TableClient, TableServiceClient } = require("@azure/data-tables");

const MAX = 200;
const TABLE = "EventMeshEvents";
const PARTITION = "events";

/** @type {unknown[]} */
const memoryEvents = [];

let tableReady;
/** @type {TableClient | null} */
let tableClient = null;

function connectionString() {
  return (
    process.env.AZURE_STORAGE_CONNECTION_STRING ||
    process.env.AzureWebJobsStorage ||
    ""
  ).trim();
}

function usingTables() {
  const cs = connectionString();
  return Boolean(cs && cs !== "UseDevelopmentStorage=true");
}

function storageMode() {
  return usingTables() ? "azure-table" : "memory";
}

function header(headers, name) {
  if (!headers) return undefined;
  const lower = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === lower) {
      return Array.isArray(value) ? value[0] : value;
    }
  }
  return undefined;
}

function sanitizeKey(value) {
  return String(value).replace(/[/#?%\t\n\r]/g, "_").slice(0, 200);
}

function toMeshEvent(body, headers = {}) {
  const payload =
    body && typeof body === "object" ? body : { raw: body };
  const type =
    header(headers, "ce-type") ||
    (typeof payload.type === "string" ? payload.type : "unknown");
  const source =
    header(headers, "ce-source") ||
    (typeof payload.source === "string" ? payload.source : "webhook");
  const id =
    header(headers, "ce-id") ||
    (typeof payload.id === "string" ? payload.id : `wh-${Date.now()}`);
  const subject =
    type === "com.company.pr.ReadyForNetSuite"
      ? "PO ReadyForNetSuite"
      : String(type).split(".").pop() || "Webhook event";

  return {
    id: String(id),
    receivedAt: new Date().toISOString(),
    topic: "arista/pr/prod/ReadyForNetSuite",
    type: String(type),
    source: String(source),
    subject,
    severity: payload.error ? "warning" : "success",
    status: "received",
    sizeBytes: Buffer.byteLength(JSON.stringify(payload), "utf8"),
    payload,
  };
}

async function getTableClient() {
  if (!usingTables()) return null;
  if (tableClient) return tableClient;

  if (!tableReady) {
    tableReady = (async () => {
      const cs = connectionString();
      const service = TableServiceClient.fromConnectionString(cs);
      try {
        await service.createTable(TABLE);
      } catch (err) {
        if (err.statusCode !== 409) throw err;
      }
      tableClient = TableClient.fromConnectionString(cs, TABLE);
      return tableClient;
    })();
  }

  return tableReady;
}

function entityFromEvent(event) {
  const inverted = String(
    Number.MAX_SAFE_INTEGER - Date.parse(event.receivedAt),
  ).padStart(16, "0");
  return {
    partitionKey: PARTITION,
    rowKey: `${inverted}_${sanitizeKey(event.id)}`,
    id: event.id,
    receivedAt: event.receivedAt,
    topic: event.topic,
    type: event.type,
    source: event.source,
    subject: event.subject,
    severity: event.severity,
    status: event.status,
    sizeBytes: event.sizeBytes,
    payloadJson: JSON.stringify(event.payload),
  };
}

function eventFromEntity(entity) {
  let payload = {};
  try {
    payload = JSON.parse(entity.payloadJson || "{}");
  } catch {
    payload = { raw: entity.payloadJson };
  }
  return {
    id: entity.id,
    receivedAt: entity.receivedAt,
    topic: entity.topic,
    type: entity.type,
    source: entity.source,
    subject: entity.subject,
    severity: entity.severity,
    status: entity.status,
    sizeBytes: Number(entity.sizeBytes) || 0,
    payload,
  };
}

async function pushEvent(body, headers) {
  const event = toMeshEvent(body, headers);
  const client = await getTableClient();

  if (!client) {
    memoryEvents.unshift(event);
    if (memoryEvents.length > MAX) memoryEvents.length = MAX;
    return event;
  }

  await client.upsertEntity(entityFromEvent(event), "Replace");
  await trimTable(client);
  return event;
}

async function trimTable(client) {
  const keys = [];
  const iter = client.listEntities({
    queryOptions: { filter: `PartitionKey eq '${PARTITION}'` },
  });
  for await (const entity of iter) {
    keys.push({ partitionKey: entity.partitionKey, rowKey: entity.rowKey });
  }
  if (keys.length <= MAX) return;
  const extras = keys.slice(MAX);
  await Promise.all(
    extras.map((k) => client.deleteEntity(k.partitionKey, k.rowKey)),
  );
}

async function listEvents() {
  const client = await getTableClient();
  if (!client) return memoryEvents.slice();

  const events = [];
  const iter = client.listEntities({
    queryOptions: { filter: `PartitionKey eq '${PARTITION}'` },
  });
  for await (const entity of iter) {
    events.push(eventFromEntity(entity));
    if (events.length >= MAX) break;
  }
  return events;
}

async function clearEvents() {
  const client = await getTableClient();
  if (!client) {
    memoryEvents.length = 0;
    return;
  }

  const iter = client.listEntities({
    queryOptions: { filter: `PartitionKey eq '${PARTITION}'` },
  });
  const deletes = [];
  for await (const entity of iter) {
    deletes.push(client.deleteEntity(entity.partitionKey, entity.rowKey));
  }
  await Promise.all(deletes);
}

module.exports = {
  pushEvent,
  listEvents,
  clearEvents,
  toMeshEvent,
  storageMode,
  usingTables,
  getTableClient,
};
