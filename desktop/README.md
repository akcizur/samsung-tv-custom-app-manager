# Samsung TV Manager — Desktop v0.4.8

Windows desktop companion for Samsung Tizen TVs. The complete editable Electron source is stored directly in this folder.

## Startup automation

- Detects local PC IPv4 addresses and chooses the adapter that shares a subnet with the selected TV for Samsung Developer Mode setup.
- Searches the local private network for Samsung TVs using SSDP and bounded IPv4 probes. Manual connections accept private/local IPv4 addresses only and verify the endpoint's Samsung device response.
- Automatically reconnects only a TV whose pairing was previously approved and saved.
- Shows a single explicit Connect and pair action after discovery; new pairing never starts automatically.
- If more than one TV is found, presents a device selector instead of connecting to an arbitrary device.
- Detects SDB and Tizen CLI only when the optional custom-app section is opened, then attempts SDB if a TV is already connected.
- Stores approved Samsung pairing tokens with Windows secure storage. The app preserves a damaged device database rather than silently replacing it.
- Allows an in-progress pairing attempt to be cancelled, prevents multiple app instances, and invalidates stale connection requests.

The first Samsung pairing still requires approval on the TV screen. Developer Mode must be enabled on the TV for SDB and app installation; no desktop app can safely or legitimately bypass those TV-side controls.

## Guided TV connection
The first connection is always user-confirmed. Automatic discovery can show a matching TV, but it does not open a new pairing request by itself. On later launches, the app only attempts automatic reconnection for a TV that has already been paired successfully. Developer tools and SDB checks are deferred until the optional custom-app section is opened.


The main screen is a three-step connection guide:

1. Connect the TV and PC to the same home router (Wi-Fi or Ethernet).
2. Select **Find TV on network**. If more than one TV is found, choose the correct one. If discovery cannot see the TV, expand the manual IP option and enter the address shown in the TV network settings.
3. Select **Connect and pair**. Keep the TV on and approve the remote-control permission prompt on its screen if one appears.

A successfully paired TV is saved locally. On later launches, the app checks the saved device and attempts to reconnect automatically. The remote control appears only after the TV approves the session. The app tries secure WSS on port 8002 first and falls back to WS on port 8001 only when the secure endpoint cannot complete its handshake.

### Optional: install custom TV apps

Remote control pairing and developer access are separate. To install `.wgt` packages, expand **I want to install my own apps** in the app:

1. On the TV, open **Apps → App Settings** and enter `12345`.
2. Turn Developer Mode on and enter the computer IP displayed by the app. The app selects the PC network adapter that shares the TV's subnet and can copy the IP to the clipboard.
3. Confirm and restart the TV.
4. The app attempts SDB automatically. If needed, use **SDB connect (waits for online device confirmation)** manually.

This is the standard Samsung TV development workflow; menu labels can vary by TV model and firmware. See [Samsung's TV device setup guide](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html).

## Features

- Samsung Remote API WebSocket: secure port 8002 first, automatic port 8001 fallback if the secure handshake cannot open: navigation, OK, Back, Home, Menu, Source, volume, mute, channel, playback and standby keys.
- Local network discovery with private IPv4 subnet bounds.
- SDB/Tizen CLI detection, verified online connection, device list, WGT installation, app launch/uninstall and app inventory request. Windows batch invocation preserves paths containing spaces.
- Czech and English UI with a dark graphite liquid-glass design.
- All buttons are pill-shaped or circular.

## Build and run

Requirements: Windows 10/11 x64, Node.js 24 and npm.

```powershell
cd desktop
npm install
npm test
npm start
```

Build the Windows installer (portable build is available separately):

```powershell
npm run dist:win
```

Outputs in `dist/`:
- `Samsung TV Manager-0.4.8-x64.exe` — Windows installer

Optional portable build: `npm run dist:portable`

## Target device

Initial target: Samsung UE50RU7092, 2019, Tizen 5.0. Remote control requires the PC and TV on the same local network. First pairing requires on-screen approval. App installation additionally requires Developer Mode, Samsung Tizen Studio/TV Extension and an authorized signing certificate. Physical verification on the target TV is still required.

## Security

- The renderer has context isolation enabled, Node integration disabled and sandbox enabled.
- The preload is a plain CommonJS script supported by Electron's sandboxed preload environment.
- Only allow-listed IPC methods are exposed through contextBridge.
- Pairing tokens are encrypted by Windows secure storage.
- The TV uses a self-signed local certificate on the Remote API; use a trusted private LAN and never expose TV ports to the Internet.
- The application does not root, unlock, patch or flash TV firmware and does not bypass package signing.

## Development

```powershell
npm test
npm start
```

Main process: `src/main.js` and `src/lib/`. Sandboxed CommonJS preload: `src/preload.js`. UI: `src/ui/`. Tests: `test/`.


## SDB reliability in 0.4.8

- The app waits for the selected TV to appear in `sdb devices` with state `device` before reporting a successful connection.
- Temporary SDB device-list errors are retried during the connection window.
- WGT install, run, uninstall and app-list actions are blocked for missing, offline or unauthorized SDB devices.
- If multiple TVs are attached, the manager prefers the current TV's serial and does not silently select an unrelated device.
- Device-store reads and writes are serialized safely; concurrent first-run saves no longer overwrite each other.


## Connection and installation reliability in 0.4.8

- First-time and saved-device connections are restricted to local IPv4 ranges. Manual probing verifies that the HTTP response identifies a Samsung TV instead of accepting any JSON endpoint.
- Pairing cancellation also cancels a connection that has not yet started because the saved token is being read.
- The application uses a single-instance lock so two desktop processes cannot race over the same token store or remote session.
- Device-store corruption is surfaced without overwriting the original file; manual TV discovery remains available. Failed writes leave the in-memory cache unchanged.
- SDB checks for an already-online target before issuing `sdb connect`. It waits for the selected serial to reach the `device` state.
- The Tizen batch command is correctly wrapped for `cmd.exe /s /c`; paths with spaces remain single arguments, while command-expansion characters are rejected.
