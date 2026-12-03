# Architecture

## Runtime surfaces

1. **Local Web/SDB manager** — the extracted `server/` serves `public/` and exposes local APIs. It invokes SDB and Tizen CLI on the Windows host. It binds to loopback only.
2. **Local desktop manager** — the editable Electron app in `desktop/` discovers Samsung TVs, handles the Samsung Remote API pairing flow and can invoke local SDB tools.
3. **Public static website** — the checked-in source archive contains `site/`, which is deployed to GitHub Pages or Vercel. It contains product information, bilingual docs and links to official tools. It has no endpoint to control a TV.

The separation is intentional. A public static host cannot execute local Windows processes or discover devices on a visitor's private LAN. Vercel receives only the public `site/` directory, never the local API or runtime data.

## Runtime data

- `data/config.json`: local machine configuration (ignored by Git).
- `data/packages/`: imported WGT files (ignored by Git).
- `data/workspaces/`: locally created TV web app projects.

Never commit device identifiers, passwords, signing keys, certificates or exported credentials.

## Request flows

Local Web/SDB workflow:

Browser → `127.0.0.1:4177` → Node.js API → `sdb.exe` / `tizen.bat` → Samsung TV.

Desktop workflow:

Electron app → Samsung Remote API / local SDB tools → Samsung TV.

Public website:

Visitor browser → Vercel or GitHub Pages → static `site/` files.

The local manager must validate inputs on the server, use argument arrays rather than shell interpolation, constrain file paths to project-owned directories and keep the listener on loopback.
