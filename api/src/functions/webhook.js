const { app } = require("@azure/functions");
const { pushEvent, listEvents } = require("../shared/buffer");
const { isWebhookEnabled } = require("../shared/settings");

/**
 * SAP Event Mesh webhook handshake (W3C WebHook validation).
 * Event Mesh sends OPTIONS with WebHook-Request-Origin and expects
 * WebHook-Allowed-Origin echoed back before activating the subscription.
 */
function headerValue(request, name) {
  const headers = request.headers;
  if (!headers) return undefined;
  if (typeof headers.get === "function") {
    return (
      headers.get(name) ||
      headers.get(name.toLowerCase()) ||
      headers.get(name.toUpperCase()) ||
      undefined
    );
  }
  const wanted = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === wanted) {
      return Array.isArray(value) ? value[0] : value;
    }
  }
  return undefined;
}

function handshakeHandler(request, context) {
  const origin =
    headerValue(request, "WebHook-Request-Origin") ||
    headerValue(request, "Webhook-Request-Origin") ||
    "*";
  const rate = headerValue(request, "WebHook-Request-Rate");

  context.log(`Event Mesh handshake OPTIONS origin=${origin}`);

  /** @type {Record<string, string>} */
  const headers = {
    // Single casing only — HTTP headers are case-insensitive; duplicates become "a, a"
    "WebHook-Allowed-Origin": origin,
    Allow: "OPTIONS, POST, GET",
  };
  headers["WebHook-Allowed-Rate"] = rate || "*";

  return {
    status: 200,
    headers,
    body: "",
  };
}

/**
 * SAP Event Mesh webhook receiver.
 * When enabled: return 200 so deliveries ack.
 * When disabled (UI switch): return 503 so Event Mesh QoS 1 retries.
 */
async function postHandler(request, context) {
  try {
    const enabled = await isWebhookEnabled();
    if (!enabled) {
      context.log("Webhook is OFF — returning 503 for failure/retry test");
      return {
        status: 503,
        headers: { "content-type": "application/json; charset=utf-8" },
        jsonBody: {
          status: "disabled",
          message:
            "Webhook receiving is turned OFF in the Event Mesh Listener UI.",
        },
      };
    }

    const headers = Object.fromEntries(request.headers.entries());
    let body = {};
    const raw = await request.text();
    if (raw) {
      try {
        body = JSON.parse(raw);
      } catch {
        body = { raw };
      }
    }

    const event = await pushEvent(body, headers);
    context.log(
      `Accepted Event Mesh message id=${event.id} type=${event.type}`,
    );

    return {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8" },
      jsonBody: { status: "accepted", event },
    };
  } catch (err) {
    context.error("webhook handler failed", err);
    return {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8" },
      jsonBody: {
        status: "error",
        message: err instanceof Error ? err.message : String(err),
      },
    };
  }
}

async function listHandler() {
  return {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
    jsonBody: { events: await listEvents() },
  };
}

async function webhookRouteHandler(request, context) {
  const method = (request.method || "GET").toUpperCase();
  if (method === "OPTIONS") {
    return handshakeHandler(request, context);
  }
  if (method === "GET") {
    // Convenience: GET /api/webhook lists buffered events
    return listHandler();
  }
  return postHandler(request, context);
}

app.http("webhook", {
  methods: ["OPTIONS", "GET", "POST"],
  authLevel: "anonymous",
  route: "webhook",
  handler: webhookRouteHandler,
});

// Alias used by some Event Mesh examples
app.http("events", {
  methods: ["OPTIONS", "GET", "POST"],
  authLevel: "anonymous",
  route: "events",
  handler: async (request, context) => {
    const method = (request.method || "GET").toUpperCase();
    if (method === "OPTIONS") {
      return handshakeHandler(request, context);
    }
    if (method === "GET") {
      return listHandler();
    }
    return postHandler(request, context);
  },
});
