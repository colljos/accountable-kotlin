# Design and theme

Part of the [Accountable product specification](../spec.md), which holds the rules that apply across the product.

## Theme

- **Theme:** The user menu offers Light, Dark, and System, and there is no other theme control. Light is the default. System follows the device's light or dark setting, and changes when that setting changes. The choice is remembered across reloads in browser storage, and the sign-in screen uses it too. The active mode applies to every section, including the sign-in screen, the search results, the user menu, charts, dialogs, and messages. Light mode keeps its established appearance.

## Design

Follow the Accountable brand guide in `.claude/skills/brand/SKILL.md`.

- Use Mockup 2, Northstar (`docs/mockups/02-northstar.html` and `docs/mockups/02-northstar.png`), as the visual direction for the dashboard and pipeline while preserving the behavior and brand constraints in this specification.
- Use Instrument Sans for headings and body, Instrument Serif sparingly for accents, and JetBrains Mono for numbers and identifiers. Bundle fonts with the app, so it loads nothing from Google Fonts and the tests run offline.
- Keep theme colors in centralized tokens. Light mode uses the light page background (`#F0F4F5`), white rounded panels/cards without outlines, and Midnight ink (`#073B4C`). Dark mode uses the page background (`#04232E`), black rounded panels/cards without outlines, and Sea Mist ink (`#CDD8DB`). Use Sea Green (`#06D6A0`), Marigold (`#FFC145`), and Coral (`#F78C6B`) for adjacent chart series or stages, with Cerulean (`#118AB2`) and Raspberry (`#EF476F`) for further series. Darken Sea Green and Marigold for small text on light backgrounds and lighten them on dark backgrounds. Dark-mode text meets WCAG AA contrast: at least 4.5:1 for normal text and 3:1 for large text.
- The top bar follows Mockup 2's masthead: the Accountable name and navigation on the left, then the search box and the initials button on the right. The search box is a rounded field in the page background color, without an outline. The initials button is a circle like the avatar in Mockup 2. The search results and the user menu open as rounded panels below the top bar, without outlines.
- The sign-in screen has no top bar. It shows the Accountable mark and name above one rounded panel on the page background, with Email and Password fields and a Sign in button in Sea Green with Midnight text.
- Keep the presentation sharp, modern, and professional, especially on the dashboard. Avoid one-edge panel borders, top-only rules, and overused gradients. Use plain business English, short labels, no exclamation marks, and always include currency with money values.

## Related

- [Dashboard](dashboard.md) and [Pipeline](pipeline.md): the pages Mockup 2 covers.
- [Sign-in and users](users.md): the sign-in screen's messages and the user menu's contents.
- [Search](search.md): the search results.
- [Platform](platform.md): supported layouts and browser.
