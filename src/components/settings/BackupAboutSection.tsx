import {useRef} from 'react';
import {Download, ExternalLink, FileUp, History, Info} from 'lucide-react';
import {F2L_CASES} from '../../data/cases';
import {SLOTS} from '../../data/slots';
import {parseBackupJson, triggerBackupDownload} from '../../domain/backup';
import type {AppState, DialogConfig, ToastState} from '../../types';

export interface BackupAboutSectionProps {
  state: AppState;
  onImportBackup: (nextState: AppState) => void;
  onConfirmDialog: (dialog: DialogConfig) => void;
  onToast: (text: string, tone?: ToastState['tone']) => void;
}

const CHANGELOG_ITEMS: Array<{version: string; date: string; highlights: string[]}> = [
  {
    version: 'v1.0.0',
    date: 'Latest',
    highlights: [
      'SM-2 spaced repetition queue & due-slot scheduling for Smart Review',
      'First-run 3-step onboarding overlay & adjustable daily rep goal',
      'Theme-matched PNG progress card export & full JSON backup/restore',
      'Desktop keyboard shortcuts cheat sheet (?), milestones & sound/haptic cues',
    ],
  },
];

export function BackupAboutSection({
  state,
  onImportBackup,
  onConfirmDialog,
  onToast,
}: BackupAboutSectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const learnedCount = F2L_CASES.filter(c => state.learnStatus[c.case] === 'Learned').length;
  const slotsMastered = Object.keys(state.practice.mastered || {}).filter(
    k => state.practice.mastered[k] && SLOTS.some(s => k.endsWith(`|${s}`)),
  ).length;
  const srsTracked = Object.keys(state.srs || {}).length;

  const handleExport = () => {
    try {
      const filename = triggerBackupDownload(state);
      onToast(`Exported ${filename}`, 'success');
    } catch {
      onToast('Could not export backup file in this browser', 'error');
    }
  };

  const handleFileSelected = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = parseBackupJson(raw);
      if (!parsed.ok) {
        onToast(parsed.error, 'error');
        return;
      }
      onConfirmDialog({
        kind: 'confirm',
        title: 'Restore backup progress?',
        message: `This will replace your current browser data with ${parsed.summary.casesLearned}/41 learned cases, ${parsed.summary.slotsMastered}/164 mastered slots, and ${parsed.summary.historyCount} graded reps.`,
        confirmLabel: 'Restore Backup',
        tone: 'default',
        onConfirm: () => {
          onImportBackup(parsed.state);
          onToast('Progress restored from backup', 'success');
        },
      });
    } catch {
      onToast('Could not read the selected backup file', 'error');
    }
  };

  return (
    <>
      <section className="t-card p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold t-text">Backup &amp; Restore</h2>
          <p className="text-xs t-muted leading-relaxed">
            All F2L Flow data stays locally in your browser. Export a JSON snapshot anytime or restore progress on a new device.
          </p>
        </div>

        <div className="t-well p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <div className="font-mono font-bold text-sm t-text tabular-nums">{learnedCount}/41</div>
            <div className="t-muted">Cases learned</div>
          </div>
          <div>
            <div className="font-mono font-bold text-sm t-text tabular-nums">{slotsMastered}/164</div>
            <div className="t-muted">Slots mastered</div>
          </div>
          <div>
            <div className="font-mono font-bold text-sm t-text tabular-nums">{(state.history || []).length}</div>
            <div className="t-muted">Total reps</div>
          </div>
          <div>
            <div className="font-mono font-bold text-sm t-text tabular-nums">{srsTracked}</div>
            <div className="t-muted">SM-2 cards</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="t-btn-primary inline-flex items-center gap-1.5 px-4 min-h-[44px] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export Backup (.json)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelected}
            className="sr-only"
            aria-label="Choose JSON backup file to restore"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="t-btn-secondary inline-flex items-center gap-1.5 px-4 min-h-[44px] text-xs font-semibold cursor-pointer"
          >
            <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
            Restore from File
          </button>
        </div>
      </section>

      <section className="t-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 t-accent" aria-hidden="true" />
              <h2 className="text-sm font-semibold t-text">About F2L Flow</h2>
            </div>
            <p className="text-xs t-muted">Focused 3D CFOP First Two Layers training companion.</p>
          </div>
          <span className="t-well px-3 py-1.5 text-xs font-mono font-bold t-accent tabular-nums">
            v1.0.0
          </span>
        </div>

        <div className="t-well p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold t-text">
            <History className="w-3.5 h-3.5 t-accent" aria-hidden="true" />
            Changelog
          </div>
          {CHANGELOG_ITEMS.map(entry => (
            <div key={entry.version} className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-mono">
                <strong className="t-text">{entry.version}</strong>
                <span className="t-muted">· {entry.date}</span>
              </div>
              <ul className="space-y-1 text-xs t-muted list-disc pl-4">
                {entry.highlights.map(line => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs t-muted">Found a bug or want to request an F2L training feature?</span>
          <a
            href="https://github.com/Soloveterann/Flow/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="t-btn-secondary inline-flex items-center gap-1.5 px-4 min-h-[44px] text-xs font-semibold whitespace-nowrap"
          >
            <span>Send Feedback on GitHub</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </section>
    </>
  );
}
