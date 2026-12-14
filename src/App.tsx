import {useCallback, useEffect, useRef, useState} from 'react';
import {makeSlotKey} from './data/slots';
import {isValidNotation} from './domain/cube';
import {useAppState} from './state/useAppState';
import type {DialogConfig, SlotName, ToastState} from './types';
import {ConfirmPromptDialog, ToastBanner} from './components/FeedbackUI';
import {MilestoneModal} from './components/MilestoneModal';
import {Header, MobileNav} from './components/Navigation';
import {OnboardingOverlay} from './components/OnboardingOverlay';
import {PwaOverlays} from './components/PwaOverlays';
import {ShortcutsDialog} from './components/ShortcutsDialog';
import {ThemeBackdrop} from './components/ThemeBackdrop';
import {ThemeSheetOverlay} from './components/ThemeSheetOverlay';
import {CaseDetailPage} from './pages/CaseDetailPage';
import {HomePage} from './pages/HomePage';
import {useCardSpotlight} from './hooks/useCardSpotlight';
import {LearnListPage} from './pages/LearnListPage';
import {LookaheadPage} from './pages/LookaheadPage';
import {NotationGuidePage} from './pages/NotationGuidePage';
import {PracticePage} from './pages/PracticePage';
import {ProgressPage} from './pages/ProgressPage';
import {SettingsPage} from './pages/SettingsPage';

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function App() {
  const {
    state,
    setState,
    pendingMilestone,
    dismissMilestone,
    navigate,
    setLearnTab,
    openCaseDetail,
    setSlot,
    setLearnStatus,
    setPreferredAlgorithm,
    addCustomAlgorithm,
    editCustomAlgorithm,
    deleteCustomAlgorithm,
    restoreOriginals,
    togglePracticePick,
    setPracticePick,
    startPracticeSession,
    dismissSessionSummary,
    recordPracticeAttempt,
    revealSolution,
    startNewAttempt,
    visitPracticeSlot,
    stepPracticeSlot,
    pausePractice,
    resumePractice,
    endPracticeSession,
    resetJourney,
    setTheme,
    setColorMode,
    toggleColorMode,
    setGlassLevel,
    setCrossColor,
    setMaskingMode,
    setDailyGoal,
    completeOnboarding,
    reopenOnboarding,
    setSoundFeedback,
    setHapticFeedback,
    setStrictBlind,
    setSolutionLock,
    recordRecognitionAttempt,
    importBackupState,
  } = useAppState();

  const [dialog, setDialog] = useState<DialogConfig | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: ToastState['tone'] = 'neutral') => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    setToast({id: Date.now(), text, tone});
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key !== '?' || ev.ctrlKey || ev.metaKey || ev.altKey || isEditableElement(ev.target)) return;
      if (!state.onboardingCompleted) return;
      ev.preventDefault();
      setShortcutsOpen(prev => !prev);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.onboardingCompleted]);

  const handleCopyText = useCallback(
    async (text: string) => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          showToast('Copied to clipboard', 'success');
          return;
        }
      } catch {
        // fallback below
      }
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        if (ok) {
          showToast('Copied to clipboard', 'success');
          return;
        }
      } catch {
        // ignore
      }
      showToast('Copy unavailable in this browser context', 'error');
    },
    [showToast],
  );

  const handleEditCustom = (caseNo: number, slot: SlotName, index: number) => {
    const key = makeSlotKey(caseNo, slot);
    const current = (state.custom[key] || [])[index];
    if (current === undefined) return;
    setDialog({
      kind: 'prompt',
      title: 'Edit custom algorithm',
      label: `${slot} · F2L-${caseNo}`,
      initialValue: current,
      confirmLabel: 'Save',
      validate: val => (isValidNotation(val) ? null : "Not valid notation. Use moves like R U R' U2 r M x."),
      onConfirm: nextAlg => {
        editCustomAlgorithm(caseNo, slot, index, nextAlg);
        showToast('Custom algorithm updated', 'success');
      },
    });
  };

  const handleDeleteCustom = (caseNo: number, slot: SlotName, index: number) => {
    setDialog({
      kind: 'confirm',
      title: 'Delete custom algorithm?',
      message: 'This custom algorithm will be removed from this slot.',
      confirmLabel: 'Delete',
      tone: 'danger',
      onConfirm: () => {
        deleteCustomAlgorithm(caseNo, slot, index);
        showToast('Custom algorithm deleted');
      },
    });
  };

  const handleRestoreOriginals = (caseNo: number, slot: SlotName) => {
    setDialog({
      kind: 'confirm',
      title: 'Restore original algorithms?',
      message: 'Remove custom algorithms for this slot and reset its preferred algorithm to the default.',
      confirmLabel: 'Restore',
      tone: 'danger',
      onConfirm: () => {
        restoreOriginals(caseNo, slot);
        showToast('Restored original algorithm list');
      },
    });
  };

  const handleResetJourney = () => {
    setDialog({
      kind: 'confirm',
      title: 'Start a new practice journey?',
      message: 'Historical statistics and attempt logs will be kept, while current slot mastery and streaks will reset.',
      confirmLabel: 'Reset mastery',
      tone: 'danger',
      onConfirm: () => {
        resetJourney();
        showToast('Practice mastery reset');
      },
    });
  };

  const activeDetailCase = state.learnDetail ? state.caseNo : 0;
  useCardSpotlight();

  useEffect(() => {
    try {
      window.scrollTo({top: 0, left: 0, behavior: 'instant' as ScrollBehavior});
    } catch {
      window.scrollTo(0, 0);
    }
  }, [state.page, state.learnDetail, activeDetailCase]);

  const pageStageKey =
    state.page === 'learn'
      ? state.learnDetail
        ? `case-${state.caseNo}`
        : `learn-${state.learnTab || 'library'}`
      : state.page === 'complete'
        ? 'practice'
        : state.page;

  return (
    <div className="app-shell-root min-h-screen flex flex-col relative">
      <ThemeBackdrop theme={state.theme} colorMode={state.colorMode} />

      <Header
        currentPage={state.page}
        theme={state.theme}
        colorMode={state.colorMode}
        glassLevel={state.glassLevel}
        onNavigate={navigate}
        onSelectTheme={setTheme}
        onSelectColorMode={setColorMode}
        onToggleColorMode={toggleColorMode}
        onChangeGlassLevel={setGlassLevel}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-20 md:pb-14">
        <div key={pageStageKey} className="page-stage">
          {state.page === 'home' && (
            <HomePage
              state={state}
              onNavigate={navigate}
              onOpenCase={cNo => openCaseDetail(cNo, 'Front Right')}
              onResumePractice={() => {
                if (state.practice.paused) resumePractice();
                navigate('practice');
              }}
              onQuickStart={() => startPracticeSession('random')}
              onReview={cases => startPracticeSession('selected', cases)}
              onChangeDailyGoal={setDailyGoal}
            />
          )}

          {state.page === 'learn' && !state.learnDetail && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Learn sections"
                  className="t-well inline-flex items-center gap-0.5 p-1"
                  style={{borderRadius: 'var(--t-radius-btn)'}}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={(state.learnTab || 'library') === 'library'}
                    onClick={() => setLearnTab('library')}
                    className={`px-3.5 min-h-[44px] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      (state.learnTab || 'library') === 'library' ? 't-btn-accent-soft' : 't-well-btn bg-transparent'
                    }`}
                    style={{borderRadius: 'var(--t-radius-btn)'}}
                  >
                    41-Case Library
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={state.learnTab === 'guide'}
                    onClick={() => setLearnTab('guide')}
                    className={`px-3.5 min-h-[44px] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      state.learnTab === 'guide' ? 't-btn-accent-soft' : 't-well-btn bg-transparent'
                    }`}
                    style={{borderRadius: 'var(--t-radius-btn)'}}
                  >
                    Notation Guide
                  </button>
                </div>
              </div>

              {(state.learnTab || 'library') === 'library' ? (
                <LearnListPage
                  state={state}
                  onSelectCase={(cNo, s) => openCaseDetail(cNo, s)}
                  onPracticeCases={cases => startPracticeSession('selected', cases)}
                  onChangeGroup={grp => setState(prev => ({...prev, learnGroup: grp}))}
                  onChangeSearch={q => setState(prev => ({...prev, learnSearch: q}))}
                  onChangeSort={sort => setState(prev => ({...prev, learnSort: sort}))}
                />
              ) : (
                <NotationGuidePage
                  state={state}
                  onChangeMasking={setMaskingMode}
                  onChangeCrossColor={setCrossColor}
                />
              )}
            </div>
          )}

          {state.page === 'learn' && state.learnDetail && (
            <CaseDetailPage
              state={state}
              onBackToList={() => setState(prev => ({...prev, learnDetail: false}))}
              onChangeCase={cNo => setState(prev => ({...prev, caseNo: cNo}))}
              onChangeSlot={setSlot}
              onChangeStatus={setLearnStatus}
              onSetPreferred={setPreferredAlgorithm}
              onAddCustom={(cNo, s, alg) => {
                addCustomAlgorithm(cNo, s, alg);
                showToast('Custom algorithm added', 'success');
              }}
              onEditCustom={handleEditCustom}
              onDeleteCustom={handleDeleteCustom}
              onRestoreOriginals={handleRestoreOriginals}
              onChangeMasking={setMaskingMode}
              onChangeCrossColor={setCrossColor}
              onPracticeCase={cNo => startPracticeSession('selected', [cNo])}
              onCopyText={handleCopyText}
            />
          )}

          {(state.page === 'practice' || state.page === 'complete') && (
            <PracticePage
              state={state}
              onTogglePick={togglePracticePick}
              onSetPick={setPracticePick}
              onStartSession={startPracticeSession}
              onAttempt={recordPracticeAttempt}
              onReveal={revealSolution}
              onNewAttempt={startNewAttempt}
              onVisitSlot={visitPracticeSlot}
              onStepSlot={stepPracticeSlot}
              onPause={pausePractice}
              onResume={resumePractice}
              onEndSession={endPracticeSession}
              onDismissSummary={dismissSessionSummary}
              onNewJourney={handleResetJourney}
              onChangeOrder={ord => setState(prev => ({...prev, practice: {...prev.practice, order: ord}}))}
              onToggleTimer={enabled =>
                setState(prev => ({...prev, practice: {...prev.practice, timer: enabled, attemptStarted: Date.now()}}))
              }
              onToggleRandomAuf={enabled =>
                setState(prev => ({...prev, practice: {...prev.practice, randomAuf: enabled}}))
              }
              onToggleStrictBlind={setStrictBlind}
              onToggleSolutionLock={setSolutionLock}
              onRecordRecognition={recordRecognitionAttempt}
              onChangeMasking={setMaskingMode}
              onChangeCrossColor={setCrossColor}
              onCopyText={handleCopyText}
              onOpenShortcuts={() => setShortcutsOpen(true)}
            />
          )}

          {state.page === 'lookahead' && (
            <LookaheadPage
              state={state}
              onChangePaceBpm={bpm =>
                setState(prev => ({
                  ...prev,
                  practice: {...prev.practice, paceBpm: Math.max(1, Math.min(999, Math.round(bpm)))},
                }))
              }
              onCopyText={handleCopyText}
            />
          )}

          {state.page === 'progress' && (
            <ProgressPage
              state={state}
              onOpenCase={cNo => openCaseDetail(cNo, 'Front Right')}
              onPracticeCases={cases => startPracticeSession('selected', cases)}
              onPracticeSlot={s => startPracticeSession('all', undefined, [s])}
              onOpenLookahead={() => navigate('practice')}
              onToast={showToast}
            />
          )}

          {state.page === 'settings' && (
            <SettingsPage
              state={state}
              onChangeOrder={ord => setState(prev => ({...prev, practice: {...prev.practice, order: ord}}))}
              onToggleTimer={enabled =>
                setState(prev => ({...prev, practice: {...prev.practice, timer: enabled, attemptStarted: Date.now()}}))
              }
              onToggleRandomAuf={enabled =>
                setState(prev => ({...prev, practice: {...prev.practice, randomAuf: enabled}}))
              }
              onToggleStrictBlind={setStrictBlind}
              onToggleSolutionLock={setSolutionLock}
              onChangeTheme={setTheme}
              onChangeColorMode={setColorMode}
              onChangeGlassLevel={setGlassLevel}
              onChangeCrossColor={setCrossColor}
              onChangeMasking={setMaskingMode}
              onChangeDailyGoal={setDailyGoal}
              onToggleSound={setSoundFeedback}
              onToggleHaptic={setHapticFeedback}
              onImportBackup={importBackupState}
              onOpenShortcuts={() => setShortcutsOpen(true)}
              onReopenOnboarding={reopenOnboarding}
              onResetJourney={handleResetJourney}
              onConfirmDialog={setDialog}
              onToast={showToast}
            />
          )}
        </div>
      </main>

      <MobileNav currentPage={state.page} onNavigate={navigate} />
      <PwaOverlays />
      <ThemeSheetOverlay
        theme={state.theme}
        colorMode={state.colorMode}
        glassLevel={state.glassLevel}
        onSelectTheme={setTheme}
        onSelectColorMode={setColorMode}
        onChangeGlassLevel={setGlassLevel}
      />
      <OnboardingOverlay
        open={!state.onboardingCompleted}
        crossColor={state.crossColor}
        theme={state.theme}
        colorMode={state.colorMode}
        dailyGoal={state.dailyGoal}
        onChangeCrossColor={setCrossColor}
        onChangeTheme={setTheme}
        onChangeColorMode={setColorMode}
        onChangeDailyGoal={setDailyGoal}
        onSkip={completeOnboarding}
        onFinish={completeOnboarding}
      />
      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <MilestoneModal
        milestone={pendingMilestone}
        onDismiss={dismissMilestone}
        onViewProgress={() => navigate('progress')}
      />
      <ConfirmPromptDialog dialog={dialog} onClose={() => setDialog(null)} />
      <ToastBanner toast={toast} />
    </div>
  );
}
export default App;
