# Event Mesh Listener

Interim **SAP BTP Event Mesh** test subscriber for Accel4 — receive
`ReadyForNetSuite` PO CloudEvents until Boomi is wired to the mesh.

**GitHub:** [Accel4/event-mesh-listener](https://github.com/Accel4/event-mesh-listener)

## Architecture (Azure, free tier)

| Piece | Azure service | Path |
| --- | --- | --- |
| Ops UI | Static Web Apps (Free) | `web/` |
| Webhook API | Managed Azure Functions on SWA | `api/` |

Event Mesh → `POST /api/webhook` (also `/webhook` via rewrite) → in-memory buffer → UI polls `GET /api/webhook/events`.

When Boomi is ready, remove the Event Mesh webhook subscription and delete the Static Web App.

## Deploy to Azure (one-time)

1. In Azure Portal, create **Static Web App**
   - Plan: **Free**
   - Source: **Other** (or GitHub if you prefer the portal workflow)
   - Region: closest to your BTP landscape
2. After create, open **Manage deployment token** and copy it.
3. In GitHub → **Accel4/event-mesh-listener** → Settings → Secrets and variables → Actions:
   - New secret `AZURE_STATIC_WEB_APPS_API_TOKEN` = that token
4. Push to `main` (or re-run the **Azure Static Web Apps CI/CD** workflow).
5. Open the SWA URL. Copy the webhook from the UI into Event Mesh:
   - `https://<your-app>.azurestaticapps.net/api/webhook`
   - Health: `https://<your-app>.azurestaticapps.net/api/health`

No Vercel. No App Service plan required for this path.

## Local development

Prereqs: Node 20+, [Azure Functions Core Tools v4](https://learn.microsoft.com/azure/azure-functions/functions-run-local).

```bash
# API
cd api
copy local.settings.json.example local.settings.json   # Windows
npm install
func start
# → http://127.0.0.1:7071/api/webhook

# UI (separate terminal)
cd web
npm install
npm run dev
# → http://127.0.0.1:5173  (proxies /api → Functions)
```

## API contract

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/webhook` | Event Mesh delivery (always 200) |
| `POST` | `/api/events` | Same as webhook |
| `GET` | `/api/health` | Liveness |
| `GET` | `/api/webhook/events` | List buffered events (UI) |
| `DELETE` | `/api/webhook/events` | Clear buffer |

SWA rewrites also expose `/webhook`, `/events`, and `/health` at the site root.

**Note:** The buffer is in-memory per Function instance. Cold starts clear it. That is intentional for a temporary test subscriber.

## Optional local-only stack

The original TanStack Start app under `src/` can still run with `npm run dev` on port 8080 for local demos. **Production deploy is Azure SWA + Functions above.**

## Standalone Python webhook (optional)

```bash
pip install flask
python scripts/eventmesh_subscriber.py
# → http://127.0.0.1:5600/webhook
```

## Stack

- **Deploy:** Azure Static Web Apps Free + managed Azure Functions (Node 20)
- **UI:** Vite · React 19 · TypeScript · Tailwind v4
- **API:** Azure Functions v4 programming model
