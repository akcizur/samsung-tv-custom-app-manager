# Samsung TV Custom App Manager

A local-first Windows toolkit for managing custom Samsung Tizen TV Web applications (.wgt). Initial target: **Samsung UE50RU7092 / Tizen 5.0**.

[![Pages](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/pages.yml/badge.svg)](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/pages.yml) [![CI](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/ci.yml)

- Website: https://akcizur.github.io/samsung-tv-custom-app-manager/
- Documentation: https://akcizur.github.io/samsung-tv-custom-app-manager/docs/
- Extensions & icon packs: https://akcizur.github.io/samsung-tv-custom-app-manager/extensions/
- Repository: https://github.com/akcizur/samsung-tv-custom-app-manager

GitHub Pages hosts only the public product website and documentation. The manager itself runs locally on Windows because SDB and Tizen CLI must run on the PC that can reach the TV. The website cannot control your television.

## Current release

**v0.2.1** — Graphite Liquid Glass dashboard, stricter IP/hostname validation, isolated API smoke tests.

The full baseline source archive is in releases/samsung-tv-custom-app-manager-v0.2.0.tar.gz. The v0.2.1 update is reproducibly applied by scripts/apply-v0.2.1.mjs using the smoke test source in releases/patches/. CI and Pages reconstruct that exact source tree before checking or publishing it.

For a ready-to-run Windows download, use the complete **v0.2.1 ZIP** attached in this conversation. The repository archive + update script are also reproducible; see SOURCE.md.

## Features

- Local dashboard at http://127.0.0.1:4177.
- SDB connection over the local network.
- Local .wgt library and Tizen config.xml metadata inspection.
- Install, run and uninstall actions through Samsung Tizen CLI.
- Create starter HTML/CSS/JS TV app projects and build/sign WGT packages.
- Local settings, action log and project workspaces.
- Graphite Liquid Glass UI; every button is circular or pill-shaped.
- Bundled offline Lucide-style SVG icons and optional Material Symbols Rounded.
- Czech and English public website.

## Quick start (Windows)

1. Install Node.js 20+.
2. Install Samsung Tizen Studio, Samsung TV Extension and Tizen Web CLI.
3. Create a certificate profile in Tizen Studio Certificate Manager.
4. Enable Developer Mode on the TV and enter the PC's local IP address.
5. Extract the complete v0.2.1 ZIP.
6. Run Start-Manager.bat.
7. Open http://127.0.0.1:4177 and enter the TV's IP address.

The manager has no required npm runtime dependencies:

~~~powershell
npm run check
npm test
~~~

## Target device and limitations

The initial target is Samsung UE50RU7092, model family 2019, Tizen 5.0. This is a development target, not a blanket compatibility certification. Actual installation depends on Developer Mode, the installed SDK/CLI and a certificate authorized for the target device. The device itself has not been remotely tested from this repository build.

## Repository layout

- .github/workflows/ — CI and GitHub Pages deployment
- docs/ — repository setup and architecture notes
- releases/ — versioned source baseline and smoke-test update
- scripts/ — reproducible source update helper

## Security and privacy

- The local manager binds to 127.0.0.1; do not expose it to your LAN.
- TV serial numbers, MAC addresses, certificate files, passwords and local data/config.json must not be committed.
- This project does not root, unlock, patch or flash TV firmware and does not bypass package signing.
- Samsung TV Web apps use .wgt; Android APKs are not a supported install format here.
- Retail firmware may restrict shell-based app inventory. The manager reports unavailable inventory instead of inventing installed-app data.

## GitHub Pages — one-time activation

Open Settings → Pages. Under **Build and deployment → Source**, select **GitHub Actions**. Then run the Deploy GitHub Pages workflow on branch main.

GitHub requires this one-time administrator setting. The default Actions token cannot enable Pages on behalf of the repository administrator.

## License

MIT. Third-party icon assets retain their respective licenses; see ICON-LICENSES.md.
