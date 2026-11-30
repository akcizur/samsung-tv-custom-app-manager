# Samsung TV Manager — Desktop v0.4.0

Editable Windows desktop companion for Samsung Tizen TVs.

## Features
- Samsung Remote Control API over secure local WebSocket on port 8002.
- First pairing confirmed on the TV; saved token encrypted with Windows secure storage.
- Remote keys: navigation, OK, Back, Home, Menu, Source, Volume, Mute, Channel, playback and Power.
- TV diagnostic probe through /api/v2/.
- SDB/Tizen CLI detection, device connection, WGT installation, app launch, uninstall and app inventory request.
- Czech and English UI; no cloud account or telemetry.

## Compatibility
Target device: Samsung UE50RU7092, 2019, Tizen 5.0. Remote control requires the TV and computer on the same local network. First pairing requires approval on the TV. Developer tools require Tizen Studio with the TV extension and a valid signing certificate profile.

| Channel | Port | Purpose |
|---|---:|---|
| Samsung Remote API | 8002/TLS WebSocket | Pairing and remote keys |
| SDB | 26101/TCP | Developer-mode connection |

The TV can present a self-signed certificate on its local secure WebSocket. The app allows it only for the user-entered local TV connection. Do not expose TV ports to the Internet.

## Run from source
Requirements: Windows 10/11 x64, Node.js 24 and npm.

```powershell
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

Build outputs appear in dist/:
- Samsung TV Manager-0.4.0-x64.exe — NSIS installer.
- Samsung TV Manager-0.4.0-portable.exe — portable build.

GitHub Actions also builds both EXE variants and uploads them as an artifact for 30 days.

## First remote connection
1. Keep the computer and TV on the same LAN.
2. Enter the TV IP address and click Probe.
3. Click Pair / connect.
4. Approve access on the TV screen.
5. The token is saved encrypted. Use the saved TV entry for later connections.

## Developer Mode / SDB
1. Open Apps on the TV and enter 12345 on the remote.
2. Enable Developer Mode and enter this Windows PC's local IPv4 address.
3. Restart the TV.
4. Install Tizen Studio and its TV extension. Make sure sdb.exe and the Tizen CLI are available in PATH or the default SDK folder.
5. Detect tools, enter the TV IP and click SDB connect.
6. Accept the first developer connection or installation prompt on the TV.
7. Select the connected serial and a signed .wgt package.

The Tizen CLI requires a valid author/distributor certificate profile. The app does not bypass signing requirements.

## Limits
- The first remote pairing prompt cannot be accepted remotely.
- SDB requires Developer Mode and local network reachability.
- No root access, firmware patching, signature bypass or hidden service-menu modification.
- Standby via Power is exposed as a remote key. Wake from full shutdown is not promised.
- Physical pairing and WGT installation have not yet been tested on the owner's specific TV. Automated tests cover the protocol message construction and local validation only.

## Development layout
- src/main.js — Electron main process and IPC.
- src/preload.js — restricted bridge to the renderer.
- src/lib/ — Samsung Remote, SDB, token storage and validation modules.
- src/ui/ — HTML, CSS and renderer UI.
- test/ — Node test suite.
