import {useEffect, useRef, useState, type ReactNode} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {getCaseByNumber} from '../data/cases';
import {makeSlotKey} from '../data/slots';
import {
  AUF_OPTIONS,
  chunkMoveTriggers,
  combineAlgWithAuf,
  combineSetupWithAuf,
  countMoveMetrics,
  isRotationless,
  isValidNotation,
  tokenizeMoves,
  verifyF2LSolved,
} from '../domain/cube';
import type {
  AppState,
  CrossColor,
  CubeSequence,
  LearnStatus,
  MaskingMode,
  MoveTriggerChunk,
  SlotName,
  StageJumpRequest,
  StageStepRequest,
} from '../types';
import {CubeStage} from '../components/CubeStage';

const SPEEDS = [0.5, 1, 1.5, 2] as const;

const TRIGGER_UNDERLINE_CLASS: Record<MoveTriggerChunk['kind'], string> = {
  sexy: 'border-b-2 border-emerald-500/50',
  sledge: 'border-b-2 border-amber-500/50',
  setup: 'border-b-2 border-sky-500/40',
  insert: 'border-b-2 border-indigo-500/50',
  move: '',
};

export interface CaseDetailPageProps {
  state: AppState;
  onBackToList: () => void;
  onChangeCase: (caseNo: number) => void;
  onChangeSlot: (slot: SlotName) => void;
  onChangeStatus: (caseNo: number, status: LearnStatus) => void;
  onSetPreferred: (caseNo: number, slot: SlotName, alg: string) => void;
  onAddCustom: (caseNo: number, slot: SlotName, alg: string) => void;
  onEditCustom: (caseNo: number, slot: SlotName, index: number) => void;
  onDeleteCustom: (caseNo: number, slot: SlotName, index: number) => void;
  onRestoreOriginals: (caseNo: number, slot: SlotName) => void;
  onChangeMasking: (mode: MaskingMode) => void;
  onChangeCrossColor: (color: CrossColor) => void;
  onPracticeCase: (caseNo: number) => void;
  onCopyText: (text: string) => void;
}

