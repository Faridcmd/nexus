# ALPHA Gateway Dependency Register

Purpose: identify the Nexus-hosted services that a forked client still depends on.
Audience: ALPHA engineering and security reviewers.

Status: source review only. No Gateway requests, account sign-ins, or live credentials were used.

## Executive finding

The public Nexus repository contains clients and local execution components.
It does not contain the hosted Nexus Gateway implementation.
A fork therefore does not become an independent AI service by changing its branding.

ALPHA must choose an explicit boundary:
- **Independent ALPHA path (target):** replace Nexus identity, API, relay, cloud-session, billing, provider and organization services with ALPHA-owned services.
- **Temporary third-party client path (not the independence target):** use the public Nexus API only under its published third-party client rules and terms. Never identify an ALPHA build as an official Nexus client.

## Evidence and concrete dependencies

| Area | Source evidence | What remains dependent on Nexus | ALPHA action |
|---|---|---|---|
| Gateway base URL | `crates/nexus-client/src/config.rs` | Default URL is `https://api.nexus.inc` | Replace with explicit ALPHA configuration; fail closed if missing |
| Device sign-in | `crates/nexus-client/src/device.rs` | `POST /v1/auth/device`, `POST /v1/auth/token`; approval page is Nexus UI | Integrate with ALPHA identity and device authorization |
| API client | `crates/nexus-client/src/client.rs` | HTTP, streaming, retry and Gateway error behavior | Keep transport concepts where useful; define ALPHA API contract and compatibility tests |
| Model catalogue | `crates/nexus-client/src/models.rs` | `/v1/models` catalogue is Gateway-owned | OMNIA needs ALPHA-owned model registry and provider routing |
| Desktop bridge | `apps/desktop-next/docs/CORE-PROTOCOL.md` | Host bridge forwards authenticated protocol frames to Gateway | Preserve page/host separation; replace remote endpoint and token issuer |
| Mobile | `apps/mobile/README.md`, `packages/kit/package.json` | Phone app calls Gateway through `@nexus/kit` | Keep reusable UI and neutral types; replace Gateway client |
| Remote machine relay | `crates/nexus-remote/src/relay.rs` | WebSocket relay and cloud machine routing | Do not enable until ALPHA owns relay, machine identity, authorization and audit |
| CLI and product features | `apps/cli/Cargo.toml`, `crates/nexus-client/src/lib.rs` | Sign-in, billing, teams, providers, connectors and dynamic product routes | Keep only local CLI features until ALPHA APIs exist |
| Desktop engine distribution | `apps/desktop-next/scripts/get.mjs` | Downloads binaries from `nexus-xyz/nexus` workflow artifacts | Build from this checkout or verified ALPHA-owned CI artifacts |
| Mobile release identity | `apps/mobile/app.config.ts` | Environment-based app/store identifiers; defaults are intentionally unbranded for forks | Create ALPHA-owned app IDs and signing pipeline only after approval |

## Third-party API constraints discovered in the fork guide

The repository's `docs/guides/forks.md` says:
- Third-party clients must use their own client identity. They must not send an official Nexus client ID.
- A registered fork receives only its allowed third-party scopes.
- Third-party tokens do not grant administration, billing, provider keys, invitations or token management.
- The guide says third-party tokens cannot use cloud machines and therefore cannot call the `/v1/sessions` routes today.
- Third-party use is subject to Nexus Customer Terms and Acceptable Use Policy.
- A client must not imply that Nexus made or endorses it.

These restrictions make the public Nexus Gateway unsuitable as ALPHA's long-term control plane.
Do not attempt to bypass scopes or reuse official client credentials.

## Recommended ALPHA service boundary

| ALPHA owner | Responsibility | Required controls |
|---|---|---|
| ALPHA Identity | User/device sign-in, sessions, organizations and roles | Short-lived tokens, revocation, MFA-ready design, audit |
| ALPHA API | Versioned REST and streaming contracts | Schema validation, rate limits, idempotency, request IDs |
| OMNIA | Provider adapters, model selection, routing and cost accounting | Server-side credentials, quotas, budget ceilings, fail-closed routing |
| ALPHA QUEEN | Policy decisions, task orchestration and approval gates | Deny by default for sensitive actions; human approval; kill switch |
| Workbench Host | Local agent execution, files and terminal | Workspace allowlists, process isolation, command approvals, audit |
| ALPHA Relay (later) | Optional remote-machine transport | Mutual authentication, per-machine identity, leases, fencing and revocation |
| ALPHA Mobile | Mobile user interface and device companion | ALPHA API only; device binding and least privilege |

Do not create a second ALPHA billing, user database or authorization system inside this fork.
The ALPHA Main Project remains the source of truth for those product services.

## Implementation order

1. Keep the existing Nexus Gateway client isolated behind an adapter boundary.
2. Define ALPHA API interfaces without hardcoding production hosts or credentials.
3. Build local-only workbench mode first. It must not require sign-in or call Nexus services.
4. Replace model catalogue and provider routing through OMNIA.
5. Replace user/device sign-in through ALPHA Identity.
6. Replace mobile and remote relay integrations only after the corresponding ALPHA endpoints and security tests exist.
7. Replace engine artifact downloads with ALPHA-owned reproducible CI artifacts.
8. Remove or disable every remaining Nexus-hosted route from ALPHA release builds.
9. Verify by network tests that release builds contact only approved ALPHA endpoints.

## Verification limits

This register is based on the source files listed above and the fork guide.
No service endpoint was contacted. No OAuth client was registered.
No build, test suite, dependency audit or runtime network test has been run.
No production or ALPHA Main Project files were changed.
