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


## Host-boundary trace: confirmed findings

Inspected on `alpha-independent-redesign` in the desktop host and RPC implementation. This is source inspection, not a runtime network test.

### Startup and dispatch

- `apps/desktop-next/src/host/index.ts` starts `Auth`, `LocalService`, `Plans`, `Remote`, `Cloud`, `NexusAgent`, and `NewsWatch` before restoring auth and starting the local engine.
- Startup awaits `auth.restore()`, marks restoration complete, calls `tellAccount()`, broadcasts auth state, starts plan settlement/bot initialization, and then calls `local.start()`.
- Host RPC dispatch checks `ownHandlers` first. Only methods that fall through to `restHandlers` reach the `auth.goesWithout` rejection check. Therefore that check is not a universal host-boundary policy.
- The host's `attach()` path handles `kind: 'speech'` separately from ordinary `req` messages and directly exposes `serveSpeech` with `context.auth.gateway`.

### Confirmed Gateway-capable paths

- `apps/desktop-next/src/host/rpc/code.ts`: `code.suggestCheck` directly invokes `restHandlers['agents.access']` using `auth.gateway`, bypassing the generic `answer()` no-account guard because it is an `ownHandler`.
- `apps/desktop-next/src/host/speech.ts`: speech setup requests `/v1/chat/voice-token` from Gateway.
- `apps/desktop-next/src/host/rpc/index.ts`: `host.state` returns the configured Gateway URL; the other local handlers mostly call the local engine, but each must still be reviewed by operation rather than trusted by its name.
- `apps/desktop-next/src/host/rpc/secrets.ts`: cloud secret operations can obtain a cloud machine socket through Gateway; local secret operations use the local engine.
- `apps/desktop-next/src/host/rpc/remote.ts`: exposes remote-control operations through the Remote service and needs explicit exclusion or a reviewed local-only implementation.

### Local process and editor observations

- `apps/desktop-next/src/host/local.ts` filters inherited `NEXUS_*` and Electron environment variables before launching the engine, but preserves selected agent binary/sandbox variables. This is useful isolation, not proof of offline behavior.
- `engineArgs()` may pass a configured Gateway address to the engine. The configured address defaults in `settings.ts` to `https://api.nexus.inc`.
- `apps/desktop-next/src/host/code/codex.ts` launches a local Codex executable in a temporary directory, restricts inherited environment variables, disables tools/features and web search, requests read-only sandboxing, verifies the returned configuration, and kills the process on completion/timeout. It still depends on the user's ChatGPT sign-in and OpenAI service, so it is not an offline/local-only capability.
- `apps/desktop-next/src/host/core.ts` bridges renderer MessagePorts to WebSockets and adds the server token to the initial hello frame. Any ALPHA host policy must guard server selection before this bridge opens a socket, not merely hide renderer controls.

### Consequence for ALPHA

Do not implement local-only mode by toggling `NEXUS_ELECTRON_LOCAL_ONLY` or by relying on `auth.goesWithout`. The current dispatch order and separate speech path demonstrate that a single REST fallback guard cannot enforce a complete Gateway/cloud deny boundary.

Before enabling an ALPHA local-only build, introduce a host-owned mode/policy checked before **all** host RPC handlers, speech ports, core WebSocket bridges, background NewsWatch/Plans/Remote/Cloud startup, and engine launch arguments. Explicitly allowlist the local engine operations required by the first slice. Add tests proving denied paths never instantiate Gateway transports or open network sockets, plus a runtime network-denial test. Do not silently disable these paths in the upstream fork without mapping their dependencies and tests.

## Verification status update

- Source paths above were fetched and inspected on the isolated branch.
- No application code was changed in this investigation.
- No typecheck, lint, unit test, Rust test, packaged build or network-isolation test was run.
- The findings are confirmed from source structure; actual network traffic remains unmeasured.


## Filesystem, approval and process-lifecycle trace

Additional source inspection:

- `apps/desktop-next/src/host/code/place.ts` resolves the session/project folder with `realpath()`, resolves requested files with `realpath()`, and rejects paths outside the resolved workspace. This is a useful host-side boundary; the current review did not trace every engine-side read/write operation or test time-of-check/time-of-use behavior.
- `apps/desktop-next/src/host/folder.ts` reads project trust and memory-sharing state from the local engine. The RPC surface also exposes `local.trustFolder` and `local.shareMemory` in `host/rpc/index.ts`; ALPHA must route trust changes through QUEEN policy/approval rather than treating a renderer toggle as sufficient authorization.
- `apps/desktop-next/src/host/startRequests.ts` translates engine start requests and answers them through the local engine protocol. This is an existing approval interaction, but the reviewed file alone does not establish a complete command-level policy for every agent/harness.
- `apps/desktop-next/src/host/plans/approval.ts` runs the Claude setup-token flow in a temporary private directory, filters inherited provider and Nexus variables, enforces a deadline, and removes the directory afterward. It is an account/provider credential workflow and must be excluded from a local-only slice unless separately redesigned and approved.
- `crates/nexus-process-tree/src/lib.rs` documents process tracking by inherited `NEXUS_RUN` marker on Linux/macOS and Windows Job Objects. Its own documentation notes that a process can escape marker-based discovery by dropping the environment marker; ALPHA must test cancellation/cleanup across supported OSes and cannot assume a process-group signal alone is complete.
- `apps/desktop-next/src/host/localFailure.ts` redacts token-shaped strings from the engine log tail before exposing it, but that is not proof that every log/error path or secret format is covered.

### Implementation implications

- Keep filesystem authorization in the host and engine, with canonical-path checks at the point of use; test traversal, symlink escape, and race-sensitive replacement cases.
- Define ALPHA's command approval contract explicitly: command identity, working directory, arguments, environment allowlist, network/credential permissions, decision provenance, expiry, and cancellation. QUEEN is the policy authority; the renderer only presents requests and decisions.
- Test descendant termination and orphan cleanup on Linux, macOS and Windows, including processes that spawn a new process group/session or alter inherited environment.
- Treat the existing secret-redaction helper as one defense, not a complete secret-management guarantee.
