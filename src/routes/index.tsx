import { createFileRoute } from "@tanstack/react-router";
import { Github, Network } from "lucide-react";
import { ConnectionPanel } from "@/components/connection-panel";
import { EventDetail } from "@/components/event-detail";
import { EventStream } from "@/components/event-stream";
import { SetupGuide } from "@/components/setup-guide";
import { StatsBar } from "@/components/stats-bar";

/** Intended GitHub repo for Accel4 org */
const GITHUB_REPO = "https://github.com/Accel4/event-mesh-listener";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return (
    <div className="min-h-dvh overflow-x-hidden bg-bg text-fg">
      <header className="border-b border-border bg-surface/80 pt-[var(--grok-banner-h,0px)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-elevated">
              <Network className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
                Event Mesh Listener
              </h1>
              <p className="truncate text-xs text-muted sm:text-sm">
                SAP BTP Event Mesh · ReadyForNetSuite PO webhook tester
              </p>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
            <a
              href={GITHUB_REPO}
              target="_blank"
              rel="noreferrer"
              className="max-w-[14rem] truncate rounded-sm border border-border bg-elevated/50 px-2 py-1 font-mono text-muted transition-colors hover:border-border-strong hover:text-fg sm:max-w-none"
              title={GITHUB_REPO}
            >
              Accel4/event-mesh-listener
            </a>
            <a
              href={GITHUB_REPO}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-border text-muted transition-colors hover:border-border-strong hover:text-fg"
              aria-label="Open GitHub repository"
            >
              <Github className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-4 px-4 py-4 sm:gap-5 sm:px-6 sm:py-6">
        <StatsBar />

        <div className="grid min-w-0 gap-4 lg:grid-cols-12 lg:gap-5">
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-4">
            <ConnectionPanel />
            <SetupGuide />
          </div>
          <div className="flex min-h-[28rem] min-w-0 flex-col gap-4 lg:col-span-8 lg:min-h-[36rem]">
            <div className="min-h-0 min-w-0 flex-1">
              <EventStream />
            </div>
            <EventDetail />
          </div>
        </div>

        <footer className="border-t border-border pt-4 pb-8 text-center text-xs text-subtle">
          <a
            href={GITHUB_REPO}
            target="_blank"
            rel="noreferrer"
            className="font-mono text-muted underline-offset-2 hover:text-fg hover:underline"
          >
            github.com/Accel4/event-mesh-listener
          </a>
          {" · "}
          Path:{" "}
          <code className="break-all font-mono text-muted">
            c:\dev\event-mesh-listener
          </code>
          {" · "}
          webhook <code className="font-mono text-muted">/webhook</code>
          {" · "}
          optional Python on port 5600
        </footer>
      </main>
    </div>
  );
}
