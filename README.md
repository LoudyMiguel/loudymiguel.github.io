# Loudy Miguel — portfolio

Custom responsive portfolio built with Vite and vanilla JavaScript. Full-colour transparent portrait on a cobalt hero stage with pointer parallax; six independent 3D app assets; nine selected projects; blueprint-cobalt and safety-orange light/dark themes; card tilt, magnetic buttons, scrollspy and a scroll progress bar (all disabled or reduced under prefers-reduced-motion); navigation that returns on upward scroll; opt-in synthesized interface sounds; Firebase community; EmailJS contact delivery.

## Local development

Use Node 22 LTS for parity with Firebase Functions.

```powershell
npm ci
npm run dev
npm test
npm run build
```

The browser verification script is `node tests/browser.mjs`; it uses installed Microsoft Edge and mocks email delivery. It never sends a real email. Screenshots go to ignored `output/screenshots/`.

Deploy **only `dist/`**, never the repository root. `public/` is an explicit asset allowlist: original photos, certificates, resume, source repositories and server credentials are not copied into the site.

## Configuration and deployment

Follow [SETUP.md](SETUP.md). Until Firebase is configured, community posting is disabled with an honest opening-soon state. Contact uses the existing EmailJS browser integration with local abuse checks. Once configured, contact and chat use App Check protected callable functions with server-side validation and transactional limits.

## Asset workflow

All 15 current images are in `public/images/` and are referenced by the site or SEO metadata. The hero uses separate image elements, so replacing `loudy-portrait.webp` preserves floating devices. `loudy-profile-seo.jpg` is the supplied headshot used in profile structured data. `loudy-miguel-torrejas-og.jpg` (1200×630) is the social preview card.

Styles are linked from `index.html` (not imported from JS) and an inline head script applies the saved theme before first paint, so the page never shows unstyled HTML or a light-mode flash.

Unused originals, portrait drafts, screenshots, certificates, resume and one-off asset scripts have been removed from the workspace. Source files outside this workspace were not changed. Builds use the optimized public assets directly and do not require image-generation tools or local source-photo paths.

The old `assets/` and `output/` folders are recoverable at `C:\Users\Dell\Downloads\portfolio-unused-assets-20260928`. One-off scripts and empty legacy folders were removed using Windows recycling. The unused `sharp` dependency was removed. See [DEPLOY_TODO.md](DEPLOY_TODO.md) for the launch checklist.

## Project evidence

- GenXYZ Lab: local README and supplied Code Practice UI; offline learning, quizzes, course content, code practice.
- Time Machine: local Flutter views verify alarms, timer, stopwatch and chess clock.
- Robot Controller: local app README verifies navigation, controls and monitoring. The supplied `trashbot_v1/results.csv` final row (epoch 100) reports precision 0.90851, recall 0.8922, mAP50 0.95146, mAP50–95 0.77472. The app README describes a classifier, while that run contains box detection metrics; the site explicitly separates them. No source code, model weights, training paths or private endpoints are shipped.

## Moderation

Editable word filter in `functions/moderation.js`, shared with the browser. Server imposes 60-second chat cooldown / 20 posts per hour, and 45-second contact cooldown / 5 attempts per hour, against both anonymous user and keyed IP hash. Exact normalized repeats are blocked for an hour. Public writes go through functions; Firestore rules deny direct writes and private reads. App Check, anonymous authentication, and owner moderation complement these checks; keyword filters are not a substitute for moderation.
