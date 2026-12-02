/* Public frontend configuration. Do not put API keys or secrets in this file.
   Empty destinations intentionally show a coming-soon message, not a fake link.
   Email forms are deliberately NOT connected to any service. */
window.ATOMBRIX_CONFIG = Object.freeze({
  destinations: Object.freeze({
    appStore: '',
    googlePlay: '',
    instagram: '',
    youtube: '',
    x: ''
  }),
  messages: Object.freeze({
    signupUnavailable: 'Launch signup is not available yet. Your email has not been saved or sent.',
    appStore: 'AtomBrix is coming to the App Store. The listing is not live yet.',
    googlePlay: 'AtomBrix is coming to Google Play. The listing is not live yet.',
    social: 'Our social channels are coming soon. Stay curious.'
  }),
  game: Object.freeze({ columns: 10, rows: 12, manualFallMs: 680, autoFallMs: 48, clearMs: 460 })
});
