# Samsung TV Custom App Manager

A local-first Windows toolkit for managing custom Samsung Tizen TV Web applications (`.wgt`). Target development device: **Samsung UE50RU7092 / Tizen 5.0**.

[![Pages](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/pages.yml/badge.svg)](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/pages.yml) [![CI](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/ci.yml)

- **Website:** https://akcizur.github.io/samsung-tv-custom-app-manager/
- **Documentation:** https://akcizur.github.io/samsung-tv-custom-app-manager/docs/
- **Extensions & icon packs:** https://akcizur.github.io/samsung-tv-custom-app-manager/extensions/
- **Repository:** https://github.com/akcizur/samsung-tv-custom-app-manager

> GitHub Pages hosts the public product website and documentation only. The actual manager is a local Node.js application because SDB and Tizen CLI must run on the Windows PC that can reach the TV. The website cannot control your television.

## Features

- Local dashboard at `http://127.0.0.1:4177`.
- SDB connection over the local network.
- Local `.wgt` library and Tizen `config.xml` metadata inspection.
- Install, run and uninstall actions through Samsung Tizen CLI.
- Create starter HTML/CSS/JS TV app projects and build/sign WGT packages.
- Local settings, action log and project workspaces.
- Graphite Liquid Glass UI with pill-only controls.
- Bundled Lucide SVG icons (ISC) and optional Material Symbols Rounded (Apache 2.0).
- Czech and English public website.

## Quick start (Windows)

1. Install [Node.js 20+](https://nodejs.org/).
2. Install [Samsung Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html), Samsung TV Extension and Tizen Web CLI through Package Manager.
3. Create an appropriate certificate profile in Tizen Studio Certificate Manager.
4. Enable Developer Mode on the TV and enter the PC's local IP address.
5. Download this repository as ZIP and extract it.
6. Run `Start-Manager.bat`.
7. Open `http://127.0.0.1:4177` and enter the TV's IP address.

The manager has no required npm runtime dependencies. To check JavaScript syntax:

```powershell
npm run check
```

For more details, see the [setup guide](https://akcizur.github.io/samsung-tv-custom-app-manager/docs/) or `docs/` in this repository.

## Target device

The initial target is Samsung UE50RU7092, model family 2019, Tizen 5.0. This is a development target, not a blanket compatibility certification. Actual installation depends on Developer Mode, the installed SDK/CLI and a certificate authorized for the target device. The device itself has not been remotely tested from this repository build.

## Repository structure

```text
.
├── .github/workflows/  # CI and GitHub Pages deployment
├── docs/               # Development and setup notes
├── public/             # Local manager UI (served by Node.js)
├── server/             # Localhost Node.js API / SDB / Tizen CLI bridge
├── scripts/            # Windows launcher
├── templates/          # Starter Tizen TV Web app
└── site/               # Static bilingual GitHub Pages website
```

## Security and privacy

- The local manager binds to `127.0.0.1`; do not expose it to your LAN without authentication and a security review.
- TV serial numbers, MAC addresses, certificate files, passwords and local `data/config.json` must not be committed.
- This project does not root, unlock, patch or flash TV firmware and does not bypass package signing.
- Samsung TV Web apps use `.wgt`; Android APKs are not a supported install format here.
- Retail firmware may restrict shell-based app inventory. The app should report unavailable inventory rather than inventing installed-app data.

See [SECURITY.md](SECURITY.md) for reporting instructions and [ICON-LICENSES.md](ICON-LICENSES.md) for icon attributions.

## Language / Jazyk

The public website is available in Czech and English. / Veřejný web je dostupný v češtině a angličtině. The local manager interface currently follows the implementation documented in `public/`; translations can be expanded independently.

## License

MIT. See [LICENSE](LICENSE). Third-party icon assets retain their respective licenses; see `ICON-LICENSES.md`.


## Enable GitHub Pages (one-time repository setting)

The public website is deployed by `.github/workflows/pages.yml`. Before the first deployment, a repository administrator must enable the Pages deployment source once:

1. Open [Settings → Pages](https://github.com/akcizur/samsung-tv-custom-app-manager/settings/pages).
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Return to the [Deploy GitHub Pages workflow](https://github.com/akcizur/samsung-tv-custom-app-manager/actions/workflows/pages.yml) and choose **Run workflow** → branch `main`.

The deploy workflow publishes only the static `site/` directory from the versioned source bundle. It does not publish the local manager API or connect to a TV.

The automatic Pages-enablement option is intentionally not used: GitHub's `configure-pages` action requires a separate PAT or GitHub App token for that operation, not the default `GITHUB_TOKEN`.
