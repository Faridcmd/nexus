# ALPHA Desktop Host — Sensitive Operation Boundary Matrix

> Status: source-derived design and audit record only. This file does not implement authorization, alter runtime behavior, or prove that any issue is exploitable. Runtime/build/test/security validation remains NOT TESTED.

## Scope and evidence

Reviewed on 2027-01-01 in this fork branch:
- `apps/desktop-next/src/host/index.ts`
- `apps/desktop-next/src/host/rpc/index.ts`
- `apps/desktop-next/src/host/rpc/{auth,code,plans,project,remote,secrets}.ts`
- `apps/desktop-next/src/host/{auth,remote,plans/index,context}.ts`
- `apps/desktop-next/src/shared/ipc.ts`
- `apps/desktop-next/src/main/ipc.ts`

This is a static source review. It does not replace a threat model, tests, or runtime verification.

## Dispatch and trust boundaries

1. A renderer sends `req`, `core`, or `speech` messages over its MessagePort to the utility host. The host's `attach()` handler accepts these message kinds and dispatches RPC requests through `answer()`.
2. `answer()` checks `ownHandlers` first and returns immediately when a host-owned method exists. The `auth.goesWithout` account gate is applied only to methods delegated to `restHandlers` (except `notices.list`). Therefore, the account gate is not a universal host-method authorization policy.
3. Speech is a separate `kind: 'speech'` path and starts `serveSpeech` with the current Gateway. Core connections are another separate path. These do not pass through the `answer()` method dispatch.
4. The main-process IPC surface uses `surfaceOf(event)` and `allowed(surface, method)`. The visible `allowed()` rule only excludes `app.web.*` methods from the `panel` surface. This is a surface admission rule, not a per-user/per-project capability policy.
5. The host's own handlers are callable through the host RPC boundary, but this review did not verify every renderer origin, port lifecycle, or window-to-account binding end-to-end. Treat caller identity as unproven until tested.

## Sensitive operation matrix

| Operation family / methods | Current source behavior | ALPHA authorization requirement | Scope and revocation requirement |
|---|---|---|---|
| Local engine lifecycle: `local.retry`, `local.updateNow`, `local.answerStart` | Starts/retries the local engine, updates it, and answers engine start requests. | QUEEN policy for start/update and explicit approval for any action that can execute commands, install/update code, or grant persistent permission. | Bind decision to user, device, project, exact request, expiry and engine instance. Logout/revocation must cancel pending approvals and prevent stale decisions. |
| Folder trust and memory: `local.trustFolder`, `local.shareMemory`, `local.forgetSites` | Directly calls local engine mutation methods; trust and memory-sharing changes are not routed through a QUEEN policy handler in this file. | Require QUEEN decision; explicit user confirmation for trust/share changes; record reason and provenance. Forgetting data needs a clear scope and confirmation. | Bind to canonical project/folder identity, not display name. Revoke on project ownership change, account switch, folder relocation, or policy withdrawal. |
| Project data: `project.files`, `project.read`, `project.changes`, `project.folder` | Reads local project files/changes through engine and filesystem helpers. | Read access must be limited to a project already authorized for the current principal and window. Sensitive files require narrower capabilities. | Canonical realpath + project ID checks; deny traversal/symlink escapes; re-check at use time and after project/account changes. |
| Project trust transfer: `project.carryTrust` | Reads cloud machine state and carries trust for sessions via Gateway. | Do not carry trust across ALPHA identities or tenants without explicit policy and user approval. | Revalidate session ownership, machine identity, current tenant, and revocation state; fail closed when source trust cannot be verified. |
| Remote control: all `remote.*` methods | Controls remote mode, approval requests, device confirmation, trust and session control through the local engine/Gateway. | Keep disabled in ALPHA local-only profile. In connected profile require device-bound authentication, QUEEN policy, fresh human approval for each trust/privilege change, and replay protection. | Bind approval to account, device, session, action and short expiry. Sign-out calls a best-effort remote sign-out with a 5-second wait; test timeout, offline, revoke and account-switch cases. |
| Secret inventory/revocation: `secrets.active`, `secrets.revoke` | Reads active secrets from local session or an online cloud machine; revoke sends a mutation to the relevant engine. | Secret metadata access is privileged. Revoke requires strong user confirmation and QUEEN policy; never expose secret values to renderer or logs. | Bind to session and owning account. On logout, stop access immediately; cloud machine offline must not silently imply successful revocation. |
| Plan and provider credentials: `plans.approve`, `plans.cancel`, `plans.takeCopied`, `plans.give`, `plans.forget`, `plans.startBots`, `plans.runs` | Manages personal plan approvals, copied tokens, keychain entries, bot starts and delivery to cloud machines. | Exclude from ALPHA local-only profile until redesigned. Connected profile requires explicit user approval, QUEEN policy, server-side entitlement checks and secret-handling review. | Bind approvals and keychain entries to hashed owner + tenant; clear or quarantine pending runs on identity changes; verify token deletion and cloud delivery revocation. |
| Authentication: `auth.signIn`, `auth.useKey`, `auth.cancel`, `auth.signOut`, `auth.continueWithout`, `auth.switchOrg` | Changes Gateway identity; sign-out stops local service and settles plans, then signs out and restarts local service. | ALPHA must own identity and session lifecycle. Never accept Nexus credentials/client IDs as ALPHA identity. Switching organization is a security boundary and needs confirmation. | On identity/tenant change: stop agents, invalidate sockets, cancel approvals, clear account-bound caches and re-check project ownership before restart. |
| Code assistant: `code.suggest`, `code.open/change/saved/keep/format`, `code.complete/definition/hover`, `code.blame` | Provides code suggestions and document/LSP operations; suggestion path calls an external service. | Treat document contents as sensitive. Require per-project read/write capabilities; QUEEN approval before autonomous writes, shell, network or credential use. | Scope open documents to project roots; revoke document sessions and external requests on logout/project switch; redact secrets from telemetry. |
| Local search/history/desktop data: `local.search`, `local.history`, `local.desktopData`, `local.agents`, `local.projectFolders` | Returns local messages, history, agent status and desktop metadata. | User-private data; require authenticated principal or explicit local-owner session, plus window/account binding. | Clear in-memory results on logout and prevent another signed-in user from reading the previous user's data. |
| Main-process file and desktop operations: `app.openFile`, `app.openInEditor`, `app.showInFolder`, `app.saveFile`, `app.saveText`, `app.saveImage`, `app.pickFolder`, `app.pickProjectFolder`, PDF read/write methods | Performs local file dialogs, opens files/editors, and reads/writes local document state. Some handlers validate absolute paths/document extensions; not all operations share a common project capability check. | Separate user-initiated OS file actions from agent-initiated actions. Require trusted app surface, explicit picker/user gesture where appropriate, and project-root checks for agent-provided paths. | Canonicalize paths and reject traversal/symlink escapes; ensure panel/web content cannot invoke privileged app methods; audit writes and scope stored PDF/draft data by user. |
| Main-process external navigation and web: `app.openExternal`, `app.desktop.allowFrame`, `app.pointInPage`, `app.web.*` | Opens external URLs and controls web/frame behavior. Main IPC checks sender surface; panel is blocked only from `app.web.*`. | Strict URL scheme/host allowlists, origin-bound capabilities, no arbitrary privileged navigation from untrusted content. | Revoke temporary frame permissions when window/session closes; test redirect, popup, encoded URL and origin-confusion cases. |
| Main-to-host privileged messages | Includes `policy`, `stop-agents`, `film-place`, `tool-answer`, `stop-session`, `allow`, copied token, seal/unseal, old-secret and takeover messages. | Treat as a separate privileged control plane. Validate sender provenance, message IDs, expected lifecycle state, account/window/session binding and one-time use. | Reject replay, stale IDs, unexpected order and messages after detach/exit. Clear pending callbacks on timeout and process shutdown. |

