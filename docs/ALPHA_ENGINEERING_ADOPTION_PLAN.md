# ALPHA Engineering Adoption Plan

Status: discovery baseline; no production integration or release approval.

## Objective

Evaluate the complete Nexus codebase as a technical foundation for an independently governed ALPHA developer-workbench capability. Preserve upstream license notices and third-party attribution. Product branding may be redesigned, but provenance and required notices must not be falsified or removed.

## Repository baseline observed

- Desktop: `apps/desktop-next` (Electron + React; browser-capable page).
- Mobile: `apps/mobile` (Expo / React Native).
- CLI: `apps/cli` (Rust).
- Shared TypeScript client: `packages/kit`.
- Rust workspace: `crates/*`, including agent, provider, credentials, memory, client, protocol, host, and workbench components.
- CI, release workflows, docs, protocol definitions, plugins and security/leak checks live in the repository.
- Desktop, CLI and mobile clients communicate with a separate Nexus Gateway. The Gateway service is not included in this repository; copying this repository does not provide that hosted service or its API entitlements.
- Root LICENSE declares MIT and requires retaining the copyright and permission notice. Third-party dependencies and assets may have separate terms and must be inventoried independently.

## ALPHA target architecture

- ALPHA QUEEN: product-level orchestration, policy and human-approval authority.
- OMNIA: shared reasoning/execution abstraction, with provider adapters and explicit cost controls.
- JARVIS: Founder/personal assistant surface, not a second orchestration authority.
- Developer Workbench capability: sessions, terminal, file/diff review, project grouping, agent adapters, mobile companion and CLI.
- Existing ALPHA Main Project remains authoritative for product identity, user accounts, billing, data governance and release controls. Do not duplicate its database, auth or billing systems.

## Work plan

1. Complete repository inventory: source paths, workflows, tests, build matrix, protocols, external services, assets and license notices.
2. Build a capability matrix: reusable as-is, adapt, replace, blocked by hosted Gateway, or reject.
3. Threat-model process execution, terminal access, workspace permissions, credentials, remote machines, update/signing, IPC and mobile pairing.
4. Define provider-neutral interfaces and map them to ALPHA QUEEN / OMNIA / JARVIS responsibilities.
5. Implement in isolated, reviewable slices on this branch only. Keep upstream attribution and dependency notices.
6. Run existing checks plus security, dependency, secret-scanning, platform and regression tests.
7. Prepare a reviewed integration PR to the ALPHA Main Project only after compatibility and security evidence exists.

## Guardrails

- No changes to the upstream repository or ALPHA Main Project from this branch.
- No public deployment, paid service activation, credential rotation, production data/configuration changes, destructive migration, or merge to a protected main branch without explicit Founder approval.
- Never commit secrets, customer data, private keys or live credentials.
- Do not claim a hosted integration works unless its service endpoint, authorization, tests and operational ownership are verified.
- Keep statuses evidence-based: Implemented & tested / Connected awaiting authorization / Partial / Planned / Unavailable.
- A later transfer to a separate private GitHub repository is an ownership/visibility operation; it does not erase fork ancestry or historical public visibility. Verify GitHub's current transfer/import behavior before attempting it.

## Immediate next gates

- Finish inventory and license/dependency review.
- Identify which functions depend on Nexus Gateway and estimate a self-hosted or ALPHA-native replacement boundary.
- Confirm target private repository owner before any repository transfer/import.
