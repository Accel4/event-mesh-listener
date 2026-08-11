# Event Mesh Listener

Interim **SAP BTP Event Mesh** test subscriber for Accel4 — receive
`ReadyForNetSuite` PO CloudEvents until Boomi is wired to the mesh.

**GitHub:** [Accel4/event-mesh-listener](https://github.com/Accel4/event-mesh-listener)

**Live:** https://zealous-plant-060ef0a1e.7.azurestaticapps.net

## Architecture (Azure, free / near-zero cost)

| Piece | Azure service | Path |
| --- | --- | --- |
| Ops UI | Static Web Apps (Free) | `web/` |
| Webhook API | Managed Azure Functions on SWA | `api/` |
| Event history | Storage Account → Table Storage | table `EventMeshEvents` |

Event Mesh → `POST /api/webhook` → Table Storage → UI polls `GET /api/webhook/events`.

**POST sample PO** in the UI only simulates a BTP delivery: it POSTs a fake
ReadyForNetSuite CloudEvent to your own webhook so you can verify the app
without waiting on SAP. It does not run automatically.

When Boomi is ready, remove the Event Mesh webhook and delete the SWA + storage.

## Azure Table Storage setup (do this once)

### 1. Create a Storage Account

1. Portal → **Create a resource** → **Storage account**
2. Suggested values:
   - **Name:** `staccel4eventmesh` (must be globally unique; lowercase/numbers)
   - **Region:** same region as the Static Web App when possible
   - **Performance:** Standard
   - **Redundancy:** LRS (cheapest)
3. **Review + create** → **Create**
4. You do **not** need to create the table by hand — the API creates
   `EventMeshEvents` on first write.

### 2. Copy the connection string

1. Open the storage account → **Security + networking** → **Access keys**
   (or **Access keys** under Settings)
2. **key1** → **Connection string** → **Show** → **Copy**

### 3. Add it to the Static Web App

1. Open Static Web App `accel4-event-mesh-listener` (or your SWA name)
2. **Settings** → **Configuration** → **Application settings**
3. **+ Add**
   - **Name:** `AZURE_STORAGE_CONNECTION_STRING`
   - **Value:** paste the connection string
4. **Save** (this restarts the managed API)

### 4. Confirm

1. Open `https://<your-swa>/api/health` — you should see `"storage":"azure-table"`
2. In the UI, click **POST sample PO**, refresh later / wait for cold start —
   the event should still be there
3. Portal → Storage account → **Storage browser** → **Tables** →
   `EventMeshEvents` to inspect rows

Without this setting, the API falls back to in-memory storage (events vanish
on cold start).

## Deploy / GitHub

Workflow is already in the repo. Ensure secret
`AZURE_STATIC_WEB_APPS_API_TOKEN_ZEALOUS_PLANT_060EF0A1E` (or your portal secret)
is set. Push to `main` deploys.

Webhook for Event Mesh:

`https://zealous-plant-060ef0a1e.7.azurestaticapps.net/api/webhook`

## Local development

Prereqs: Node 20+, [Azure Functions Core Tools v4](https://learn.microsoft.com/azure/azure-functions/functions-run-local).

```bash
# API
cd api
copy local.settings.json.example local.settings.json
# Paste your storage connection string into AZURE_STORAGE_CONNECTION_STRING
npm install
func start

# UI
cd web
npm install
npm run dev
```

## API contract

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/webhook` | Event Mesh delivery (always 200) |
| `POST` | `/api/events` | Same as webhook |
| `GET` | `/api/health` | Liveness + `storage` mode |
| `GET` | `/api/webhook/events` | List last 200 events |
| `DELETE` | `/api/webhook/events` | Clear stored events |

## Stack

- Azure Static Web Apps Free + managed Functions (Node)
- Azure Table Storage (Standard LRS)
- Vite · React 19 · TypeScript · Tailwind v4
