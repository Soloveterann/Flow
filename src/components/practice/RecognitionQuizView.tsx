import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Eye, EyeOff, Pause} from 'lucide-react';
import {getCaseByNumber} from '../../data/cases';
import {makeSlotKey} from '../../data/slots';
import {combineAlgWithAuf} from '../../domain/cube';
import {
  buildDistractorChoices,
  buildFlashcardDeck,
  computeWcaAo5,
  formatLatencySec,
  pickFlashcardSlot,
  type FlashcardAttemptRecord,
  type FlashcardChoice,
  type FlashcardConfig,
  type FlashcardSummary,
} from '../../domain/flashcard';
import {generateDisguisedScramble, pickRandomAuf} from '../../domain/scramble';
import type {AppState, CrossColor, CubeSequence, MaskingMode, SlotName} from '../../types';
import {CubeStage} from '../CubeStage';
import {QuizChoicesPanel} from './QuizChoicesPanel';

export interface RecognitionQuizViewProps {
  state: AppState;
  poolCases: number[];
  config: FlashcardConfig;
  onRecordAttempt: (
    caseNo: number,
    slot: SlotName,
    correct: boolean,
    reactionMs: number,
  ) => {isNewPb: boolean; ao5Ms: number | null};
  onComplete: (summary: FlashcardSummary, records: FlashcardAttemptRecord[]) => void;
  onExit: () => void;
  onChangeMasking: (mode: MaskingMode) => void;
  onChangeCrossColor: (color: CrossColor) => void;
}

interface CardPrompt {
  caseNo: number;
  slot: SlotName;
  auf: string;
  setup: string;
  choices: FlashcardChoice[];
  seqId: number;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function RecognitionQuizView({
  state,
  poolCases,
  config,
  onRecordAttempt,
  onComplete,
  onExit,
  onChangeMasking,
  onChangeCrossColor,
}: RecognitionQuizViewProps) {
  const [deck] = useState(() => buildFlashcardDeck(poolCases, config.roundLength));
  const [cardIdx, setCardIdx] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);
  const [records, setRecords] = useState<FlashcardAttemptRecord[]>([]);
  const [picked, setPicked] = useState<FlashcardAttemptRecord | null>(null);
  const [liveMs, setLiveMs] = useState(0);
  const [flashHidden, setFlashHidden] = useState(false);
  const [flashProgress, setFlashProgress] = useState(1);

  const startedAtRef = useRef(Date.now());
  const cardStartPerfRef = useRef(performance.now());
  const prevSetupRef = useRef('');
  const seqCounterRef = useRef(1);

  const makeCardPrompt = useCallback(
    (index: number): CardPrompt => {
      const targetCase =
        config.roundLength === 0
          ? deck[index % deck.length]
          : deck[Math.min(index, deck.length - 1)];
      const slot = pickFlashcardSlot(config.slotScope);
      const slotInfo = getCaseByNumber(targetCase).slots[slot];
      const key = makeSlotKey(targetCase, slot);
      const preferredAlg = state.preferred[key] || slotInfo.algorithm;
      const auf = pickRandomAuf(state.practice.randomAuf);
      const setup = generateDisguisedScramble(slotInfo, slot, auf, preferredAlg, prevSetupRef.current);
      prevSetupRef.current = setup;
      seqCounterRef.current += 1;
      return {
        caseNo: targetCase,
        slot,
        auf,
        setup,
        choices: buildDistractorChoices(targetCase, slot, state.preferred),
        seqId: seqCounterRef.current,
      };
    },
    [config.roundLength, config.slotScope, deck, state.preferred, state.practice.randomAuf],
  );

  const [prompt, setPrompt] = useState<CardPrompt>(() => makeCardPrompt(0));

  useEffect(() => {
    cardStartPerfRef.current = performance.now();
    setLiveMs(0);
    setFlashHidden(false);
    setFlashProgress(1);
  }, [prompt.seqId]);

