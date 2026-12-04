# Changelog

## Desktop 0.4.8 — Local-only TV connections and reliable WGT installation

- Restrict Remote API pairing and manual TV probes to private/local IPv4 ranges; verify that the device-info response identifies a Samsung TV.
- Allow pairing cancellation to invalidate pending token reads and stale connection attempts.
- Confirm the Remote API socket is still connected after device-store persistence before reporting the UI as connected.
- Use a single-instance Electron lock to prevent duplicate processes from racing over the local device database.
- Preserve damaged device-store files and report corruption instead of silently treating the database as empty.
- Keep TV discovery available when the local device database cannot be read.
- Prefer the active TV's SDB serial when refreshing the developer-device selector and clear stale selectors on SDB errors.
- Reuse already-online SDB connections; check for online state even if the `sdb connect` command returns an already-connected error.
- Correctly wrap the full Tizen batch command for `cmd.exe /s /c`, preserve paths with spaces and reject shell expansion characters.
- Add regression coverage for local-only endpoints, cancelled pairing, damaged storage, existing SDB transports and Windows batch quoting.

## Desktop 0.4.7 — Verified SDB readiness and durable device storage

- Wait for the target TV to appear as an online SDB device before reporting a successful developer connection.
- Retry transient SDB device-list errors during the connection window and report offline/unauthorized states explicitly.
- Block WGT install, launch, uninstall and app-list commands unless the selected serial is currently online.
- Validate SDB serial values before passing them to command-line tools.
- Avoid silently selecting an unrelated TV when more than one SDB device is connected.
- Serialize device-store reads and atomic writes to prevent lost first-run devices and temporary-file collisions.
- Add regression tests for delayed SDB readiness, unauthorized/offline devices, invalid serials and concurrent encrypted-device saves.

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
