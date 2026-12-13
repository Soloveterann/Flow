# F2L Flow

A focused 3D speedcubing training companion with:

- All 41 F2L cases with 3D visualization
- Smart, back-slot, and custom practice drills
- A scramble and metronome lookahead tool
- Solve timing, progress, and mastery tracking
- Multiple themes, including liquid glass
- An installable PWA with offline support

![F2L Flow screens: Home, Learn, case detail, Practice, Metronome and Progress](docs/screenshots.jpg)

## Live app

**https://soloveterann.github.io/Flow/**

Open the app online once and let it finish loading so the service worker can cache its shell and assets. On iPhone, open the link in Safari and choose **Share → Add to Home Screen**. Progress and settings are saved in that browser profile; they are not shared between devices or browser profiles. Clearing website data removes the locally saved state and offline cache.

## Development

Prerequisite: Node.js 22 or newer.

```sh
npm install --no-audit --no-fund
npm run dev       # local dev server at http://localhost:3000
npm run lint      # TypeScript type-check
npm test          # Vitest unit and regression tests
npm run build     # production build and service-worker generation
npm run test:e2e  # Playwright tests against the production build
```

Run `npm run build` before `npm run test:e2e`. Playwright starts a local Vite preview server and runs the suite in mobile and desktop Chromium projects.

## App structure

- `index.html` is the Vite entry document. It supplies the app metadata and initial loading splash.
- `src/main.tsx` is the production entry point. It registers the service worker, mounts the React app, and removes the splash after startup.
- `src/App.tsx` connects the main pages, navigation, dialogs, and app-level actions.
- `src/pages/` and `src/components/` contain the page and reusable UI components. `src/state/useAppState.ts` manages app state, while `src/data/` and `src/domain/` hold data and domain logic, including local persistence.
- `src/styles/` contains the app styles. Vite uses the React and Tailwind CSS plugins configured in `vite.config.ts`.
- `scripts/generate-service-worker.mjs` creates a versioned service worker that precaches the production build under the GitHub Pages project path.

The repository also retains the earlier AI Studio export in `runtime/` and patch utilities in `scripts/runtime-patches.ts`. Vitest keeps those legacy runtime patches checked; the deployed app is mounted from the React entry point above.

## Tests

`tests/` contains Vitest checks for app data and state as well as the retained runtime patch safeguards. `e2e/app.spec.ts` exercises startup, Learn and case interactions, custom algorithms, cube-stage sizing across pages, and metronome behavior on mobile and desktop Chromium. The Reset progress → Home flow is not yet covered by an end-to-end test.

## Deployment

GitHub Actions builds and deploys `dist/` to GitHub Pages. Pushes to `main` trigger `.github/workflows/deploy.yml`; the workflow can also be started manually from the Actions tab. The repository's Pages source must be **GitHub Actions**, not **Deploy from a branch**.

## Offline use

The first launch needs an internet connection so the service worker can cache the app. After the cache is ready, the shell, app assets, icons, and bundled resources can load offline. Practice and locally saved progress work without a connection; browser features that require network access remain unavailable while disconnected. The service worker is served under `/Flow/`, matching the GitHub Pages project URL, and stays within that path's scope.
