import {useEffect, useRef, useState} from 'react';
import {Copy, Download, Image as ImageIcon, X} from 'lucide-react';
import {canvasToPngBlob, downloadProgressCardPng, renderProgressCardToCanvas} from '../domain/shareCard';
import type {AppState, ToastState} from '../types';

export interface ShareCardModalProps {
  open: boolean;
  state: AppState;
  onClose: () => void;
  onToast: (text: string, tone?: ToastState['tone']) => void;
}

export function ShareCardModal({open, state, onClose, onToast}: ShareCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [busy, setBusy] = useState<'download' | 'copy' | null>(null);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    renderProgressCardToCanvas(canvasRef.current, state);
  }, [open, state]);

  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleDownload = async () => {
    if (!canvasRef.current || busy) return;
    setBusy('download');
    try {
      const filename = await downloadProgressCardPng(canvasRef.current);
      onToast(`Saved ${filename}`, 'success');
    } catch {
      onToast('Could not export PNG in this browser', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleCopyImage = async () => {
    if (!canvasRef.current || busy) return;
    setBusy('copy');
    try {
      if (
        typeof ClipboardItem === 'undefined' ||
        !navigator.clipboard ||
        typeof navigator.clipboard.write !== 'function'
      ) {
        throw new Error('Clipboard image copy unavailable');
      }
      const blob = await canvasToPngBlob(canvasRef.current);
      await navigator.clipboard.write([new ClipboardItem({'image/png': blob})]);
      onToast('Progress card PNG copied to clipboard', 'success');
    } catch {
      onToast('Clipboard image copy unavailable — use Download PNG instead', 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="f2l-share-title"
    >
      <div
        onClick={ev => ev.stopPropagation()}
        className="t-card-solid w-full max-w-3xl p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold t-accent">
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              Active Theme Snapshot
            </div>
            <h2 id="f2l-share-title" className="text-lg sm:text-xl font-extrabold tracking-tight t-text">
              Share Progress Card
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share preview"
            className="t-well-btn w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="t-well p-2 sm:p-3 overflow-hidden">
          <canvas
            ref={canvasRef}
            className="w-full h-auto block rounded-lg"
            aria-label="Generated F2L Flow progress card preview matching your active theme"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs t-muted">
            Rendered in 1920×1120 PNG using your active theme palette.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyImage}
              disabled={busy !== null}
              className="t-btn-secondary inline-flex items-center gap-1.5 px-4 min-h-[44px] text-xs font-semibold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              Copy Image
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={busy !== null}
              className="t-btn-primary fx-shine inline-flex items-center gap-1.5 px-4 min-h-[44px] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
