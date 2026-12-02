# Publishing checklist

## Files

- Put `index.html`, `.nojekyll`, `css`, `js` and `assets` at the chosen publishing root.
- Keep filename capitalization unchanged. GitHub Pages paths are case-sensitive.
- Select the correct publishing branch and root folder in Settings → Pages.
- Do not upload secrets. This is a public static frontend.

## Intentional placeholders

- Email and wishlist forms remain frontend-only, as requested.
- Store and social destinations remain empty in `js/config.js`.
- No release date, subscriber count, preorder or store listing is invented.
- No privacy-policy page or mailing consent workflow has been fabricated for an unconnected backend. Review those requirements before connecting a real subscriber service.

## Post-deployment smoke checks

1. Open the actual GitHub Pages URL and confirm the CSS, JavaScript and favicon load.
2. Change theme, reload, and confirm the preference is remembered when local storage is allowed.
3. Test desktop Tab → Enter → arrows/Space → Escape on the small board.
4. Enter an email and confirm the form reports that nothing was sent or saved.
5. On a physical phone, tap the miniature board, use the touch buttons, rotate the phone, then close it.
6. Test optional phone tilt on HTTPS, both allowing and declining sensor permission.
7. Test reduced-motion settings, pause motion, and confirm deliberate game play remains available.
8. Confirm any real social/store URLs added later lead to the correct official destinations.

The browser-emulated tests cover layout and interaction; they do not replace physical-device and live-origin verification.
