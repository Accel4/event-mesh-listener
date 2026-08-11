const { app } = require("@azure/functions");
const { listEvents, clearEvents } = require("../shared/buffer");

app.http("listEvents", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "webhook/events",
  handler: async () => ({
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
    jsonBody: { events: await listEvents() },
  }),
});

app.http("clearEvents", {
  methods: ["DELETE"],
  authLevel: "anonymous",
  route: "webhook/events",
  handler: async () => {
    await clearEvents();
    return {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8" },
      jsonBody: { status: "cleared" },
    };
  },
});
