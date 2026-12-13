/*
 * F2L Flow — redesigned case detail screen (replaces the exported LearnDetailView).
 *
 * This file is spliced into the generated runtime bundle in place of the original
 * `function lf(...)` declaration by scripts/runtime-patches.ts, so it runs in the
 * bundle's module scope and uses the bundle's (minified) identifiers:
 *
 *   L.jsxDEV        React JSX dev runtime        h.useState/useEffect/useRef  React
 *   Lt(caseNo)      case data                    It(caseNo, slot)             storage key for a slot
 *   yt(setup, auf)  setup moves with AUF          bt(alg, auf)                 algorithm with AUF
 *   rt(text)        parse moves                   wt(moves)                    trigger chunks
 *   xt(moves)       { htm, qtm } move counts      St(alg)                      is rotationless
 *   ut(setup, alg)  engine-verifies an alg        it(text)                     valid notation
 *   _t              AUF options                   Ud                           trigger underline classes
 *   Vd              CubeStage component
 *   Icons: y arrow-left, T chevron-left, E chevron-right, oe play, ie pause,
 *          N rotate-ccw, O copy, ae pencil, me trash-2, se plus, he triangle-alert
 *
 * Every identifier above is checked by tests/runtime-patches.test.ts, so a
 * re-exported runtime that renames them fails the build instead of shipping.
 */
