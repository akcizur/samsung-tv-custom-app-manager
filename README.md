# Samsung TV Custom App Manager

A local-first Windows toolkit for Samsung Tizen TV Web applications (.wgt). Initial hardware target: **Samsung UE50RU7092 / Tizen 5.0**.

[![Pages](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/pages.yml/badge.svg)](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/pages.yml) [![CI](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/ci.yml) [![Desktop build](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/desktop-build.yml/badge.svg)](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/desktop-build.yml)

- Website: https://akcizur.github.io/samsung-tv-custom-app-manager/
- Documentation: https://akcizur.github.io/samsung-tv-custom-app-manager/docs/
- Extensions & icon packs: https://akcizur.github.io/samsung-tv-custom-app-manager/extensions/
- Repository: https://github.com/akcizur/samsung-tv-custom-app-manager

GitHub Pages hosts the public website and documentation. Desktop tools run locally on Windows because SDB and the Tizen CLI must reach the TV over the same LAN.

## Current releases

**Web/SDB manager v0.2.1** — Graphite Liquid Glass dashboard, stricter IP/hostname validation and isolated API smoke tests. The baseline source archive and reproducible update helper remain under releases/ and scripts/.

**Windows desktop manager v0.4.0** — separate Electron desktop app with Samsung Remote API pairing on port 8002 and SDB/Tizen CLI management on port 26101.

### Desktop source and Windows EXE

- Editable source archive is stored as base64 parts under [desktop/](desktop/); the build workflow reconstructs it before building.
- Build instructions: [desktop/README.md](desktop/README.md)
- Build workflow: [Desktop Windows Build](.github/workflows/desktop-build.yml)
- The workflow runs unit tests and creates both a Windows installer and a portable EXE. Download the latest successful artifact from repository Actions → Desktop Windows Build.

The source is also available as the complete ZIP attachment in the conversation. Extract and edit it locally; all renderer, Electron main/preload, protocol modules and tests are included.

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

- Remote control through Samsung's secure local WebSocket API (port 8002).
- First-time pairing approval on TV and encrypted token storage via Windows secure storage.
- Directional navigation, OK, Back, Home, Menu, Source, volume, mute, channel, playback and standby keys.
- TV connectivity probe via the local device API.
- Tizen Studio tool detection, SDB connection, WGT install, app launch/uninstall and app inventory request.
- Czech/English interface with a dark graphite liquid-glass visual system.

## Target device and limitations

The initial target is Samsung UE50RU7092, 2019, Tizen 5.0. This is a development target, not a blanket compatibility certification. Actual installation depends on Developer Mode, the installed SDK/CLI and an authorized signing certificate. Physical pairing and installation on this specific TV have not yet been performed; automated tests are not a substitute for hardware verification.

## Security and privacy

- The web manager binds to 127.0.0.1; do not expose it to the LAN.
- Desktop remote pairing tokens are encrypted using Windows secure storage. If encryption is unavailable, the desktop app refuses to persist the token.
- The TV's local secure WebSocket may use a self-signed certificate. The desktop client accepts it only on the user-selected TV endpoint; use a trusted private LAN and never expose TV ports to the Internet.
- TV serial numbers, MAC addresses, certificate files, passwords and local data/config.json must not be committed.
- This project does not root, unlock, patch or flash TV firmware and does not bypass package signing.
- Samsung TV Web apps use .wgt; Android APKs are not a supported install format here.

## GitHub Pages — one-time activation

Open Settings → Pages. Under **Build and deployment → Source**, select **GitHub Actions**. The Pages workflow deploys the public site from main.

## License

MIT. Third-party icon assets retain their respective licenses; see ICON-LICENSES.md.
