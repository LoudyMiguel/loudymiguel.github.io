# Validation record

- `npm run build`: passed; production output is `dist/`.
- `npm test`: 6 tests passed for validation, spam normalization, repetitive content, public contact-detail filtering, rate windows and email sender mappings.
- `node tests/browser.mjs`: passed with Microsoft Edge at 320, 390, 768, 1024, 1440 and 1920 pixels. Checks include horizontal overflow, image loading, eight project cards, six independent floating images, scroll-direction navigation, theme persistence, mobile menu, performance dialog, disabled unconfigured community, spam rejection and mocked email payload.
- Generated asset alpha channels checked; optimized WebP files preserve transparency. The pixelated face has been replaced using the new reference; upright head and transparent alpha verified.
- Screenshots reviewed in light and dark themes and mobile layouts. Mobile text/portrait overlap corrected.
- Node 22 loads both Firebase callable function exports. Live cloud functions, production rules enforcement, App Check and actual inbox delivery require the account setup in `SETUP.md`.
- Frontend and backend dependency audits are clean after updates. Backend pins transitive `uuid` to 11.1.1 to address its buffer-bounds advisory; the dependent gaxios code uses its compatible `v4()` API.
- Firebase SDK is lazy loaded on first community/contact use when configured. Vite reports a large Firebase chunk; it is not part of the initial unconfigured page load.
- No deployment or DNS changes performed. No real email was sent during automated tests.
- `node tests/hover.mjs`: verifies actual running CSS transitions (300 ms or longer) on buttons, navigation, project links and project images with both normal and reduced-motion preferences. Continuous floating still stops in reduced-motion mode. Founder identity and the banknote card's manual-input description are also checked.

The public build contains only the selected optimized images, including the supplied SEO headshot. Unused source photos, drafts, certificates, resume, screenshots and one-off asset scripts were removed from the workspace. Original files outside the workspace were not changed. Git history was not rewritten.