## Logout, account switch and revocation checklist

Current source has several lifecycle protections, but the following are ALPHA acceptance requirements, not verified outcomes:

- [ ] Stop local agents before changing principal or tenant; prove no old-principal process continues.
- [ ] Close/reject all local, cloud, remote and Nexus/core sockets tied to the previous principal.
- [ ] Invalidate MessagePorts and pending RPC responses for detached windows.
- [ ] Cancel pending QUEEN approvals and invalidate one-time approval tokens.
- [ ] Clear per-user search/history/project caches and document/LSP sessions.
- [ ] Revoke remote-control trust and cloud machine credentials; distinguish confirmed revocation from timeout/offline/unknown.
- [ ] Remove or quarantine provider credentials and plan approvals owned by the previous principal.
- [ ] Re-authorize every project and canonical path after account or tenant switch.
- [ ] Reject delayed `MainToHost` messages and stale `tool-answer` / `allow` responses.
- [ ] Verify all behavior with negative tests for no-account, wrong-account, wrong-tenant, wrong-window, revoked-session, expired-approval, replay and offline cases.

## Priority findings

### P0 — Central authorization is not universal
The host dispatches `ownHandlers` before the `auth.goesWithout` check. A generic check added only to delegated Gateway REST methods cannot protect host-owned operations. ALPHA needs a method-level policy registry covering every `HostMethod`, with default deny and explicit classification for public/read-only, local-owner, authenticated, approval-required and forbidden-in-local-only operations.

### P0 — Direct trust mutations bypass a central policy seam
`local.trustFolder` and `local.shareMemory` call engine mutations directly. Add an ALPHA policy/approval boundary before these operations; do not rely on renderer UI gating.

### P0 — Separate privileged channels need their own authorization
Core sockets, speech sockets and Main-to-host messages bypass ordinary RPC dispatch. They need separate origin, capability, lifecycle, replay and revocation checks.

### P1 — Remote control and plan credentials are not local-only capabilities
Do not enable these in ALPHA's local-only runtime. Their current implementation assumes Nexus Gateway/device trust and cloud machine semantics.

### P1 — File and project boundaries must be consistent
Existing path helpers provide useful protections, but all project read/write and OS file operations need consistent canonical-path checks, per-project capability checks and negative tests.

## Recommended implementation sequence

1. Define a typed method classification for every `HostMethod` and main-process `AppMethod`; unknown methods default deny.
2. Enforce host RPC authorization before dispatch, including own handlers. Keep authentication, authorization, QUEEN policy and human approval as distinct decisions.
3. Add policy checks to trust/share/forget, remote-control, secret, plan, project-write and code-write operations.
4. Give core, speech and Main-to-host control messages independent, explicit trust contracts.
5. Add lifecycle invalidation for logout, tenant switch, window detach, process shutdown and revocation.
6. Add unit and integration tests for allowed and denied paths before implementing ALPHA-owned runtime endpoints.

## Non-goals and safeguards

- No changes to runtime code or behavior in this audit commit.
- No use of Nexus official client IDs, private endpoints, admin scopes or provider credentials as ALPHA infrastructure.
- No change to Main Project, production data, secrets, billing, public deployment or default branch.
- No claim that a vulnerability has been exploited or that tests/build/security scans pass.