function lf({state:e,onBackToList:t,onChangeCase:n,onChangeSlot:r,onChangeStatus:i,onSetPreferred:a,onAddCustom:o,onEditCustom:s,onDeleteCustom:c,onRestoreOriginals:l,onChangeMasking:u,onChangeCrossColor:d,onPracticeCase:f,onCopyText:p}){
  const el = (type, props, key) => (0, L.jsxDEV)(type, props || {}, key, Array.isArray(props && props.children), void 0, void 0);
  const SPEEDS = [0.5, 1, 1.5, 2];

  const caseInfo = Lt(e.caseNo);
  const slotInfo = caseInfo.slots[e.slot];
  const slotKey = It(e.caseNo, e.slot);
  const preferredAlg = e.preferred[slotKey] || slotInfo.algorithm;
  const customAlgs = e.custom[slotKey] || [];
  const allAlgs = [slotInfo.algorithm, ...slotInfo.alternatives, ...customAlgs];
  const status = e.learnStatus[e.caseNo] || `Not Learned`;

  const [auf, setAuf] = (0, h.useState)(``);
  const [mode, setMode] = (0, h.useState)(`solve`);
  const [selectedAlg, setSelectedAlg] = (0, h.useState)(null);
  const [draft, setDraft] = (0, h.useState)(``);
  const [draftError, setDraftError] = (0, h.useState)(null);
  const [addOpen, setAddOpen] = (0, h.useState)(!1);
  const [speed, setSpeed] = (0, h.useState)(1);
  const [moveIndex, setMoveIndex] = (0, h.useState)(0);
  const [playing, setPlaying] = (0, h.useState)(!1);
  const [toggleSignal, setToggleSignal] = (0, h.useState)(0);
  const [stepRequest, setStepRequest] = (0, h.useState)(null);
  const [jumpRequest, setJumpRequest] = (0, h.useState)(null);
  const stageCardRef = (0, h.useRef)(null);
  const stageDockRef = (0, h.useRef)(null);
  const pendingAutoPlay = (0, h.useRef)(!1);

  const activeAlg = selectedAlg && allAlgs.includes(selectedAlg) ? selectedAlg : preferredAlg;
  const setupText = yt(slotInfo.setup, auf);
  const solveText = bt(activeAlg, auf);
  const currentText = mode === `setup` ? setupText : solveText;
  const buildSequence = (id, autoPlay) => mode === `setup`
    ? {id, base: ``, moves: rt(setupText), autoPlay}
    : {id, base: setupText, moves: rt(solveText), autoPlay};

  const [sequence, setSequence] = (0, h.useState)(() => buildSequence(1, !1));

  (0, h.useEffect)(() => {
    setSelectedAlg(null);
    setDraftError(null);
  }, [e.caseNo, e.slot]);

  (0, h.useEffect)(() => {
    const autoPlay = pendingAutoPlay.current;
    pendingAutoPlay.current = !1;
    setSequence(prev => buildSequence(prev.id + 1, autoPlay));
  }, [e.caseNo, e.slot, activeAlg, slotInfo.setup, auf, mode]);

  const requestId = () => Date.now() + Math.random();
  const revealStage = () => {
    const dock = stageDockRef.current || stageCardRef.current;
    if (!dock) return;
    const rect = dock.getBoundingClientRect();
    if (rect.top < 48 || rect.bottom > window.innerHeight) dock.scrollIntoView({behavior: `smooth`, block: `nearest`});
  };
  const previewAlg = alg => {
    if (alg === activeAlg && mode === `solve`) {
      setSequence(prev => buildSequence(prev.id + 1, !0));
    } else {
      pendingAutoPlay.current = !0;
      setMode(`solve`);
      setSelectedAlg(alg);
    }
    revealStage();
  };
  const nextSpeed = () => setSpeed(current => SPEEDS[(SPEEDS.indexOf(current) + 1) % SPEEDS.length]);

  const moves = sequence.moves;
  const chunks = wt(moves);
  const counts = xt(moves);

  const iconButton = (props, icon, label) => el(`button`, {
    type: `button`,
    "aria-label": label,
    title: label,
    ...props,
    className: `cd-icon-btn ${props.className || ``}`,
    children: el(icon, {className: `w-4 h-4`, "aria-hidden": `true`}),
  });

  const header = el(`div`, {className: `cd-header`, children: [
    iconButton({onClick: t, className: `t-btn-secondary`}, y, `Back to case library`),
    el(`div`, {className: `cd-title`, children: [
      el(`h1`, {className: `cd-h1 t-canvas-title`, children: [`F2L-`, caseInfo.case]}),
      el(`p`, {className: `cd-sub t-canvas-muted`, children: [caseInfo.group, ` · `, caseInfo.case, ` of 41`]}),
    ]}),
    el(`div`, {className: `cd-case-nav`, children: [
      iconButton({onClick: () => n(Math.max(1, e.caseNo - 1)), disabled: e.caseNo <= 1, className: `t-btn-secondary`}, T, `Previous case`),
      iconButton({onClick: () => n(Math.min(41, e.caseNo + 1)), disabled: e.caseNo >= 41, className: `t-btn-secondary`}, E, `Next case`),
    ]}),
  ]});

  const statusControl = el(`div`, {
    role: `radiogroup`,
    "aria-label": `Learning status`,
    className: `t-well cd-seg cd-status`,
    children: [`Not Learned`, `Learning`, `Learned`].map(option => el(`button`, {
      type: `button`,
      role: `radio`,
      "aria-checked": status === option,
      onClick: () => i(e.caseNo, option),
      className: `cd-seg-btn ${status === option ? (option === `Learned` ? `is-on is-learned` : `is-on`) : ``}`,
      children: option,
    }, option)),
  });

  const moveChips = el(`div`, {className: `cd-moves`, "aria-label": `Moves`, children: moves.length === 0
    ? el(`span`, {className: `t-muted cd-empty`, children: `No moves`})
    : chunks.map(chunk => el(`div`, {
        className: `cd-chunk ${chunk.kind !== `move` ? Ud[chunk.kind] : ``}`,
        title: chunk.kind !== `move` ? chunk.label : void 0,
        children: chunk.moves.map((move, offset) => {
          const index = chunk.startIndex + offset;
          const state = index === moveIndex - 1 ? `is-current` : index < moveIndex - 1 ? `is-done` : ``;
          return el(`button`, {
            type: `button`,
            onClick: () => setJumpRequest({id: requestId(), index: index + 1}),
            title: `Jump to step ${index + 1}: ${move}`,
            className: `cd-move ${state}`,
            children: move,
          }, `${index}-${move}`);
        }),
      }, chunk.id)),
  });

  const transport = el(`div`, {className: `cd-transport`, children: [
    iconButton({onClick: () => setSequence(prev => ({...prev, id: prev.id + 1, autoPlay: !0})), disabled: moves.length === 0, className: `t-well-btn`}, N, `Replay from start`),
    iconButton({onClick: () => setStepRequest({id: requestId(), dir: -1}), disabled: moveIndex <= 0, className: `t-well-btn`}, T, `Previous move`),
    el(`button`, {
      type: `button`,
      onClick: () => setToggleSignal(value => value + 1),
      disabled: moves.length === 0,
      "aria-label": playing ? `Pause` : `Play`,
      title: playing ? `Pause` : `Play`,
      className: `cd-play t-btn-accent-solid`,
      children: el(playing ? ie : oe, {className: `w-5 h-5`, "aria-hidden": `true`}),
    }),
    iconButton({onClick: () => setStepRequest({id: requestId(), dir: 1}), disabled: moveIndex >= moves.length, className: `t-well-btn`}, E, `Next move`),
    el(`button`, {type: `button`, onClick: nextSpeed, className: `cd-speed t-well-btn`, "aria-label": `Playback speed ${speed}×, tap to change`, title: `Playback speed`, children: [speed, `×`]}),
  ]});

  const stageDock = el(`div`, {ref: stageDockRef, className: `t-card-solid cd-stage-dock`, children: [
    el(Vd, {
      activeSlot: e.slot,
      crossColor: e.crossColor,
      maskingMode: e.maskingMode,
      sequence,
      onSelectSlot: r,
      onIndexChange: setMoveIndex,
      onPlayingChange: setPlaying,
      stepRequest,
      jumpRequest,
      togglePlayRequest: toggleSignal,
      speed,
      onChangeMasking: u,
      onChangeCrossColor: d,
      resetCameraSignal: e.caseNo,
      heightClass: `cd-stage-height`,
      onKeyboardStep: dir => setStepRequest({id: requestId(), dir}),
      onKeyboardTogglePlay: () => setToggleSignal(value => value + 1),
    }),
    transport,
  ]});

  const playerDetails = el(`div`, {className: `t-card cd-player-details`, children: [
    el(`div`, {className: `cd-player-top`, children: [
      el(`div`, {role: `radiogroup`, "aria-label": `Sequence to play`, className: `t-well cd-seg cd-mode`, children: [[`solve`, `Solve`], [`setup`, `Setup`]].map(([id, label]) => el(`button`, {
        type: `button`,
        role: `radio`,
        "aria-checked": mode === id,
        onClick: () => setMode(id),
        className: `cd-seg-btn ${mode === id ? `is-on` : ``}`,
        children: label,
      }, id))}),
      el(`label`, {className: `cd-auf t-muted`, children: [
        el(`span`, {children: `AUF`}),
        el(`select`, {value: auf, onChange: event => setAuf(event.target.value), className: `t-input cd-select`, children: _t.map(option => el(`option`, {value: option.id, children: option.label}, option.label))}),
      ]}),
      iconButton({onClick: () => p(currentText), className: `cd-ghost`}, O, mode === `setup` ? `Copy setup` : `Copy algorithm`),
    ]}),
    moveChips,
    el(`p`, {className: `cd-meta t-muted`, children: [
      `${moveIndex}/${moves.length} · ${counts.htm} ${counts.htm === 1 ? `move` : `moves`}`,
      mode === `setup` ? ` · setup from solved` : ``,
    ]}),
  ]});

  const stageCard = el(`section`, {ref: stageCardRef, className: `t-card cd-card cd-stage-card`, children: [
    stageDock,
    playerDetails,
    el(`div`, {className: `cd-practice-wrap`, children:
      el(`button`, {type: `button`, onClick: () => f(e.caseNo), className: `t-btn-primary cd-practice`, children: [el(oe, {className: `w-4 h-4`, "aria-hidden": `true`}), `Practice this case`]}),
    }),
  ]});

  const algorithmRows = allAlgs.map((alg, index) => {
    const customIndex = index - 1 - slotInfo.alternatives.length;
    const isOriginal = index === 0;
    const isCustom = customIndex >= 0;
    const isPreferred = alg === preferredAlg;
    const isActive = alg === activeAlg && mode === `solve`;
    const verified = isOriginal || isCustom || ut(slotInfo.setup, alg);
    return el(`div`, {className: `cd-alg ${isActive ? `is-active` : ``}`, children: [
      el(`button`, {
        type: `button`,
        role: `radio`,
        "aria-checked": isPreferred,
        onClick: () => a(e.caseNo, e.slot, alg),
        "aria-label": isPreferred ? `${alg} is your preferred algorithm` : `Make ${alg} your preferred algorithm`,
        title: isPreferred ? `Preferred` : `Make preferred`,
        className: `cd-radio ${isPreferred ? `is-on` : ``}`,
      }),
      el(`button`, {
        type: `button`,
        onClick: () => previewAlg(alg),
        "aria-label": `Play ${alg} on the cube`,
        className: `cd-alg-body`,
        children: [
          el(`code`, {className: `cd-alg-text t-text`, children: alg}),
          el(`span`, {className: `cd-alg-meta t-muted`, children: [
            isPreferred ? `Preferred` : isOriginal ? `Original` : isCustom ? `Custom` : `Alternative`,
            isPreferred && !isOriginal ? (isCustom ? ` · custom` : ` · alternative`) : ``,
            St(alg) ? ` · rotationless` : ``,
            !verified ? el(`span`, {className: `cd-warn`, title: `Does not return the first two layers to solved from this setup in the move engine.`, children: [el(he, {className: `w-3 h-3`, "aria-hidden": `true`}), ` not engine-verified`]}) : null,
          ]}),
        ],
      }),
      isCustom ? el(`div`, {className: `cd-alg-actions`, children: [
        iconButton({onClick: () => s(e.caseNo, e.slot, customIndex), className: `cd-ghost`}, ae, `Edit custom algorithm`),
        iconButton({onClick: () => c(e.caseNo, e.slot, customIndex), className: `cd-ghost cd-danger`}, me, `Delete custom algorithm`),
      ]}) : null,
    ]}, `${index}-${alg}`);
  });

  const addForm = addOpen
    ? el(`form`, {
        className: `cd-add`,
        onSubmit: event => {
          event.preventDefault();
          const value = draft.trim();
          if (!value) return;
          if (it(value)) {
            setDraftError(null);
            o(e.caseNo, e.slot, value);
            setDraft(``);
            setAddOpen(!1);
          } else {
            setDraftError(`Invalid notation. Use moves like R U R' U2 r M x.`);
          }
        },
        children: [
          el(`label`, {htmlFor: `newAlgInput`, className: `cd-label t-muted`, children: `Custom algorithm`}),
          el(`div`, {className: `cd-add-row`, children: [
            el(`input`, {id: `newAlgInput`, type: `text`, autoFocus: !0, value: draft, onChange: event => { setDraft(event.target.value); setDraftError(null); }, placeholder: `e.g. R U' R' U2 R U' R'`, className: `t-input cd-input`}),
            el(`button`, {type: `submit`, className: `t-btn-secondary cd-small-btn`, children: `Add`}),
            el(`button`, {type: `button`, onClick: () => { setAddOpen(!1); setDraft(``); setDraftError(null); }, className: `cd-link t-muted`, children: `Cancel`}),
          ]}),
          draftError ? el(`p`, {className: `cd-error`, children: draftError}) : null,
        ],
      })
    : el(`button`, {type: `button`, onClick: () => setAddOpen(!0), className: `cd-link t-accent`, children: [el(se, {className: `w-3.5 h-3.5`, "aria-hidden": `true`}), `Add custom algorithm`]});

  const algorithmsCard = el(`section`, {className: `t-card cd-card cd-algs`, children: [
    el(`div`, {className: `cd-section-head`, children: [
      el(`h2`, {className: `cd-h2 t-text`, children: [`Algorithms`, el(`span`, {className: `t-muted cd-h2-sub`, children: [` · `, e.slot]})]}),
      customAlgs.length > 0 || e.preferred[slotKey]
        ? el(`button`, {type: `button`, onClick: () => l(e.caseNo, e.slot), className: `cd-link t-muted`, children: `Restore originals`})
        : null,
    ]}),
    el(`div`, {role: `radiogroup`, "aria-label": `Preferred algorithm`, className: `cd-alg-list`, children: algorithmRows}),
    addForm,
  ]});

  return el(`div`, {className: `cd-screen`, children: [
    el(`div`, {className: `cd-top`, children: [header, statusControl]}),
    el(`div`, {className: `cd-grid`, children: [stageCard, algorithmsCard]}),
  ]});
}
