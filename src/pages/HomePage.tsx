import {Activity, ArrowRight, BarChart3, BookOpen, Target} from 'lucide-react';
import {getCaseByNumber} from '../data/cases';
import {makeSlotKey, SLOTS} from '../data/slots';
import type {AppState, PageId} from '../types';
import {AnimNum} from '../components/AnimNum';
import {BrandLogo} from '../components/BrandLogo';
import {CaseThumbnail} from '../components/CaseThumbnail';
import {TodayPanel} from '../components/TodayPanel';

export interface HomePageProps {
  state: AppState;
  onNavigate: (page: PageId) => void;
  onOpenCase: (caseNo: number) => void;
  onResumePractice: () => void;
  onQuickStart: () => void;
  onReview: (cases: number[]) => void;
  onChangeDailyGoal: (goal: number) => void;
}

export function HomePage({
  state,
  onNavigate,
  onOpenCase,
  onResumePractice,
  onQuickStart,
  onReview,
  onChangeDailyGoal,
}: HomePageProps) {
  const masteredCases = Array.from({length: 41}, (_, idx) => idx + 1).filter(cNo =>
    SLOTS.every(s => !!state.practice.mastered[makeSlotKey(cNo, s)]),
  ).length;
  const learnedCases = Object.values(state.learnStatus).filter(st => st === 'Learned').length;
  const slotsMastered = Object.keys(state.practice.mastered).filter(k => state.practice.mastered[k]).length;
  const isActive = !!state.practice.active;
  const caseNo = state.practice.caseNo || 1;
  const activeSlot = SLOTS[state.practice.slotIndex] || SLOTS[0];
  const streak = state.practice.streaks[makeSlotKey(caseNo, activeSlot)] || 0;
  const caseInfo = getCaseByNumber(caseNo);
  const setup = caseInfo.slots[activeSlot].setup;
  const pct = Math.round((slotsMastered / 164) * 100);

  const featureCards = [
    {
      page: 'learn' as const,
      title: '41-Case Library & Notation',
      desc: '3D animations, algorithms, and notation guide.',
      icon: <BookOpen className="w-[18px] h-[18px]" />,
    },
    {
      page: 'practice' as const,
      title: 'Smart Case Drills',
      desc: 'Streak drills for every slot, back slots, or custom picks.',
      icon: <Target className="w-[18px] h-[18px]" />,
    },
    {
      page: 'lookahead' as const,
      title: 'Scramble & Metronome',
      desc: 'Full 3×3 scrambles with a manual BPM metronome.',
      icon: <Activity className="w-[18px] h-[18px]" />,
    },
    {
      page: 'progress' as const,
      title: 'Weak-Spot Analytics',
      desc: 'Mastery matrix, weak cases, and solve times.',
      icon: <BarChart3 className="w-[18px] h-[18px]" />,
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className="t-card fx-hero p-6 sm:p-8">
        <span className="fx-hero-orb" aria-hidden="true" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3.5 max-w-xl fx-stagger">
            <BrandLogo variant="hero" />
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight t-text text-balance">
              Build faster, smoother F2L.
            </h1>
            <p className="text-sm sm:text-base t-muted leading-relaxed">
              Learn all 41 cases in 3D, drill every slot angle, and practice steady turning with a metronome.
            </p>
          </div>

          <div className="lg:w-80 shrink-0 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="t-well p-3">
                <div className="text-2xl font-extrabold font-mono tabular-nums t-text">
                  <AnimNum value={learnedCases} />
                  <span className="text-sm font-medium t-muted">/41</span>
                </div>
                <div className="text-[11px] t-muted">Learned</div>
              </div>
              <div className="t-well p-3">
                <div className="text-2xl font-extrabold font-mono tabular-nums t-text">
                  <AnimNum value={masteredCases} />
                  <span className="text-sm font-medium t-muted">/41</span>
                </div>
                <div className="text-[11px] t-muted">Mastered</div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono tabular-nums t-muted">
              <span>
                <AnimNum value={slotsMastered} />
                /164 slots
              </span>
              <span className="font-bold t-accent">
                <AnimNum value={pct} suffix="%" />
              </span>
            </div>

            <div className="h-2.5 rounded-full t-progress-track overflow-hidden">
              <div
                className="h-full rounded-full t-progress-fill transition-all duration-300"
                style={{width: `${(slotsMastered / 164) * 100}%`}}
              />
            </div>
          </div>
        </div>
      </section>

      <TodayPanel
        state={state}
        onReview={onReview}
        onOpenCase={onOpenCase}
        onChangeDailyGoal={onChangeDailyGoal}
      />

      <section className="t-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onOpenCase(caseNo)}
              title={`Inspect F2L-${caseNo}`}
              className="t-well w-16 h-16 flex items-center justify-center shrink-0 hover:opacity-90 transition-all cursor-pointer"
            >
              <CaseThumbnail
                caseNo={caseNo}
                setup={setup}
                slot={activeSlot}
                crossColor={state.crossColor}
                maskingMode={state.maskingMode}
                className="w-14 h-14"
              />
            </button>
            <div className="space-y-1">
              <div className="text-xs t-muted">
                {isActive ? (state.practice.paused ? 'Practice Paused' : 'Active Session') : 'Quick Practice'} ·{' '}
                {caseInfo.group}
              </div>
              <h2 className="text-xl font-bold t-text">F2L-{caseNo}</h2>
              <div className="flex items-center gap-2 text-xs t-text">
                <span>{activeSlot}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums t-muted">{streak}/3 consecutive correct</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={isActive ? onResumePractice : onQuickStart}
              className="t-btn-primary inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <span>{isActive ? 'Resume Practice' : 'Quick Start'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('practice')}
              className="t-btn-secondary px-4 min-h-[44px] text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              Browse Drills
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {featureCards.map(card => (
          <button
            key={card.page}
            type="button"
            onClick={() => onNavigate(card.page)}
            className="t-card t-card-interactive fx-feature text-left p-5 min-h-[44px] cursor-pointer"
          >
            <span className="fx-feature-icon" aria-hidden="true">
              {card.icon}
            </span>
            <span className="min-w-0 flex-1">
              <h3 className="text-base font-semibold t-text">{card.title}</h3>
              <p className="text-sm t-muted mt-0.5 leading-snug">{card.desc}</p>
            </span>
            <ArrowRight className="fx-feature-arrow w-4 h-4 t-muted" aria-hidden="true" />
          </button>
        ))}
      </section>
    </div>
  );
}