  useEffect(() => {
    if (picked) return;
    let raf = 0;
    const tick = () => {
      const elapsed = Math.max(0, performance.now() - cardStartPerfRef.current);
      setLiveMs(elapsed);
      if (config.exposureMs > 0) {
        const rem = Math.max(0, 1 - elapsed / config.exposureMs);
        setFlashProgress(rem);
        if (elapsed >= config.exposureMs) {
          setFlashHidden(true);
        }
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [picked, prompt.seqId, config.exposureMs]);

  const sequence: CubeSequence = useMemo(
    () => ({
      id: prompt.seqId,
      base: prompt.setup,
      moves: [],
      autoPlay: false,
    }),
    [prompt.seqId, prompt.setup],
  );

  const chooseOption = useCallback(
    (choice: FlashcardChoice) => {
      if (picked) return;
      const reactionMs = Math.max(80, Math.round(performance.now() - cardStartPerfRef.current));
      const correct = choice.caseNo === prompt.caseNo;
      const {isNewPb} = onRecordAttempt(prompt.caseNo, prompt.slot, correct, reactionMs);
      const rec: FlashcardAttemptRecord = {
        caseNo: prompt.caseNo,
        slot: prompt.slot,
        auf: prompt.auf,
        pickedCase: choice.caseNo,
        correct,
        reactionMs,
        isNewPb,
      };
      setPicked(rec);
      setFlashHidden(false);
      setRecords(prev => [...prev, rec]);
      setQuizStreak(prev => (correct ? prev + 1 : 0));
    },
    [onRecordAttempt, picked, prompt.auf, prompt.caseNo, prompt.slot],
  );

  const finishQuiz = useCallback(
    (finalRecords: FlashcardAttemptRecord[]) => {
      const attempts = finalRecords.length;
      const correctCount = finalRecords.filter(r => r.correct).length;
      const correctTimes = finalRecords.filter(r => r.correct).map(r => r.reactionMs);
      const missedCases = Array.from(
        new Set(finalRecords.filter(r => !r.correct).map(r => r.caseNo)),
      );
      onComplete(
        {
          attempts,
          correct: correctCount,
          accuracyPct: attempts ? Math.round((correctCount / attempts) * 100) : 0,
          roundPbMs: correctTimes.length ? Math.min(...correctTimes) : null,
          ao5Ms: computeWcaAo5(state.recognitionStats.recentReactionsMs),
          missedCases,
          durationMs: Math.max(1000, Date.now() - startedAtRef.current),
        },
        finalRecords,
      );
    },
    [onComplete, state.recognitionStats.recentReactionsMs],
  );

  const advanceCard = useCallback(() => {
    if (!picked) return;
    const nextIdx = cardIdx + 1;
    if (config.roundLength > 0 && nextIdx >= config.roundLength) {
      finishQuiz(records);
      return;
    }
    setCardIdx(nextIdx);
    setPicked(null);
    setPrompt(makeCardPrompt(nextIdx));
  }, [cardIdx, config.roundLength, finishQuiz, makeCardPrompt, picked, records]);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (
        ev.ctrlKey ||
        ev.metaKey ||
        ev.altKey ||
        isEditableElement(ev.target) ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }
      if (!picked && ['1', '2', '3', '4'].includes(ev.key)) {
        const option = prompt.choices[Number(ev.key) - 1];
        if (option) {
          ev.preventDefault();
          chooseOption(option);
        }
        return;
      }
      if (picked && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        advanceCard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advanceCard, chooseOption, picked, prompt.choices]);

  const targetChoice = prompt.choices.find(c => c.caseNo === prompt.caseNo);
  const fullAlg = targetChoice ? combineAlgWithAuf(targetChoice.algorithm, prompt.auf) : '';
  const allTimeAo5 = computeWcaAo5(state.recognitionStats.recentReactionsMs);
  const isLastFiniteCard = config.roundLength > 0 && cardIdx + 1 >= config.roundLength;

  return (
    <div className="pr-active-screen">
      <div className="pr-active-head">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <h1 className="ll-h1 t-canvas-title">Recognition Quiz</h1>
            <span className="text-xs font-medium t-canvas-muted tabular-nums">
              {config.roundLength > 0 ? `Card ${cardIdx + 1}/${config.roundLength}` : `Card ${cardIdx + 1} · Endless`}
              {config.exposureMs > 0 ? ` · ${(config.exposureMs / 1000).toFixed(1)}s flash` : ''}
            </span>
          </div>
          <p className="text-xs sm:text-sm t-canvas-muted mt-0.5 tabular-nums">
            {prompt.slot}
            {prompt.auf ? ` · ${prompt.auf} AUF` : ''} · PB {formatLatencySec(state.recognitionStats.bestReactionMs)} · Ao5{' '}
            {formatLatencySec(allTimeAo5)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => (records.length > 0 ? finishQuiz(records) : onExit())}
          className="t-btn-secondary inline-flex items-center gap-1.5 px-3.5 min-h-[44px] text-xs font-medium cursor-pointer shrink-0"
        >
          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
          {records.length > 0 ? 'Finish Round' : 'Exit Quiz'}
        </button>
      </div>

      <div className="pr-grid">
        <div className="pr-left-col">
          <section className="t-card pr-stage-card relative overflow-hidden">
            {config.exposureMs > 0 && !picked && (
              <div className="mb-2.5 space-y-1">
                <div className="flex items-center justify-between text-[11px] t-muted font-mono tabular-nums">
                  <span>{flashHidden ? 'Exposure elapsed' : 'Flash window'}</span>
                  <span>{flashHidden ? '0.0s' : `${((flashProgress * config.exposureMs) / 1000).toFixed(1)}s`}</span>
                </div>
                <div className="h-1.5 w-full rounded-full t-progress-track overflow-hidden">
                  <div
                    className="h-full t-progress-fill origin-left transition-transform duration-75"
                    style={{transform: `scaleX(${flashProgress})`}}
                  />
                </div>
              </div>
            )}

            <div className="relative">
              <CubeStage
                activeSlot={prompt.slot}
                crossColor={state.crossColor}
                maskingMode={state.maskingMode}
                sequence={sequence}
                speed={1}
                onChangeMasking={onChangeMasking}
                onChangeCrossColor={onChangeCrossColor}
                enableKeyboardMoves={false}
                disableSpacePlay={true}
              />

              {flashHidden && !picked && (
                <div
                  className="t-card-solid absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center gap-3"
                  style={{borderRadius: 'var(--t-radius-well)'}}
                >
                  <span className="w-11 h-11 rounded-full t-well inline-flex items-center justify-center t-accent">
                    <EyeOff className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <p className="text-sm font-bold t-text">Recall the F2L Case</p>
                    <p className="text-xs t-muted">Choose the matching case from the 4 options.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      cardStartPerfRef.current = performance.now();
                      setFlashHidden(false);
                      setFlashProgress(1);
                    }}
                    className="t-btn-secondary inline-flex items-center gap-1.5 px-3.5 min-h-[44px] text-xs font-semibold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    Peek Again
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>

        <QuizChoicesPanel
          targetCaseNo={prompt.caseNo}
          choices={prompt.choices}
          fullAlg={fullAlg}
          picked={picked}
          liveMs={liveMs}
          quizStreak={quizStreak}
          isLastFiniteCard={isLastFiniteCard}
          onChoose={chooseOption}
          onAdvance={advanceCard}
        />
      </div>
    </div>
  );
}
