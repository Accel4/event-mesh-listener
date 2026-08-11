const { app } = require("@azure/functions");
const { pushEvent, listEvents } = require("../shared/buffer");

/**
 * SAP Event Mesh webhook receiver.
 * Always returns 200 during testing so deliveries are acked.
 */
async function postHandler(request, context) {
  try {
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

app.http("webhook", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "webhook",
  handler: postHandler,
});

// Browser-friendly alias: GET lists events; POST accepts webhooks
app.http("events", {
  methods: ["GET", "POST"],
  authLevel: "anonymous",
  route: "events",
  handler: async (request, context) => {
    if ((request.method || "GET").toUpperCase() === "GET") {
      return listHandler();
    }
    return postHandler(request, context);
  },
});
