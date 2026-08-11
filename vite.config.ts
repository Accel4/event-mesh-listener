import type { Plugin } from "vite";
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";
// @ts-expect-error JS plugin alongside the TS vite config
import { grokPwaPlugin } from "./scripts/grok-pwa-plugin.mjs";

function pgliteBootstrapPlugin(): Plugin {
  return {
    name: "app-builder:pglite-bootstrap",
    apply: "serve",
    async configureServer(server) {
      try {
        const mod = (await server.ssrLoadModule("/src/lib/db.ts")) as {
          ensureDbReady?: () => Promise<void>;
        };
        if (typeof mod.ensureDbReady === "function") {
          await mod.ensureDbReady();
        }
      } catch (err) {
        console.error("[app-builder] DB bootstrap failed:", err);
        throw err;
      }
    },
  };
}

function authPopupPlugin(): Plugin {
  return {
    name: "app-builder:auth-popup",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        try {
          const rawUrl = req.url ?? "";
          const pathOnly = rawUrl.split("?", 1)[0] ?? "";
          if (pathOnly !== "/auth/popup") {
            next();
            return;
          }
          if ((req.method ?? "GET").toUpperCase() !== "GET") {
            res.statusCode = 405;
            res.setHeader("content-type", "text/plain; charset=utf-8");
            res.end("Method Not Allowed");
            return;
          }

          const host = String(
            req.headers["x-forwarded-host"] ?? req.headers.host ?? "localhost:8080",
          );
          const proto = String(
            req.headers["x-forwarded-proto"] ??
              ((req.socket as { encrypted?: boolean } | undefined)?.encrypted
                ? "https"
                : "http"),
          );
          const requestHeaders = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (value === undefined) continue;
            if (Array.isArray(value)) {
              for (const v of value) requestHeaders.append(key, v);
            } else {
              requestHeaders.set(key, value);
            }
          }
          if (!requestHeaders.has("host")) requestHeaders.set("host", host);

          const request = new Request(`${proto}://${host}${rawUrl}`, {
            method: "GET",
            headers: requestHeaders,
          });

          const mod = (await server.ssrLoadModule(
            "/src/lib/auth/popup.server.ts",
          )) as {
            handleAuthPopupRequest: (req: Request) => Promise<Response>;
          };
          const response = await mod.handleAuthPopupRequest(request);

          res.statusCode = response.status;
          const setCookies =
            typeof response.headers.getSetCookie === "function"
              ? response.headers.getSetCookie()
              : [];
          response.headers.forEach((value, key) => {
            if (key.toLowerCase() === "set-cookie") return;
            res.setHeader(key, value);
          });
          for (const cookie of setCookies) {
            res.appendHeader("set-cookie", cookie);
          }
          const body = Buffer.from(await response.arrayBuffer());
          res.end(body);
        } catch (err) {
          console.error("[app-builder] /auth/popup handler failed:", err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader("content-type", "text/plain; charset=utf-8");
            res.end("auth popup failed");
          }
        }
      });
    },
  };
}

/**
 * SAP Event Mesh webhook receiver (dev).
 * POST /webhook | /events  → accept CloudEvents, buffer for the UI
 * GET  /api/webhook/events → list buffered events for polling
 * GET  /health             → liveness for Event Mesh / load balancers
 */
function eventMeshWebhookPlugin(): Plugin {
  return {
    name: "event-mesh-webhook",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathOnly = (req.url ?? "").split("?", 1)[0] ?? "";
        const method = (req.method ?? "GET").toUpperCase();

        const isWebhookPost =
          method === "POST" &&
          (pathOnly === "/webhook" || pathOnly === "/events");
        const isList =
          method === "GET" && pathOnly === "/api/webhook/events";
        const isHealth = method === "GET" && pathOnly === "/health";

        if (!isWebhookPost && !isList && !isHealth) {
          next();
          return;
        }

        try {
          const mod = (await server.ssrLoadModule(
            "/src/lib/webhook-buffer.ts",
          )) as {
            pushWebhookEvent: (
              body: unknown,
              headers?: Record<string, string | undefined>,
            ) => unknown;
            listWebhookEvents: () => unknown[];
          };

          if (isHealth) {
            res.statusCode = 200;
            res.setHeader("content-type", "application/json; charset=utf-8");
            res.end(
              JSON.stringify({
                status: "ok",
                service: "Event Mesh test subscriber",
              }),
            );
            return;
          }

          if (isList) {
            res.statusCode = 200;
            res.setHeader("content-type", "application/json; charset=utf-8");
            res.end(JSON.stringify({ events: mod.listWebhookEvents() }));
            return;
          }

          // POST webhook
          const chunks: Buffer[] = [];
          await new Promise<void>((resolve, reject) => {
            req.on("data", (c) => chunks.push(Buffer.from(c)));
            req.on("end", () => resolve());
            req.on("error", reject);
          });
          const raw = Buffer.concat(chunks).toString("utf8");
          let body: unknown = raw;
          try {
            body = raw ? JSON.parse(raw) : {};
          } catch {
            body = { raw };
          }

          const headers: Record<string, string | undefined> = {
            "content-type":
              typeof req.headers["content-type"] === "string"
                ? req.headers["content-type"]
                : undefined,
            "ce-type":
              (req.headers["ce-type"] as string | undefined) ??
              (req.headers["Ce-Type"] as string | undefined),
            "ce-id":
              (req.headers["ce-id"] as string | undefined) ??
              (req.headers["Ce-Id"] as string | undefined),
            "ce-source":
              (req.headers["ce-source"] as string | undefined) ??
              (req.headers["Ce-Source"] as string | undefined),
          };

          const event = mod.pushWebhookEvent(body, headers);
          res.statusCode = 200;
          res.setHeader("content-type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ status: "accepted", event }));
        } catch (err) {
          console.error("[event-mesh] webhook handler failed:", err);
          // Return 200 during testing so Event Mesh does not retry forever
          res.statusCode = 200;
          res.setHeader("content-type", "application/json; charset=utf-8");
          res.end(
            JSON.stringify({
              status: "error",
              message: err instanceof Error ? err.message : String(err),
            }),
          );
        }
      });
    },
  };
}

export default defineConfig(({ command }) => ({
  server: {
    host: "0.0.0.0",
    port: 8080,
    strictPort: true,
  },
  resolve: { tsconfigPaths: true },
  plugins: [
    pgliteBootstrapPlugin(),
    authPopupPlugin(),
    eventMeshWebhookPlugin(),
    grokPwaPlugin(),
    tailwindcss(),
    tanstackStart(),
    // Local TanStack Start app only. Production deploy is Azure SWA + Functions
    // (see web/ + api/). Do not target Vercel.
    ...(command === "build"
      ? [
          nitro({
            preset: "node_server",
            serverDir: "./server",
          }),
        ]
      : []),
    viteReact(),
  ],
}));
