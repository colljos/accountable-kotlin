# Design and theme

Part of the [Accountable product specification](../spec.md), which holds the rules that apply across the product.

## Theme

- **Theme:** Light mode is the default. A light/dark toggle is available in the persistent navigation on every page, and the selected mode is remembered across reloads in browser storage. The active mode applies to every section, including charts, dialogs, and messages. Light mode keeps its established appearance, and the app does not follow the device theme automatically.

## Design

Follow the Accountable brand guide in `.claude/skills/brand/SKILL.md`.

- Use Mockup 2, Northstar (`docs/mockups/02-northstar.html` and `docs/mockups/02-northstar.png`), as the visual direction for the dashboard and pipeline while preserving the behavior and brand constraints in this specification.
- Use Instrument Sans for headings and body, Instrument Serif sparingly for accents, and JetBrains Mono for numbers and identifiers. Bundle fonts locally so the application works offline.
- Keep theme colors in centralized tokens. Light mode uses the light page background (`#F0F4F5`), white rounded panels/cards without outlines, and Midnight ink (`#073B4C`). Dark mode uses the page background (`#04232E`), black rounded panels/cards without outlines, and Sea Mist ink (`#CDD8DB`). Use Sea Green (`#06D6A0`), Marigold (`#FFC145`), and Coral (`#F78C6B`) for adjacent chart series or stages, with Cerulean (`#118AB2`) and Raspberry (`#EF476F`) for further series. Darken Sea Green and Marigold for small text on light backgrounds and lighten them on dark backgrounds. Dark-mode text meets WCAG AA contrast: at least 4.5:1 for normal text and 3:1 for large text.
- Keep the presentation sharp, modern, and professional, especially on the dashboard. Avoid one-edge panel borders, top-only rules, and overused gradients. Use plain business English, short labels, no exclamation marks, and always include currency with money values.

## Related

- [Dashboard](dashboard.md) and [Pipeline](pipeline.md): the pages Mockup 2 covers.
- [Platform](platform.md): supported layouts and browser.
