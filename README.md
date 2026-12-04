# Samsung TV Custom App Manager

A local-first Windows toolkit for Samsung Tizen TV applications (.wgt). Initial hardware target: **Samsung UE50RU7092 / Tizen 5.0**.

[![Pages](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/pages.yml/badge.svg)](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/pages.yml) [![CI](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/ci.yml) [![Desktop build](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/desktop-build.yml/badge.svg)](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/desktop-build.yml)

- Website: https://akcizur.github.io/samsung-tv-custom-app-manager/
- Documentation: https://akcizur.github.io/samsung-tv-custom-app-manager/docs/
- Extensions & icon packs: https://akcizur.github.io/samsung-tv-custom-app-manager/extensions/
- Repository: https://github.com/akcizur/samsung-tv-custom-app-manager

GitHub Pages and Vercel host the public static website. Desktop tools and the Web/SDB manager run locally on Windows because Samsung TV discovery, the Remote API and SDB require access to the same private LAN.

## Current releases

**Web/SDB manager v0.2.1** — Graphite Liquid Glass dashboard, stricter IP/hostname validation and isolated API smoke tests.

**Windows desktop manager v0.4.8** — Electron companion with a repaired sandboxed preload bridge, automatic Samsung TV discovery, TV-subnet-aware PC address selection, saved-TV reconnect and SDB auto-connect.

## Easiest way to connect to your TV

For automatic TV discovery and guided remote pairing, use the Windows desktop app. The root Web/SDB manager is a separate local dashboard for WGT packages and SDB tools; it does not perform the Samsung remote-control pairing flow.

**One-click start:** double-click `Start-Desktop.bat`. On first launch it installs the desktop dependencies automatically, then opens the connection guide.

Or use PowerShell from the repository root:

```powershell
npm run desktop:install
npm run desktop:start
```

The guide checks the local network, finds Samsung TVs, lets you choose the correct device and tells you when to approve pairing on the TV screen. Remote control works independently of Developer Mode. Installing custom `.wgt` apps is optional and requires the separate Developer Mode setup described inside the app.

## Deploy the public website to Vercel

The repository includes a ready-made `vercel.json`, pinned Node.js 22 build environment, a reproducible static build command and CI verification.

1. Open [Vercel New Project](https://vercel.com/new).
2. Import `akcizur/samsung-tv-custom-app-manager`.
3. Keep Root Directory as `./`.
4. Use the configured commands: `npm ci --ignore-scripts --no-audit --no-fund` and `npm run vercel:build`.
5. Set the output directory to `vercel-dist` and deploy `main` as Production.

No environment variables are needed. Full setup notes: [docs/VERCEL-DEPLOY.md](docs/VERCEL-DEPLOY.md).

**Important:** Vercel hosts the public website only. The local manager, Samsung TV discovery/pairing and SDB/WGT installation remain on the Windows computer. A public cloud function cannot reach devices on your private home network.

## Run the Web/SDB manager

Open PowerShell in the repository root and run:

```powershell
node --version
npm run check
npm test
npm start
```

The first command that runs reconstructs the Web/SDB manager from its versioned source archive into `.build/`, applies the v0.2.1 update and executes the selected task. No root-level `npm install` is needed. The local dashboard opens at **http://127.0.0.1:4177**. The generated `.build/` directory is ignored by Git.

## Run the Windows desktop application

The Electron application is maintained separately in `desktop/`. From PowerShell:

```powershell
cd desktop
npm install
npm test
npm start
```

Build the Windows installer with `npm run dist:win` from `desktop/`. See [desktop/README.md](desktop/README.md) for build details.

### Desktop source and Windows EXE

- Editable source: [desktop/](desktop/) — Electron main process, sandboxed preload, UI, network discovery, SDB integration and tests.
- Build instructions: [desktop/README.md](desktop/README.md)
- Build workflow: [Desktop Windows Build](.github/workflows/desktop-build.yml)
- The workflow verifies the editable source files, requires exactly 35 passing tests, builds a Windows installer EXE and publishes its SHA-256 checksum.
- Download the latest successful artifact from [Actions → Desktop Windows Build](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/desktop-build.yml).

## Web/SDB manager features

- Local dashboard at http://127.0.0.1:4177.
- SDB connection over the local network.
- Local .wgt library and Tizen config.xml metadata inspection.
- Install, run and uninstall actions through Samsung Tizen CLI.
- Create starter HTML/CSS/JS TV app projects and build/sign WGT packages.
- Local settings, action log and project workspaces.
- Graphite Liquid Glass UI; every button is circular or pill-shaped.
- Bundled offline Lucide-style SVG icons and optional Material Symbols Rounded.
- Czech and English public website.

## Desktop application features

- Automatic local-network discovery using Samsung device information and SSDP announcements.
- Samsung Remote API pairing on secure WSS port 8002 with automatic WS port 8001 fallback, first-time TV approval, local-only IPv4 target validation and encrypted token storage; SDB/WGT operations require a verified online TV and Windows batch paths are quoted safely.
- Navigation, OK, Back, Home, Menu, Source, volume, mute, channel, playback and standby keys.
- TV-subnet-aware local PC IPv4 detection for Samsung Developer Mode setup, including multi-adapter systems.
- Automatic detection of Tizen Studio/SDB tools and SDB connection attempt after TV pairing.
- WGT install, app launch/uninstall and app inventory request.
- Czech/English interface with a dark graphite liquid-glass visual system.

## Target device and limitations

The initial target is Samsung UE50RU7092, 2019, Tizen 5.0. This is a development target, not a blanket compatibility certification. Actual installation depends on Developer Mode, the installed SDK/CLI and an authorized signing certificate. Physical pairing and installation on this specific TV still require verification on the hardware.

The desktop app can discover the TV and prepare connection details automatically, but the first Samsung Remote API pairing must be approved on the TV. Developer Mode must also be enabled on the TV itself; a desktop app cannot silently bypass those TV-side security controls.

## Security and privacy

- The web manager binds to 127.0.0.1; do not expose it to the LAN.
- Desktop remote pairing tokens are encrypted using Windows secure storage. If encryption is unavailable, the desktop app refuses to persist the token.
- The TV's local secure WebSocket may use a self-signed certificate. The desktop client accepts it only on the user-selected/discovered local TV endpoint; use a trusted private LAN and never expose TV ports to the Internet.
- TV serial numbers, MAC addresses, certificate files, passwords and local data/config.json must not be committed.
- This project does not root, unlock, patch or flash TV firmware and does not bypass package signing.
- Samsung TV Web apps use .wgt; Android APKs are not a supported install format here.

## GitHub Pages — one-time activation

Open Settings → Pages. Under **Build and deployment → Source**, select **GitHub Actions**. The Pages workflow deploys the public site from main.

## License

MIT. Third-party icon assets retain their respective licenses; see ICON-LICENSES.md.
