/*
 * F2L Flow — streamlined Notation Guide view (replaces `function qd`).
 *
 * Uses bundle-scoped identifiers:
 *   L.jsxDEV, h.useState, rt, Mt, Vd, Gd, oe, N
 */
function qd({state:e,onChangeMasking:t,onChangeCrossColor:n}){
  const el = (type, props, key) => (0, L.jsxDEV)(type, props || {}, key, Array.isArray(props && props.children), void 0, void 0);
  const [speed, setSpeed] = (0, h.useState)(1);
  const [moveIndex, setMoveIndex] = (0, h.useState)(0);
  const [playing, setPlaying] = (0, h.useState)(!1);
  const [toggleSignal, setToggleSignal] = (0, h.useState)(0);
  const [stepRequest, setStepRequest] = (0, h.useState)(null);
  const [jumpRequest, setJumpRequest] = (0, h.useState)(null);
  const [activeMove, setActiveMove] = (0, h.useState)(null);
  const [resetSignal, setResetSignal] = (0, h.useState)(0);
  const [sequence, setSequence] = (0, h.useState)({id: 1, base: "", moves: [], autoPlay: !1});

  const playMove = mv => {
    setActiveMove(mv);
    setSequence(prev => ({id: prev.id + 1, base: "", moves: rt(mv), autoPlay: !0}));
  };
  const replay = () => {
    if (!activeMove) return;
    setSequence(prev => ({id: prev.id + 1, base: "", moves: rt(activeMove), autoPlay: !0}));
  };
  const reset = () => {
    setActiveMove(null);
    setResetSignal(v => v + 1);
    setSequence(prev => ({id: prev.id + 1, base: "", moves: [], autoPlay: !1}));
  };

  return el("div", {className: "ng-screen", children: [
    el("div", {className: "ng-header", children: [
      el("div", {children: [
        el("h1", {className: "ll-h1 t-canvas-title", children: "Notation Guide"}),
        el("p", {className: "text-sm t-canvas-muted mt-0.5", children: "Tap any move below to reset to solved and watch the turn in 3D."}),
      ]}),
      el("button", {
        type: "button",
        onClick: reset,
        className: "hidden lg:inline-flex t-btn-secondary items-center gap-1.5 px-3 py-2 text-xs font-medium cursor-pointer",
        children: [el(N, {className: "w-3.5 h-3.5"}), "Reset to solved"],
      }),
    ]}),
    el("div", {className: "grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start", children: [
      el("section", {className: "lg:col-span-6 sticky top-[60px] lg:top-20 z-20 t-card-solid ng-stage-card space-y-2.5 lg:space-y-4", children: [
        el(Vd, {
          activeSlot: "Front Right",
          crossColor: e.crossColor,
          maskingMode: e.maskingMode,
          sequence,
          heightClass: "cd-stage-height",
          hideToolbarOnMobile: !0,
          resetCameraSignal: resetSignal,
          onIndexChange: setMoveIndex,
          onPlayingChange: setPlaying,
          stepRequest,
          jumpRequest,
          togglePlayRequest: toggleSignal,
          speed,
          onChangeMasking: t,
          onChangeCrossColor: n,
          onKeyboardStep: dir => setStepRequest({id: Date.now() + Math.random(), dir}),
          onKeyboardTogglePlay: () => setToggleSignal(v => v + 1),
        }),
        el("div", {className: "flex lg:hidden items-center justify-between gap-2 pt-0.5", children: [
          el("div", {className: "flex items-center gap-2 min-w-0", children: [
            el("span", {className: "text-[11px] font-medium t-muted shrink-0", children: activeMove ? "Move" : "State"}),
            el("span", {className: "text-xs t-muted", "aria-hidden": "true", children: "·"}),
            el("span", {className: "font-mono text-sm font-bold t-text truncate", children: activeMove || "Solved"}),
          ]}),
          el("div", {className: "flex items-center gap-1.5 shrink-0", children: [
            activeMove ? el("button", {
              type: "button",
              onClick: replay,
              className: "t-btn-accent-soft inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap",
              style: {borderRadius: "var(--t-radius-btn)"},
              children: [el(oe, {className: "w-3 h-3"}), "Replay"],
            }) : null,
            el("button", {
              type: "button",
              onClick: reset,
              className: "t-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap",
              children: [el(N, {className: "w-3 h-3"}), "Reset"],
            }),
          ]}),
        ]}),
        el("div", {className: "hidden lg:block", children:
          el(Gd, {
            moves: sequence.moves,
            currentIndex: moveIndex,
            isPlaying: playing,
            speed,
            onSpeedChange: setSpeed,
            onTogglePlay: () => setToggleSignal(v => v + 1),
            onStep: dir => setStepRequest({id: Date.now() + Math.random(), dir}),
            onReplay: () => setSequence(prev => ({...prev, id: prev.id + 1, autoPlay: !0})),
            onJumpToIndex: index => setJumpRequest({id: Date.now() + Math.random(), index}),
          }),
        }),
      ]}),
      el("section", {className: "lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4", children: Mt.map(grp =>
        el("div", {className: "t-card p-3.5 sm:p-5 space-y-2.5 sm:space-y-3", children: [
          el("div", {className: "space-y-1", children: [
            el("h2", {className: "text-base font-semibold t-text", children: grp.title}),
            el("p", {className: "text-xs t-muted leading-relaxed", children: grp.description}),
          ]}),
          el("div", {className: "flex flex-wrap gap-2", children: grp.moves.map(mv => {
            const isActive = activeMove === mv;
            return el("button", {
              type: "button",
              onClick: () => playMove(mv),
              "aria-pressed": isActive,
              className: `min-h-[44px] min-w-[48px] px-3.5 py-2 text-sm font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap ${isActive ? "t-btn-accent-soft" : "t-btn-secondary"}`,
              children: mv,
            }, mv);
          })}),
        ]}, grp.title),
      )}),
    ]}),
  ]});
}
