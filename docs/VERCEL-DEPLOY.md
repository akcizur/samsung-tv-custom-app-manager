# Vercel deployment

This repository can deploy its **public static website** to Vercel. The Vercel build uses the same versioned website source and v0.2.1 update as the GitHub Pages workflow.

## Import the project

1. Open [Vercel New Project](https://vercel.com/new).
2. Import `akcizur/samsung-tv-custom-app-manager` from GitHub.
3. Keep the **Root Directory** at the repository root (`./`), not `desktop/`.
4. Keep the repository build settings:
   - Install command: `npm ci --ignore-scripts --no-audit --no-fund`
   - Build command: `npm run vercel:build`
   - Output directory: `vercel-dist`
   - Node.js: 22 (pinned by `.nvmrc`)
5. Deploy. Connect the `main` branch as the production branch; other branches and pull requests can use Preview Deployments.

No application secrets or environment variables are required for the static website.

## What is deployed

The build extracts the versioned website archive, applies the checked-in v0.2.1 update and copies **only** its `site/` directory into `vercel-dist/`. It verifies that the output contains `index.html`, is not empty and does not contain local API/runtime paths.

## What must remain local

Vercel cannot discover devices on a visitor's private home network, start Windows programs, run `sdb.exe` / Tizen CLI, or install a WGT package on a TV. The local manager deliberately binds to `127.0.0.1`; it must never be exposed as a public Vercel Function.

Use the Windows desktop companion for automatic Samsung TV discovery, first-time pairing and remote control. Use the local Web/SDB manager and a locally installed Tizen toolchain for WGT operations. The Vercel deployment is the public website and documentation surface, not a cloud proxy into the home network.

## Verification

CI runs this exact static build and verifies the output before code is accepted. Run it locally with:

```sh
npm ci
npm run vercel:build
```

The generated `vercel-dist/` and temporary `.vercel-build-source/` directories are ignored by Git.
