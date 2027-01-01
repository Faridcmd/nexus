# ALPHA Desktop Host Security Review

**Review date:** 2027-01-01  
**Repository:** `Faridcmd/nexus`  
**Branch:** `alpha-independent-redesign`  
**Scope:** Static source review of the Electron utility host and its RPC, local-engine, remote-control, folder-trust, and speech paths.

## Status and limits

This is a source-based engineering review, not a penetration test. No build, unit tests, runtime test, native packaging test, or security scan was executed during this review. Findings below are therefore **NOT TESTED at runtime**. The report does not claim that a vulnerability has been exploited.

## Confirmed source observations

### H-01 — Central RPC authorization is not applied to host-owned handlers
**Evidence**
- `apps/desktop-next/src/host/index.ts`: `answer()` first resolves a method in `ownHandlers` and returns it immediately; the `auth.goesWithout` check is only reached for methods delegated to `restHandlers`.
- `apps/desktop-next/src/host/rpc/index.ts`: `ownHandlers` aggregates host, auth, code, latex, plans, project, remote, and secrets handlers.

**Why it matters for ALPHA**  
A generic account check is not a universal policy boundary. ALPHA QUEEN authorization cannot safely be added only to the Gateway REST fallback. Sensitive host-owned methods need explicit policy decisions at a shared dispatch boundary and, where appropriate, a second check inside the privileged operation.

**Required remediation**
1. Classify every `OwnMethod` by risk and required principal/capability.
2. Add a fail-closed authorization/policy hook before dispatch for sensitive classes.
3. Keep low-risk local read-only methods separately classified.
4. Add denial tests for signed-out, unknown-policy, expired-approval, and unauthorized-origin cases.
5. Prove no alternate IPC route bypasses the policy.

### H-02 — Folder trust and memory-sharing mutations call the engine directly
**Evidence**
- `apps/desktop-next/src/host/rpc/index.ts`: `local.trustFolder` calls `wb_project_claude_trust_set`; `local.shareMemory` calls `wb_project_memory_sharing_set` directly.
- `apps/desktop-next/src/host/folder.ts`: folder trust reports hooks, pre-approved commands, MCP servers, plugins, and other settings that may activate behavior.

**Why it matters for ALPHA**  
These changes can expand what code or tools a workspace is allowed to run, or what memory it may share. The current inspected path has no explicit ALPHA QUEEN decision record, approval expiry, or audit event.

**Required remediation**
1. Treat trust expansion and memory sharing as policy-sensitive mutations.
2. Require a QUEEN decision with project identity, requested change, actor, scope, timestamp, expiry, and reason.
3. Default to deny when policy is unavailable.
4. Record both approval and resulting engine state; test rejection and rollback.

### H-03 — Remote-control operations are exposed as a separate host-owned RPC family
**Evidence**
- `apps/desktop-next/src/host/rpc/remote.ts` exports handlers for enable/disable, approval, controller, approver, gateway trust, device approval, and session-control state.
- The dispatcher behavior described in H-01 means these handlers do not automatically pass through the generic REST account guard.

**Why it matters for ALPHA**  
Remote access changes the control boundary of the computer. ALPHA must not treat a UI prompt alone as sufficient authorization.

**Required remediation**
1. Require server-side/host-side authorization for every remote-control state transition.
2. Bind approval to a specific device, session, action, and short expiry.
3. Add replay, stale-approval, account-switch, revoked-device, and signed-out denial tests.
4. Keep remote control disabled in ALPHA local-only mode until its independent trust model is implemented.

### H-04 — Speech opens a separate IPC path and requests a Gateway voice token
**Evidence**
- `apps/desktop-next/src/host/index.ts`: `message.kind === 'speech'` calls `serveSpeech` outside the normal `answer()` dispatcher.
- `apps/desktop-next/src/host/speech.ts`: obtains `/v1/chat/voice-token` from the Gateway.

**Why it matters for ALPHA**  
A future central RPC policy layer would not cover this route automatically. Voice also remains dependent on the Nexus Gateway.

**Required remediation**
1. Apply explicit per-window/session authorization and rate limits to the speech port.
2. Ensure disconnect, sign-out, account switch, and policy revocation close the stream and invalidate its token.
3. Replace the Gateway token exchange only after an ALPHA-owned voice-token service exists.
4. Test that tokens and token-bearing URLs never reach renderer messages or logs.

### H-05 — Local engine environment and Gateway selection remain Nexus-shaped
**Evidence**
- `apps/desktop-next/src/host/local.ts`: engine environment intentionally preserves selected `NEXUS_*` variables and defines a Nexus-specific keychain namespace.
- `apps/desktop-next/src/host/settings.ts`: default Gateway is `https://api.nexus.inc`, with `NEXUS_URL` override.
- `apps/desktop-next/src/host/auth.ts`: desktop sign-in uses a Nexus client ID and Gateway device-auth flow.

