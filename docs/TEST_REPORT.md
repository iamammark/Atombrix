# AtomBrix frontend verification

Build reviewed: 2 December 2026.

## Results

**13/13 game-engine tests passed.**

The deterministic engine suite checked shape generation, randomized seven-bags, four-rotation identity, wall/floor/block collisions, wall kicks, whole-board clearing after one or multiple completed rows, paused-state invariance, manual/autoplay state handoff, time-based gravity, safety reset and top-out recovery.

An accelerated simulation exercised **100 minutes of game time** across 12 seeded random sequences. It placed **6,561 pieces**, triggered **946 row-completion resets** and **226 safety resets**. This was a simulation, not a 100-minute browser session. Autoplay's settled stack stayed at five rows or fewer.

**18/18 browser interaction checks passed.**

| Check | Result |
|---|---|
| All five local scripts initialize | Passed |
| No desktop horizontal overflow | Passed |
| Theme switch updates appearance without losing entered text | Passed |
| Cursor parallax moves the scene but not the headline | Passed |
| Email validation and honest unconnected-submission message | Passed |
| Wishlist focus wrapping, close and focus restoration | Passed |
| Unconfigured store/social actions show placeholders, not fake links | Passed |
| Desktop keyboard takeover, move, hard drop and Escape at original size | Passed |
| Email arrow/Space input is isolated from game controls | Passed |
| Motion pause stops autoplay but allows deliberate manual play | Passed |
| Mini-game has no frame or backdrop | Passed |
| No horizontal overflow at 390px mobile width | Passed |
| Mobile expansion preserves state; touch controls and collapse work | Passed |
| Responsive container checks at 12 widths | Passed |
| Mobile landscape controls remain visible | Passed |
| Reduced-motion behavior | Passed |
| No unhandled JavaScript errors in checked flows | Passed |
| No outbound/backend/CDN requests from the standalone build | Passed |

Responsive widths: **320, 375, 390, 600, 768, 800, 810, 900, 1024, 1280, 1440 and 1920 pixels**.

All seven linked static resources (favicon, stylesheet and five scripts) were also served through a local HTTP server under a repository-like subpath and checked byte-for-byte against their source files. Paths are relative.

## Visual evidence

The `screenshots` folder contains actual browser-rendered views of the implementation, not new design mockups. It includes dark/light desktop, dark/light mobile, wishlist overlays and the expanded mobile game.

## Environment and limitations

- UI automation used local Chromium with the exact self-contained build rendered inline. This environment restricts browser URL navigation; this was not a test of an already deployed GitHub Pages URL.
- Mobile tests used touch/viewport emulation, including landscape. No physical phone was used.
- Actual sensor output, sensor permission prompts and iPhone/Android tilt behavior remain physical-device checks.
- Firefox, Safari and real iOS WebKit were not tested.
- Preference persistence is implemented with guarded localStorage access. Reload persistence on a real website origin was not verified here because the UI fixture has an opaque local test origin; the storage-unavailable fallback was exercised.
- The lightweight animation architecture was checked functionally, not benchmarked on every device or refresh rate.
- Store/social links intentionally remain empty. No email service, database, API endpoint, authentication or analytics backend exists in this build.
- No repository was created, updated or published as part of this delivery.
