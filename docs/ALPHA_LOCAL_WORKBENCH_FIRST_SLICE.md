# ALPHA Local Workbench First-Slice Design

Purpose: define the first implementation slice before changing application code.
Audience: ALPHA engineering reviewers.

Status: design proposal based on the current fork branch. Not implemented.

## Decision

Start with a local-only desktop workbench.
Do not start with cloud sessions, account sign-in, mobile sync, billing or remote machines.
The Electron app already has a documented path to continue without an account and run a local session.
This gives ALPHA a testable first slice without depending on Nexus-hosted identity or Gateway services.

## Existing foundations found

- `apps/desktop-next` is the Electron + React app.
- `apps/desktop-next/src/host/index.ts` owns sign-in, sockets and Gateway REST calls outside the renderer.
- `apps/desktop-next/src/host/core.ts` bridges the sandboxed renderer to a server and attaches the token in the host process.
- `apps/desktop-next/src/renderer/src/services/core.ts` creates one shared protocol client per server.
- `apps/desktop-next/src/renderer/src/services/platform/index.ts` selects Electron or browser platform.
- `apps/desktop-next/docs/CORE-PROTOCOL.md` documents the page/preload/host/service boundary.
- `apps/desktop-next/docs/START.md` and `CONTRIBUTING.md` document the no-account local-session path and fake development environment.
- `crates/nexus-host` and `crates/nexus-workbench` provide local session execution foundations.

## First slice: scope

Include:
- Launch the desktop app in local-only mode.
- Create and list local projects and sessions.
- Run only locally installed and explicitly selected coding agents.
- Show session messages, terminal output, file changes and diffs.
- Require explicit approval for commands or file writes outside the allowed workspace policy.
- Keep secrets out of prompts, logs and renderer state.
- Record local audit events for approvals, denials, process starts and process exits.

Exclude:
- Nexus account sign-in and Nexus Gateway calls.
- Cloud sessions, remote machines and Gateway relay.
- Organization/team features, billing, plans and provider subscription entitlements.
- Mobile synchronization and public website hosting.
- Automatic update checks or downloads from upstream Nexus.
- Any paid provider request unless the Founder separately approves a provider and budget.

## ALPHA role boundary

- **ALPHA QUEEN:** policy and approval authority. The workbench must not create a second policy authority.
- **OMNIA:** provider-neutral adapter boundary. The first slice may use local agent executables, but must not assume hosted model credentials.
- **JARVIS:** user-facing assistant surface. It may request workbench actions through explicit, typed commands.
- **Workbench Host:** executes approved local operations. It cannot grant itself new permissions.

## Required safety properties

1. Deny by default when workspace scope or command policy is missing.
2. Keep tokens and secrets out of the renderer.
3. Validate every IPC/RPC request at the host boundary.
4. Resolve and validate filesystem paths before reads and writes; reject traversal and unsafe symlink escapes.
5. Apply timeouts and process-tree termination to child processes.
6. Require approval for destructive commands, external network access, credential access and writes outside the project workspace.
7. Redact secrets from logs and error reports.
8. Keep local-only mode independent of Gateway configuration and DNS availability.
9. Provide a kill switch that stops active agent processes.
10. Preserve upstream MIT and third-party notices.

## Acceptance checks before calling the slice implemented

- App opens with no Nexus account and no Gateway network traffic.
- Local project/session list persists across app restart.
- A local fake agent can complete a scripted task and produce a visible diff.
- A denied command does not execute.
- A path traversal and a symlink escape are rejected.
- A child process and its descendants stop after cancellation.
- No credential value appears in renderer messages, logs or test snapshots.
- Tests cover both allowed and denied paths.
- Desktop typecheck, lint, unit tests and relevant Rust tests pass.
- A network test confirms no request to `api.nexus.inc` or `nexus.inc` during the local-only test.

## Important finding: no-account is not yet proven Gateway-free

The existing no-account path is not the same as a verified ALPHA offline mode.
- `apps/desktop-next/src/host/auth.ts` labels `NEXUS_ELECTRON_LOCAL_ONLY` as development-only.
- `apps/desktop-next/src/host/index.ts` permits `notices.list` while the person goes without an account.
- `apps/desktop-next/src/host/settings.ts` still defaults the Gateway URL to `https://api.nexus.inc`.
- `apps/desktop-next/src/host/local.ts` passes the configured Gateway URL to the local engine even when no account token exists.

These facts do not prove that the local session sends a network request.
They do mean that ALPHA must trace every startup call and verify network behavior before reusing this mode.
Do not simply enable the development flag in an ALPHA release build.

## Next implementation gate

Before code changes, trace startup calls and the exact local-only path.
Inspect RPC schemas, filesystem tools, command approval, process sandbox and session-store migration rules.
Add a deny-by-default ALPHA local-only policy that blocks all Gateway and cloud calls at the host boundary.
Then implement the smallest tested local-only slice on `alpha-independent-redesign`.
Do not alter `main`, the ALPHA Main Project, release credentials, update channels or production services.
