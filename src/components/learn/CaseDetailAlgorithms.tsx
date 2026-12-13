import {useEffect, useState} from 'react';
import {AlertTriangle, Pencil, Plus, Trash2} from 'lucide-react';
import {isRotationless, isValidNotation, verifyF2LSolved} from '../../domain/cube';
import type {SlotAlgorithmData, SlotName} from '../../types';

export interface CaseDetailAlgorithmsProps {
  caseNo: number;
  slot: SlotName;
  slotInfo: SlotAlgorithmData;
  preferredAlg: string;
  activeAlg: string;
  mode: 'solve' | 'setup';
  customAlgs: string[];
  hasOverrides: boolean;
  onSetPreferred: (caseNo: number, slot: SlotName, alg: string) => void;
  onPreviewAlg: (alg: string) => void;
  onAddCustom: (caseNo: number, slot: SlotName, alg: string) => void;
  onEditCustom: (caseNo: number, slot: SlotName, index: number) => void;
  onDeleteCustom: (caseNo: number, slot: SlotName, index: number) => void;
  onRestoreOriginals: (caseNo: number, slot: SlotName) => void;
}

export function CaseDetailAlgorithms({
  caseNo,
  slot,
  slotInfo,
  preferredAlg,
  activeAlg,
  mode,
  customAlgs,
  hasOverrides,
  onSetPreferred,
  onPreviewAlg,
  onAddCustom,
  onEditCustom,
  onDeleteCustom,
  onRestoreOriginals,
}: CaseDetailAlgorithmsProps) {
  const [draft, setDraft] = useState('');
  const [draftError, setDraftError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const allAlgs = [slotInfo.algorithm, ...slotInfo.alternatives, ...customAlgs];

  useEffect(() => {
    setDraftError(null);
  }, [caseNo, slot]);

  return (
    <section className="t-card cd-card cd-algs">
      <div className="cd-section-head">
        <h2 className="cd-h2 t-text">
          Algorithms<span className="t-muted cd-h2-sub"> · {slot}</span>
        </h2>
        {hasOverrides && (
          <button
            type="button"
            onClick={() => onRestoreOriginals(caseNo, slot)}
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
                onClick={() => onSetPreferred(caseNo, slot, alg)}
                aria-label={isPreferred ? `${alg} is your preferred algorithm` : `Make ${alg} your preferred algorithm`}
                title={isPreferred ? 'Preferred' : 'Make preferred'}
                className={`cd-radio ${isPreferred ? 'is-on' : ''}`}
              >
                <span className="cd-radio-dot" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onPreviewAlg(alg)}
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
                  <button
                    type="button"
                    aria-label="Edit custom algorithm"
                    title="Edit custom algorithm"
                    onClick={() => onEditCustom(caseNo, slot, customIndex)}
                    className="cd-icon-btn cd-ghost"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete custom algorithm"
                    title="Delete custom algorithm"
                    onClick={() => onDeleteCustom(caseNo, slot, customIndex)}
                    className="cd-icon-btn cd-ghost cd-danger"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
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
            if (!value) {
              setDraftError('Enter an algorithm in standard notation.');
              return;
            }
            if (isValidNotation(value)) {
              setDraftError(null);
              onAddCustom(caseNo, slot, value);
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
          {draftError && (
            <p className="cd-error" role="alert">
              {draftError}
            </p>
          )}
        </form>
      ) : (
        <button type="button" onClick={() => setAddOpen(true)} className="cd-link t-accent">
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Add custom algorithm
        </button>
      )}
    </section>
  );
}
