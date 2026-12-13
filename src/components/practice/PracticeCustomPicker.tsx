import {Play, Search, SearchX, X} from 'lucide-react';
import {F2L_CASES} from '../../data/cases';
import {GROUP_SHORT_LABELS, makeSlotKey, SLOTS} from '../../data/slots';
import type {CrossColor, F2LCase, MaskingMode, PracticeSessionMode, SlotName} from '../../types';
import {CaseThumbnail} from '../CaseThumbnail';

export interface PracticeCustomPickerProps {
  picked: number[];
  pickerGroup: string;
  onChangeGroup: (group: string) => void;
  pickerQuery: string;
  onChangeQuery: (query: string) => void;
  groups: string[];
  pickerCases: F2LCase[];
  learningCases: number[];
  unmasteredCases: number[];
  mastered: Record<string, boolean>;
  crossColor: CrossColor;
  maskingMode: MaskingMode;
  onTogglePick: (caseNo: number) => void;
  onSetPick: (cases: number[]) => void;
  onStartSession: (mode: PracticeSessionMode, cases?: number[], allowedSlots?: SlotName[]) => void;
}

export function PracticeCustomPicker({
  picked,
  pickerGroup,
  onChangeGroup,
  pickerQuery,
  onChangeQuery,
  groups,
  pickerCases,
  learningCases,
  unmasteredCases,
  mastered,
  crossColor,
  maskingMode,
  onTogglePick,
  onSetPick,
  onStartSession,
}: PracticeCustomPickerProps) {
  const shownCaseIds = pickerCases.map(c => c.case);
  const allShownSelected = shownCaseIds.length > 0 && shownCaseIds.every(id => picked.includes(id));

  const toggleShown = () => {
    if (allShownSelected) {
      const set = new Set(shownCaseIds);
      onSetPick(picked.filter(id => !set.has(id)));
    } else {
      onSetPick(Array.from(new Set([...picked, ...shownCaseIds])));
    }
  };

  return (
    <section className="t-card p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold t-text">Practice by group or pick cases</h2>
          <p className="text-xs t-muted mt-0.5">
            Select cases below or launch a filtered group ({picked.length} selected)
          </p>
        </div>
        <button
          type="button"
          disabled={picked.length === 0}
          onClick={() => onStartSession('selected')}
          className="t-btn-accent-solid px-4 min-h-[44px] text-xs font-semibold transition-opacity cursor-pointer disabled:cursor-not-allowed"
        >
          Practice selected ({picked.length})
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 t-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search cases to practice"
            value={pickerQuery}
            onChange={ev => onChangeQuery(ev.target.value)}
            placeholder="Search # or group…"
            className="t-input w-full min-h-[44px] pl-9 pr-11 py-2 text-xs"
          />
          {pickerQuery && (
            <button
              type="button"
              onClick={() => onChangeQuery('')}
              aria-label="Clear search"
              className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center t-muted hover:opacity-80 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={unmasteredCases.length === 0}
            onClick={() => onSetPick(unmasteredCases)}
            className="t-well-btn px-3 min-h-[44px] text-xs font-medium cursor-pointer"
          >
            Unmastered ({unmasteredCases.length})
          </button>
          {learningCases.length > 0 && (
            <button
              type="button"
              onClick={() => onSetPick(learningCases)}
              className="t-well-btn px-3 min-h-[44px] text-xs font-medium cursor-pointer"
            >
              Learning ({learningCases.length})
            </button>
          )}
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Filter Practice case picker by group"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
      >
        {groups.map(grp => {
          const active = pickerGroup === grp;
          const cnt = grp === 'All groups' ? F2L_CASES.length : F2L_CASES.filter(c => c.group === grp).length;
          return (
            <button
              key={grp}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeGroup(grp)}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[44px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active ? 't-btn-accent-soft font-semibold' : 't-well-btn'
              }`}
              style={{borderRadius: 'var(--t-radius-btn)'}}
            >
              <span>{GROUP_SHORT_LABELS[grp] || grp}</span>
              <span className="font-mono text-[11px] opacity-75 tabular-nums">{cnt}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t t-divider">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={shownCaseIds.length === 0}
            onClick={toggleShown}
            className="t-btn-secondary px-3 min-h-[44px] text-xs font-medium cursor-pointer"
          >
            {allShownSelected ? 'Unselect shown' : 'Select shown'}
          </button>
          {picked.length > 0 && (
            <button
              type="button"
              onClick={() => onSetPick([])}
              className="t-well-btn px-3 min-h-[44px] text-xs font-medium cursor-pointer"
            >
              Clear ({picked.length})
            </button>
          )}
        </div>
        {pickerGroup !== 'All groups' && shownCaseIds.length > 0 && (
          <button
            type="button"
            onClick={() => onStartSession('selected', shownCaseIds)}
            className="t-btn-primary inline-flex items-center gap-1.5 px-3.5 min-h-[44px] text-xs font-semibold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Practice group ({shownCaseIds.length})</span>
          </button>
        )}
      </div>

      {pickerCases.length === 0 ? (
        <div className="t-well p-6 text-center space-y-2.5">
          <SearchX className="w-7 h-7 t-muted mx-auto" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold t-text">No matching F2L cases</h3>
            <p className="text-xs t-muted max-w-sm mx-auto">
              No cases match your current group filter or search term.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onChangeGroup('All groups');
              onChangeQuery('');
            }}
            className="t-btn-secondary px-4 min-h-[44px] text-xs font-semibold cursor-pointer"
          >
            Reset picker filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-2">
          {pickerCases.map(c => {
            const isPicked = picked.includes(c.case);
            const mCount = SLOTS.filter(sName => !!mastered[makeSlotKey(c.case, sName)]).length;
            return (
              <button
                key={c.case}
                type="button"
                aria-pressed={isPicked}
                onClick={() => onTogglePick(c.case)}
                className={`p-2 min-h-[44px] text-left transition-colors flex flex-col items-center gap-1 cursor-pointer ${
                  isPicked ? 't-btn-accent-soft' : 't-well-btn'
                }`}
                style={{borderRadius: 'var(--t-radius-well)'}}
              >
                <div className="w-full flex items-center justify-between text-[11px] font-mono tabular-nums">
                  <span
                    className="font-bold"
                    style={{color: isPicked ? 'var(--t-accent-soft-text)' : 'var(--t-text)'}}
                  >
                    {c.case}
                  </span>
                  <span style={{color: isPicked ? 'var(--t-accent-soft-text)' : 'var(--t-text-muted)'}}>
                    {mCount}/4
                  </span>
                </div>
                <CaseThumbnail
                  caseNo={c.case}
                  setup={c.slots['Front Right'].setup}
                  slot="Front Right"
                  crossColor={crossColor}
                  maskingMode={maskingMode}
                  className="w-11 h-11"
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
