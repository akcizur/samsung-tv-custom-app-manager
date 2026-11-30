# Samsung TV Manager — Desktop v0.4.1

Windows desktop companion for Samsung Tizen TVs. The repository contains the complete editable Electron source in `desktop/` alongside the existing web/SDB manager.

## What the app handles automatically

- On startup, reconnects to the most recently used TV when it is reachable.
- If no saved TV is available, searches the local private IPv4 subnet and SSDP announcements for Samsung TVs.
- Fills the TV address automatically and starts the Samsung Remote API connection when exactly one TV is found.
- Detects the local PC IPv4 address for Samsung Developer Mode setup.
- Detects installed SDB and Tizen CLI tools, then attempts SDB connection after the TV is connected.
- Stores approved pairing tokens encrypted using Windows-backed Electron `safeStorage`.

## Features

- Samsung Remote Control WebSocket on port `8002` (`wss://`): navigation, OK, Back, Home, Menu, Source, Volume, Mute, Channel, playback and Power.
- TV diagnostic probe through `/api/v2/`.
- Local network discovery using SSDP and bounded IPv4 subnet probing.
- Tizen CLI / SDB detection, `sdb connect`, device list, WGT installation, app launch, uninstall and app list.
- Czech and English interface, local-only operation, no cloud account or telemetry.

## Compatibility

Target device: Samsung UE50RU7092, 2019, Tizen 5.0. Remote control requires the TV and computer to be on the same local network. First remote pairing requires approval on the TV screen. The desktop app does not bypass this TV-side permission.

| Channel | Port | Purpose |
|---|---:|---|
| Samsung Remote API | 8002/TLS WebSocket | Remote-control commands and pairing |
| TV device information | 8001/HTTP | Discovery and diagnostics |
| SDB | 26101/TCP | Developer-mode device connection |

The TV may use a self-signed certificate for its local secure WebSocket. The app allows that certificate for the explicitly discovered/user-selected local TV connection. Use a trusted private LAN; do not expose TV ports to the Internet.

## Run from source

Requirements: Windows 10/11 x64, Node.js 24 and npm.

```powershell
cd desktop
npm install
npm test
npm start
```

## Build Windows EXE

```powershell
npm install
npm test
npm run dist:win
```

Outputs in `dist/`:

- `Samsung TV Manager-0.4.1-x64.exe` — NSIS installer
- `Samsung TV Manager-0.4.1-portable.exe` — portable executable

GitHub Actions also builds both files and publishes them as a workflow artifact.

## Developer Mode / app installation

Remote control and developer access are separate features. For application installation, Samsung requires a one-time TV-side setup:

1. Open **Apps** on the TV and enter `12345` on the remote.
2. Enable **Developer Mode** and enter the PC IPv4 address displayed in the desktop app.
3. Restart the TV.
4. Allow the first SDB connection/installation prompt on the TV where requested.
5. Install Tizen Studio with the Samsung TV Extension and a valid certificate profile. The app detects existing tools; it does not silently accept SDK licences or manufacture signing credentials.

After this one-time setup, the app automatically attempts SDB connection when the TV is connected. Select a signed `.wgt` package to install it.

## Security and limitations

- TV-side pairing approval and Developer Mode cannot be silently enabled by a third-party desktop app.
- Tizen Studio and a valid signing certificate profile are required for WGT installation.
- The app does not provide root access, bypass app signatures, or modify hidden service menus.
- Power and some key codes can be firmware-dependent. Power-on from full shutdown is not guaranteed.
- First physical pairing and WGT installation still need testing on the target TV.

## Development

```powershell
npm test
npm start
```

Main process: `src/main.js` and `src/lib/`. Sandboxed CommonJS preload bridge: `src/preload.js`. UI: `src/ui/`. Tests: `test/`.
