const { app } = require("@azure/functions");

app.http("health", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "health",
  handler: async () => ({
    status: 200,
    headers: { "content-type": "application/json; charset=utf-8" },
    jsonBody: {
      status: "ok",
      service: "Event Mesh test subscriber",
      runtime: "azure-functions",
    },
  }),
});
