const { app } = require("@azure/functions");
const {
  getWebhookStatus,
  setWebhookEnabled,
} = require("../shared/settings");

app.http("webhookStatus", {
  methods: ["GET", "PUT"],
  authLevel: "anonymous",
  route: "webhook/status",
  handler: async (request, context) => {
    try {
      const method = (request.method || "GET").toUpperCase();
      if (method === "GET") {
        return {
          status: 200,
          headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "no-store",
          },
          jsonBody: await getWebhookStatus(),
        };
      }

      let body = {};
      const raw = await request.text();
      if (raw) {
        try {
          body = JSON.parse(raw);
        } catch {
          return {
            status: 400,
            headers: { "content-type": "application/json; charset=utf-8" },
            jsonBody: { error: "Invalid JSON body. Expected { \"enabled\": true|false }" },
          };
        }
      }

      if (typeof body.enabled !== "boolean") {
        return {
          status: 400,
          headers: { "content-type": "application/json; charset=utf-8" },
          jsonBody: { error: "Body must include boolean enabled" },
        };
      }

      const result = await setWebhookEnabled(body.enabled);
      context.log(`Webhook switch set enabled=${result.enabled}`);
      return {
        status: 200,
        headers: { "content-type": "application/json; charset=utf-8" },
        jsonBody: result,
      };
    } catch (err) {
      context.error("webhook status handler failed", err);
      return {
        status: 500,
        headers: { "content-type": "application/json; charset=utf-8" },
        jsonBody: {
          error: err instanceof Error ? err.message : String(err),
        },
      };
    }
  },
});
