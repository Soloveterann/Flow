/*
 * F2L Flow — redesigned PracticeView (replaces `function Of`).
 *
 * Uses bundle-scoped identifiers checked by tests/runtime.test.ts:
 *   L.jsxDEV, h.useState/useEffect/useRef/useMemo,
 *   Me, Lt, It, Ef, jt, yt, bt, rt, vt, Qe, Xe, ot, lt, ft, Df, Vd, _f, of, Tf,
 *   N, pe, F, oe, ie, C, be, j, O, T, E, ce
 */
function Of({state:e,onTogglePick:t,onSetPick:n,onStartSession:r,onAttempt:i,onReveal:a,onNewAttempt:o,onVisitSlot:s,onStepSlot:c,onPause:l,onResume:u,onEndSession:d,onDismissSummary:f,onNewJourney:p,onChangeOrder:m,onToggleTimer:g,onToggleSplitTimer:_,onToggleRandomAuf:v,onChangeMasking:y,onChangeCrossColor:b,onCopyText:x}){
  const el = (type, props, key) => (0, L.jsxDEV)(type, props || {}, key, Array.isArray(props && props.children), void 0, void 0);

  if (!Of._sc) {
    const FACES = ["U", "D", "F", "B", "L", "R"];
    const ALL_KEYS = [];
    for (const face of FACES) for (let idx = 0; idx < 9; idx++) ALL_KEYS.push(`${face}:${idx}`);
    const U_LAYER_KEYS = ALL_KEYS.filter(key => {
      const [face, idx] = key.split(":");
      return Xe(face, Number(idx)).p[1] === 1;
    });
    const SOLVED = Qe();
    const {f2lKeys} = lt();
    const NON_TARGET_KEYS = {};
    for (const sName of Me) {
      NON_TARGET_KEYS[sName] = f2lKeys.filter(key => ft(SOLVED[key], sName) !== "active-slot");
    }
    const OPP_FACE = {U: "D", D: "U", R: "L", L: "R", F: "B", B: "F"};
    const parseOuter = mv => {
      const m = mv.match(/^([URFDLBurfdlb])(2|')?$/);
      if (!m) return null;
      return {face: m[1], q: m[2] === "2" ? 2 : m[2] === "'" ? 3 : 1};
    };
    const fmtOuter = (face, q) => {
      const rem = ((q % 4) + 4) % 4;
      if (rem === 0) return null;
      return rem === 1 ? face : rem === 2 ? `${face}2` : `${face}'`;
    };
    const simplifyMoves = moves => {
      let cur = [...moves];
      let changed = !0;
      while (changed) {
        changed = !1;
        const next = [];
        for (let idx = 0; idx < cur.length; idx++) {
          const mv = cur[idx];
          const p = parseOuter(mv);
          if (!p) { next.push(mv); continue; }
          if (next.length > 0) {
            const prev = parseOuter(next[next.length - 1]);
            if (prev && prev.face === p.face) {
              next.pop();
              const merged = fmtOuter(p.face, prev.q + p.q);
              if (merged) next.push(merged);
              changed = !0;
              continue;
            }
            if (next.length > 1) {
              const p2 = parseOuter(next[next.length - 2]);
              if (prev && p2 && OPP_FACE[prev.face] === p.face && p2.face === p.face) {
                const merged = fmtOuter(p.face, p2.q + p.q);
                const mid = next.pop();
                next.pop();
                if (merged) next.push(merged);
                next.push(mid);
                changed = !0;
                continue;
              }
            }
          }
          next.push(mv);
        }
        cur = next;
      }
      return cur;
    };
    const invertMoves = moves => [...moves].reverse().map(vt);
    const shuffle = arr => {
      const copy = [...arr];
      for (let idx = copy.length - 1; idx > 0; idx--) {
        const jIdx = Math.floor(Math.random() * (idx + 1));
        const tmp = copy[idx];
        copy[idx] = copy[jIdx];
        copy[jIdx] = tmp;
      }
      return copy;
    };
    const LL_MIXES = [
      "R U R' U R U2 R'",
      "R U2 R' U' R U' R'",
      "R' U' R U' R' U2 R",
      "R' U2 R U R' U R",
      "L' U' L U' L' U2 L",
      "L U L' U L U2 L'",
      "L' U2 L U L' U L",
      "L U2 L' U' L U' L'",
      "F R U R' U' F'",
      "F U R U' R' F'",
      "F' U' L' U L F",
      "F' L' U' L U F",
      "R' F' U' F U R",
      "B L U L' U' B'",
      "B' R' U' R U B",
      "B U B' U B U2 B'",
      "B' U' B U' B' U2 B",
      "f R U R' U' f'",
      "f' L' U' L U f",
      "F R' F' r U R U' r'",
      "B' R B r' U' R' U r",
      "r U R' U' r' F R F'",
      "R U R' U' R' F R F'",
      "F R' F' R U R U' R'",
    ].map(text => {
      const moves = rt(text);
      return {moves, lastHead: moves[moves.length - 1]?.[0] || ""};
    });
    const U_TURNS = ["", "U", "U'", "U2"];
    const checkCandidateState = (stateAfter, targetState, sName, requireScrambledLL) => {
      const nonTarget = NON_TARGET_KEYS[sName];
      for (let idx = 0; idx < nonTarget.length; idx++) {
        const k = nonTarget[idx];
        if (stateAfter[k].homeFace !== SOLVED[k].homeFace || stateAfter[k].homeIndex !== SOLVED[k].homeIndex) return !1;
      }
      for (let idx = 0; idx < ALL_KEYS.length; idx++) {
        const k = ALL_KEYS[idx];
        if (ft(targetState[k], sName) === "active-slot") {
          if (stateAfter[k].homeFace !== targetState[k].homeFace || stateAfter[k].homeIndex !== targetState[k].homeIndex) return !1;
        }
      }
      if (!requireScrambledLL) return !0;
      for (let idx = 0; idx < U_LAYER_KEYS.length; idx++) {
        const k = U_LAYER_KEYS[idx];
        if (stateAfter[k].homeFace !== targetState[k].homeFace) return !0;
      }
      return !1;
    };
    const generateDisguisedScramble = (slotData, sName, aufMove, prefAlg, prevScramble) => {
      const canonical = rt(yt(slotData.setup, aufMove));
      const canonicalStr = canonical.join(" ");
      const targetState = ot(SOLVED, canonical);
      const forbidden = new Set([
        canonicalStr,
        simplifyMoves(invertMoves(rt(bt(slotData.algorithm, aufMove)))).join(" "),
        simplifyMoves(invertMoves(rt(bt(prefAlg, aufMove)))).join(" "),
      ]);
      const simpCanonical = simplifyMoves(canonical);
      const setupRoutes = [simpCanonical];
      for (const alt of slotData.alternatives || []) {
        const altSetup = simplifyMoves(rt(yt(invertMoves(rt(alt)).join(" "), aufMove)));
        if (altSetup.length && checkCandidateState(ot(SOLVED, altSetup), targetState, sName, !1)) setupRoutes.push(altSetup);
      }
      const routeHeads = new Set(setupRoutes.map(route => route[0]?.[0]));
      const matchingMixes = shuffle(LL_MIXES.filter(m => routeHeads.has(m.lastHead))).sort((a, b) => a.moves.length - b.moves.length);
      const otherMixes = shuffle(LL_MIXES.filter(m => !routeHeads.has(m.lastHead))).sort((a, b) => a.moves.length - b.moves.length).slice(0, 6);
      const mixesToTry = [...matchingMixes, ...otherMixes];
      const uOrder = ["", ...shuffle(["U", "U'", "U2"])];
      const routeOrder = shuffle(setupRoutes).sort((a, b) => a.length - b.length);
      const seen = new Set();
      const disguised = [];
      const fallback = [];
      for (const u1 of uOrder) {
        for (const mix of mixesToTry) {
          for (const route of routeOrder) {
            const raw = [...(u1 ? [u1] : []), ...mix.moves, ...route];
            const cand = simplifyMoves(raw);
            const str = cand.join(" ");
            if (!str || seen.has(str) || forbidden.has(str)) continue;
            seen.add(str);
            if (!checkCandidateState(ot(SOLVED, cand), targetState, sName, !0)) continue;
            const endsWithCanonical = cand.length >= canonical.length && cand.slice(cand.length - canonical.length).join(" ") === canonicalStr;
            if (endsWithCanonical) fallback.push({str, len: cand.length});
            else disguised.push({str, len: cand.length});
          }
        }
        if (disguised.length >= 4) break;
      }
      const pool = disguised.length > 0 ? disguised : fallback;
      if (!pool.length) return canonicalStr;
      pool.sort((a, b) => a.len - b.len);
      const minLen = pool[0].len;
      const tiedShortest = pool.filter(item => item.len <= (minLen <= 12 ? minLen + 1 : minLen));
      const shortPool = tiedShortest.length >= 2 ? tiedShortest : pool.slice(0, Math.min(3, pool.length));
      const freshPool = prevScramble && shortPool.some(item => item.str !== prevScramble)
        ? shortPool.filter(item => item.str !== prevScramble)
        : shortPool;
      return freshPool[Math.floor(Math.random() * freshPool.length)].str;
    };
    Of._sc = generateDisguisedScramble;
  }

  const activeSlot = Me[e.practice.slotIndex] || Me[0];
  const caseNo = e.practice.caseNo || 1;
  const slotInfo = Lt(caseNo).slots[activeSlot];
  const slotKey = It(caseNo, activeSlot);
  const preferredAlg = e.preferred[slotKey] || slotInfo.algorithm;
  const session = e.practice.session;
  const isReview = !!session?.reviewMode;
  const streak = isReview ? (session?.reviewStreaks?.[slotKey] || 0) : (e.practice.streaks[slotKey] || 0);
  const picked = e.practice.pick || [];

  const [setupTab, setSetupTab] = (0, h.useState)("drills");
  const [pickerGroup, setPickerGroup] = (0, h.useState)("All groups");
  const [pickerQuery, setPickerQuery] = (0, h.useState)("");
  const [attemptData, setAttemptData] = (0, h.useState)(() => {
    const initAuf = Ef(e.practice.randomAuf);
    const initSetup = Of._sc(slotInfo, activeSlot, initAuf, preferredAlg, "");
    return {auf: initAuf, setup: initSetup};
  });
  const auf = attemptData.auf;
  const setupMovesText = attemptData.setup;
  const attemptSig = `${caseNo}|${activeSlot}|${slotInfo.setup}|${e.practice.attemptStarted}|${!!e.practice.randomAuf}`;
  const lastAttemptSigRef = (0, h.useRef)(attemptSig);
  const prevSetupRef = (0, h.useRef)(setupMovesText);
  const [timerReset, setTimerReset] = (0, h.useState)(0);
  const [elapsedMs, setElapsedMs] = (0, h.useState)(null);
  const [splitVal, setSplitVal] = (0, h.useState)(null);
  const [speed, setSpeed] = (0, h.useState)(1);
  const [moveIndex, setMoveIndex] = (0, h.useState)(0);
  const [playing, setPlaying] = (0, h.useState)(!1);
  const [toggleSignal, setToggleSignal] = (0, h.useState)(0);
  const [stepRequest, setStepRequest] = (0, h.useState)(null);
  const [jumpRequest, setJumpRequest] = (0, h.useState)(null);

  const groups = (0, h.useMemo)(() => ["All groups", ...Array.from(new Set(jt.map(c => c.group)))], []);
  const isCaseMastered = cNo => Me.every(sName => !!e.practice.mastered[It(cNo, sName)]);

  const pickerCases = (0, h.useMemo)(() => {
    const base = pickerGroup === "All groups" ? jt : jt.filter(c => c.group === pickerGroup);
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(c => [String(c.case), `f2l-${c.case}`, `f2l ${c.case}`, c.name, c.group].some(s => s.toLowerCase().includes(q)));
  }, [pickerGroup, pickerQuery]);

  const learningCases = (0, h.useMemo)(() => jt.filter(c => e.learnStatus[c.case] === "Learning").map(c => c.case), [e.learnStatus]);
  const unmasteredCases = (0, h.useMemo)(() => jt.filter(c => !isCaseMastered(c.case)).map(c => c.case), [e.practice.mastered]);

  const algMovesText = bt(preferredAlg, auf);
  const [sequence, setSequence] = (0, h.useState)(() => ({id: 1, base: setupMovesText, moves: [], autoPlay: !1}));

  (0, h.useEffect)(() => {
    if (lastAttemptSigRef.current === attemptSig) return;
    lastAttemptSigRef.current = attemptSig;
    const nextAuf = Ef(e.practice.randomAuf);
    const nextSetup = Of._sc(slotInfo, activeSlot, nextAuf, preferredAlg, prevSetupRef.current);
    prevSetupRef.current = nextSetup;
    setAttemptData({auf: nextAuf, setup: nextSetup});
    setElapsedMs(null);
    setSplitVal(null);
    setTimerReset(v => v + 1);
    setSequence(prev => ({
      id: prev.id + 1,
      base: nextSetup,
      moves: e.practice.assisted ? rt(bt(preferredAlg, nextAuf)) : [],
      autoPlay: !1,
    }));
  }, [attemptSig]);

  (0, h.useEffect)(() => {
    if (e.practice.assisted) {
      setSequence(prev => ({
        id: prev.id + 1,
        base: setupMovesText,
        moves: rt(bt(preferredAlg, auf)),
        autoPlay: !1,
      }));
    }
  }, [e.practice.assisted, preferredAlg, setupMovesText, auf]);

  const gradeAttempt = correct => {
    if (correct && e.practice.assisted) return;
    const ms = e.practice.timer && elapsedMs !== null ? elapsedMs : void 0;
    const sp = e.practice.timer && splitVal !== null ? splitVal : void 0;
    setElapsedMs(null);
    setSplitVal(null);
    setTimerReset(v => v + 1);
    i(correct, ms, sp);
  };

  const restartAttempt = () => {
    setElapsedMs(null);
    setSplitVal(null);
    setTimerReset(v => v + 1);
    o();
  };

  const gradeRef = (0, h.useRef)(gradeAttempt);
  const revealRef = (0, h.useRef)(a);
  const restartRef = (0, h.useRef)(restartAttempt);
  const assistedRef = (0, h.useRef)(e.practice.assisted);
  gradeRef.current = gradeAttempt;
  revealRef.current = a;
  restartRef.current = restartAttempt;
  assistedRef.current = e.practice.assisted;

  (0, h.useEffect)(() => {
    if (!e.practice.active || e.practice.paused || e.page !== "practice") return;
    const onKey = ev => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || Df(ev.target) || document.querySelector('[role="dialog"]')) return;
      if (ev.key === "1" || ev.key === "Enter") {
        if (assistedRef.current) {
          if (ev.key === "Enter") {
            ev.preventDefault();
            restartRef.current();
          }
        } else {
          ev.preventDefault();
          gradeRef.current(!0);
        }
      } else if (ev.key === "2") {
        ev.preventDefault();
        gradeRef.current(!1);
      } else if (ev.key === "3") {
        ev.preventDefault();
        if (assistedRef.current) restartRef.current();
        else revealRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [e.practice.active, e.practice.paused, e.page]);

  if (e.page === "complete") {
    return el("section", {className: "t-card p-6 sm:p-8 space-y-6", children: [
      el("div", {className: "space-y-2", children: [
        el("p", {className: "text-xs font-medium t-accent", children: "Practice Journey Finished"}),
        el("h1", {className: "text-3xl font-extrabold tracking-tight t-text", children: "Practice Complete"}),
        el("p", {className: "text-sm t-muted", children: "You have mastered all 41 F2L cases across every slot orientation."}),
      ]}),
      el("div", {className: "space-y-1", children: [
        el("div", {className: "text-4xl font-extrabold font-mono tabular-nums t-text", children: "164 / 164"}),
        el("p", {className: "text-xs t-muted", children: ["Slot orientations mastered · Completed ", e.completedAt ? new Date(e.completedAt).toLocaleDateString() : "today"]}),
      ]}),
      el("div", {className: "grid grid-cols-2 sm:grid-cols-4 gap-3", children: [
        ["Attempts", e.attempts],
        ["Correct", e.correct],
        ["Mistakes", e.incorrect],
        ["Solutions revealed", e.reveals],
      ].map(([label, val]) => el("div", {className: "t-well p-4", children: [
        el("div", {className: "text-2xl font-bold font-mono tabular-nums t-text", children: val}),
        el("div", {className: "text-xs t-muted mt-0.5", children: label}),
      ]}, String(label)))}),
      el("button", {type: "button", onClick: p, className: "t-btn-primary px-5 py-2.5 text-sm font-semibold cursor-pointer", children: "Practice Again"}),
    ]});
  }

  if (!e.practice.active) {
    const masteredCasesCount = Array.from({length: 41}, (_v, idx) => idx + 1).filter(isCaseMastered).length;
    const shownCaseIds = pickerCases.map(c => c.case);
    const allShownSelected = shownCaseIds.length > 0 && shownCaseIds.every(id => picked.includes(id));
    const toggleShown = () => {
      if (allShownSelected) {
        const set = new Set(shownCaseIds);
        n(picked.filter(id => !set.has(id)));
      } else {
        n(Array.from(new Set([...picked, ...shownCaseIds])));
      }
    };
    const summary = e.practice.lastSummary;
    const summaryAcc = summary?.attempts ? Math.round((summary.correct / summary.attempts) * 100) : 0;
    const summarySec = summary ? Math.max(1, Math.round((summary.completedAt - summary.startedAt) / 1000)) : 0;
    const summaryDuration = summarySec >= 60 ? `${Math.floor(summarySec / 60)}m ${summarySec % 60}s` : `${summarySec}s`;

    const thirdDrill = learningCases.length > 0
      ? {title: "Learning Cases", desc: `Drill ${learningCases.length} marked Learning`, action: () => r("selected", learningCases)}
      : unmasteredCases.length > 0
        ? {title: "Unmastered Set", desc: `Drill ${unmasteredCases.length} unmastered cases`, action: () => r("selected", unmasteredCases)}
        : {title: "All 41 Cases", desc: "Review full library across slots", action: () => r("all")};

    const optionsStrip = el("div", {className: "t-well pr-options-strip", children: [
      el("div", {className: "pr-opt-toggles", children: [
        el("button", {
          type: "button",
          "aria-pressed": e.practice.timer,
          onClick: () => g(!e.practice.timer),
          className: `pr-opt-btn ${e.practice.timer ? "t-btn-accent-soft" : "t-well-btn"}`,
          children: [el(pe, {className: "w-3.5 h-3.5"}), el("span", {children: ["Timer: ", e.practice.timer ? "On" : "Off"]})],
        }),
        el("button", {
          type: "button",
          "aria-pressed": !!e.practice.randomAuf,
          onClick: () => v(!e.practice.randomAuf),
          className: `pr-opt-btn ${e.practice.randomAuf ? "t-btn-accent-soft" : "t-well-btn"}`,
          children: [el(F, {className: "w-3.5 h-3.5"}), el("span", {children: ["Random AUF: ", e.practice.randomAuf ? "On" : "Off"]})],
        }),
      ]}),
      el("div", {className: "pr-opt-order", children: [
        el("span", {className: "text-[11px] font-medium t-muted", children: "Slot order"}),
        el("div", {className: "pr-order-seg", style: {backgroundColor: "var(--t-surface-solid)", borderRadius: "var(--t-radius-btn)"}, children: ["fixed", "random"].map(ord => {
          const on = e.practice.order === ord;
          return el("button", {
            type: "button",
            onClick: () => m(ord),
            className: `px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors cursor-pointer ${on ? "t-btn-accent-soft" : "t-well-btn bg-transparent"}`,
            style: {borderRadius: "var(--t-radius-btn)"},
            children: ord,
          }, ord);
        })}),
      ]}),
    ]});

    return el("div", {className: "pr-lobby", children: [
      el("div", {className: "pr-lobby-head", children: [
        el("div", {className: "min-w-0", children: [
          el("h1", {className: "ll-h1 t-canvas-title", children: "Practice"}),
          el("p", {className: "text-xs sm:text-sm t-canvas-muted mt-0.5", children: [`${masteredCasesCount}/41 mastered · ${learningCases.length} Learning · 3× streak to master slot`]}),
        ]}),
        el("div", {role: "tablist", "aria-label": "Practice setup sections", className: "t-well inline-flex items-center gap-0.5 p-1 self-start sm:self-auto", style: {borderRadius: "var(--t-radius-btn)"}, children: [
          el("button", {
            type: "button",
            role: "tab",
            "aria-selected": setupTab === "drills",
            onClick: () => setSetupTab("drills"),
            className: `px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${setupTab === "drills" ? "t-btn-accent-soft" : "t-well-btn bg-transparent"}`,
            style: {borderRadius: "var(--t-radius-btn)"},
            children: "Quick Drills",
          }),
          el("button", {
            type: "button",
            role: "tab",
            "aria-selected": setupTab === "picker",
            onClick: () => setSetupTab("picker"),
            className: `px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${setupTab === "picker" ? "t-btn-accent-soft" : "t-well-btn bg-transparent"}`,
            style: {borderRadius: "var(--t-radius-btn)"},
            children: ["Custom Picker", picked.length > 0 ? ` (${picked.length})` : ""],
          }),
        ]}),
      ]}),

      summary ? el("section", {className: "t-card p-4 sm:p-5 space-y-3", children: [
        el("div", {className: "flex flex-wrap items-start justify-between gap-3", children: [
          el("div", {className: "space-y-0.5", children: [
            el("p", {className: "text-xs font-semibold t-accent", children: "Session Complete"}),
            el("h2", {className: "text-lg sm:text-xl font-extrabold t-text", children: summary.cases.length === 1 ? `F2L-${summary.cases[0]} drilled` : `${summary.cases.length} cases drilled`}),
            el("p", {className: "text-xs t-muted", children: [`Completed in ${summaryDuration} · ${summaryAcc}% accuracy`, summary.allowedSlots?.length === 2 ? " · Back slots (BL & BR)" : ""]}),
          ]}),
          el("div", {className: "flex flex-wrap items-center gap-2", children: [
            el("button", {type: "button", onClick: () => r(summary.mode, summary.cases, summary.allowedSlots), className: "t-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold cursor-pointer", children: [el(N, {className: "w-3.5 h-3.5"}), "Practice Again"]}),
            el("button", {type: "button", onClick: f, className: "t-btn-secondary px-3.5 py-2 text-xs font-medium cursor-pointer", children: "All Drills"}),
          ]}),
        ]}),
        el("div", {className: "grid grid-cols-2 sm:grid-cols-4 gap-2", children: [
          ["Accuracy", `${summaryAcc}%`],
          ["Correct", String(summary.correct)],
          ["Incorrect", String(summary.incorrect)],
          ["Reveals", String(summary.reveals)],
        ].map(([label, val]) => el("div", {className: "t-well p-2.5", children: [
          el("div", {className: "text-base sm:text-lg font-bold font-mono tabular-nums t-text", children: val}),
          el("div", {className: "text-[11px] t-muted", children: label}),
        ]}, label))}),
      ]}) : null,

      setupTab === "drills" ? el("section", {className: "t-card p-3.5 sm:p-5 space-y-3.5", children: [
        optionsStrip,
        el("div", {className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3", children: [
          el("button", {type: "button", onClick: () => r("random"), className: "t-btn-primary p-4 text-left cursor-pointer space-y-1", children: [
            el("div", {className: "text-sm font-semibold", children: "Smart Drill"}),
            el("div", {className: "text-xs opacity-80", children: "Shuffle unmastered cases"}),
          ]}),
          el("button", {type: "button", onClick: () => r("all", void 0, ["Back Left", "Back Right"]), className: "t-btn-secondary p-4 text-left cursor-pointer space-y-1", children: [
            el("div", {className: "text-sm font-semibold", children: "Back Slots"}),
            el("div", {className: "text-xs t-muted", children: "BL & BR angles only"}),
          ]}),
          el("button", {type: "button", onClick: thirdDrill.action, className: "t-btn-secondary p-4 text-left cursor-pointer space-y-1", children: [
            el("div", {className: "text-sm font-semibold", children: thirdDrill.title}),
            el("div", {className: "text-xs t-muted", children: thirdDrill.desc}),
          ]}),
        ]}),
      ]}) : null,

      setupTab === "picker" ? el("section", {className: "t-card p-3.5 sm:p-5 space-y-3", children: [
        el("div", {className: "flex flex-wrap items-center justify-between gap-2", children: [
          el("div", {children: [
            el("h2", {className: "text-sm font-bold t-text", children: "Practice by group or pick cases"}),
            el("p", {className: "text-xs t-muted", children: [`Select cases below or launch a filtered group (${picked.length} selected)`]}),
          ]}),
          el("button", {
            type: "button",
            disabled: picked.length === 0,
            onClick: () => r("selected"),
            className: "t-btn-accent-solid px-3.5 py-2 text-xs font-semibold disabled:opacity-40 transition-opacity cursor-pointer disabled:cursor-not-allowed",
            children: [`Practice selected (${picked.length})`],
          }),
        ]}),
        el("div", {className: "flex flex-col sm:flex-row gap-2", children: [
          el("div", {className: "relative flex-1 min-w-0", children: [
            el(ce, {className: "w-4 h-4 t-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"}),
            el("input", {
              type: "search",
              "aria-label": "Search cases to practice",
              value: pickerQuery,
              onChange: ev => setPickerQuery(ev.target.value),
              placeholder: "Search # or group...",
              className: "t-input w-full pl-9 pr-8 py-1.5 text-xs",
            }),
            pickerQuery ? el("button", {
              type: "button",
              onClick: () => setPickerQuery(""),
              "aria-label": "Clear search",
              className: "absolute right-2.5 top-1/2 -translate-y-1/2 t-muted hover:opacity-80 cursor-pointer",
              children: el(be, {className: "w-3.5 h-3.5"}),
            }) : null,
          ]}),
          el("div", {className: "flex flex-wrap items-center gap-1.5", children: [
            el("button", {type: "button", onClick: () => n(unmasteredCases), className: "t-well-btn px-2.5 py-1.5 text-xs font-medium cursor-pointer", children: `Unmastered (${unmasteredCases.length})`}),
            learningCases.length > 0 ? el("button", {type: "button", onClick: () => n(learningCases), className: "t-well-btn px-2.5 py-1.5 text-xs font-medium cursor-pointer", children: `Learning (${learningCases.length})`}) : null,
          ]}),
        ]}),
        el("div", {role: "tablist", "aria-label": "Filter Practice case picker by group", className: "flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5", children: groups.map(grp => {
          const active = pickerGroup === grp;
          const cnt = grp === "All groups" ? jt.length : jt.filter(c => c.group === grp).length;
          return el("button", {
            type: "button",
            role: "tab",
            "aria-selected": active,
            onClick: () => setPickerGroup(grp),
            className: `inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${active ? "t-btn-accent-soft font-semibold" : "t-well-btn"}`,
            style: {borderRadius: "var(--t-radius-btn)"},
            children: [
              el("span", {children: Tf[grp] || grp}),
              el("span", {className: "font-mono text-[10px] opacity-75 tabular-nums", children: cnt}),
            ],
          }, grp);
        })}),
        el("div", {className: "flex flex-wrap items-center justify-between gap-2 pt-2 border-t t-divider", children: [
          el("div", {className: "flex flex-wrap items-center gap-1.5", children: [
            el("button", {type: "button", onClick: toggleShown, className: "t-btn-secondary px-2.5 py-1.5 text-xs font-medium cursor-pointer", children: allShownSelected ? "Unselect shown" : "Select shown"}),
            picked.length > 0 ? el("button", {type: "button", onClick: () => n([]), className: "t-well-btn px-2.5 py-1.5 text-xs font-medium cursor-pointer", children: `Clear (${picked.length})`}) : null,
          ]}),
          pickerGroup !== "All groups" && shownCaseIds.length > 0 ? el("button", {
            type: "button",
            onClick: () => r("selected", shownCaseIds),
            className: "t-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer",
            children: [el(oe, {className: "w-3 h-3"}), el("span", {children: `Practice group (${shownCaseIds.length})`})],
          }) : null,
        ]}),
        el("div", {className: "grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-2", children: pickerCases.map(c => {
          const isPicked = picked.includes(c.case);
          const mCount = Me.filter(sName => !!e.practice.mastered[It(c.case, sName)]).length;
          return el("button", {
            type: "button",
            onClick: () => t(c.case),
            className: `p-2 text-left transition-colors flex flex-col items-center gap-1 cursor-pointer ${isPicked ? "t-btn-accent-soft" : "t-well-btn"}`,
            style: {borderRadius: "var(--t-radius-well)"},
            children: [
              el("div", {className: "w-full flex items-center justify-between text-[11px] font-mono tabular-nums", children: [
                el("span", {className: "font-bold", style: {color: isPicked ? "var(--t-accent-soft-text)" : "var(--t-text)"}, children: c.case}),
                el("span", {style: {color: isPicked ? "var(--t-accent-soft-text)" : "var(--t-text-muted)"}, children: [mCount, "/4"]}),
              ]}),
              el(of, {caseNo: c.case, setup: c.slots["Front Right"].setup, slot: "Front Right", crossColor: e.crossColor, maskingMode: e.maskingMode, className: "w-11 h-11"}),
            ],
          }, c.case);
        })}),
      ]}) : null,
    ]});
  }

  if (e.practice.paused) {
    return el("div", {className: "space-y-4", children: [
      el("div", {children: [
        el("h1", {className: "ll-h1 t-canvas-title", children: "Session Paused"}),
      ]}),
      el("section", {className: "t-card p-6 space-y-4 max-w-lg", children: [
        el("p", {className: "text-sm t-muted", children: [`F2L-${caseNo} · ${activeSlot} · Progress saved.`]}),
        el("div", {className: "flex flex-wrap gap-2.5", children: [
          el("button", {type: "button", onClick: u, className: "t-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold cursor-pointer", children: [el(oe, {className: "w-4 h-4"}), "Resume"]}),
          el("button", {type: "button", onClick: d, className: "t-btn-secondary px-4 py-2 text-sm font-medium cursor-pointer", children: "End session"}),
        ]}),
      ]}),
    ]});
  }

  const masteredMap = isReview ? (session?.reviewMastered || {}) : e.practice.mastered;
  const streaksMap = isReview ? (session?.reviewStreaks || {}) : e.practice.streaks;
  const allowedSlots = session?.allowedSlots && session.allowedSlots.length ? session.allowedSlots : [...Me];
  const isBackOnly = allowedSlots.length === 2 && allowedSlots.includes("Back Left") && allowedSlots.includes("Back Right");
  const masteredSlotsCount = allowedSlots.filter(sName => !!masteredMap[It(caseNo, sName)]).length;

  const slotBadges = {};
  for (const sName of Me) {
    if (!allowedSlots.includes(sName)) {
      slotBadges[sName] = {label: "—"};
      continue;
    }
    const key = It(caseNo, sName);
    const isM = !!masteredMap[key];
    const st = streaksMap[key] || 0;
    slotBadges[sName] = isM ? {mastered: !0, label: "Mastered"} : {label: `${st}/3`};
  }

  const slotNavRow = el("div", {className: "pr-slot-nav", children: [
    el("div", {className: "flex items-center gap-1.5", children: [
      el("button", {type: "button", onClick: () => c(-1), className: "t-well-btn inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium cursor-pointer", children: [el(T, {className: "w-3.5 h-3.5"}), "Prev slot"]}),
      el("button", {type: "button", onClick: () => c(1), className: "t-well-btn inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium cursor-pointer", children: ["Next slot", el(E, {className: "w-3.5 h-3.5"})]}),
    ]}),
    el("button", {type: "button", onClick: restartAttempt, className: "t-well-btn inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium cursor-pointer", children: [el(N, {className: "w-3.5 h-3.5"}), "Restart"]}),
  ]});

  const stageCard = el("section", {className: "t-card pr-stage-card", children:
    el(Vd, {
      activeSlot,
      crossColor: e.crossColor,
      maskingMode: e.maskingMode,
      sequence,
      onSelectSlot: sName => {
        const idx = Me.indexOf(sName);
        if (idx >= 0) s(idx);
      },
      slotBadges,
      onIndexChange: setMoveIndex,
      onPlayingChange: setPlaying,
      stepRequest,
      jumpRequest,
      togglePlayRequest: toggleSignal,
      speed,
      onChangeMasking: y,
      onChangeCrossColor: b,
      disableSpacePlay: !!e.practice.timer,
      onKeyboardStep: dir => setStepRequest({id: Date.now() + Math.random(), dir}),
      onKeyboardTogglePlay: () => setToggleSignal(v => v + 1),
    }),
  });

  const SPEEDS = [0.5, 1, 1.5, 2];
  const nextSpeed = () => setSpeed(current => SPEEDS[(SPEEDS.indexOf(current) + 1) % SPEEDS.length]);

  const hasMoves = sequence.moves.length > 0;
  const playOrLoadSetup = () => {
    if (hasMoves) {
      setToggleSignal(v => v + 1);
    } else {
      setSequence(prev => ({id: prev.id + 1, base: "", moves: rt(setupMovesText), autoPlay: !0}));
    }
  };
  const stepBack = () => {
    if (!hasMoves || moveIndex <= 0) return;
    setStepRequest({id: Date.now() + Math.random(), dir: -1});
  };
  const stepForward = () => {
    if (!hasMoves) {
      const moves = rt(setupMovesText);
      if (!moves.length) return;
      setSequence(prev => ({id: prev.id + 1, base: "", moves, autoPlay: !1}));
      setStepRequest({id: Date.now() + Math.random(), dir: 1});
      return;
    }
    if (moveIndex >= sequence.moves.length) return;
    setStepRequest({id: Date.now() + Math.random(), dir: 1});
  };
  const replaySequence = () => {
    if (hasMoves) {
      setSequence(prev => ({...prev, id: prev.id + 1, autoPlay: !0}));
    } else {
      setSequence(prev => ({id: prev.id + 1, base: "", moves: rt(setupMovesText), autoPlay: !0}));
    }
  };

  const setupTopBar = el("section", {className: "t-card pr-setup-top", "aria-label": "Setup algorithm", children:
    el("div", {className: "t-well sm-recessed sm-scramble-bar pr-scramble-bar", children: [
      el("div", {className: "pr-bar-cluster pr-bar-left", children: [
        el("button", {
          type: "button",
          disabled: !hasMoves || moveIndex <= 0,
          onClick: stepBack,
          "aria-label": "Previous move",
          title: "Previous move",
          className: "sm-scramble-icon-btn disabled:opacity-35 disabled:cursor-not-allowed",
          children: el(T, {className: "sm-icon"}),
        }),
        el("button", {
          type: "button",
          onClick: playOrLoadSetup,
          "aria-label": playing ? "Pause" : hasMoves ? "Play" : "Play setup on cube",
          title: playing ? "Pause" : hasMoves ? "Play" : "Play setup on cube",
          className: "sm-scramble-icon-btn",
          children: el(playing ? ie : oe, {className: "sm-icon"}),
        }),
        el("button", {
          type: "button",
          disabled: hasMoves && moveIndex >= sequence.moves.length,
          onClick: stepForward,
          "aria-label": "Next move",
          title: "Next move",
          className: "sm-scramble-icon-btn disabled:opacity-35 disabled:cursor-not-allowed",
          children: el(E, {className: "sm-icon"}),
        }),
      ]}),
      el("p", {
        className: "sm-scramble-text",
        "aria-live": "polite",
        "aria-label": "Current setup algorithm",
        children: setupMovesText || "Not supplied",
      }),
      el("div", {className: "pr-bar-cluster pr-bar-right", children: [
        el("button", {
          type: "button",
          onClick: nextSpeed,
          "aria-label": `Playback speed ${speed}×, tap to change`,
          title: `Playback speed (${speed}×)`,
          className: "sm-scramble-icon-btn pr-bar-speed",
          children: `${speed}×`,
        }),
        el("button", {
          type: "button",
          onClick: replaySequence,
          "aria-label": e.practice.assisted ? "Replay solution on cube" : "Replay setup on cube",
          title: e.practice.assisted ? "Replay solution on cube" : "Replay setup on cube",
          className: "sm-scramble-icon-btn",
          children: el(N, {className: "sm-icon"}),
        }),
        el("button", {
          type: "button",
          onClick: () => x(setupMovesText),
          "aria-label": "Copy setup algorithm",
          title: "Copy setup algorithm",
          className: "sm-scramble-icon-btn",
          children: el(O, {className: "sm-icon"}),
        }),
      ]}),
    ]}),
  });

  const drillCard = el("section", {className: "t-card pr-drill-card", children: [
    slotNavRow,
    e.practice.timer ? el(_f, {
      resetSignal: timerReset,
      splitMode: !1,
      onStopTiming: (ms, sp) => { setElapsedMs(ms); setSplitVal(sp ?? null); },
      onResetTiming: () => { setElapsedMs(null); setSplitVal(null); },
    }) : null,
    el("div", {className: "space-y-2", children: [
      el("div", {className: "flex items-center justify-between text-xs", children: [
        el("span", {className: "font-medium t-text", children: "Consecutive correct"}),
        el("span", {className: "font-mono tabular-nums t-muted", children: [`${streak}/3 · ${masteredSlotsCount}/${allowedSlots.length} slots mastered`]}),
      ]}),
      el("div", {className: "grid grid-cols-3 gap-2", children: [1, 2, 3].map(n =>
        el("div", {className: `h-2 rounded-full transition-colors ${n <= streak ? "t-progress-fill" : "t-progress-track"}`}, n),
      )}),
    ]}),
    el("div", {className: "space-y-3 pt-1", children: [
      el("div", {className: "grid grid-cols-2 gap-3", children: [
        el("button", {
          type: "button",
          disabled: e.practice.assisted,
          onClick: () => gradeAttempt(!0),
          title: e.practice.assisted ? "Start a new attempt first" : "Mark attempt correct (1 or Enter)",
          className: "inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-semibold bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-600/35 hover:bg-emerald-600/25 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed",
          style: {borderRadius: "var(--t-radius-btn)"},
          children: [el(C, {className: "w-4 h-4"}), "Correct"],
        }),
        el("button", {
          type: "button",
          onClick: () => gradeAttempt(!1),
          title: "Mark attempt incorrect (2)",
          className: "inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-semibold bg-rose-600/15 text-rose-700 dark:text-rose-300 ring-1 ring-rose-600/35 hover:bg-rose-600/25 transition-colors cursor-pointer",
          style: {borderRadius: "var(--t-radius-btn)"},
          children: [el(be, {className: "w-4 h-4"}), "Incorrect"],
        }),
      ]}),
      e.practice.assisted ? el("div", {className: "space-y-3 pt-3 border-t t-divider", children: [
        el("p", {className: "text-xs text-amber-500", children: "Solution viewed — start the next attempt to score."}),
        el("div", {className: "t-well px-3.5 py-2.5 flex items-center justify-between gap-2", children: [
          el("span", {className: "font-mono text-base font-medium t-text break-words min-w-0", children: algMovesText}),
          el("button", {
            type: "button",
            onClick: () => setSequence(prev => ({id: prev.id + 1, base: setupMovesText, moves: rt(algMovesText), autoPlay: !0})),
            "aria-label": "Play solution on cube",
            title: "Play solution on cube",
            className: "sm-scramble-icon-btn shrink-0",
            children: el(oe, {className: "sm-icon"}),
          }),
        ]}),
        el("button", {type: "button", onClick: restartAttempt, className: "t-btn-primary w-full py-2.5 px-4 text-sm font-semibold cursor-pointer", children: "Start next attempt"}),
      ]}) : el("button", {type: "button", onClick: a, className: "t-well-btn w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-medium cursor-pointer", children: [el(j, {className: "w-3.5 h-3.5"}), "Show Solution"]}),
      el("p", {className: "hidden md:block text-[11px] text-center t-muted", children: "Shortcuts: 1 / Enter Correct · 2 Incorrect · 3 Solution"}),
    ]}),
  ]});

  return el("div", {className: "pr-active-screen", children: [
    el("div", {className: "pr-active-head", children: [
      el("div", {className: "min-w-0", children: [
        el("div", {className: "flex flex-wrap items-baseline gap-2", children: [
          el("h1", {className: "ll-h1 t-canvas-title", children: ["F2L-", caseNo]}),
          el("span", {className: "text-xs font-medium t-canvas-muted", children: [
            isReview ? "Review · " : "",
            isBackOnly ? "Back Slots · " : "",
            `Case ${caseNo}/41 · `,
            e.practice.order === "fixed" ? "Fixed order" : "Random order",
          ]}),
        ]}),
        el("p", {className: "text-xs sm:text-sm t-canvas-muted mt-0.5", children: [activeSlot, auf ? ` · ${auf} AUF` : "", " · 3 consecutive correct to master slot"]}),
      ]}),
      el("button", {type: "button", onClick: l, className: "t-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium cursor-pointer shrink-0", children: [el(ie, {className: "w-3.5 h-3.5"}), "Pause / Exit"]}),
    ]}),

    setupTopBar,

    el("div", {className: "pr-grid", children: [
      el("div", {className: "pr-left-col", children: [stageCard]}),
      drillCard,
    ]}),
  ]});
}
