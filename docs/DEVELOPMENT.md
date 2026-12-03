# Development

## Requirements

- Node.js 20 or newer.
- Windows for the full SDB / Tizen CLI workflow.
- `tar.exe` available in PATH to extract the bundled Web/SDB source archive.
- Samsung Tizen Studio with the relevant TV packages for device deployment.

## Web/SDB manager (repository root)

Run these commands from the repository root in PowerShell:

```powershell
node --version
npm run check
npm test
npm start
```

The root launcher reconstructs the Web/SDB manager from the versioned source archive into `.build/samsung-tv-custom-app-manager/`, applies the checked-in v0.2.1 update and then runs the requested command. The first run therefore needs no `npm install`; the web manager has no third-party runtime dependencies. The local dashboard listens on `http://127.0.0.1:4177`.

The `.build/` directory is generated and ignored by Git. Do not commit it. The Pages workflow deploys only the public `site/` folder, not the local API or TV data.

## Windows desktop application

The Electron desktop companion is a separate application with editable source directly in `desktop/`:

```powershell
cd desktop
npm install
npm test
npm start
```

Build its Windows installer with `npm run dist:win` from the `desktop/` directory. See [desktop/README.md](../desktop/README.md).

## Quality checks

The CI workflow extracts the versioned Web/SDB source, applies the same v0.2.1 update and runs syntax checks plus isolated HTTP smoke tests. The desktop workflow separately tests and builds the Electron application.

## Pull requests

- Keep the local manager and static website separate.
- Do not add analytics, telemetry or remote control endpoints without documenting the privacy and security impact.
- Keep all controls circular or pill-shaped; avoid rounded-rectangle buttons.
- Respect `prefers-reduced-motion`.
- Keep Czech and English copy in sync on public pages.
