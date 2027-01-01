<p align="center">
  <strong>ALPHA INTELLIGENCE ∞</strong>
</p>

<p align="center"><strong>Beyond Intelligence. Beyond Limits.</strong></p>

<p align="center">
  <em>Independent ALPHA workbench foundation — desktop, mobile and command-line surfaces.</em>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-111113?style=flat-square" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/status-foundation%20in%20adaptation-111113?style=flat-square" alt="Foundation in adaptation">
</p>

---

## What this repository is

This repository is being adapted into a technical foundation for **ALPHA INTELLIGENCE ∞**. It contains inherited desktop, mobile, command-line, Rust workbench and TypeScript-kit code. The goal is to reuse suitable engineering foundations while replacing product-facing identity and integrating them with ALPHA's own services and governance.

**This is not yet a completed or independently deployable ALPHA product.** Branding work has begun, but important upstream service dependencies, release infrastructure, application identifiers, icons, security boundaries and integration tests remain.

## Product architecture

ALPHA's intended authority boundaries are:

- **ALPHA QUEEN** — central policy, governance, approvals and coordination authority.
- **OMNIA** — shared model/provider abstraction and controlled execution layer.
- **JARVIS** — personal assistant experience operating within ALPHA's permissions; not a competing orchestration authority.
- **ALPHA Workbench** — desktop/mobile/CLI interaction surfaces for approved local work and agent sessions.
- **ALPHA Main Project** — source of truth for product identity, user accounts, authorization, persistent user data, billing, quotas and audit governance.

The workbench must not create a second user database, billing ledger or independent privileged identity system. Any future service integration must use an explicit, authenticated ALPHA-owned contract and enforce QUEEN policy on the server side.

## Current adaptation status

| Area | Status |
|---|---|
| Product-facing desktop and mobile labels | Partially adapted to ALPHA |
| ALPHA architecture and dependency documentation | Added |
| Desktop local-workbench isolation | Under security review; not proven offline |
| Independent ALPHA Gateway/API | Not implemented |
| ALPHA identity and authorization integration | Not implemented |
| OMNIA provider/model routing integration | Not implemented |
| QUEEN approval enforcement for every privileged action | Not implemented |
| ALPHA-owned release/update infrastructure | Not implemented |
| Final app icons, bundle IDs and deep links | Not migrated |
| Full build, runtime, security and platform validation | Not completed |

Do not interpret inherited capabilities as active ALPHA integrations. Gateway-backed cloud sessions, account services, provider credentials, speech, remote control, updates and billing remain upstream-dependent until explicitly replaced and tested.

## Development principles

1. Preserve existing architecture and data until a reviewed migration proves a replacement safe.
2. Keep privileged actions fail-closed and require server-side authorization.
3. Treat local execution, file access, process lifecycle, network access and credentials as separate security boundaries.
4. Never claim an integration, test, build or release is complete without recorded evidence.
5. Keep paid services, production changes, credential changes, public releases and destructive operations behind explicit Founder approval.
6. Retain all applicable copyright, MIT permission, third-party license and attribution notices.

## Repository lineage and licensing

This is an adaptation of the public [Nexus repository](https://github.com/nexus-xyz/nexus), maintained here as a fork while ALPHA-specific work is evaluated. The project name and product experience are being changed; this does not erase the source history or transfer authorship of inherited code.

The repository's [MIT license](LICENSE), [NOTICE](NOTICE), third-party license files and applicable upstream attribution must remain intact. Review those files before redistribution.

## Project documents

- [ALPHA engineering adoption plan](docs/ALPHA_ENGINEERING_ADOPTION_PLAN.md)
- [Capability and dependency matrix](docs/ALPHA_CAPABILITY_AND_DEPENDENCY_MATRIX.md)
- [Gateway dependency register](docs/ALPHA_GATEWAY_DEPENDENCY_REGISTER.md)
- [Local workbench first slice and security findings](docs/ALPHA_LOCAL_WORKBENCH_FIRST_SLICE.md)

## Readiness

This branch is an engineering adaptation workspace, not a release channel. No production deployment or public ALPHA release is authorized by the presence of this code.
