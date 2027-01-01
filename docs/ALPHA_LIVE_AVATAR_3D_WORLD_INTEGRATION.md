# ALPHA Agent Ecosystem — LiveAvatar + Unreal 3D World Integration

Status: architecture and implementation preparation only. No provider is connected, no API key has been supplied, no avatar session has been started, and no Unreal project has been built or run.

## Objective

Prepare one governed shared path for ALPHA QUEEN, JARVIS and every existing ALPHA Console, AI Council/committee, live-meeting and other section agent to appear with its own identity in ALPHA NEXUS:

- LiveAvatar (HeyGen) supplies a live, lip-synced video avatar stream.
- LiveKit supplies the real-time WebRTC room and agent transport where required.
- ALPHA's existing agent registry/orchestrator remains authoritative; QUEEN, JARVIS and each existing agent retain distinct identity, role, memory scope, tools, voice/presentation profile and permissions.
- Unreal Engine supplies the interactive 3D environment, camera, spatial audio, lighting, world interaction and optional MetaHuman character.
- The ALPHA web/mobile shell provides the user entry point and session controls.

This is an integration target, not a claim that any of these services are active.

## Important product distinctions

1. HeyGen's legacy Interactive Avatar / Streaming Avatar API is retired. New work must target LiveAvatar, its own API host, keys and SDK. Do not use `@heygen/streaming-avatar` or legacy `api.heygen.com/v1/streaming.*` endpoints.
2. HeyGen video-generation features and LiveAvatar real-time sessions are separate products. Existing HeyGen API keys, plans, credits, avatars and voices must not be assumed to transfer to LiveAvatar.
3. LiveAvatar produces a real-time video avatar. It does not automatically create a rigged, freely walking Unreal 3D MetaHuman.
4. For a true in-world 3D body, use an Unreal MetaHuman or other licensed rigged character driven by a separate animation/lip-sync pipeline. LiveAvatar can initially appear as a live video surface/portal/display inside the 3D world, or as a browser overlay. Do not claim that a 2D video stream is a native 3D character.

## Target architecture

```
User microphone / text
        |
        v
ALPHA NEXUS Web / Mobile / Unreal Pixel Streaming client
        |
        +---- ALPHA session backend (server-side auth, short-lived tokens)
        |          |
        |          +---- Existing ALPHA agent registry + per-agent policy + conversation orchestration
        |          |
        |          +---- OMNIA provider/voice adapter (disabled until Founder budget approval)
        |
        +---- LiveAvatar session token -> LiveAvatar / LiveKit WebRTC video + audio
        |
        +---- Unreal Pixel Streaming WebRTC -> interactive 3D world
                     |
                     +---- optional in-world LiveAvatar video panel / portal
                     |
                     +---- future MetaHuman animation bridge (separate workstream)
```

The selected existing ALPHA agent remains the conversational authority for its session. The shared avatar layer resolves its canonical agent ID to the existing identity/profile and must never duplicate or merge agents. LiveAvatar is presentation/streaming, not an independent agent or source of permissions.

## Integration choices

### A. First demonstrable path: browser + LiveAvatar

- Use the maintained `@heygen/liveavatar-web-sdk` package, not the retired Streaming Avatar SDK.
- Backend creates the session token using `POST https://api.liveavatar.com/v1/sessions/token` with the LiveAvatar API key.
- Backend starts the session through the documented LiveAvatar lifecycle and returns only the short-lived client/session data needed by the browser.
- Never expose the LiveAvatar API key to the renderer, mobile app, URL, logs or Git.
- Use sandbox mode for initial smoke tests where supported. Sandbox is limited and must not be confused with production readiness.
- Prefer LITE mode when the existing ALPHA agent / OMNIA stack owns speech recognition, model choice, policy and voice. FULL mode delegates more of the conversational pipeline to LiveAvatar and is not the default ALPHA architecture.
- Handle microphone permission, interruption, reconnect, session expiry, stop/end, error events and explicit user consent.

### B. Real-time agent transport

- Evaluate the official LiveKit Agents LiveAvatar plugin for Python as a supported adapter path.
- Keep all agent credentials in server-side secret storage.
- Define an ALPHA-owned adapter interface so LiveAvatar can be replaced without changing QUEEN policy or the user database.
- No model inference, paid voice, paid streaming or paid cloud session may be enabled without explicit Founder budget approval.
- Record provider state as Planned / Connected awaiting authorization / Implemented & tested only when evidence supports it.

### C. Unreal Engine 3D environment

