# ALPHA Independent Runtime Contract

Status: target contract and implementation gate. This document does not claim that any ALPHA service exists.
Scope: adapt the inherited desktop, mobile and CLI clients without creating a second identity, billing, data or authorization system.

## Non-negotiable ownership

- ALPHA Main Project remains the source of truth for users, organizations, roles, authorization, persistent user data, billing, quotas and audit governance.
- ALPHA QUEEN is the policy and approval authority. Sensitive actions deny by default; the server must enforce decisions, not merely trust renderer UI.
- OMNIA owns model/provider abstraction, routing, provider credential isolation, usage metering and cost ceilings.
- JARVIS is a personal assistant surface under QUEEN policy, not another orchestration authority.
- Workbench is an execution client. It cannot grant itself privileges or mint product identities.
- Preserve MIT and third-party notices and accurately retain fork/source provenance.

## Runtime profiles

### ALPHA_LOCAL_ONLY

- No account is required.
- No request may be sent to a Nexus-hosted or ALPHA-hosted remote service by default.
- Local execution is limited to an explicitly selected workspace and local capabilities.
- Remote speech, cloud sessions, relay, provider calls, remote secrets, billing, teams and account features are unavailable.
- The UI must show these capabilities as unavailable, not simulate success.
- A network test must prove the profile makes no unexpected outbound connection.

### ALPHA_CONNECTED

- Enabled only when a verified ALPHA API base URL is supplied by a trusted build/runtime configuration.
- Never fall back to `api.nexus.inc`, `nexus.inc`, an upstream relay, or an upstream artifact repository.
- TLS verification remains enabled. Redirects to unapproved origins are rejected for authenticated requests.
- Tokens are short-lived, audience-bound and revocable. Refresh tokens and provider secrets never enter renderer state, logs, URLs or crash reports.
- The client obtains identity and authorization from ALPHA Main Project contracts; it does not create local shadow accounts or billing state.
- Until a service contract is implemented and tested, the corresponding feature remains disabled.

## Required service contracts

| Contract | Owner | Minimum requirements | Release gate |
|---|---|---|---|
| Identity/device authorization | ALPHA Main Project | Device grant, PKCE where applicable, audience, expiry, revocation, MFA-ready policy | Positive and negative auth tests |
| API/streaming | ALPHA platform | Versioned schemas, request IDs, bounded payloads, rate limits, idempotency, cancellation | Contract and compatibility tests |
| Model registry | OMNIA | Model capabilities, provider availability, context limits, pricing metadata, policy tags | No unsupported model is advertised |
| Inference routing | OMNIA | Server-side provider keys, budget ceilings, quota checks, fail-closed routing | Secrets and cost-control tests |
| Task policy/approval | ALPHA QUEEN | Actor, action, workspace, arguments, risk, policy version, approver, expiry, decision | Denial and approval audit tests |
| Audit events | ALPHA Main Project | Immutable actor/action/result/time/request correlation, redaction | Tamper and redaction tests |
| Remote relay | ALPHA platform (later) | Mutual authentication, per-machine identity, leases, fencing, revocation | Threat model and abuse tests |
| Updates/artifacts | ALPHA-owned CI | Reproducible builds, signed artifacts, checksums, provenance, rollback | Signature and checksum verification |

## Client-side configuration contract

The ALPHA client must use an explicit ALPHA-owned configuration key and must not silently inherit upstream production defaults. Until the ALPHA endpoint is configured, connected mode is unavailable.

Proposed configuration names (not yet implemented):
- `ALPHA_API_BASE_URL`: HTTPS origin for ALPHA API.
- `ALPHA_UI_BASE_URL`: HTTPS origin for ALPHA web approval/account UI.
- `ALPHA_RUNTIME_PROFILE`: `local-only` or `connected`.
- `ALPHA_ALLOWED_API_ORIGINS`: exact allowlist used by the network boundary.
- `ALPHA_ENGINE_BINARY`: explicitly supplied, verified local engine binary.

These values are configuration, not credentials. Secrets must be supplied only through a server-side secret manager or protected OS credential store. Do not commit credentials or production URLs as guesses.

## Workbench security contract

Every privileged operation must carry a structured authorization request:
- authenticated actor and session (when connected);
- exact action and target resource;
- canonical workspace root and resolved paths;
- executable, argument vector and working directory (for process execution);
- explicit environment allowlist;
- network and credential permissions;
- risk classification, QUEEN policy version and decision provenance;
- approval expiry, cancellation and kill-switch state.

Enforce path containment after canonicalization; test symlinks, traversal, hard links where relevant, race/TOCTOU behavior and platform-specific path rules. Enforce process-tree termination and orphan cleanup on every supported OS. Never rely solely on UI confirmation or inherited environment markers.

## Upstream dependency retirement

The following must be replaced or disabled before an independent ALPHA release:
- `https://api.nexus.inc` and Nexus UI approval/account destinations;
- Nexus OAuth client IDs, device login and token refresh;
- Nexus model catalogue and provider/billing/team/connector routes;
- Nexus speech token endpoint;
- Nexus cloud sessions, remote relay, cloud secrets and remote control;
- `nexus-xyz/nexus` release artifact downloads and upstream update feeds;
- Nexus mobile associated domains, URL schemes, app groups, package IDs, bundle IDs and signing configuration where ALPHA owns the replacement.

Do not globally rename internal identifiers or migrate user data directories until compatibility and data migration tests exist. Do not remove upstream license/copyright notices.

## Release acceptance checklist

- [ ] Main Project service contracts and owners are documented and available.
- [ ] Local-only mode passes outbound-network denial tests.
- [ ] Connected mode contacts only explicitly allowlisted ALPHA origins.
- [ ] No upstream OAuth, API, relay, cloud, speech, update or artifact endpoints remain reachable in release builds.
- [ ] QUEEN policy is enforced server-side for every sensitive action.
- [ ] OMNIA provider credentials remain server-side; budgets and quotas fail closed.
- [ ] Workspace, process, environment, secret and cancellation tests pass on each supported OS.
- [ ] Desktop and mobile identifiers, domains, signing and update channels are ALPHA-owned and verified.
- [ ] License and third-party notices are complete.
- [ ] Desktop/mobile builds, typechecks, tests, dependency scans and packaged install tests pass.
- [ ] Security review, SBOM, artifact signatures and rollback procedure are recorded.
- [ ] Founder approves production configuration, merge, private repository migration and public release.

## Current implementation truth

This is a target contract, not an implementation report. At creation time, the source still contains upstream Nexus Gateway defaults and identity/configuration identifiers. No ALPHA Gateway, identity service, OMNIA runtime adapter, QUEEN authorization middleware, ALPHA relay or ALPHA release pipeline is proven by this document. Do not mark any checklist item complete without evidence.
