import { useEffect, useMemo, useState } from "react";
import { F2L_CASES } from "./data/cases";
import { THEMES } from "./data/themes";
import { F2L_SLOTS } from "./data/slots";
import { loadPreferences, savePreferences } from "./domain/storage";
import type { AppSection, RecoveredPreferences, SlotName } from "./domain/types";

const initial: RecoveredPreferences = {
  section: "library",
  selectedSlot: "Front Right",
  search: "",
  selectedGroup: "All groups",
  darkMode: true,
  theme: "studio",
  completed: [],
  attempts: []
};

export default function App() {
  const [state, setState] = useState<RecoveredPreferences>(() => ({
    ...initial,
    ...loadPreferences()
  }));
  const [selectedCase, setSelectedCase] = useState(1);
  const [practiceCase, setPracticeCase] = useState(1);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => savePreferences(state), [state]);

  const groups = useMemo(
    () => ["All groups", ...Array.from(new Set(F2L_CASES.map((item) => item.group)))],
    []
  );
  const visibleCases = useMemo(() => {
    const query = state.search.trim().toLowerCase();
    return F2L_CASES.filter((item) => {
      const matchesGroup = state.selectedGroup === "All groups" || item.group === state.selectedGroup;
      const matchesSearch = !query || item.name.toLowerCase().includes(query) ||
        item.group.toLowerCase().includes(query) || String(item.case).includes(query);
      return matchesGroup && matchesSearch;
    });
  }, [state.search, state.selectedGroup]);

  const activeCase = F2L_CASES.find((item) => item.case === selectedCase) ?? F2L_CASES[0];
  const activeSlot = activeCase.slots[state.selectedSlot];
  const practiceItem = F2L_CASES.find((item) => item.case === practiceCase) ?? F2L_CASES[0];
  const practiceAlgorithm = practiceItem.slots[state.selectedSlot];

  function update(patch: Partial<RecoveredPreferences>) {
    setState((current) => ({ ...current, ...patch }));
  }

  function startPractice() {
    setPracticeCase(F2L_CASES[Math.floor(Math.random() * F2L_CASES.length)].case);
    setRevealed(false);
    update({ section: "practice" });
  }

  function record(correct: boolean) {
    const attempt = {
      caseNumber: practiceCase,
      slot: state.selectedSlot,
      correct,
      elapsedMs: 0,
      timestamp: Date.now()
    };
    setState((current) => ({
      ...current,
      attempts: [...current.attempts, attempt],
      completed: correct ? Array.from(new Set([...current.completed, practiceCase])) : current.completed
    }));
    setPracticeCase(F2L_CASES[Math.floor(Math.random() * F2L_CASES.length)].case);
    setRevealed(false);
  }

  const nav: { id: AppSection; label: string; icon: string }[] = [
    { id: "library", label: "Learn", icon: "▦" },
    { id: "practice", label: "Practice", icon: "◉" },
    { id: "progress", label: "Progress", icon: "↗" },
    { id: "settings", label: "Settings", icon: "⚙" }
  ];

  return (
    <main className="recovered-app" data-theme={state.theme} data-mode={state.darkMode ? "dark" : "light"}>
      <header className="app-header">
        <div className="brand-mark">F</div>
        <div className="brand-copy"><strong>F2L Flow</strong><span>TRAIN WITH INTENTION</span></div>
        <button className="theme-toggle" onClick={() => update({ darkMode: !state.darkMode })} aria-label="Toggle appearance">
          {state.darkMode ? "☼" : "☾"}
        </button>
      </header>

      <section className="page-content">
        {state.section === "library" && (
          <>
            <div className="page-heading"><div><p className="eyebrow">YOUR F2L LIBRARY</p><h1>Learn</h1><p className="muted">Explore all 41 cases across four slots.</p></div><span className="count-pill">41 CASES</span></div>
            <div className="control-row">
              <input aria-label="Search cases" placeholder="Search cases…" value={state.search} onChange={(event) => update({ search: event.target.value })} />
              <select aria-label="Filter by group" value={state.selectedGroup} onChange={(event) => update({ selectedGroup: event.target.value })}>
                {groups.map((group) => <option key={group}>{group}</option>)}
              </select>
            </div>
            <div className="slot-picker" aria-label="Choose slot">
              {F2L_SLOTS.map((slot) => <button key={slot} className={state.selectedSlot === slot ? "selected" : ""} onClick={() => update({ selectedSlot: slot as SlotName })}>{slot}</button>)}
            </div>
            <div className="case-layout">
              <div className="case-list">
                {visibleCases.map((item) => <button key={item.case} className={selectedCase === item.case ? "case-row active" : "case-row"} onClick={() => setSelectedCase(item.case)}>
                  <span className="case-number">{String(item.case).padStart(2, "0")}</span><span className="case-label"><strong>{item.name}</strong><small>{item.group}</small></span><span className="chevron">›</span>
                </button>)}
                {visibleCases.length === 0 && <p className="empty-state">No cases match that search.</p>}
              </div>
              <article className="case-detail">
                <div className="detail-top"><span className="eyebrow">CASE {String(activeCase.case).padStart(2, "0")}</span><span className="group-tag">{activeCase.group}</span></div>
                <h2>{activeCase.name}</h2>
                <p className="muted">{state.selectedSlot}</p>
                <div className="algorithm-panel"><span className="eyebrow">MAIN ALGORITHM</span><code>{activeSlot.algorithm}</code></div>
                {activeSlot.alternatives.length > 0 && <div className="alternatives"><span className="eyebrow">ALTERNATIVES</span>{activeSlot.alternatives.map((algorithm, index) => <code key={index}>{algorithm}</code>)}</div>}
                <div className="algorithm-panel setup-panel"><span className="eyebrow">SETUP MOVES</span><code>{activeSlot.setup}</code></div>
              </article>
            </div>
          </>
        )}

        {state.section === "practice" && (
          <section className="practice-screen">
            <p className="eyebrow">PRACTICE SESSION</p><h1>Case {practiceCase}</h1><p className="muted">{practiceItem.group} · {state.selectedSlot}</p>
            <div className="practice-card"><span className="eyebrow">RECOGNISE THE CASE</span><div className="case-placeholder">F2L</div>
              {revealed ? <div className="algorithm-panel"><span className="eyebrow">ALGORITHM</span><code>{practiceAlgorithm.algorithm}</code></div> : <p className="muted">Recall the solution before revealing it.</p>}
              <button className="primary-button" onClick={() => setRevealed(!revealed)}>{revealed ? "Hide algorithm" : "Reveal algorithm"}</button>
            </div>
            <div className="practice-actions"><button onClick={() => record(true)}>Got it</button><button onClick={() => record(false)}>Need more practice</button><button onClick={startPractice}>New random case</button></div>
          </section>
        )}

        {state.section === "progress" && (
          <section><p className="eyebrow">YOUR TRAINING</p><h1>Progress</h1><div className="stats-grid"><div className="stat-card"><strong>{state.completed.length}</strong><span>Cases practised</span></div><div className="stat-card"><strong>{state.attempts.length}</strong><span>Total attempts</span></div><div className="stat-card"><strong>{state.attempts.filter((item) => item.correct).length}</strong><span>Successful recalls</span></div></div><h2 className="section-title">Recent attempts</h2>{state.attempts.slice(-8).reverse().map((item, index) => <div className="history-row" key={item.timestamp + index}><span>Case {item.caseNumber} · {item.slot}</span><strong className={item.correct ? "success" : "needs-work"}>{item.correct ? "Remembered" : "Review"}</strong></div>)}{state.attempts.length === 0 && <p className="muted">Your practice history will appear here.</p>}</section>
        )}

        {state.section === "settings" && (
          <section><p className="eyebrow">PREFERENCES</p><h1>Settings</h1><div className="settings-row"><div><strong>Theme</strong><p className="muted">Choose from the original 12 visual themes.</p></div><select aria-label="Choose theme" value={state.theme} onChange={(event) => update({ theme: event.target.value as RecoveredPreferences["theme"] })}>{THEMES.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}</select></div><div className="settings-row"><div><strong>Appearance</strong><p className="muted">Choose light or dark mode.</p></div><button onClick={() => update({ darkMode: !state.darkMode })}>{state.darkMode ? "Dark" : "Light"}</button></div><div className="settings-row"><div><strong>Training data</strong><p className="muted">Stored locally on this device.</p></div><button className="danger-button" onClick={() => { if (confirm("Clear all recovered-source practice data?")) setState(initial); }}>Reset data</button></div><p className="footnote">This is the first editable reconstruction. Features are being restored in stages.</p></section>
        )}
      </section>

      <nav className="bottom-nav" aria-label="Main navigation">
        {nav.map((item) => <button key={item.id} className={state.section === item.id ? "active" : ""} onClick={() => update({ section: item.id })}><span>{item.icon}</span>{item.label}</button>)}
      </nav>
    </main>
  );
}