- Use Unreal Engine 5.x as the 3D runtime target; exact engine version and plugin compatibility must be confirmed before implementation.
- Use Epic Pixel Streaming to deliver the interactive Unreal scene to supported web/mobile browsers over WebRTC.
- Initial integration should compose the Unreal Pixel Streaming view and LiveAvatar WebRTC video in the ALPHA web experience. This is the lowest-risk route to a live avatar in a 3D environment.
- For an in-world video portal/screen, pass a controlled video texture or browser surface into the scene only after validating the chosen Unreal media/WebRTC plugin on the target engine version.
- A direct LiveAvatar-to-Unreal native WebRTC ingest path is NOT VERIFIED. Do not invent a plugin or claim direct compatibility.
- For full-body native 3D representations of ALPHA agents, create/use properly licensed MetaHuman/rigged characters and map each to its canonical agent profile and implement a separate audio-driven facial animation, viseme, body animation and state-sync bridge. This is a distinct workstream from LiveAvatar.
- Keep Pixel Streaming signaling, TURN/STUN configuration, host security, session authorization and compute cost behind the ALPHA backend. Do not expose an unrestricted Unreal host.

## Security and governance

- No secrets in source, client bundles, app config, issue text, logs or commits.
- No use of Nexus Gateway credentials as ALPHA credentials.
- No duplicate identity, billing, user database or authorization service in this workbench fork.
- All session creation must be authenticated and authorized by ALPHA-owned server services.
- The selected agent's existing server-side policy and role permissions govern actions; avatar speech cannot bypass those controls or grant cross-agent authority.
- Add explicit microphone/camera consent, session stop controls, transcript/data retention policy and deletion behavior.
- Fail closed when auth, token minting, policy, quota or provider checks fail.
- Keep the feature disabled by default until approved credentials, budget, privacy review and runtime tests exist.
- No public deployment, paid activation, production config change, secret rotation or merge to protected branches without explicit Founder approval.

## Implementation sequence

1. **Discovery (safe/free):** inspect the ALPHA Main Project's existing auth, server functions, voice UI, meeting UI, provider registry and current LiveKit/LiveAvatar dependencies. Do not create duplicate modules.
2. **Contract (safe/free):** define typed provider-neutral interfaces keyed by canonical agent ID and authorized room/meeting context for avatar session create/start/stop, event stream, audio/video transport and error states. Resolve the roster from the existing Main Project registry; do not hard-code or duplicate it.
3. **Browser proof of concept (sandbox only):** add an isolated feature-flagged LiveAvatar adapter using sandbox mode, with server-only token minting. No production keys or paid sessions.
4. **Agent identity bridge:** route each session through the selected existing agent and its existing orchestration/OMNIA authority; do not let a managed FULL-mode agent silently replace ALPHA's agent brain or inherit another agent's identity.
5. **Unreal shell:** create or identify the existing Unreal project, confirm engine/plugin versions, then prove Pixel Streaming locally before cloud hosting.
6. **3D composition:** display the LiveAvatar stream as a controlled in-world portal/screen; test latency, audio routing, camera, mobile touch and reconnect.
7. **Native 3D character (later):** separately prototype MetaHuman animation and synchronization if a true spatial body is required.
8. **Verification:** typecheck, unit tests, sandbox session test, permission-denial tests, secret scan, network allowlist test, local Unreal packaging and mobile browser test.
9. **Release gate:** document costs, data retention, consent, provider terms, security results and rollback; request Founder approval before paid activation or deployment.

## Acceptance criteria

- Existing ALPHA agent registry/orchestrator remains authoritative; each selected agent retains its own conversation/policy authority and canonical identity.\n- The same existing agents can be surfaced in Console, Council/committee, live meetings and other existing sections without duplicate agent records.\n- Multi-agent scenes enforce participant authorization, turn-taking, identity separation and resource limits.
- API keys remain server-side; browser receives only short-lived scoped session credentials.
- Sandbox test is clearly labeled and cannot silently fall back to paid mode.
- Avatar can be started, interrupted, reconnected and stopped.
- No session is started without user consent and valid ALPHA authorization.
- Unreal world can be interacted with from the target browser/mobile client through Pixel Streaming.
- Any LiveAvatar-to-Unreal in-world video bridge is proven on the selected engine/plugin versions.
- No claim of a native 3D MetaHuman is made until its rig, animation and synchronization tests pass for the relevant agent profiles.
- All costs and external data retention are disclosed before production use.

## Primary technical references

- LiveAvatar developer documentation: https://docs.liveavatar.com/
- LiveAvatar Web SDK: https://github.com/heygen-com/liveavatar-web-sdk
- LiveKit LiveAvatar Agents plugin: https://docs.livekit.io/agents/models/avatar/plugins/liveavatar/
- LiveKit overview: https://docs.livekit.io/intro/about/
- Unreal Pixel Streaming: https://dev.epicgames.com/documentation/en-us/unreal-engine/pixel-streaming-in-unreal-engine
- Unreal Pixel Streaming overview: https://dev.epicgames.com/documentation/unreal-engine/overview-of-pixel-streaming-in-unreal-engine

## Evidence boundary

This document records a researched target architecture only. At the time of writing:

- LiveAvatar / LiveKit credentials: Not supplied.
- LiveAvatar session: Not started.
- Sandbox test: Not run.
- ALPHA Main Project integration: Not inspected in this task.
- Unreal project and engine installation: Not verified.
- LiveAvatar video ingest into Unreal: Not verified.
- MetaHuman animation bridge: Not implemented.
- Build, runtime, security and mobile tests: NOT TESTED.
