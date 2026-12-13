/*
 * F2L Flow — streamlined Progress view (replaces ProgressView / `function kf`).
 *
 * Uses bundle-scoped identifiers checked by tests/runtime.test.ts:
 *   h.useMemo, h.createElement, jt, Me, It, AnimNum
 */
function kf({state:e,onOpenCase:r,onPracticeCases:i,onPracticeSlot:pSlot,onOpenLookahead:a}){
  const el = h.createElement;
  const mastered = e.practice.mastered || {};
  const casesMastered = jt.filter(c => Me.every(s => !!mastered[It(c.case, s)])).length;
  const slotsMastered = Object.keys(mastered).filter(k => mastered[k]).length;
  const attempts = e.attempts || 0;
  const correct = e.correct || 0;
  const accuracy = attempts ? Math.round(correct / attempts * 100) : null;
  const elapsed = e.elapsed || [];
  const avgSec = elapsed.length ? (elapsed.reduce((sum, v) => sum + v, 0) / elapsed.length / 1e3).toFixed(2) : null;
  const bestSec = elapsed.length ? (Math.min(...elapsed) / 1e3).toFixed(2) : null;
  const history = e.history || [];

  const timedRows = (0, h.useMemo)(() => {
    const map = new Map();
    for (const item of history) {
      if (typeof item.durationMs !== "number") continue;
      let entry = map.get(item.case);
      if (!entry) {
        entry = {totals: []};
        map.set(item.case, entry);
      }
      entry.totals.push(item.durationMs);
    }
    const rows = [];
    for (const [caseNo, entry] of map.entries()) {
      const avgTotalMs = entry.totals.reduce((s, v) => s + v, 0) / entry.totals.length;
      rows.push({caseNo, timedCount: entry.totals.length, avgTotalMs});
    }
    return rows.sort((x, y) => y.avgTotalMs - x.avgTotalMs || x.caseNo - y.caseNo);
  }, [history]);

  const maxMs = (0, h.useMemo)(
    () => (timedRows.length ? Math.max(400, ...timedRows.map(x => x.avgTotalMs)) : 1000),
    [timedRows],
  );

  const slotStats = (0, h.useMemo)(() => Me.map(slot => {
    const count = jt.filter(c => !!mastered[It(c.case, slot)]).length;
    return {slot, count, pct: Math.round(count / jt.length * 100)};
  }), [mastered]);

  const slotLabels = {"Front Right": "FR", "Front Left": "FL", "Back Right": "BR", "Back Left": "BL"};
  const isBlank = attempts === 0 && slotsMastered === 0;

  return el("div", {className: "pr-shell pg-screen"},
    el("div", {className: "pr-head"},
      el("div", {className: "min-w-0"},
        el("h1", {className: "ll-h1 t-canvas-title"}, "Progress"),
        el("p", {className: "text-xs sm:text-sm t-canvas-muted mt-0.5 tabular-nums"}, `${casesMastered}/41 cases · ${slotsMastered}/164 slots mastered`),
      ),
      isBlank && el("button", {
        type: "button",
        onClick: a,
        className: "t-btn-primary px-3.5 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer",
      }, "Start Practice"),
    ),

    el("section", {className: "pg-kpis" + (avgSec ? " has-time" : "")},
      el("div", {className: "t-card pr-kpi"},
        el("div", {className: "pr-kpi-val"}, el(AnimNum, {value: casesMastered, suffix: "/41"})),
        el("div", {className: "pr-kpi-sub"},
          el("span", null, "Cases mastered"),
          el("span", {className: "font-mono tabular-nums"}, `${slotsMastered}/164 slots`),
        ),
      ),
      el("div", {className: "t-card pr-kpi"},
        el("div", {className: "pr-kpi-val"}, accuracy === null ? "—" : el(AnimNum, {value: accuracy, suffix: "%"})),
        el("div", {className: "pr-kpi-sub"},
          el("span", null, "Accuracy"),
          el("span", {className: "font-mono tabular-nums"}, attempts > 0 ? `${correct}/${attempts}` : "No solves yet"),
        ),
      ),
      avgSec && el("div", {className: "t-card pr-kpi"},
        el("div", {className: "pr-kpi-val"}, el(AnimNum, {value: Number(avgSec), decimals: 2, suffix: "s"})),
        el("div", {className: "pr-kpi-sub"},
          el("span", null, "Avg solve time"),
          bestSec && el("span", {className: "font-mono tabular-nums"}, `Best ${bestSec}s`),
        ),
      ),
    ),

    el("section", {className: "pr-slots", "aria-label": "Mastery by slot angle"},
      slotStats.map(({slot, count, pct}) => el("button", {
        key: slot,
        type: "button",
        onClick: () => (pSlot ? pSlot(slot) : a()),
        title: `Drill ${slot} slot`,
        className: "t-card t-card-interactive pr-slot-btn",
      },
        el("div", {className: "pr-slot-top"},
          el("span", {className: "text-xs font-semibold t-text whitespace-nowrap"}, slot),
          el("span", {className: "text-xs font-mono font-semibold tabular-nums t-muted"}, `${count}/41`),
        ),
        el("div", {className: "pr-slot-track"},
          el("div", {className: "pr-slot-fill", style: {width: `${pct}%`}}),
        ),
      )),
    ),

    el("section", {className: "t-card p-5 sm:p-6 space-y-4"},
      el("div", {className: "flex flex-wrap items-baseline justify-between gap-2"},
        el("h2", {className: "text-base font-semibold t-text"}, "Case mastery matrix"),
        el("span", {className: "text-xs t-muted"}, "4 slots per case · tap any case to review"),
      ),
      el("div", {className: "grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-8 gap-2"},
        jt.map(c => {
          const flags = Me.map(s => !!mastered[It(c.case, s)]);
          const done = flags.filter(Boolean).length;
          const full = done === 4;
          return el("button", {
            key: c.case,
            type: "button",
            onClick: () => r(c.case),
            "aria-label": `F2L ${c.case}, ${done} of 4 slots mastered`,
            className: "p-2.5 text-left transition-colors cursor-pointer " + (full ? "t-btn-accent-soft" : "t-well-btn"),
            style: {borderRadius: "var(--t-radius-well)"},
          },
            el("div", {className: "flex items-center justify-between gap-1"},
              el("span", {className: "text-xs font-bold font-mono tabular-nums"}, `F2L-${c.case}`),
              el("span", {className: "text-[11px] font-mono tabular-nums t-muted"}, `${done}/4`),
            ),
            el("div", {className: "pr-pips", "aria-hidden": "true"},
              flags.map((on, idx) => el("span", {key: slotLabels[Me[idx]], className: "pr-pip" + (on ? " on" : "")})),
            ),
          );
        }),
      ),
    ),

    timedRows.length > 0 && el("section", {className: "t-card p-5 sm:p-6 space-y-4"},
      el("div", {className: "flex flex-wrap items-center justify-between gap-3"},
        el("div", {className: "space-y-0.5"},
          el("h2", {className: "text-base font-semibold t-text"}, "Slowest cases"),
          el("p", {className: "text-xs t-muted"}, "Average time across timed solves"),
        ),
        el("button", {
          type: "button",
          onClick: () => i(timedRows.slice(0, 8).map(x => x.caseNo)),
          className: "t-btn-primary px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer",
        }, "Practice Weak Cases"),
      ),
      el("div", {className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5"},
        timedRows.slice(0, 8).map(row => {
          const totalPct = Math.round(row.avgTotalMs / maxMs * 100);
          return el("button", {
            key: row.caseNo,
            type: "button",
            onClick: () => r(row.caseNo),
            className: "w-full text-left t-well p-3 space-y-1.5 hover:opacity-85 transition-opacity cursor-pointer",
          },
            el("div", {className: "flex items-center justify-between gap-3 text-xs"},
              el("span", {className: "font-mono font-bold t-text tabular-nums"},
                `F2L-${row.caseNo} `,
                el("span", {className: "font-normal t-muted"}, `· ${row.timedCount} timed`),
              ),
              el("strong", {className: "font-mono tabular-nums t-text"}, `${(row.avgTotalMs / 1e3).toFixed(2)}s`),
            ),
            el("div", {className: "pr-bar-track"},
              el("div", {className: "pr-bar-exec", style: {width: `${totalPct}%`}}),
            ),
          );
        }),
      ),
    ),
  );
}
