import {useMemo, useState} from 'react';
import {Check, ChevronDown, Play, Search, SlidersHorizontal, X} from 'lucide-react';
import {F2L_CASES} from '../data/cases';
import {GROUP_SHORT_LABELS, makeSlotKey, SLOTS} from '../data/slots';
import {isRotationless} from '../domain/cube';
import type {AppState, LearnSortId, LearnStatus, SlotName} from '../types';
import {CaseThumbnail} from '../components/CaseThumbnail';

export interface LearnListPageProps {
  state: AppState;
  onSelectCase: (caseNo: number, slot: SlotName) => void;
  onPracticeCases: (cases: number[]) => void;
  onChangeGroup: (group: string) => void;
  onChangeSearch: (search: string) => void;
  onChangeSort: (sort: LearnSortId) => void;
}

type StatusFilterId = 'all' | LearnStatus;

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

  const shortSlotLabel = (sName: SlotName) =>
    sName.replace('Front ', 'F').replace('Back ', 'B').replace('Right', 'R').replace('Left', 'L');

  const renderSlotSelector = (extraClass = '') => (
    <div role="group" aria-label="Preview slot" className={`t-well ll-slot-seg ${extraClass}`}>
      {SLOTS.map(sName => {
        const active = slot === sName;
        return (
          <button
            key={sName}
            type="button"
            onClick={() => setSlot(sName)}
            aria-pressed={active}
            title={`Preview ${sName} slot`}
            className={`ll-slot-btn ${active ? 'is-on' : ''}`}
          >
            {shortSlotLabel(sName)}
          </button>
        );
      })}
    </div>
  );

  const renderCard = (c: (typeof F2L_CASES)[number]) => {
    const st = getStatus(c.case);
    const isLearned = st === 'Learned';
    const isLearning = st === 'Learning';
    const masteredCount = SLOTS.filter(sName => !!state.practice.mastered[makeSlotKey(c.case, sName)]).length;
    const slotInfo = c.slots[slot];
    const alg = state.preferred[makeSlotKey(c.case, slot)] || slotInfo.algorithm;

    if (compact) {
      return (
        <button
          key={c.case}
          type="button"
          onClick={() => onSelectCase(c.case, slot)}
          className="t-card t-card-interactive group ll-card ll-card-compact"
          style={isLearned ? {borderColor: 'var(--t-accent)'} : undefined}
        >
          <div className="ll-card-top">
            <span className="ll-card-num t-text">F2L-{c.case}</span>
            {isLearned ? (
              <span className="ll-dot-learned" title="Learned">
                <Check className="w-2.5 h-2.5" aria-hidden="true" />
              </span>
            ) : isLearning ? (
              <span className="ll-dot-learning" title="Learning" />
            ) : (
              <span className="ll-card-mastery t-muted">{masteredCount}/4</span>
            )}
          </div>
          <div className="ll-thumb-wrap">
            <CaseThumbnail
              caseNo={c.case}
              setup={slotInfo.setup}
              slot={slot}
              crossColor={state.crossColor}
              maskingMode={state.maskingMode}
              className="w-14 h-14 transition-transform duration-200 group-hover:scale-105"
            />
          </div>
          <div className="h-1 rounded-full t-progress-track overflow-hidden w-full">
            <div
              className="h-full rounded-full t-progress-fill transition-all"
              style={{width: `${masteredCount * 25}%`}}
            />
          </div>
        </button>
      );
    }

    return (
      <button
        key={c.case}
        type="button"
        onClick={() => onSelectCase(c.case, slot)}
        className="t-card t-card-interactive group ll-card"
        style={isLearned ? {borderColor: 'var(--t-accent)'} : undefined}
      >
        <div className="ll-card-top">
          <span className="ll-card-num t-text">F2L-{c.case}</span>
          {isLearned ? (
            <span className="ll-badge-learned">
              <Check className="w-2.5 h-2.5" aria-hidden="true" />
              Learned
            </span>
          ) : isLearning ? (
            <span className="ll-badge-learning">
              <span className="ll-dot-learning" />
              Learning
            </span>
          ) : (
            <span className="ll-card-mastery t-muted">{masteredCount}/4</span>
          )}
        </div>
        <div className="ll-thumb-wrap">
          <CaseThumbnail
            caseNo={c.case}
            setup={slotInfo.setup}
            slot={slot}
            crossColor={state.crossColor}
            maskingMode={state.maskingMode}
            className="w-16 h-16 sm:w-20 sm:h-20 transition-transform duration-200 group-hover:scale-105"
          />
        </div>
        <div className="ll-card-foot">
          <span className="ll-card-group t-muted">{GROUP_SHORT_LABELS[c.group] || c.group}</span>
          <div className="ll-card-alg-row">
            <span className="ll-card-alg t-text">{alg}</span>
            {isLearned && <span className="ll-card-mastery t-muted shrink-0">{masteredCount}/4</span>}
          </div>
          <div className="h-1 rounded-full t-progress-track overflow-hidden">
            <div
              className="h-full rounded-full t-progress-fill transition-all"
              style={{width: `${masteredCount * 25}%`}}
            />
          </div>
        </div>
      </button>
    );
  };

  const statusTabs: Array<{id: StatusFilterId; label: string; count: number}> = [
    {id: 'all', label: 'All', count: statusCounts.all},
    {id: 'Not Learned', label: 'To Learn', count: statusCounts['Not Learned']},
    {id: 'Learning', label: 'Learning', count: statusCounts.Learning},
    {id: 'Learned', label: 'Learned', count: statusCounts.Learned},
  ];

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
          <div
            className="h-full rounded-full t-progress-fill transition-all duration-300"
            style={{width: `${pct}%`}}
          />
        </div>
      </div>

      <section className="t-card ll-toolbar">
        <div className="ll-search-row">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 t-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="learnSearch"
              type="search"
              aria-label="Search F2L cases"
              value={state.learnSearch}
              onChange={ev => onChangeSearch(ev.target.value)}
              placeholder="Search # or name (e.g. 12, Slotted)..."
              className="t-input w-full pl-9 pr-8 py-2 text-sm"
            />
            {state.learnSearch && (
              <button
                type="button"
                onClick={() => onChangeSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 t-muted hover:opacity-80 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {renderSlotSelector('ll-slot-desktop')}
          <button
            type="button"
            onClick={() => setFiltersOpen(v => !v)}
            aria-expanded={filtersOpen}
            className={`ll-filters-btn ${filtersOpen || hasExtraFilters ? 't-btn-accent-soft' : 't-btn-secondary'}`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Options</span>
            {hasExtraFilters && <span className="ll-dot-accent" />}
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${filtersOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="ll-quick-row">
          <div role="tablist" aria-label="Filter by learning status" className="ll-status-tabs no-scrollbar">
            {statusTabs.map(tab => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`ll-chip ${active ? 't-btn-accent-soft is-on' : 't-well-btn'}`}
                >
                  <span>{tab.label}</span>
                  <span className="ll-chip-count">{tab.count}</span>
                </button>
              );
            })}
          </div>
          {renderSlotSelector('ll-slot-mobile')}
        </div>

        <div role="tablist" aria-label="Filter by F2L group" className="ll-group-tabs no-scrollbar">
          {groups.map(grp => {
            const active = state.learnGroup === grp;
            const count = grp === 'All groups' ? F2L_CASES.length : F2L_CASES.filter(c => c.group === grp).length;
            return (
              <button
                key={grp}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeGroup(grp)}
                className={`ll-chip ${active ? 't-btn-accent-soft is-on' : 't-well-btn'}`}
              >
                <span>{GROUP_SHORT_LABELS[grp] || grp}</span>
                <span className="ll-chip-count">{count}</span>
              </button>
            );
          })}
        </div>

        {filtersOpen && (
          <div className="ll-options-drawer t-divider">
            <div>
              <label htmlFor="learnSort" className="ll-opt-label t-muted">
                Sort order
              </label>
              <select
                id="learnSort"
                value={state.learnSort}
                onChange={ev => onChangeSort(ev.target.value as LearnSortId)}
                className="t-input w-full px-2.5 py-1.5 text-xs"
              >
                <option value="number">Case number (1–41)</option>
                <option value="unlearned">Unlearned first</option>
                <option value="learned">Learned first</option>
                <option value="category">Group A–Z</option>
              </select>
            </div>
            <div>
              <span className="ll-opt-label t-muted">Card layout</span>
              <div role="group" aria-label="Card layout" className="t-well ll-density-seg">
                <button
                  type="button"
                  onClick={() => setCompact(false)}
                  aria-pressed={!compact}
                  className={`ll-slot-btn ${!compact ? 'is-on' : ''}`}
                >
                  Detailed
                </button>
                <button
                  type="button"
                  onClick={() => setCompact(true)}
                  aria-pressed={compact}
                  className={`ll-slot-btn ${compact ? 'is-on' : ''}`}
                >
                  Compact
                </button>
              </div>
            </div>
            <div className="ll-opt-full t-divider">
              <label className="inline-flex items-center gap-2 text-xs font-medium t-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={rotationlessOnly}
                  onChange={ev => setRotationlessOnly(ev.target.checked)}
                  className="w-4 h-4 rounded cursor-pointer"
                  style={{accentColor: 'var(--t-accent)'}}
                />
                <span>Rotationless only (no x/y/z cube rotations for {slot})</span>
              </label>
            </div>
          </div>
        )}
      </section>

      {filtered.length === 0 ? (
        <div className="t-card p-8 text-center space-y-3">
          <p className="text-sm t-muted">
            No matching cases found. Try clearing your filters or choosing another group.
          </p>
          {hasAnyFilter && (
            <button
              type="button"
              onClick={() => {
                onChangeSearch('');
                onChangeGroup('All groups');
                setStatusFilter('all');
                setRotationlessOnly(false);
              }}
              className="t-btn-secondary px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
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
                    <Play className="w-3 h-3" />
                    <span>Practice</span>
                  </button>
                </div>
                <div className={gridClass}>{sec.cases.map(renderCard)}</div>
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
              <Play className="w-3 h-3" />
              <span>Practice shown</span>
            </button>
          </div>
          <div className={gridClass}>{filtered.map(renderCard)}</div>
        </div>
      )}
    </div>
  );
}
