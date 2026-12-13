/*
 * F2L Flow — redesigned 41-Case Library (replaces LearnListView / `function df`).
 *
 * Uses bundle-scoped identifiers checked by tests/runtime.test.ts:
 *   L.jsxDEV, h.useState/useMemo, jt, Me, It, St, of, ce, be, ue, w, C, oe
 */
function df({state:e,onSelectCase:t,onPracticeCases:n,onChangeGroup:r,onChangeSearch:i,onChangeSort:a,onChangeMasking:o,onChangeCrossColor:s}){
  const el = (type, props, key) => (0, L.jsxDEV)(type, props || {}, key, Array.isArray(props && props.children), void 0, void 0);
  const shortGroups = {
    "All groups": "All",
    "Standard Inserts": "Standard",
    "Disconnected Pair - Standard": "Free · Standard",
    "Connected Pair - Standard": "Connected · Standard",
    "Connected Pair - White Facing Up": "Connected · White Up",
    "Disconnected Pair - White Facing Up": "Free · White Up",
    "Slotted Corner": "Slotted Corner",
    "Slotted Edge": "Slotted Edge",
    "Slotted Corner & Edge": "Slotted Both",
  };

  const [slot, setSlot] = (0, h.useState)("Front Right");
  const [filtersOpen, setFiltersOpen] = (0, h.useState)(!1);
  const [rotationlessOnly, setRotationlessOnly] = (0, h.useState)(!1);
  const [statusFilter, setStatusFilter] = (0, h.useState)("all");
  const [compact, setCompact] = (0, h.useState)(!1);

  const groups = (0, h.useMemo)(() => ["All groups", ...Array.from(new Set(jt.map(c => c.group)))], []);
  const getStatus = caseNo => e.learnStatus[caseNo] || "Not Learned";

  const groupCases = (0, h.useMemo)(
    () => (e.learnGroup === "All groups" ? jt : jt.filter(c => c.group === e.learnGroup)),
    [e.learnGroup],
  );

  const statusCounts = (0, h.useMemo)(() => {
    let notLearned = 0;
    let learning = 0;
    let learned = 0;
    for (const c of groupCases) {
      const st = getStatus(c.case);
      if (st === "Learned") learned++;
      else if (st === "Learning") learning++;
      else notLearned++;
    }
    return {all: groupCases.length, "Not Learned": notLearned, Learning: learning, Learned: learned};
  }, [groupCases, e.learnStatus]);

  const filtered = (0, h.useMemo)(() => {
    const q = e.learnSearch.trim().toLowerCase();
    let list = groupCases;
    if (statusFilter !== "all") {
      list = list.filter(c => getStatus(c.case) === statusFilter);
    }
    if (q) {
      list = list.filter(c =>
        [String(c.case), `f2l-${c.case}`, `f2l ${c.case}`, c.name, c.group, getStatus(c.case)]
          .some(val => val.toLowerCase().includes(q)),
      );
    }
    if (rotationlessOnly) {
      list = list.filter(c => St(e.preferred[It(c.case, slot)] || c.slots[slot].algorithm));
    }
    return [...list].sort((x, y) => {
      const lx = getStatus(x.case) === "Learned";
      const ly = getStatus(y.case) === "Learned";
      if (e.learnSort === "unlearned") return Number(lx) - Number(ly) || x.case - y.case;
      if (e.learnSort === "learned") return Number(ly) - Number(lx) || x.case - y.case;
      if (e.learnSort === "category") return x.group.localeCompare(y.group) || x.case - y.case;
      return x.case - y.case;
    });
  }, [groupCases, statusFilter, e.learnSearch, rotationlessOnly, slot, e.learnSort, e.learnStatus, e.preferred]);

  const groupedSections = (0, h.useMemo)(() => {
    if (e.learnSort === "unlearned" || e.learnSort === "learned") return null;
    const baseGroups = groups.filter(g => g !== "All groups");
    const ordered = e.learnSort === "category" ? [...baseGroups].sort((x, y) => x.localeCompare(y)) : baseGroups;
    const map = new Map();
    for (const c of filtered) {
      const arr = map.get(c.group);
      if (arr) arr.push(c);
      else map.set(c.group, [c]);
    }
    return ordered.map(name => ({name, cases: map.get(name) || []})).filter(sec => sec.cases.length > 0);
  }, [filtered, groups, e.learnSort]);

  const learnedTotal = statusCounts.Learned;
  const pct = groupCases.length ? Math.round((learnedTotal / groupCases.length) * 100) : 0;
  const hasExtraFilters = e.learnSort !== "number" || rotationlessOnly || compact;
  const hasAnyFilter = Boolean(e.learnSearch || e.learnGroup !== "All groups" || statusFilter !== "all" || rotationlessOnly);

  const shortSlotLabel = sName => sName.replace("Front ", "F").replace("Back ", "B").replace("Right", "R").replace("Left", "L");

  const slotSelector = extraClass => el("div", {
    role: "group",
    "aria-label": "Preview slot",
    className: `t-well ll-slot-seg ${extraClass || ""}`,
    children: Me.map(sName => {
      const active = slot === sName;
      return el("button", {
        type: "button",
        onClick: () => setSlot(sName),
        "aria-pressed": active,
        title: `Preview ${sName} slot`,
        className: `ll-slot-btn ${active ? "is-on" : ""}`,
        children: shortSlotLabel(sName),
      }, sName);
    }),
  });

  const renderCard = c => {
    const st = getStatus(c.case);
    const isLearned = st === "Learned";
    const isLearning = st === "Learning";
    const masteredCount = Me.filter(sName => !!e.practice.mastered[It(c.case, sName)]).length;
    const slotInfo = c.slots[slot];
    const alg = e.preferred[It(c.case, slot)] || slotInfo.algorithm;

    if (compact) {
      return el("button", {
        type: "button",
        onClick: () => t(c.case, slot),
        className: "t-card t-card-interactive group ll-card ll-card-compact",
        style: isLearned ? {borderColor: "var(--t-accent)"} : void 0,
        children: [
          el("div", {className: "ll-card-top", children: [
            el("span", {className: "ll-card-num t-text", children: ["F2L-", c.case]}),
            isLearned
              ? el("span", {className: "ll-dot-learned", title: "Learned", children: el(C, {className: "w-2.5 h-2.5", "aria-hidden": "true"})})
              : isLearning
                ? el("span", {className: "ll-dot-learning", title: "Learning"})
                : el("span", {className: "ll-card-mastery t-muted", children: [masteredCount, "/4"]}),
          ]}),
          el("div", {className: "ll-thumb-wrap", children: el(of, {
            caseNo: c.case,
            setup: slotInfo.setup,
            slot,
            crossColor: e.crossColor,
            maskingMode: e.maskingMode,
            className: "w-14 h-14 transition-transform duration-200 group-hover:scale-105",
          })}),
          el("div", {className: "h-1 rounded-full t-progress-track overflow-hidden w-full", children:
            el("div", {className: "h-full rounded-full t-progress-fill transition-all", style: {width: `${masteredCount * 25}%`}}),
          }),
        ],
      }, c.case);
    }

    return el("button", {
      type: "button",
      onClick: () => t(c.case, slot),
      className: "t-card t-card-interactive group ll-card",
      style: isLearned ? {borderColor: "var(--t-accent)"} : void 0,
      children: [
        el("div", {className: "ll-card-top", children: [
          el("span", {className: "ll-card-num t-text", children: ["F2L-", c.case]}),
          isLearned
            ? el("span", {className: "ll-badge-learned", children: [el(C, {className: "w-2.5 h-2.5", "aria-hidden": "true"}), "Learned"]})
            : isLearning
              ? el("span", {className: "ll-badge-learning", children: [el("span", {className: "ll-dot-learning"}), "Learning"]})
              : el("span", {className: "ll-card-mastery t-muted", children: [masteredCount, "/4"]}),
        ]}),
        el("div", {className: "ll-thumb-wrap", children: el(of, {
          caseNo: c.case,
          setup: slotInfo.setup,
          slot,
          crossColor: e.crossColor,
          maskingMode: e.maskingMode,
          className: "w-16 h-16 sm:w-20 sm:h-20 transition-transform duration-200 group-hover:scale-105",
        })}),
        el("div", {className: "ll-card-foot", children: [
          el("span", {className: "ll-card-group t-muted", children: shortGroups[c.group] || c.group}),
          el("div", {className: "ll-card-alg-row", children: [
            el("span", {className: "ll-card-alg t-text", children: alg}),
            isLearned ? el("span", {className: "ll-card-mastery t-muted shrink-0", children: [masteredCount, "/4"]}) : null,
          ]}),
          el("div", {className: "h-1 rounded-full t-progress-track overflow-hidden", children:
            el("div", {className: "h-full rounded-full t-progress-fill transition-all", style: {width: `${masteredCount * 25}%`}}),
          }),
        ]}),
      ],
    }, c.case);
  };

  const statusTabs = [
    {id: "all", label: "All", count: statusCounts.all},
    {id: "Not Learned", label: "To Learn", count: statusCounts["Not Learned"]},
    {id: "Learning", label: "Learning", count: statusCounts.Learning},
    {id: "Learned", label: "Learned", count: statusCounts.Learned},
  ];

  const headerBlock = el("div", {className: "ll-header", children: [
    el("div", {className: "ll-header-row", children: [
      el("div", {className: "ll-title-group", children: [
        el("h1", {className: "ll-h1 t-canvas-title", children: "F2L Cases"}),
        el("span", {className: "ll-summary t-canvas-muted", children: [`${learnedTotal}/${groupCases.length} learned · ${pct}%`]}),
      ]}),
      el("span", {className: "ll-shown t-canvas-muted", children: [`${filtered.length} shown`]}),
    ]}),
    el("div", {className: "h-1.5 rounded-full t-progress-track overflow-hidden", children:
      el("div", {className: "h-full rounded-full t-progress-fill transition-all duration-300", style: {width: `${pct}%`}}),
    }),
  ]});

  const toolbarCard = el("section", {className: "t-card ll-toolbar", children: [
    el("div", {className: "ll-search-row", children: [
      el("div", {className: "relative flex-1 min-w-0", children: [
        el(ce, {className: "w-4 h-4 t-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"}),
        el("input", {
          id: "learnSearch",
          type: "search",
          "aria-label": "Search F2L cases",
          value: e.learnSearch,
          onChange: ev => i(ev.target.value),
          placeholder: "Search # or name (e.g. 12, Slotted)...",
          className: "t-input w-full pl-9 pr-8 py-2 text-sm",
        }),
        e.learnSearch ? el("button", {
          type: "button",
          onClick: () => i(""),
          "aria-label": "Clear search",
          className: "absolute right-2.5 top-1/2 -translate-y-1/2 t-muted hover:opacity-80 cursor-pointer",
          children: el(be, {className: "w-3.5 h-3.5"}),
        }) : null,
      ]}),
      slotSelector("ll-slot-desktop"),
      el("button", {
        type: "button",
        onClick: () => setFiltersOpen(v => !v),
        "aria-expanded": filtersOpen,
        className: `ll-filters-btn ${filtersOpen || hasExtraFilters ? "t-btn-accent-soft" : "t-btn-secondary"}`,
        children: [
          el(ue, {className: "w-3.5 h-3.5"}),
          el("span", {children: "Options"}),
          hasExtraFilters ? el("span", {className: "ll-dot-accent"}) : null,
          el(w, {className: `w-3.5 h-3.5 transition-transform ${filtersOpen ? "rotate-180" : ""}`}),
        ],
      }),
    ]}),

    el("div", {className: "ll-quick-row", children: [
      el("div", {role: "tablist", "aria-label": "Filter by learning status", className: "ll-status-tabs no-scrollbar", children: statusTabs.map(tab => {
        const active = statusFilter === tab.id;
        return el("button", {
          type: "button",
          role: "tab",
          "aria-selected": active,
          onClick: () => setStatusFilter(tab.id),
          className: `ll-chip ${active ? "t-btn-accent-soft is-on" : "t-well-btn"}`,
          children: [
            el("span", {children: tab.label}),
            el("span", {className: "ll-chip-count", children: tab.count}),
          ],
        }, tab.id);
      })}),
      slotSelector("ll-slot-mobile"),
    ]}),

    el("div", {role: "tablist", "aria-label": "Filter by F2L group", className: "ll-group-tabs no-scrollbar", children: groups.map(grp => {
      const active = e.learnGroup === grp;
      const count = grp === "All groups" ? jt.length : jt.filter(c => c.group === grp).length;
      return el("button", {
        type: "button",
        role: "tab",
        "aria-selected": active,
        onClick: () => r(grp),
        className: `ll-chip ${active ? "t-btn-accent-soft is-on" : "t-well-btn"}`,
        children: [
          el("span", {children: shortGroups[grp] || grp}),
          el("span", {className: "ll-chip-count", children: count}),
        ],
      }, grp);
    })}),

    filtersOpen ? el("div", {className: "ll-options-drawer t-divider", children: [
      el("div", {children: [
        el("label", {htmlFor: "learnSort", className: "ll-opt-label t-muted", children: "Sort order"}),
        el("select", {id: "learnSort", value: e.learnSort, onChange: ev => a(ev.target.value), className: "t-input w-full px-2.5 py-1.5 text-xs", children: [
          el("option", {value: "number", children: "Case number (1–41)"}),
          el("option", {value: "unlearned", children: "Unlearned first"}),
          el("option", {value: "learned", children: "Learned first"}),
          el("option", {value: "category", children: "Group A–Z"}),
        ]}),
      ]}),
      el("div", {children: [
        el("span", {className: "ll-opt-label t-muted", children: "Card layout"}),
        el("div", {role: "group", "aria-label": "Card layout", className: "t-well ll-density-seg", children: [
          el("button", {type: "button", onClick: () => setCompact(!1), "aria-pressed": !compact, className: `ll-slot-btn ${!compact ? "is-on" : ""}`, children: "Detailed"}),
          el("button", {type: "button", onClick: () => setCompact(!0), "aria-pressed": compact, className: `ll-slot-btn ${compact ? "is-on" : ""}`, children: "Compact"}),
        ]}),
      ]}),
      el("div", {className: "ll-opt-full t-divider", children:
        el("label", {className: "inline-flex items-center gap-2 text-xs font-medium t-text cursor-pointer", children: [
          el("input", {type: "checkbox", checked: rotationlessOnly, onChange: ev => p(ev.target.checked), className: "w-4 h-4 rounded cursor-pointer", style: {accentColor: "var(--t-accent)"}}),
          el("span", {children: ["Rotationless only (no x/y/z cube rotations for ", slot, ")"]}),
        ]}),
      }),
    ]}) : null,
  ]});

  const gridClass = compact ? "ll-grid ll-grid-compact" : "ll-grid";

  const bodyContent = filtered.length === 0
    ? el("div", {className: "t-card p-8 text-center space-y-3", children: [
        el("p", {className: "text-sm t-muted", children: "No matching cases found. Try clearing your filters or choosing another group."}),
        hasAnyFilter ? el("button", {
          type: "button",
          onClick: () => { i(""); r("All groups"); setStatusFilter("all"); setRotationlessOnly(!1); },
          className: "t-btn-secondary px-3.5 py-1.5 text-xs font-semibold cursor-pointer",
          children: "Reset filters",
        }) : null,
      ]})
    : groupedSections
      ? el("div", {className: "ll-sections", children: groupedSections.map(sec => {
          const secLearned = sec.cases.filter(c => getStatus(c.case) === "Learned").length;
          return el("section", {className: "ll-section", children: [
            el("div", {className: "ll-section-head", children: [
              el("div", {className: "min-w-0", children: [
                el("h2", {className: "ll-section-title t-canvas-title", children: sec.name}),
                el("p", {className: "ll-section-sub t-canvas-muted", children: [`${sec.cases.length} cases · ${secLearned}/${sec.cases.length} learned`]}),
              ]}),
              el("button", {
                type: "button",
                onClick: () => n(sec.cases.map(c => c.case)),
                className: "t-btn-secondary ll-practice-btn",
                children: [el(oe, {className: "w-3 h-3"}), el("span", {children: "Practice"})],
              }),
            ]}),
            el("div", {className: gridClass, children: sec.cases.map(renderCard)}),
          ]}, sec.name);
        })})
      : el("div", {className: "ll-section", children: [
          el("div", {className: "ll-section-head", children: [
            el("span", {className: "ll-section-sub t-canvas-muted", children: [filtered.length, " cases sorted by ", e.learnSort === "unlearned" ? "unlearned first" : "learned first"]}),
            el("button", {
              type: "button",
              onClick: () => n(filtered.map(c => c.case)),
              className: "t-btn-secondary ll-practice-btn",
              children: [el(oe, {className: "w-3 h-3"}), el("span", {children: "Practice shown"})],
            }),
          ]}),
          el("div", {className: gridClass, children: filtered.map(renderCard)}),
        ]});

  return el("div", {className: "ll-screen", children: [headerBlock, toolbarCard, bodyContent]});
}
