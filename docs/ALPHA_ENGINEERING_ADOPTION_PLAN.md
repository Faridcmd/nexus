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

## Product identity migration policy

The desktop-facing product label is ALPHA INTELLIGENCE ∞. The first branding pass updates the Electron package `productName` and description, renderer document title, packaged application display name, and user-facing macOS permission descriptions. The mobile app's Expo display name, user-facing permission descriptions, and package description have now also been changed to ALPHA INTELLIGENCE ∞ / ALPHA.

This is intentionally **not** a global text replacement. Keep the upstream MIT copyright/license and third-party notices intact. Keep source-provenance references and upstream compatibility identifiers (including `NEXUS_*` environment/config keys, upstream API hosts, legacy data paths, protocol scheme, bundle/app identifiers, and package-internal names) until each is mapped to a safe ALPHA-owned replacement with migration and compatibility tests. Do not remove or rewrite upstream attribution to imply original authorship.

Completed in the current branch: desktop package/product title, renderer document title, installer display name and permission copy; mobile Expo display name, permission copy and package description; shortcut-panel headings/actions; sign-in headings and API-key guidance; required-notice tooltip; onboarding references; global-shortcut labels; and the desktop wordmark component. The wordmark now uses live ALPHA text rather than the inherited vector glyphs. The mobile Siri/Shortcuts display titles now say Ask ALPHA / Open ALPHA. These source edits have not yet been built or visually tested.

Remaining identity work: replace the inherited desktop/mobile icon artwork with approved ALPHA assets; audit all remaining renderer surfaces and update channels; map installer/bundle IDs and deep-link schemes before any compatibility migration; and replace external Nexus legal/account/API endpoints only after ALPHA-owned services and legal pages exist. Some remaining “nexus” strings are intentionally retained as technical identifiers or names of the upstream Gateway-backed agent/service (for example internal server IDs, protocol types, app schemes, package names, and legacy API hosts). They are not ALPHA product branding and must not be renamed blindly. Continue with complete-file, reviewable edits and tests; no global rename or data-directory migration is authorized by this branding pass.


## Subsequent ALPHA-facing cleanup

The branch README has been replaced with an ALPHA foundation overview that explicitly records the fork lineage, inherited components, missing Gateway/API, unimplemented ALPHA integrations and uncompleted validation. It does not present inherited features as completed ALPHA services.

The mobile privacy-consent explanations and desktop privacy explanations now identify ALPHA as the application. The mobile and desktop About screens explicitly label inherited Nexus-hosted privacy/terms pages as **legacy service** documents and state that they are not ALPHA policies. Their destinations remain unchanged because no ALPHA-owned legal/support website has been verified; do not silently redirect users to invented URLs.

The built-in desktop “Nexus” bot, its budget, and its run history remain upstream service identities in the current code. They must not be relabelled as ALPHA QUEEN or JARVIS until their backend contracts, policy enforcement, data ownership and behavior have been replaced and tested. ALPHA's own assistant identities must not inherit upstream service semantics by changing labels alone.

Validation status remains unchanged: source edits are committed, but no desktop/mobile build, typecheck, unit suite, packaged install, runtime network-isolation test or security audit has been executed in this environment.

## Independent runtime contract

A dedicated target contract now records the required ALPHA runtime profiles, service ownership, security boundaries, upstream retirement list and release acceptance gates:

- `docs/ALPHA_INDEPENDENT_RUNTIME_CONTRACT.md`

This is a specification only. It does not create an ALPHA Gateway or claim that identity, OMNIA, QUEEN enforcement, relay, release infrastructure or network isolation has been implemented. The current source still contains upstream Nexus defaults. Do not enable connected mode until ALPHA-owned endpoints and server-side authorization exist; do not remove upstream compatibility identifiers without migration tests.



## Desktop host security review

A source-backed review of the Electron utility host, RPC dispatch, folder trust, remote control and speech path is recorded in:

- `docs/ALPHA_DESKTOP_HOST_SECURITY_REVIEW.md`

The review identifies authorization-boundary gaps and Gateway dependencies that must be addressed before ALPHA QUEEN governance or independent runtime claims. It is a static review only; runtime tests, builds and security scans remain NOT TESTED. The next implementation slice is a complete privileged-operation inventory and a fail-closed policy boundary, not a cosmetic endpoint rename.

## Desktop host operation boundary matrix

The source-derived method-by-method authorization, project scope, logout/revocation requirements, and implementation sequence are tracked in [ALPHA Desktop Host Operation Boundary Matrix](./ALPHA_DESKTOP_HOST_OPERATION_BOUNDARY_MATRIX.md). This is an audit/design artifact only; runtime authorization is not yet implemented or tested.

## Desktop IPC validation review

The process-boundary review of Electron IPC, renderer-host MessagePorts, and main-host messages is documented in [ALPHA Desktop IPC Validation Review](./ALPHA_DESKTOP_IPC_VALIDATION_REVIEW.md). It records existing origin/window protections, runtime-schema gaps, connection lifecycle requirements, and a negative-test matrix. Static review only; runtime validation remains NOT TESTED.