**Why it matters for ALPHA**  
Changing a URL alone would not create an ALPHA-owned identity, auth protocol, engine configuration, or policy boundary. Legacy compatibility variables also need an explicit migration plan rather than a blanket rename.

**Required remediation**
1. Define ALPHA-owned auth and Gateway contracts first.
2. Introduce explicit runtime profiles with strict endpoint allowlists and no silent Nexus fallback in ALPHA mode.
3. Keep legacy migration isolated and opt-in; do not reuse official Nexus client identities.
4. Add tests proving no credential is sent to an unapproved host.

## Ordered implementation plan

1. **Authorization inventory:** enumerate every host RPC, parent-port message, core connection, speech connection, and privileged engine call.
2. **Policy boundary:** implement a typed, fail-closed policy contract; do not wire a fake QUEEN approval UI.
3. **Sensitive operations:** gate folder trust, memory sharing, remote control, command execution, secret access, and agent approvals.
4. **Lifecycle revocation:** revoke active approvals/connections on sign-out, account switch, device revocation, and policy change.
5. **ALPHA runtime isolation:** add ALPHA-owned auth/Gateway configuration only after the Main Project service contract and server-side authorization exist.
6. **Verification:** unit tests, IPC denial tests, integration tests, security scan, local-only network-denial test, and native build/install/upgrade tests.

## Acceptance criteria

- Every privileged operation has an explicit actor, capability, scope, and policy decision.
- Unknown or unavailable policy fails closed for sensitive operations.
- No remote-control or voice path bypasses authorization or revocation.
- No ALPHA runtime mode silently falls back to Nexus endpoints or identities.
- No token is sent to an unapproved host or exposed to renderer/log output.
- Test evidence and CI results are attached before any item is marked PASS.

## Current conclusion

The inspected host is a substantial local desktop client, but it is **not yet an ALPHA-governed independent runtime**. The findings above are implementation blockers for that goal. No source behavior was changed as part of this review; this commit adds the evidence-backed review and remediation criteria only.


### H-06 — Main-process IPC uses a coarse surface check, not per-capability authorization
**Evidence**
- `apps/desktop-next/src/main/security.ts`: `surfaceOf()` requires a trusted WebContents ID, a live main frame, and the app's own origin.
- `apps/desktop-next/src/main/ipc.ts`: every `app.*` handler passes through `surfaceOf()`, but the additional `allowed()` rule only blocks `app.web.*` from the `panel` surface. The rest of the handlers share the same coarse surface admission rule.

**Why it matters for ALPHA**  
The origin/trusted-window check is a useful IPC boundary, but it does not itself express ALPHA roles, project scope, user consent, or risk tiers. Sensitive file, workspace, browser, update, and settings operations need explicit capability rules appropriate to their operation and calling surface.

**Required remediation**
1. Preserve the trusted-WebContents and main-frame-origin checks.
2. Create a per-method capability map for `app.*` IPC, including allowed surfaces and required approvals.
3. Validate path, project, and resource ownership at the privileged operation, not only in renderer UI.
4. Add tests for untrusted contents, subframes, stale windows, panel/browser surfaces, and unauthorized methods.

### H-07 — Parent-process messages form a second privileged control plane
**Evidence**
- `apps/desktop-next/src/shared/ipc.ts`: `MainToHost` includes policy, stop-agents, film-place, tool-answer, stop-session, allow, copied-token, sealed, and old-secret messages in addition to window attach/detach.
- `apps/desktop-next/src/host/index.ts`: the utility process handles these message kinds separately from renderer RPC dispatch.

**Why it matters for ALPHA**  
A policy layer added only to `answer()` would not govern privileged actions initiated through the main-to-host channel. Some messages are expected internal control traffic, but they still need a documented trust boundary and lifecycle rules.

**Required remediation**
1. Document which main-process component may emit each message kind and under what user/system event.
2. Validate message shape, lifecycle state, and associated session/window/account before acting.
3. Revoke pending approvals, seals, and session-control messages on account changes and host restart.
4. Add negative tests for stale IDs, wrong-account sessions, duplicate answers, and invalid state transitions.

## Additional reviewed boundaries

The main-process IPC path does perform a trusted-WebContents/main-frame/origin check before dispatch. This is a meaningful existing safeguard and should be retained. The concern is not that every page can call main; it is that the current gate is a broad surface/origin admission check rather than a complete ALPHA capability and approval model.
