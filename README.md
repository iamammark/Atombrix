# AtomBrix — Coming-soon website

A complete, frontend-only teaser website for a game inspired by chemistry and the periodic table.

**Runtime: HTML, CSS and browser JavaScript only.** There is no build step, package installation, application server, database, email service, analytics script or CDN dependency.

## Preview locally

Extract the ZIP and open `index.html` in a modern browser. Keep the `css`, `js` and `assets` folders alongside it. All application scripts are ordinary local scripts; there are no module imports or fetch-based asset loaders.

A separate self-contained `AtomBrix_Standalone.html` download is also provided. That version contains the same styles, scripts, icons and artwork in one HTML file.

Phone tilt may require HTTPS, compatible hardware and browser permission. The website does not depend on tilt to work.

## Deploy on GitHub Pages

1. Create or open the GitHub repository intended for this website.
2. Upload the **contents** of this folder to the repository root. `index.html` must be at the root, not inside a second enclosing folder.
3. Include `.nojekyll`, `css/`, `js/` and `assets/`. The `docs/`, `tests/` and this README are optional for hosting.
4. Open **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Select **main** and **/ (root)**, then save. Use your actual branch name if it is not `main`.
7. Open the published URL that GitHub displays when its deployment succeeds.

All website assets use relative paths. The site is prepared for both repository subpaths and a custom domain. No Vercel configuration, Node server or custom workflow is required.

Official reference: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Included experience

- Minimal coming-soon content. No compound recipes, chemistry game rules, gameplay footage or release-date claims.
- Light and dark themes. The dark theme is the default; an explicit selection is remembered when browser storage is available.
- CSS-built glossy element tiles and inline SVG orbital/periodic-table artwork. These are separate layers, not a flat screenshot.
- Smoothed pointer parallax. Text, forms and navigation stay still.
- Optional, user-enabled phone tilt with permission handling and fallback messages.
- Ambient-motion control and reduced-motion support.
- Wishlist dialog and email form with input validation and clear, honest unconnected states.
- App Store, Google Play and social presentation with intentionally empty destinations.
- Small, transparent, borderless classic falling-block mini-game.
- Keyboard navigation, focus wrapping in dialogs and live form-feedback messages.

## Mini-game behavior

This is a small standalone diversion. It is **not** the future AtomBrix chemistry game.

### Desktop

The background board keeps its small size and fixed bottom-right position.

| Key | Action |
|---|---|
| Tab | Navigate to the miniature game |
| Enter | Take keyboard control |
| Left / Right | Move the falling block |
| Up | Rotate clockwise |
| Down | Soft drop |
| Space | Hard drop |
| Escape | Return to background autoplay |

Clicking the desktop board only focuses it; playing uses the keyboard. Leaving the board with Tab returns it to autoplay. Keys are not intercepted while typing in an email field.

### Mobile / touch

Tap the background board to enlarge **the same canvas and game state** in a centered overlay. Touch buttons provide left, rotate, right, soft drop and hard drop. Left/right/down can be held. Close the overlay to return the existing board to its original size and position.

### Endless reset rule

A completed horizontal row clears the **entire board**, including unrelated blocks. A short clearing transition runs, then another random piece begins. The random seven-bag continues across resets.

Autoplay plans low placements and resets before its settled stack exceeds five rows. Manual play also has a safety reset before top-out. There is no game-over screen, score panel, countdown or restart interruption.

Pausing ambient motion stops autoplay. Deliberately entering manual play still works. Background tabs and modal overlays pause the relevant activity.

## Frontend-only boundaries

**No email address is sent, saved, logged or added to a list.**

A valid form submission displays:

> Launch signup is not available yet. Your email has not been saved or sent.

The field then clears. Closing the wishlist clears its input as well. Only appearance preferences (`atombrix.theme` and `atombrix.motion`) can be stored locally. No email is stored in localStorage, cookies, sessionStorage or a database.

Unconfigured store/social controls display coming-soon messages rather than fake destinations or success notifications.

## Edit content and links

| File | Purpose |
|---|---|
| `index.html` | Public copy, structure, forms, dialogs and original vector icons |
| `css/styles.css` | Layouts, themes, glossy artwork, motion and responsive behavior |
| `js/config.js` | Empty store/social links, unconnected-form wording and game timing |
| `js/engine.js` | Pure, independently tested block-game logic |
| `js/game.js` | Canvas rendering, keyboard/touch input and mobile expansion |
| `js/scene.js` | Cursor parallax, periodic-table silhouette and optional tilt |
| `js/app.js` | Theme/motion controls, forms, dialogs and destination actions |
| `assets/favicon.svg` | Original atom favicon |

To activate a real store or social destination later, add its full HTTPS URL to the corresponding empty string in `js/config.js`. Do not put API keys, credentials or secrets in any frontend file.

Email service integration is deliberately left out, not implemented as a hidden placeholder request. The two form submission handlers in `js/app.js` are clearly marked for future integration.

## Verification

See `docs/TEST_REPORT.md` for checks and explicit testing limits.

The optional pure-JavaScript engine test suite can be run by a developer with Node:

```sh
node --test tests/engine.test.cjs
```

Node is only used for those optional development tests. It is not needed to preview, deploy or run the website.

## Assets and dependencies

The interface artwork is made from CSS and original inline SVG. It does not load the earlier mockup images as page backgrounds. Text uses the device's installed system fonts; no font files are included. There are no third-party runtime libraries or remote CDN resources.

Store identifiers are used only for the coming-soon presentation. No store availability or platform endorsement is asserted.

## Before publishing

Review `docs/PUBLISHING_CHECKLIST.md`. This package has not been pushed to a GitHub repository or deployed to a public URL. Physical iOS/Android tilt, real store destinations and live-origin preference persistence should be checked after deployment.
