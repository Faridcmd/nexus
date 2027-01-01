# ALPHA Capability and Dependency Matrix

Status: repository inspection only. No application source code, runtime configuration, credentials, or production systems changed by this assessment.

## Evidence inspected on branch
- `Cargo.toml`
- `apps/desktop-next/package.json`
- `apps/desktop-next/scripts/get.mjs`
- `apps/desktop-next/docs/ARCHITECTURE.md`
- `apps/mobile/package.json`
- `apps/cli/Cargo.toml`
- `packages/kit/package.json`
- `crates/nexus-host/Cargo.toml`
- `crates/nexus-workbench/Cargo.toml`
- `docs/ALPHA_ENGINEERING_ADOPTION_PLAN.md`

## Capability matrix

| Capability | Evidence in source | ALPHA disposition | Status |
|---|---|---|---|
| Desktop shell and browser-capable UI | Electron + React app in `apps/desktop-next` | Rebrand and adapt as a developer-workbench surface; preserve process boundaries | Reusable foundation; not yet adapted |
| Local coding sessions | `nexus-workbench`, `nexus-host`, local agent crates | Evaluate for OMNIA execution adapters and QUEEN-approved task execution | Reusable foundation; needs threat-model and integration tests |
| Agent/provider abstractions | `nexus-agents`, `nexus-providers`, `nexus-local-agents` | Map provider adapters behind OMNIA; do not make Nexus subscription assumptions part of ALPHA | Adapt |
| Terminal, files, diffs, browser and session logs | Workbench and desktop architecture | Candidate workbench tools; require permission model and audit trail | Reusable foundation; security review required |
| Mobile companion | Expo app in `apps/mobile`; calls go through `@nexus/kit` | Reuse UI and device patterns only after replacing Gateway-dependent services | Partial; backend blocked |
| CLI | Rust CLI in `apps/cli` | Adapt for ALPHA-owned commands and local project operations | Partial; Gateway commands blocked |
| Shared TypeScript kit | `packages/kit` describes itself as a typed Gateway client | Extract only neutral protocol/types/helpers; replace Gateway-specific client layer | Partial; requires separation |
| Credential handling | `nexus-credentials`, OS keyring dependencies, secrets guide | Reuse concepts after independent review; ALPHA secrets must remain server-side or in OS secure storage | Needs security review |
| Agent memory | `nexus-agent-memory` and workbench memory | Evaluate as a local/session memory component; do not replace ALPHA's authoritative user memory/data governance | Adapt |
| Remote/cloud machines and synchronized sessions | `nexus-remote`, Gateway relay references | Do not activate until ALPHA-owned backend, identity, authorization, relay and audit are implemented | Blocked by Gateway |
| Organization, billing, plans and product commands | CLI feature comments and architecture reference Gateway runtime manifests | Keep ALPHA Main Project as source of truth; implement through existing ALPHA services only | Do not duplicate; Gateway-dependent parts blocked |
| App update/distribution | Desktop updater and upstream workflow artifacts | Replace upstream artifact/release assumptions before distributing an ALPHA build | Blocked pending release design |

## Critical dependency findings

1. **The Gateway is not included in this repository.** Desktop, mobile and CLI contain client-side integrations for it. A fork alone cannot provide Nexus-hosted authentication, organization services, cloud sessions, billing, or product manifests.
2. **Desktop engine bootstrap is tied to upstream GitHub.** `apps/desktop-next/scripts/get.mjs` declares `REPO = 'nexus-xyz/nexus'` and downloads the engine artifacts built by that repository's workflows. This must be replaced with a verified ALPHA build/release path or a documented local build path before an ALPHA desktop build can be considered independent.
3. **Mobile is Gateway-coupled.** Its package description and kit architecture identify `@nexus/kit` as the Gateway client. Mobile screens may be reusable, but live account/session functions need ALPHA-owned APIs.
4. **CLI includes Gateway-dependent functions.** Local agent/session components may be reusable, but sign-in, cloud sessions, team settings and dynamically supplied product commands need replacement or explicit removal from the ALPHA scope.
5. **The workbench can be evaluated separately from the hosted service.** The Rust workbench and host expose local agent/session functionality, but must be reviewed for command execution, filesystem boundaries, process isolation, credential delivery, and authorization before any ALPHA use.

## Security and engineering gates before implementation

- Inspect the full source tree and all workflow/release files, including artifact download/upload paths.
- Map every Gateway URL, token, identity, organization, billing, cloud-machine and relay call.
- Review terminal command approval, workspace access, symlink/path traversal, child-process lifecycle, MCP/plugin execution, credential storage, IPC, mobile pairing, update signing and telemetry.
- Inventory direct and transitive dependencies plus NOTICE/license files and assets. Keep the upstream MIT copyright/permission notice and all third-party notices.
- Confirm that no build script silently downloads executable artifacts from the upstream project.
- Establish an ALPHA-owned API contract and threat model before wiring any live provider or account service.
- Add tests for denied-by-default permissions, explicit approvals, audit events, secret redaction, process termination and data isolation.

## Work sequence

1. Complete file-tree, workflow, dependency and license inventory.
2. Produce a Gateway endpoint and feature-dependency register.
3. Define ALPHA interfaces: QUEEN policy/approval, OMNIA provider and execution adapters, JARVIS user-facing assistant.
4. Implement one isolated local-only workbench slice with no hosted Gateway dependency.
5. Add security and regression tests; run checks in CI or a controlled development environment.
6. Only after evidence exists, propose a reviewed integration with the ALPHA Main Project.

## Verification limits

This document is based on source files fetched from the GitHub branch. No build, test suite, static analysis, dependency audit or runtime execution has been run in this environment. Therefore no implementation or test-pass claim is made.
