# React source recovery

## Status

The original editable React project was not present in the repository when recovery began. The app's React implementation survives inside `runtime/f2l-flow-runtime.html`, so this is a reverse-engineering recovery rather than restoration from the original source tree.

## Evidence from the runtime

- Runtime file: `runtime/f2l-flow-runtime.html`
- Current source blob: `48eaf97ca80fe1cb5925079543a7b3a292a5fa82`
- Size: 1,596,416 characters (about 1.6 MB)
- React development JSX calls (`jsxDEV`) are present, along with React DOM `createRoot`.
- React hooks including `useState`, `useEffect`, `useMemo`, and `useCallback` are present.
- JSX development metadata identifies a single original entry file: `/app/applet/src/main.tsx`.
- No `sourceMappingURL` or embedded source map was found.
- The bundle contains hundreds of function declarations and component render calls. It retains substantial application behaviour, but identifiers are minified and original comments, file boundaries, and project configuration are absent.

## Recovery approach

1. Keep the deployed runtime untouched as the behavioural reference and rollback path.
2. Inventory the runtime's components, state model, persistence, cube rendering, algorithms, scrambles, and training flows.
3. Rebuild a clean, typed React source tree in this recovery area, using the runtime as the reference.
4. Move one feature area at a time and compare each result against the existing runtime.
5. Add regression tests for the 41 F2L cases, algorithms, scrambles, training navigation, timers, and offline behaviour.
6. Only replace the runtime after the recovered React build passes the existing checks and visual/functional comparison.

## Important preservation rules

- Preserve all 41 existing F2L cases, supplied algorithms, and scramble data exactly.
- Do not change the three algorithm alternatives already confirmed as intentional, even if a simulator rejects them.
- Preserve the current UI and behaviour unless a specific improvement is deliberately implemented and verified.
- Do not treat this reverse-engineered source as an exact copy of the lost original source.

## Reconstructed source scaffold

A separate, editable React + TypeScript + Vite project now lives entirely inside this folder. It includes:

- A standalone package manifest, Vite configuration, TypeScript configuration, and HTML entry point.
- A typed React entry point and first-pass Learn, Practice, Progress, and Settings screens.
- The extracted 41-case dataset and four-slot mapping, with the original algorithm, alternative, and setup strings retained.
- The recovered 12-theme catalogue and theme selection in Settings.
- Local persistence for the reconstruction’s current preferences and practice records.
- The original compiled stylesheet retained as a reference, with a small responsive stylesheet for the rebuilt screens.
- A dedicated GitHub Actions build workflow for this recovered project.

This is a first functional scaffold, not yet a feature-complete recreation. The original practice engine, cube visualizer, lookahead/metronome, analytics, PWA behaviour, and full theme palettes still need to be ported and tested. The live application and main branch remain untouched.

## First recovery finding

The bundled app is one large compiled React entry module. JSX development calls provide component boundaries and original line-number hints, but not the original source text. This makes systematic reconstruction feasible; it does not make a one-click exact source restore possible.
