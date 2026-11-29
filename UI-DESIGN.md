# UI design system — Graphite Liquid Glass

The dashboard uses a restrained Material-inspired interaction model with a dark graphite Liquid Glass surface language.

## Visual principles

- **Base:** near-black graphite with low-contrast ambient gradients and subtle grain.
- **Surfaces:** translucent graphite layers, thin light borders, a restrained inner highlight and moderate backdrop blur.
- **Hierarchy:** clear page title, small technical eyebrow labels, device state, then compact operational content.
- **Typography:** system sans-serif stack; no mandatory remote font dependency.
- **Motion:** short fades and small translations; all effects respect `prefers-reduced-motion`.
- **Responsive:** side navigation becomes a compact horizontal pill navigation on smaller screens.

## Shape rules

All interactive buttons use one of two shapes only:

- pill-shaped buttons and navigation controls (`border-radius: 999px`),
- circular icon buttons (`border-radius: 50%`).

Inputs, dialogs and information surfaces can use their own larger corner radii; this rule applies to buttons.

## Core tokens

| Token | Value | Purpose |
|---|---|---|
| `--bg` | `#0b0d0f` | Main canvas |
| `--surface` | `rgba(27,31,34,.72)` | Glass surface base |
| `--line` | `rgba(225,235,240,.12)` | Quiet surface edge |
| `--line-bright` | `rgba(245,250,255,.2)` | Focus / hover edge |
| `--text` | `#eef1f2` | Primary text |
| `--muted` | `#a0a9ad` | Secondary text |
| `--quiet` | `#687277` | Metadata |
| `--glass-blur` | `18px` | Surface blur |

## Icon packs

The selector in **Settings → Ikony a vzhled** switches between:

- **Lucide:** local SVG icon subset, zero runtime dependencies, offline-capable.
- **Material Symbols Rounded:** optional Google Fonts web font, loaded on demand; if unavailable the app switches back to Lucide.

Icon preference is stored in browser `localStorage`, independently from the TV deployment configuration. See `ICON-LICENSES.md` for licenses.
