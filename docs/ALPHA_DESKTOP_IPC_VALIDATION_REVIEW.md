# ALPHA Desktop IPC and Process-Message Validation Review

> Status: static source review and target requirements only. No runtime code was changed. No exploit is asserted. Build, automated tests, runtime IPC tests and security scans remain NOT TESTED.

## Files reviewed

- `apps/desktop-next/src/shared/ipc.ts`
- `apps/desktop-next/src/host/index.ts`
- `apps/desktop-next/src/main/ipc.ts`
- `apps/desktop-next/src/main/security.ts`
- `apps/desktop-next/src/main/windows.ts`
- `apps/desktop-next/src/shared/contract/index.ts`
- `apps/desktop-next/src/shared/contract/app.ts`
- `apps/desktop-next/src/host/rpc/auth.ts`
- `apps/desktop-next/src/host/rpc/project.ts`

## Existing protections worth preserving

1. Main-process IPC calls use `surfaceOf(event)`, which requires a trusted WebContents ID, a present main frame (not a child frame), and the app's own origin. A destroyed WebContents is removed from the trusted map.
2. App windows use sandboxed, context-isolated renderer settings with Node integration disabled.
3. The packaged renderer has a restrictive Content Security Policy, and navigation, popups and embedded webviews are constrained.
4. Host and renderer communicate through per-window MessagePort pairs; the main process does not relay ordinary streaming text.
5. The host strips plan tokens from refusal messages before returning them to a renderer.

These are meaningful controls. They do not replace operation-level authorization or runtime message validation.

## Findings

### IPC-01 — TypeScript contracts are not runtime validators

`shared/contract/index.ts` defines `HostMethod`, `AppMethod` and typed parameter/result maps. These types disappear at runtime. In `main/ipc.ts`, the invoke handler receives `params: unknown` but passes the value to the selected handler after only `params ?? {}`. Individual handlers validate some inputs, but there is no common runtime schema validating the complete payload for every `AppMethod`.

**ALPHA requirement:** validate method name and method-specific payload at the process boundary using runtime schemas; reject malformed, oversized, unexpected and prototype-sensitive input before handler execution. Preserve per-handler semantic checks after schema validation.

### IPC-02 — Host MessagePort messages are cast, not parsed

In `host/index.ts`, the MessagePort listener casts `data as ToHost`; it then branches on `kind`. The TypeScript union in `shared/ipc.ts` does not validate untrusted runtime data. RPC request IDs, method strings, parameter shapes and transferred port presence need runtime checks. The host currently silently ignores unknown kinds, but that is not a complete validation strategy.

**ALPHA requirement:** parse each message kind with a strict discriminated-union schema; bound string lengths, object depth and payload sizes; validate integer request IDs; reject duplicate/in-flight IDs; require exactly the expected transferred port for core/speech messages; close malformed channels and emit a sanitized audit event.

### IPC-03 — Main-to-host process messages also rely on a type cast

The `process.parentPort` listener casts incoming `data as MainToHost` and switches on `message.kind`. Messages such as `tool-answer`, `allow`, `stop-session`, `copied-token`, `sealed` and `old-secret` carry security-relevant identifiers or data. Numeric IDs are used to resolve pending callbacks. There is no visible runtime schema at this boundary in the reviewed file.

**ALPHA requirement:** validate each message kind and its fields; bind response IDs to the expected outstanding request and expected message type; make responses one-time; enforce expiry and maximum pending requests; reject stale, duplicate, mismatched and out-of-order replies. Do not treat possession of an integer ID alone as authorization.

### IPC-04 — Surface admission is not capability authorization

`surfaceOf` verifies trusted window identity, main-frame status and app origin. `allowed()` in `main/ipc.ts` only adds a panel-specific restriction for `app.web.*`. This is a useful origin/window gate, but it does not distinguish a user-initiated file picker from an agent-originated write, nor does it enforce project ownership, account/tenant scope, or QUEEN approval.

**ALPHA requirement:** keep the existing origin/window gate, then apply a method classification and per-operation capability check. Separate OS actions initiated by a direct user gesture from autonomous agent actions. For project-scoped methods, verify canonical project ownership and scope.

### IPC-05 — Detach closes the port but does not show explicit pending-call invalidation

On `attach`, an existing port for the same window ID is closed and replaced. On `detach`, the port is closed and removed. The reviewed host code does not show a per-port pending request registry or explicit cancellation of in-flight asynchronous handlers when a port closes. An already-running handler may therefore complete after the caller has detached; whether its result can be observed depends on the closed port and downstream side effects.

**ALPHA requirement:** associate each request with a connection generation and cancellation signal; invalidate outstanding request IDs on detach/re-attach; prevent stale results from triggering follow-on effects; cancel cancellable work and audit unavoidable work that completes after detach.

### IPC-06 — Account and window lifecycle need a unified invalidation contract

The host tracks account scope changes in `tellAccount`, ends selected core connections and stops some news feeds. Sign-out stops the local service, settles plans, signs out, and restarts the local service. These are existing lifecycle steps, not proof that every remote session, pending approval, secret access, project cache, speech/core channel and renderer response is invalidated.

**ALPHA requirement:** define one account/tenant transition barrier that stops new privileged work, invalidates old capabilities, cancels pending approvals, closes all account-bound channels, clears scoped caches, and only then exposes the new identity. Test offline and partial-failure paths explicitly.

## Recommended validation matrix

| Boundary | Positive tests | Negative tests |
|---|---|---|
| Main IPC | trusted app main frame can call permitted method | untrusted WebContents, child frame, wrong origin, destroyed sender, panel invoking blocked web method |
| Renderer → Host MessagePort | valid request and valid core/speech setup | unknown kind, malformed object, invalid ID, duplicate ID, unknown method, oversized payload, missing/extra transferred port |
| Main → Host parentPort | expected response for live pending request | unknown kind, mismatched response kind, stale/duplicate ID, malformed fields, oversized token/message |
| Connection lifecycle | current connection receives response | detached/replaced connection, late response, stale generation, pending call during account switch |
| Authorization | allowed method for correct principal/project | no account, wrong account/tenant, wrong project, expired/revoked approval, unapproved local-only capability |
| Data handling | sanitized refusal and bounded audit record | token in exception, oversized error, secret in log, untrusted object shape |

## Implementation order

1. Inventory all process-boundary messages and all App/Host methods from the shared contract.
2. Select a runtime schema library already present in the repository; do not add a dependency until the package manifest and lockfile have been checked.
3. Add parsers at the earliest boundary: Electron IPC invoke, renderer-host MessagePort, and main-host parentPort.
4. Add connection-generation and pending-request lifecycle tracking.
5. Add method-level authorization after parsing, with default deny for unclassified operations.
6. Add focused unit tests and process-level integration tests; run the existing relevant suite and report exact results.
7. Only then begin ALPHA-specific runtime separation and removal of upstream Gateway dependencies.

## Scope and safeguards

- No runtime source, production data, secrets, credentials or default branch changed.
- No new dependency or paid service added.
- No attempt to bypass upstream authorization or use upstream private credentials.
- The review does not prove a remotely exploitable vulnerability; it identifies missing or unverified ALPHA requirements from the inspected source.