export function CaseDetailPage({
  state,
  onBackToList,
  onChangeCase,
  onChangeSlot,
  onChangeStatus,
  onSetPreferred,
  onAddCustom,
  onEditCustom,
  onDeleteCustom,
  onRestoreOriginals,
  onChangeMasking,
  onChangeCrossColor,
  onPracticeCase,
  onCopyText,
}: CaseDetailPageProps) {
  const caseInfo = getCaseByNumber(state.caseNo);
  const slotInfo = caseInfo.slots[state.slot];
  const slotKey = makeSlotKey(state.caseNo, state.slot);
  const preferredAlg = state.preferred[slotKey] || slotInfo.algorithm;
  const customAlgs = state.custom[slotKey] || [];
  const allAlgs = [slotInfo.algorithm, ...slotInfo.alternatives, ...customAlgs];
  const status: LearnStatus = state.learnStatus[state.caseNo] || 'Not Learned';

  const [auf, setAuf] = useState('');
  const [mode, setMode] = useState<'solve' | 'setup'>('solve');
  const [selectedAlg, setSelectedAlg] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [draftError, setDraftError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [moveIndex, setMoveIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [toggleSignal, setToggleSignal] = useState(0);
  const [stepRequest, setStepRequest] = useState<StageStepRequest | null>(null);
  const [jumpRequest, setJumpRequest] = useState<StageJumpRequest | null>(null);

  const stageCardRef = useRef<HTMLElement | null>(null);
  const stageDockRef = useRef<HTMLDivElement | null>(null);
  const pendingAutoPlay = useRef(false);

  const activeAlg = selectedAlg && allAlgs.includes(selectedAlg) ? selectedAlg : preferredAlg;
  const setupText = combineSetupWithAuf(slotInfo.setup, auf);
  const solveText = combineAlgWithAuf(activeAlg, auf);
  const currentText = mode === 'setup' ? setupText : solveText;

  const buildSequence = (id: number, autoPlay: boolean): CubeSequence =>
    mode === 'setup'
      ? {id, base: '', moves: tokenizeMoves(setupText), autoPlay}
      : {id, base: setupText, moves: tokenizeMoves(solveText), autoPlay};

  const [sequence, setSequence] = useState<CubeSequence>(() => buildSequence(1, false));

  useEffect(() => {
    setSelectedAlg(null);
    setDraftError(null);
  }, [state.caseNo, state.slot]);

  useEffect(() => {
    const autoPlay = pendingAutoPlay.current;
    pendingAutoPlay.current = false;
    setSequence(prev => buildSequence(prev.id + 1, autoPlay));
  }, [state.caseNo, state.slot, activeAlg, slotInfo.setup, auf, mode]);

  const requestId = () => Date.now() + Math.random();

  const revealStage = () => {
    const dock = stageDockRef.current || stageCardRef.current;
    if (!dock) return;
    const rect = dock.getBoundingClientRect();
    if (rect.top < 48 || rect.bottom > window.innerHeight) {
      dock.scrollIntoView({behavior: 'smooth', block: 'nearest'});
    }
  };

  const previewAlg = (alg: string) => {
    if (alg === activeAlg && mode === 'solve') {
      setSequence(prev => buildSequence(prev.id + 1, true));
    } else {
      pendingAutoPlay.current = true;
      setMode('solve');
      setSelectedAlg(alg);
    }
    revealStage();
  };

  const nextSpeed = () => {
    setSpeed(current => SPEEDS[(SPEEDS.indexOf(current as (typeof SPEEDS)[number]) + 1) % SPEEDS.length]);
  };

  const moves = sequence.moves;
  const chunks = chunkMoveTriggers(moves);
  const counts = countMoveMetrics(moves);

  const renderIconButton = (
    props: {onClick: () => void; disabled?: boolean; className?: string},
    icon: ReactNode,
    label: string,
  ) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={props.disabled}
      onClick={props.onClick}
      className={`cd-icon-btn ${props.className || ''}`}
    >
      {icon}
    </button>
  );

  return (
    <div className="cd-screen">
      <div className="cd-top">
        <div className="cd-header">
          {renderIconButton(
            {onClick: onBackToList, className: 't-btn-secondary'},
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />,
            'Back to case library',
          )}
          <div className="cd-title">
            <h1 className="cd-h1 t-canvas-title">F2L-{caseInfo.case}</h1>
            <p className="cd-sub t-canvas-muted">
              {caseInfo.group} · {caseInfo.case} of 41
            </p>
          </div>
          <div className="cd-case-nav">
            {renderIconButton(
              {onClick: () => onChangeCase(Math.max(1, state.caseNo - 1)), disabled: state.caseNo <= 1, className: 't-btn-secondary'},
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />,
              'Previous case',
            )}
            {renderIconButton(
              {onClick: () => onChangeCase(Math.min(41, state.caseNo + 1)), disabled: state.caseNo >= 41, className: 't-btn-secondary'},
              <ChevronRight className="w-4 h-4" aria-hidden="true" />,
              'Next case',
            )}
          </div>
        </div>

        <div role="radiogroup" aria-label="Learning status" className="t-well cd-seg cd-status">
          {(['Not Learned', 'Learning', 'Learned'] as const).map(option => {
            const on = status === option;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChangeStatus(state.caseNo, option)}
                className={`cd-seg-btn ${on ? (option === 'Learned' ? 'is-on is-learned' : 'is-on') : ''}`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      <div className="cd-grid">
        <section ref={stageCardRef} className="t-card cd-card cd-stage-card">
          <div ref={stageDockRef} className="t-card-solid cd-stage-dock">
            <CubeStage
              activeSlot={state.slot}
              crossColor={state.crossColor}
              maskingMode={state.maskingMode}
              sequence={sequence}
              onSelectSlot={onChangeSlot}
              onIndexChange={setMoveIndex}
              onPlayingChange={setPlaying}
              stepRequest={stepRequest}
              jumpRequest={jumpRequest}
              togglePlayRequest={toggleSignal}
              speed={speed}
              onChangeMasking={onChangeMasking}
              onChangeCrossColor={onChangeCrossColor}
              resetCameraSignal={state.caseNo}
              heightClass="cd-stage-height"
              onKeyboardStep={dir => setStepRequest({id: requestId(), dir})}
              onKeyboardTogglePlay={() => setToggleSignal(value => value + 1)}
            />

            <div className="cd-transport">
              {renderIconButton(
                {
                  onClick: () => setSequence(prev => ({...prev, id: prev.id + 1, autoPlay: true})),
                  disabled: moves.length === 0,
                  className: 't-well-btn',
                },
                <RotateCcw className="w-4 h-4" aria-hidden="true" />,
                'Replay from start',
              )}
              {renderIconButton(
                {
                  onClick: () => setStepRequest({id: requestId(), dir: -1}),
                  disabled: moveIndex <= 0,
                  className: 't-well-btn',
                },
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />,
                'Previous move',
              )}
              <button
                type="button"
                onClick={() => setToggleSignal(value => value + 1)}
                disabled={moves.length === 0}
                aria-label={playing ? 'Pause' : 'Play'}
                title={playing ? 'Pause' : 'Play'}
                className="cd-play t-btn-accent-solid"
              >
                {playing ? <Pause className="w-5 h-5" aria-hidden="true" /> : <Play className="w-5 h-5" aria-hidden="true" />}
              </button>
              {renderIconButton(
                {
                  onClick: () => setStepRequest({id: requestId(), dir: 1}),
                  disabled: moveIndex >= moves.length,
                  className: 't-well-btn',
                },
                <ChevronRight className="w-4 h-4" aria-hidden="true" />,
                'Next move',
              )}
              <button
                type="button"
                onClick={nextSpeed}
                className="cd-speed t-well-btn"
                aria-label={`Playback speed ${speed}×, tap to change`}
                title="Playback speed"
              >
                {speed}×
              </button>
            </div>
          </div>

          <div className="t-card cd-player-details">
            <div className="cd-player-top">
              <div role="radiogroup" aria-label="Sequence to play" className="t-well cd-seg cd-mode">
                {([
                  ['solve', 'Solve'],
                  ['setup', 'Setup'],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={mode === id}
                    onClick={() => setMode(id)}
                    className={`cd-seg-btn ${mode === id ? 'is-on' : ''}`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <label className="cd-auf t-muted">
                <span>AUF</span>
                <select value={auf} onChange={ev => setAuf(ev.target.value)} className="t-input cd-select">
                  {AUF_OPTIONS.map(option => (
                    <option key={option.label} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              {renderIconButton(
                {onClick: () => onCopyText(currentText), className: 'cd-ghost'},
                <Copy className="w-4 h-4" aria-hidden="true" />,
                mode === 'setup' ? 'Copy setup' : 'Copy algorithm',
              )}
            </div>

            <div className="cd-moves" aria-label="Moves">
              {moves.length === 0 ? (
                <span className="t-muted cd-empty">No moves</span>
              ) : (
                chunks.map(chunk => (
                  <div
                    key={chunk.id}
                    className={`cd-chunk ${chunk.kind !== 'move' ? TRIGGER_UNDERLINE_CLASS[chunk.kind] : ''}`}
                    title={chunk.kind !== 'move' ? chunk.label : undefined}
                  >
                    {chunk.moves.map((move, offset) => {
                      const index = chunk.startIndex + offset;
                      const stepState = index === moveIndex - 1 ? 'is-current' : index < moveIndex - 1 ? 'is-done' : '';
                      return (
                        <button
                          key={`${index}-${move}`}
                          type="button"
                          onClick={() => setJumpRequest({id: requestId(), index: index + 1})}
                          title={`Jump to step ${index + 1}: ${move}`}
                          className={`cd-move ${stepState}`}
                        >
                          {move}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <p className="cd-meta t-muted">
              {moveIndex}/{moves.length} · {counts.htm} {counts.htm === 1 ? 'move' : 'moves'}
              {mode === 'setup' ? ' · setup from solved' : ''}
            </p>
          </div>

          <div className="cd-practice-wrap">
            <button type="button" onClick={() => onPracticeCase(state.caseNo)} className="t-btn-primary cd-practice">
              <Play className="w-4 h-4" aria-hidden="true" />
              Practice this case
            </button>
          </div>
        </section>

        <section className="t-card cd-card cd-algs">
          <div className="cd-section-head">
            <h2 className="cd-h2 t-text">
              Algorithms<span className="t-muted cd-h2-sub"> · {state.slot}</span>
            </h2>
            {(customAlgs.length > 0 || state.preferred[slotKey]) && (
              <button
                type="button"
                onClick={() => onRestoreOriginals(state.caseNo, state.slot)}
                className="cd-link t-muted"
              >
                Restore originals
              </button>
            )}
          </div>

          <div role="radiogroup" aria-label="Preferred algorithm" className="cd-alg-list">
            {allAlgs.map((alg, index) => {
              const customIndex = index - 1 - slotInfo.alternatives.length;
              const isOriginal = index === 0;
              const isCustom = customIndex >= 0;
              const isPreferred = alg === preferredAlg;
              const isActive = alg === activeAlg && mode === 'solve';
              const verified = isOriginal || isCustom || verifyF2LSolved(slotInfo.setup, alg);

              return (
                <div key={`${index}-${alg}`} className={`cd-alg ${isActive ? 'is-active' : ''}`}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isPreferred}
                    onClick={() => onSetPreferred(state.caseNo, state.slot, alg)}
                    aria-label={isPreferred ? `${alg} is your preferred algorithm` : `Make ${alg} your preferred algorithm`}
                    title={isPreferred ? 'Preferred' : 'Make preferred'}
                    className={`cd-radio ${isPreferred ? 'is-on' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => previewAlg(alg)}
                    aria-label={`Play ${alg} on the cube`}
                    className="cd-alg-body"
                  >
                    <code className="cd-alg-text t-text">{alg}</code>
                    <span className="cd-alg-meta t-muted">
                      {isPreferred ? 'Preferred' : isOriginal ? 'Original' : isCustom ? 'Custom' : 'Alternative'}
                      {isPreferred && !isOriginal ? (isCustom ? ' · custom' : ' · alternative') : ''}
                      {isRotationless(alg) ? ' · rotationless' : ''}
                      {!verified && (
                        <span
                          className="cd-warn"
                          title="Does not return the first two layers to solved from this setup in the move engine."
                        >
                          <AlertTriangle className="w-3 h-3" aria-hidden="true" /> not engine-verified
                        </span>
                      )}
                    </span>
                  </button>
                  {isCustom && (
                    <div className="cd-alg-actions">
                      {renderIconButton(
                        {onClick: () => onEditCustom(state.caseNo, state.slot, customIndex), className: 'cd-ghost'},
                        <Pencil className="w-4 h-4" aria-hidden="true" />,
                        'Edit custom algorithm',
                      )}
                      {renderIconButton(
                        {
                          onClick: () => onDeleteCustom(state.caseNo, state.slot, customIndex),
                          className: 'cd-ghost cd-danger',
                        },
                        <Trash2 className="w-4 h-4" aria-hidden="true" />,
                        'Delete custom algorithm',
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {addOpen ? (
            <form
              className="cd-add"
              onSubmit={ev => {
                ev.preventDefault();
                const value = draft.trim();
                if (!value) return;
                if (isValidNotation(value)) {
                  setDraftError(null);
                  onAddCustom(state.caseNo, state.slot, value);
                  setDraft('');
                  setAddOpen(false);
                } else {
                  setDraftError("Invalid notation. Use moves like R U R' U2 r M x.");
                }
              }}
            >
              <label htmlFor="newAlgInput" className="cd-label t-muted">
                Custom algorithm
              </label>
              <div className="cd-add-row">
                <input
                  id="newAlgInput"
                  type="text"
                  autoFocus
                  value={draft}
                  onChange={ev => {
                    setDraft(ev.target.value);
                    setDraftError(null);
                  }}
                  placeholder="e.g. R U' R' U2 R U' R'"
                  className="t-input cd-input"
                />
                <button type="submit" className="t-btn-secondary cd-small-btn">
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddOpen(false);
                    setDraft('');
                    setDraftError(null);
                  }}
                  className="cd-link t-muted"
                >
                  Cancel
                </button>
              </div>
              {draftError && <p className="cd-error">{draftError}</p>}
            </form>
          ) : (
            <button type="button" onClick={() => setAddOpen(true)} className="cd-link t-accent">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add custom algorithm
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
