/**
 * Webhook on/off switch. Persisted in Table Storage when configured;
 * otherwise in-memory (per instance) with optional WEBHOOK_ENABLED env default.
 */

const { getTableClient, usingTables } = require("./buffer");

const SETTINGS_PARTITION = "config";
const WEBHOOK_ROW = "webhookEnabled";

/** @type {boolean} */
let memoryEnabled = process.env.WEBHOOK_ENABLED !== "false";

async function isWebhookEnabled() {
  if (process.env.WEBHOOK_ENABLED === "false") {
    // Hard off via app setting (emergency)
    return false;
  }

  const client = await getTableClient();
  if (!client) return memoryEnabled;

  try {
    const entity = await client.getEntity(SETTINGS_PARTITION, WEBHOOK_ROW);
    if (typeof entity.enabled === "boolean") return entity.enabled;
    if (entity.enabled === "false" || entity.enabled === false) return false;
    if (entity.enabled === "true" || entity.enabled === true) return true;
    return true;
  } catch (err) {
    if (err.statusCode === 404) return true;
    throw err;
  }
}

async function setWebhookEnabled(enabled) {
  const value = Boolean(enabled);
  memoryEnabled = value;

  const client = await getTableClient();
  if (!client) {
    return {
      enabled: value,
      storage: "memory",
      note: "Not using Table Storage; setting is in-memory only for this instance.",
    };
  }

  await client.upsertEntity(
    {
      partitionKey: SETTINGS_PARTITION,
      rowKey: WEBHOOK_ROW,
      enabled: value,
      updatedAt: new Date().toISOString(),
    },
    "Replace",
  );

  return {
    enabled: value,
    storage: "azure-table",
  };
}

async function getWebhookStatus() {
  const enabled = await isWebhookEnabled();
  return {
    enabled,
    storage: usingTables() ? "azure-table" : "memory",
    whenOff:
      "POST /api/webhook returns HTTP 503 so Event Mesh (QoS 1) will retry.",
  };
}

module.exports = {
  isWebhookEnabled,
  setWebhookEnabled,
  getWebhookStatus,
};
