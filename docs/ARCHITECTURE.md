# Architecture

## Two separate surfaces

1. **Local desktop manager** — `server/` serves `public/` and exposes local APIs. It invokes SDB and Tizen CLI on the Windows host. It binds to loopback only.
2. **Public static website** — `site/` is deployed to GitHub Pages. It contains product information, bilingual docs and links to official tools. It has no endpoint to control a TV.

The separation is intentional: GitHub Pages cannot execute local Windows processes or access a TV on a user's private LAN.

## Runtime data

- `data/config.json`: local machine configuration (ignored by Git).
- `data/packages/`: imported WGT files (ignored by Git).
- `data/workspaces/`: locally created TV web app projects.

Never commit device identifiers, passwords, signing keys, certificates or exported credentials.

## Request flow

Browser → `127.0.0.1:4177` → Node.js API → `sdb.exe` / `tizen.bat` → Samsung TV.

The manager should validate inputs on the server, use argument arrays rather than shell interpolation, constrain file paths to project-owned directories and keep the listener on loopback.
