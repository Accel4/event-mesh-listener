const { app } = require("@azure/functions");
const { pushEvent } = require("../shared/buffer");

/**
 * SAP Event Mesh webhook receiver.
 * Always returns 200 during testing so deliveries are acked.
 */
async function handler(request, context) {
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

    const event = pushEvent(body, headers);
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

app.http("webhook", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "webhook",
  handler,
});

// Alias used in some Event Mesh examples
app.http("eventsPost", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "events",
  handler,
});
