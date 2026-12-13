# Extracted runtime state model

This file records the original state model recovered from the React bundle in `runtime/f2l-flow-runtime.html`.

## Persistence

The bundle uses these localStorage keys:

- `f2lTrainerState` — serialized application state.
- `f2lTrainerPrev` — previous-state key (read by the runtime; exact lifecycle still needs mapping).
- `f2lTrainerSeedId` — seed version marker.

## Top-level state

- Navigation: `page`, `caseNo`, `slot`, `learnDetail`, `learnTab`, `progressTab`.
- Case library: `learnGroup`, `learnSearch`, `learnSort`, `learnStatus`.
- Algorithm customization: `preferred`, `custom`.
- Practice: `caseNo`, `slotIndex`, `streaks`, `mastered`, `order`, `timer`, `splitTimer`, `paceEnabled`, `paceBpm`, `randomAuf`, timestamps, active/paused flags, session, summary, selected cases.
- Progress: `history`, `attempts`, `correct`, `incorrect`, `reveals`, `elapsed`, `completedAt`.
- Appearance: `theme`, `colorMode`, `glassLevel`, `crossColor`, `maskingMode`.

## Recovered default values

The editable `src/state/default-state.ts` preserves the original initial values:
- Initial page `home`, case 1, slot `Front Right`.
- Practice order `fixed`; timer, split timer, pace and random AUF off.
- Pace BPM 90.
- Theme `studio`, dark mode, glass level 65.
- Cross color `white`; masking mode `dim-ll`.

## Recovered normalization behaviour

The runtime's state hydration function `Bt`:
- Starts from the default state and merges saved state.
- Converts the legacy `guide` page to `learn` with the guide tab active.
- Supplies defaults for missing library, preference, custom algorithm and practice objects.
- Forces legacy split timer off during hydration.
- Clamps pace BPM to 1–999 and rounds it.
- Normalizes arrays for history and elapsed values.
- Normalizes theme/color mode through the runtime theme resolver.
- Clamps glass level and supplies cross-color/masking defaults.

## Practice state transitions observed in the runtime

The state controller `Ut` includes actions for:
- Navigation, opening a case detail, changing slot, and changing library/progress tabs.
- Setting case status and preferred algorithm.
- Adding, editing, deleting and restoring custom algorithms.
- Selecting cases and starting all/selected/random practice sessions.
- Recording attempts, recognition/execution times, streaks and mastery.
- Revealing solutions, pausing/resuming and ending sessions.
- Recording Lookahead solves.
- Completing a practice journey and saving history/elapsed metrics.

## Next implementation step

Rebuild the controller as typed reducers/actions and write unit tests against the observed transition rules. The minified `Ut` remains the behavioural reference until each action has a clean-source equivalent.
