# Event Mesh Listener

Test subscriber and ops console for **SAP BTP Event Mesh**, based on the
[Event Mesh Default vs Standard plans](https://grok.com/share/bGVnYWN5LWNvcHk_ddfbc3e1-bb0f-4e0c-90f2-94dd8e36267c)
setup thread (PO `ReadyForNetSuite` CloudEvents → later Boomi / NetSuite).

**Local path:** `c:\dev\event-mesh-listener`  
**GitHub:** [Accel4/event-mesh-listener](https://github.com/Accel4/event-mesh-listener)

## What this is

| Piece | Purpose |
| --- | --- |
| Web app (this repo UI) | Live stream, filter, and inspect PO CloudEvents; demo mode; webhook buffer |
| `POST /webhook` (and `/events`) | HTTP endpoint Event Mesh can call; returns **200** so messages ack |
| `GET /health` | Liveness probe |
| `scripts/eventmesh_subscriber.py` | Standalone Flask listener on **port 5600** (same contract as the thread) |

## Default vs Standard (quick)

- **default** — service *instance* plan (queues, topics, messaging runtime, bandwidth pricing)
- **standard (Application)** — UI subscription (cockpit, webhooks, monitoring)
- You normally **need both**. Auth errors → assign **Enterprise Messaging Administrator** (+ Developer/Display), re-login.

Sample **default** service descriptor (namespace for Arista PR):

```json
{
  "emname": "pr-events",
  "namespace": "arista/pr/prod",
  "version": "1.1.0",
  "options": {
    "management": true,
    "messagingrest": true,
    "messaging": true
  },
  "rules": {
    "topicRules": {
      "publishFilter": ["${namespace}/*", "com/company/pr/*"],
      "subscribeFilter": ["${namespace}/*", "com/company/pr/*"]
    },
    "queueRules": {
      "publishFilter": ["${namespace}/*"],
      "subscribeFilter": ["${namespace}/*"]
    }
  }
}
```

PO CloudEvent shape (from the thread): `type = com.company.pr.ReadyForNetSuite`,
with `data.poLines[]` etc. Cost at 500–1000 msgs/week is negligible (bandwidth only).

## Develop (web UI)

```bash
npm install
npm run dev
```

Open the app, click **Connect** (demo mode streams sample POs), or **POST sample PO**
to exercise `/webhook`.

## Standalone Python webhook (port 5600)

Matches the subscriber from the Grok Event Mesh thread:

```bash
pip install flask
python scripts/eventmesh_subscriber.py
# → http://127.0.0.1:5600/webhook
```

Expose with ngrok/Cloud Foundry/etc., then register that public URL as the Event Mesh webhook on your queue.

## GitHub (Accel4)

```bash
cd c:\dev\event-mesh-listener
git init
git add .
git commit -m "Initial commit: Event Mesh Listener (ReadyForNetSuite)"
gh repo create Accel4/event-mesh-listener --public --source=. --remote=origin --push
```

## Stack

React 19 · TypeScript · TanStack Start · Tailwind v4 · Zustand · optional Flask for 5600
