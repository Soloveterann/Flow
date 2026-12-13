import {ChevronDown, Search, SlidersHorizontal, X} from 'lucide-react';
import {F2L_CASES} from '../../data/cases';
import {GROUP_SHORT_LABELS, SLOTS} from '../../data/slots';
import type {AppState, LearnSortId, LearnStatus, SlotName} from '../../types';

export type StatusFilterId = 'all' | LearnStatus;

export interface LearnFiltersToolbarProps {
  state: AppState;
  slot: SlotName;
  onChangeSlot: (slot: SlotName) => void;
  statusFilter: StatusFilterId;
  onChangeStatusFilter: (status: StatusFilterId) => void;
  statusCounts: {
    all: number;
    'Not Learned': number;
    Learning: number;
    Learned: number;
  };
  groups: string[];
  filtersOpen: boolean;
  onToggleFilters: () => void;
  rotationlessOnly: boolean;
  onToggleRotationless: () => void;
  compact: boolean;
  onChangeCompact: (compact: boolean) => void;
  hasExtraFilters: boolean;
  onChangeGroup: (group: string) => void;
  onChangeSearch: (search: string) => void;
  onChangeSort: (sort: LearnSortId) => void;
}

function shortSlotLabel(sName: SlotName): string {
  return sName.replace('Front ', 'F').replace('Back ', 'B').replace('Right', 'R').replace('Left', 'L');
}

export function LearnFiltersToolbar({
  state,
  slot,
  onChangeSlot,
  statusFilter,
  onChangeStatusFilter,
  statusCounts,
  groups,
  filtersOpen,
  onToggleFilters,
  rotationlessOnly,
  onToggleRotationless,
  compact,
  onChangeCompact,
  hasExtraFilters,
  onChangeGroup,
  onChangeSearch,
  onChangeSort,
}: LearnFiltersToolbarProps) {
  const statusTabs: Array<{id: StatusFilterId; label: string; count: number}> = [
    {id: 'all', label: 'All', count: statusCounts.all},
    {id: 'Not Learned', label: 'To Learn', count: statusCounts['Not Learned']},
    {id: 'Learning', label: 'Learning', count: statusCounts.Learning},
    {id: 'Learned', label: 'Learned', count: statusCounts.Learned},
  ];

  const renderSlotSelector = (extraClass = '') => (
    <div role="group" aria-label="Preview slot" className={`t-well ll-slot-seg ${extraClass}`}>
      {SLOTS.map(sName => {
        const active = slot === sName;
        return (
          <button
            key={sName}
            type="button"
            onClick={() => onChangeSlot(sName)}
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

  return (
    <section className="t-card ll-toolbar" aria-label="Case filters">
      <div className="ll-search-row">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 t-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            id="learnSearch"
            type="search"
            aria-label="Search F2L cases"
            value={state.learnSearch}
            onChange={ev => onChangeSearch(ev.target.value)}
            placeholder="Search cases…"
            className="t-input w-full min-h-[44px] pl-9 pr-11 py-2 text-sm"
          />
          {state.learnSearch && (
            <button
              type="button"
              onClick={() => onChangeSearch('')}
              aria-label="Clear search"
              className="absolute right-0 inset-y-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center t-muted hover:opacity-80 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {renderSlotSelector('ll-slot-desktop')}
        <button
          type="button"
          onClick={onToggleFilters}
          aria-expanded={filtersOpen}
          className={`ll-filters-btn ${filtersOpen || hasExtraFilters ? 't-btn-accent-soft' : 't-btn-secondary'}`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Options</span>
          {hasExtraFilters && <span className="ll-dot-accent" aria-hidden="true" />}
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${filtersOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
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
                onClick={() => onChangeStatusFilter(tab.id)}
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
              className="t-input w-full min-h-[44px] px-3 py-2 text-xs"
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
                onClick={() => onChangeCompact(false)}
                aria-pressed={!compact}
                className={`ll-slot-btn ${!compact ? 'is-on' : ''}`}
              >
                Detailed
              </button>
              <button
                type="button"
                onClick={() => onChangeCompact(true)}
                aria-pressed={compact}
                className={`ll-slot-btn ${compact ? 'is-on' : ''}`}
              >
                Compact
              </button>
            </div>
          </div>
          <div className="ll-opt-full t-divider">
            <button
              type="button"
              role="switch"
              aria-checked={rotationlessOnly}
              onClick={onToggleRotationless}
              className="sf-switch-row"
            >
              <span className="text-xs font-medium t-text">
                Rotationless only (no x/y/z cube rotations for {slot})
              </span>
              <span className={`sf-switch-track ${rotationlessOnly ? 'is-on' : ''}`} aria-hidden="true">
                <span className="sf-switch-thumb" />
              </span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
