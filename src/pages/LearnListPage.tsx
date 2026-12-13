import {useMemo, useState} from 'react';
import {Play, SearchX} from 'lucide-react';
import {F2L_CASES} from '../data/cases';
import {makeSlotKey} from '../data/slots';
import {isRotationless} from '../domain/cube';
import type {AppState, LearnSortId, LearnStatus, SlotName} from '../types';
import {LearnCaseCard} from '../components/learn/LearnCaseCard';
import {LearnFiltersToolbar, type StatusFilterId} from '../components/learn/LearnFiltersToolbar';

export interface LearnListPageProps {
  state: AppState;
  onSelectCase: (caseNo: number, slot: SlotName) => void;
  onPracticeCases: (cases: number[]) => void;
  onChangeGroup: (group: string) => void;
  onChangeSearch: (search: string) => void;
  onChangeSort: (sort: LearnSortId) => void;
}

export function LearnListPage({
  state,
  onSelectCase,
  onPracticeCases,
  onChangeGroup,
  onChangeSearch,
  onChangeSort,
}: LearnListPageProps) {
  const [slot, setSlot] = useState<SlotName>('Front Right');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [rotationlessOnly, setRotationlessOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilterId>('all');
  const [compact, setCompact] = useState(false);

  const groups = useMemo(() => ['All groups', ...Array.from(new Set(F2L_CASES.map(c => c.group)))], []);
  const getStatus = (caseNo: number): LearnStatus => state.learnStatus[caseNo] || 'Not Learned';

  const groupCases = useMemo(
    () => (state.learnGroup === 'All groups' ? F2L_CASES : F2L_CASES.filter(c => c.group === state.learnGroup)),
    [state.learnGroup],
  );

  const statusCounts = useMemo(() => {
    let notLearned = 0;
    let learning = 0;
    let learned = 0;
    for (const c of groupCases) {
      const st = getStatus(c.case);
      if (st === 'Learned') learned++;
      else if (st === 'Learning') learning++;
      else notLearned++;
    }
    return {
      all: groupCases.length,
      'Not Learned': notLearned,
      Learning: learning,
      Learned: learned,
    };
  }, [groupCases, state.learnStatus]);

  const filtered = useMemo(() => {
    const q = state.learnSearch.trim().toLowerCase();
    let list = groupCases;
    if (statusFilter !== 'all') {
      list = list.filter(c => getStatus(c.case) === statusFilter);
    }
    if (q) {
      list = list.filter(c =>
        [String(c.case), `f2l-${c.case}`, `f2l ${c.case}`, c.group, getStatus(c.case)].some(val =>
          val.toLowerCase().includes(q),
        ),
      );
    }
    if (rotationlessOnly) {
      list = list.filter(c => isRotationless(state.preferred[makeSlotKey(c.case, slot)] || c.slots[slot].algorithm));
    }
    return [...list].sort((x, y) => {
      const lx = getStatus(x.case) === 'Learned';
      const ly = getStatus(y.case) === 'Learned';
      if (state.learnSort === 'unlearned') return Number(lx) - Number(ly) || x.case - y.case;
      if (state.learnSort === 'learned') return Number(ly) - Number(lx) || x.case - y.case;
      if (state.learnSort === 'category') return x.group.localeCompare(y.group) || x.case - y.case;
      return x.case - y.case;
    });
  }, [groupCases, statusFilter, state.learnSearch, rotationlessOnly, slot, state.learnSort, state.learnStatus, state.preferred]);

  const groupedSections = useMemo(() => {
    if (state.learnSort === 'unlearned' || state.learnSort === 'learned') return null;
    const baseGroups = groups.filter(g => g !== 'All groups');
    const ordered = state.learnSort === 'category' ? [...baseGroups].sort((x, y) => x.localeCompare(y)) : baseGroups;
    const map = new Map<string, typeof filtered>();
    for (const c of filtered) {
      const arr = map.get(c.group);
      if (arr) arr.push(c);
      else map.set(c.group, [c]);
    }
    return ordered
      .map(name => ({name, cases: map.get(name) || []}))
      .filter(sec => sec.cases.length > 0);
  }, [filtered, groups, state.learnSort]);

  const learnedTotal = statusCounts.Learned;
  const pct = groupCases.length ? Math.round((learnedTotal / groupCases.length) * 100) : 0;
  const hasExtraFilters = state.learnSort !== 'number' || rotationlessOnly || compact;
  const hasAnyFilter = Boolean(
    state.learnSearch || state.learnGroup !== 'All groups' || statusFilter !== 'all' || rotationlessOnly,
  );

  const gridClass = compact ? 'll-grid ll-grid-compact' : 'll-grid';

  return (
    <div className="ll-screen">
      <div className="ll-header">
        <div className="ll-header-row">
          <div className="ll-title-group">
            <h1 className="ll-h1 t-canvas-title">F2L Cases</h1>
            <span className="ll-summary t-canvas-muted">
              {learnedTotal}/{groupCases.length} learned · {pct}%
            </span>
          </div>
          <span className="ll-shown t-canvas-muted">{filtered.length} shown</span>
        </div>
        <div className="h-1.5 rounded-full t-progress-track overflow-hidden">
          <div className="h-full rounded-full t-progress-fill" style={{width: `${pct}%`}} />
        </div>
      </div>

      <LearnFiltersToolbar
        state={state}
        slot={slot}
        onChangeSlot={setSlot}
        statusFilter={statusFilter}
        onChangeStatusFilter={setStatusFilter}
        statusCounts={statusCounts}
        groups={groups}
        filtersOpen={filtersOpen}
        onToggleFilters={() => setFiltersOpen(v => !v)}
        rotationlessOnly={rotationlessOnly}
        onToggleRotationless={() => setRotationlessOnly(v => !v)}
        compact={compact}
        onChangeCompact={setCompact}
        hasExtraFilters={hasExtraFilters}
        onChangeGroup={onChangeGroup}
        onChangeSearch={onChangeSearch}
        onChangeSort={onChangeSort}
      />

      {filtered.length === 0 ? (
        <section className="t-card p-8 sm:p-10 text-center flex flex-col items-center gap-3" aria-live="polite">
          <span className="w-11 h-11 rounded-full t-well inline-flex items-center justify-center t-muted">
            <SearchX className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="space-y-1 max-w-sm">
            <h2 className="text-base font-semibold t-text">No matching F2L cases</h2>
            <p className="text-xs t-muted leading-relaxed">
              {rotationlessOnly
                ? `No rotationless cases match the active filters for ${slot}.`
                : 'Try adjusting your search query, status tab, or F2L group filter.'}
            </p>
          </div>
          {hasAnyFilter && (
            <button
              type="button"
              onClick={() => {
                onChangeSearch('');
                onChangeGroup('All groups');
                setStatusFilter('all');
                setRotationlessOnly(false);
              }}
              className="t-btn-secondary px-4 min-h-[44px] text-xs font-semibold cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </section>
      ) : groupedSections ? (
        <div className="ll-sections">
          {groupedSections.map(sec => {
            const secLearned = sec.cases.filter(c => getStatus(c.case) === 'Learned').length;
            return (
              <section key={sec.name} className="ll-section">
                <div className="ll-section-head">
                  <div className="min-w-0">
                    <h2 className="ll-section-title t-canvas-title">{sec.name}</h2>
                    <p className="ll-section-sub t-canvas-muted">
                      {sec.cases.length} cases · {secLearned}/{sec.cases.length} learned
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPracticeCases(sec.cases.map(c => c.case))}
                    className="t-btn-secondary ll-practice-btn"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Practice</span>
                  </button>
                </div>
                <div className={gridClass}>
                  {sec.cases.map(c => (
                    <LearnCaseCard
                      key={c.case}
                      caseInfo={c}
                      slot={slot}
                      state={state}
                      status={getStatus(c.case)}
                      compact={compact}
                      onSelectCase={onSelectCase}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="ll-section">
          <div className="ll-section-head">
            <span className="ll-section-sub t-canvas-muted">
              {filtered.length} cases sorted by {state.learnSort === 'unlearned' ? 'unlearned first' : 'learned first'}
            </span>
            <button
              type="button"
              onClick={() => onPracticeCases(filtered.map(c => c.case))}
              className="t-btn-secondary ll-practice-btn"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Practice shown</span>
            </button>
          </div>
          <div className={gridClass}>
            {filtered.map(c => (
              <LearnCaseCard
                key={c.case}
                caseInfo={c}
                slot={slot}
                state={state}
                status={getStatus(c.case)}
                compact={compact}
                onSelectCase={onSelectCase}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
