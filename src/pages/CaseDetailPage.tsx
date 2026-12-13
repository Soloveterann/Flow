import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, ChevronLeft, ChevronRight} from 'lucide-react';
import {getCaseByNumber} from '../data/cases';
import {makeSlotKey} from '../data/slots';
import {combineAlgWithAuf, combineSetupWithAuf, tokenizeMoves} from '../domain/cube';
import type {
  AppState,
  CrossColor,
  CubeSequence,
  LearnStatus,
  MaskingMode,
  SlotName,
  StageJumpRequest,
  StageStepRequest,
} from '../types';
import {CaseDetailAlgorithms} from '../components/learn/CaseDetailAlgorithms';
import {CaseDetailPlayer} from '../components/learn/CaseDetailPlayer';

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

  return (
    <div className="cd-screen">
      <div className="cd-top">
        <div className="cd-header">
          <button
            type="button"
            aria-label="Back to case library"
            title="Back to case library"
            onClick={onBackToList}
            className="cd-icon-btn t-btn-secondary"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="cd-title">
            <h1 className="cd-h1 t-canvas-title">F2L-{caseInfo.case}</h1>
            <p className="cd-sub t-canvas-muted">
              {caseInfo.group} · {caseInfo.case} of 41
            </p>
          </div>
          <div className="cd-case-nav">
            <button
              type="button"
              aria-label="Previous case"
              title="Previous case"
              disabled={state.caseNo <= 1}
              onClick={() => onChangeCase(Math.max(1, state.caseNo - 1))}
              className="cd-icon-btn t-btn-secondary"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next case"
              title="Next case"
              disabled={state.caseNo >= 41}
              onClick={() => onChangeCase(Math.min(41, state.caseNo + 1))}
              className="cd-icon-btn t-btn-secondary"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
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
        <CaseDetailPlayer
          state={state}
          stageCardRef={stageCardRef}
          stageDockRef={stageDockRef}
          sequence={sequence}
          moveIndex={moveIndex}
          playing={playing}
          speed={speed}
          mode={mode}
          auf={auf}
          currentText={currentText}
          stepRequest={stepRequest}
          jumpRequest={jumpRequest}
          toggleSignal={toggleSignal}
          onChangeSlot={onChangeSlot}
          onChangeIndex={setMoveIndex}
          onPlayingChange={setPlaying}
          onStep={dir => setStepRequest({id: requestId(), dir})}
          onJumpToIndex={index => setJumpRequest({id: requestId(), index})}
          onTogglePlay={() => setToggleSignal(value => value + 1)}
          onReplay={() => setSequence(prev => ({...prev, id: prev.id + 1, autoPlay: true}))}
          onChangeSpeed={setSpeed}
          onChangeMode={setMode}
          onChangeAuf={setAuf}
          onCopyText={onCopyText}
          onChangeMasking={onChangeMasking}
          onChangeCrossColor={onChangeCrossColor}
          onPracticeCase={onPracticeCase}
        />

        <CaseDetailAlgorithms
          caseNo={state.caseNo}
          slot={state.slot}
          slotInfo={slotInfo}
          preferredAlg={preferredAlg}
          activeAlg={activeAlg}
          mode={mode}
          customAlgs={customAlgs}
          hasOverrides={customAlgs.length > 0 || Boolean(state.preferred[slotKey])}
          onSetPreferred={onSetPreferred}
          onPreviewAlg={previewAlg}
          onAddCustom={onAddCustom}
          onEditCustom={onEditCustom}
          onDeleteCustom={onDeleteCustom}
          onRestoreOriginals={onRestoreOriginals}
        />
      </div>
    </div>
  );
}
