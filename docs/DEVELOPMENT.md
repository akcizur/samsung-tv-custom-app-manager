# Development

## Requirements

- Node.js 20 or newer. The Vercel site build is pinned to Node.js 22.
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

The `.build/` directory is generated and ignored by Git. Do not commit it. The Pages and Vercel workflows deploy only public website files, not the local API or TV data.

## Vercel public website

The root project has a dedicated `vercel.json` configuration. Vercel runs `npm ci` and `npm run vercel:build`, which extracts the checked-in site source and writes a verified static output to `vercel-dist/`. See [VERCEL-DEPLOY.md](VERCEL-DEPLOY.md) for project import settings.

Run the same build locally:

```sh
npm ci
npm run vercel:build
```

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

The CI workflow runs the root commands, checks the local API and executes the same Vercel static build. The desktop workflow separately tests and builds the Electron application.

## Pull requests

- Keep the local manager and static website separate.
- Do not add analytics, telemetry or remote control endpoints without documenting the privacy and security impact.
- Keep all controls circular or pill-shaped; avoid rounded-rectangle buttons.
- Respect `prefers-reduced-motion`.
- Keep Czech and English copy in sync on public pages.
