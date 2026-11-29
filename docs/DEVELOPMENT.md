# Development

## Requirements

- Node.js 20 or newer.
- Windows for the full SDB / Tizen CLI workflow.
- Samsung Tizen Studio with the relevant TV packages for device deployment.

## Commands

```powershell
npm run check
npm start
```

The manager is dependency-light and does not require a frontend build step. Edit `public/` for the local dashboard, `server/` for the local API, `templates/tv-web-app/` for the starter TV app and `site/` for the public website.

## Quality checks

The CI workflow runs JavaScript syntax checks on every push and pull request. The Pages workflow deploys only the `site/` folder. This prevents local runtime data and the manager's local API from being published as the website.

## Pull requests

- Keep the local manager and static website separate.
- Do not add analytics, telemetry or remote control endpoints without documenting the privacy and security impact.
- Keep all controls circular or pill-shaped; avoid rounded-rectangle buttons.
- Respect `prefers-reduced-motion`.
- Keep Czech and English copy in sync on public pages.
