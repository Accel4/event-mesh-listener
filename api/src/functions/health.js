const { app } = require("@azure/functions");
const { storageMode } = require("../shared/buffer");
const { isWebhookEnabled } = require("../shared/settings");

app.http("health", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "health",
  handler: async () => {
    const webhookEnabled = await isWebhookEnabled();
    return {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8" },
      jsonBody: {
        status: "ok",
        service: "Event Mesh test subscriber",
        runtime: "azure-functions",
        storage: storageMode(),
        webhookEnabled,
      },
    };
  },
});
