# Changelog

## Desktop 0.4.6 — Remote API compatibility and connection reliability

- Try the secure Samsung Remote API on port 8002 first and automatically fall back to port 8001 only when the secure WebSocket handshake cannot open.
- Keep the first-pairing approval timeout separate from the network handshake timeout, so a supported endpoint can wait for the user to approve the TV prompt.
- Prevent stale socket events from overriding a newer connection and report which endpoint closed.
- Wait for the encrypted pairing-token save to finish before the connection IPC resolves and the UI reloads saved TVs.
- Increase discovery probe timeouts for slower responses from older televisions and cap device-info responses.
- Make the one-click launcher repair an incomplete dependency installation before starting Electron.
- Add regression tests for secure-to-legacy fallback and for not switching endpoints after the TV has opened the pairing session.

## Desktop 0.4.5 — Explicit pairing and calmer first run

- First-time TV discovery no longer starts pairing automatically; the user explicitly chooses Connect and pair.
- Automatically reconnect only devices with a previously saved successful pairing.
- Defer Tizen Studio detection and SDB connection until the optional custom-app section is opened.
- Recheck SDB when the optional section is reopened, and retry after Developer Mode is enabled.
- Prevent a stale disconnect event from interrupting a new pairing attempt.
- Improve retry and network-discovery guidance, including guest Wi-Fi isolation and firewall hints.
- Expand UI contract assertions for the pairing consent and optional SDB flow.

## Desktop 0.4.4 — Guided TV connection

- Replaced the first-run connection controls with a three-step guide: same network, discover/select TV, approve pairing.
- Made automatic network discovery the primary action and moved manual IP entry to a fallback disclosure.
- Hid remote-control keys until pairing is complete and surfaced clear waiting, success and retry guidance.
- Separated remote control pairing from optional Developer Mode / SDB setup for installing WGT apps.
- Detects the PC IP address on the TV's subnet and adds a one-click copy action.
- Added a one-click Windows launcher that installs desktop dependencies on first start.
- Added UI and preload bridge contract assertions for the guided connection flow.

## 0.2.0 — Graphite Liquid Glass UI

- Replaced the previous flat dark dashboard styling with a graphite Liquid Glass visual system.
- Added subtle ambient lighting, translucent surfaces, restrained blur, inner highlights and soft depth.
- Reworked navigation, metrics, device panel, library rows, settings, dialogs and toasts.
- Applied circular or pill geometry to every interactive button.
- Added local Lucide SVG icons and optional Material Symbols Rounded icon font.
- Added icon pack preference persistence and automatic local icon fallback when Google Fonts are unavailable.
- Improved mobile navigation and responsive layout; respects `prefers-reduced-motion`.
- No UI framework or paid component library added; no npm runtime dependencies added.
