# F2L Flow

Focused 3D speedcubing training companion with:
- Scramble & Metronome lookahead tool
- Solve time tracking
- Back-slot drills
- All 41 F2L cases
- Offline-capable installable PWA

![F2L Flow screens: Home, Learn, case detail, Practice, Metronome and Progress](docs/screenshots.jpg)

## Live app

**https://soloveterann.github.io/Flow/**

Open the link above while online and let the app finish loading once; the app shell and bundled training app are then cached on the device. You can then **Add to Home Screen** / Install and use the app offline. Progress and settings are stored locally in that browser profile. Clearing website data or using a different browser/device removes or does not share its offline cache and saved data.

## Features

- 41 F2L cases with 3D visualization
- Practice drills (Smart, Back Slots, custom picker)
- Lookahead scramble + metronome
- Progress & mastery tracking
- Multiple themes + liquid glass
- Locally saved progress and settings

## Development

Prerequisites: Node.js 22 or newer.

```sh
npm install --no-audit --no-fund
npm run dev     # local dev server on http://localhost:3000
npm run lint    # type-check
npm test        # Vitest checks for the runtime patches
npm run build   # production build + generated service worker
npm run test:e2e  # Playwright tests against the production build (run after build)
```

### How it fits together

- `index.html` is the Vite entry point. It contains the static launch splash so it paints immediately.
- `src/main.ts` is a dependency-free shell (about 4 KB). It registers the service worker, mounts the training runtime and fades out the splash, or shows a reload prompt if startup fails.
- `src/runtime.ts` fetches the training runtime, copies its styles, seed script and bundle into the page, and mounts it into `#root`.
- `runtime/f2l-flow-runtime.html` is the untouched AI Studio export of the training app. It is never edited by hand.
- `scripts/runtime-patches.ts` applies F2L Flow's changes to that export at build time (and in `npm run dev`), emitting the result at `assets/aistudio/`. Each patch must match exactly once, so a re-export that no longer fits fails the build instead of shipping broken. Current patches:
  - empty seed state, so new installs start with no progress;
  - a seed can never overwrite progress that is already saved;
  - the origin-root `/sw.js` fallback is removed (the shell is the only service-worker owner);
  - the redesigned case detail screen (`runtime/patches/learn-detail-view.js` and `.css`).
- `scripts/generate-service-worker.mjs` writes a versioned `dist/sw.js` that precaches every built file under the GitHub Pages project path.

`tests/runtime.test.ts` checks every patch against the export, and `e2e/app.spec.ts` drives the built app in Chromium on phone and desktop sizes (fresh start, case screen, custom algorithms, metronome).

### Source

The export is compiled React. The original TypeScript source (`src/views/LearnDetailView.tsx`, `components/CubeStage.tsx` and so on) lives in the AI Studio applet that produced it. Exporting that project and committing its `src/` would let these patches become ordinary source edits.

## Deployment

GitHub Actions builds the Vite project and deploys `dist/` to GitHub Pages. Pushing to `main` triggers `.github/workflows/deploy.yml`; the repository's Pages source must be set to **GitHub Actions**, not **Deploy from a branch**. The workflow can also be started manually from the Actions tab.

## Offline use

The first launch needs an internet connection so the service worker can cache the app. After its initial cache is complete, the app shell, training interface, icons, and bundled resources can load without a connection. Core practice and locally saved progress work offline; browser features that inherently need network access remain unavailable while disconnected. On iPhone, open the app online once in Safari, then use **Share → Add to Home Screen**. The service worker is served under `/Flow/`, matching this repository's GitHub Pages project URL. It stays within the project scope and does not require a domain-root worker.
