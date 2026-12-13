# Runtime component and feature inventory

This inventory is extracted from the currently deployed React bundle. It is a reverse-engineering aid, not original source.

## Confirmed React infrastructure

- React DOM root is created with `createRoot`.
- JSX is emitted through React development `jsxDEV` calls.
- Hooks detected: state, effect, memo, callback.
- One bundled entry module; original JSX file metadata points to `/app/applet/src/main.tsx`.
- Main UI entry component is minified in the bundle; the final React render includes the home/practice/progress/settings page switch, global navigation, PWA overlays, theme overlay, dialog and toast layers.

## Readable component/function names retained in the bundle

- `PwaHeaderInstallButton`
- `PwaSettingsInstallCard`
- `PwaOverlays`
- `ThemeSheetOverlay`
- `AnimNum`

Most other function and component identifiers are minified. Use JSX call boundaries and the visible UI strings to map them during reconstruction.

## Confirmed feature areas from bundle strings

- Home screen and F2L case library (41 cases).
- Practice setup and practice session.
- Scramble display and algorithm playback.
- Metronome, BPM controls, click sound and beat indicator.
- Timer and split timer controls.
- Back-slot practice.
- Progress analytics, mastery matrix, weak cases and solve times.
- Practice journey completion and replay.
- Settings for practice order, timer, split timer, pace/metronome, random AUF, theme, color mode, glass level, cross color and piece masking.
- PWA install prompts and offline-related overlays.
- Theme selection and theme customization.

## Persistence

The bundle reads and writes browser local storage. Observed storage access sites include keys referenced by minified variables and the readable `PREFS_KEY` constant. The actual key values should be resolved from the bundle before porting persistence; do not guess them.

## Seed state

The bundled HTML includes a small initial UI seed object. A parsed copy is stored in `seed-state.json`. It is not a replacement for the full F2L case/algorithm/scramble datasets; those remain in the runtime bundle and existing project data files.

## Recovery priority

1. Extract and validate canonical case, algorithm and scramble data.
2. Map the state model and storage migrations.
3. Rebuild cube geometry/notation and algorithm playback.
4. Rebuild case library and learning/progress views.
5. Rebuild practice session, timer, metronome and drills.
6. Rebuild themes, settings, PWA and offline support.


## Data recovery update

The complete 41-case array has now been extracted into `src/data/cases.ts`, including all four slot definitions per case, algorithms, alternatives, setup moves and group labels. The exact four-slot order is in `src/data/slots.ts`, notation reference entries are in `src/data/notation.ts`, and the initial application state is in `src/state/default-state.ts`. State and persistence behaviour are documented in `STATE-MODEL.md`.
