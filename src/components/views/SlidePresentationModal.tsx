import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Lightbulb,
  MessageSquare,
  Presentation,
  X,
} from 'lucide-react';
import type { SlideStageItem } from '../../types/edu';
import { buildSlidesExportHtml, normalizeNineSlides } from '../../utils/eduHelpers';

interface SlidePresentationModalProps {
  title: string;
  subtitle: string;
  slides: SlideStageItem[];
  onClose: () => void;
}

export function SlidePresentationModal({
  title,
  subtitle,
  slides,
  onClose,
}: SlidePresentationModalProps) {
  const orderedSlides = normalizeNineSlides(slides, title);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showNotes, setShowNotes] = useState(true);

  const activeSlide = orderedSlides[currentIdx] || orderedSlides[0];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setCurrentIdx((prev) => Math.min(orderedSlides.length - 1, prev + 1));
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIdx((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, orderedSlides.length]);

  const handleExportHtml = () => {
    const html = buildSlidesExportHtml(title, subtitle, orderedSlides);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Slide-${title.replace(/[^a-zA-Z0-9]+/g, '-').slice(0, 40)}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Slide Viewer ${title}`}
      className="no-print fixed inset-0 z-50 bg-slate-950 text-white flex flex-col"
    >
      {/* Top Bar */}
      <header className="px-4 sm:px-6 h-16 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-900/90">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0">
            <Presentation className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white truncate">{title}</h2>
            <p className="text-xs text-slate-400 truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              showNotes
                ? 'bg-blue-600/20 border-blue-500/40 text-blue-200'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Catatan Guru
          </button>
          <button
            type="button"
            onClick={handleExportHtml}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Slide
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Slide Viewer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
          >
            <X className="w-4 h-4" />
            Tutup
          </button>
        </div>
      </header>

      {/* Main Slide Canvas */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex flex-col items-center justify-center">
        <div className="w-full max-w-4xl bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700/80 rounded-2xl p-6 sm:p-10 shadow-2xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-md bg-blue-600 text-white text-xs font-bold tracking-wide">
              Tahap {activeSlide.stageNumber} / 9 &middot; {activeSlide.stageTitle}
            </span>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              Slide {currentIdx + 1} dari 9
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
            {activeSlide.headline}
          </h1>

          <ul className="space-y-3 text-base sm:text-lg text-slate-100">
            {activeSlide.bulletPoints.map((bp, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-md bg-blue-500/20 text-blue-300 text-xs font-bold flex items-center justify-center shrink-0 mt-1 tabular-nums">
                  {idx + 1}
                </span>
                <span className="leading-relaxed">{bp}</span>
              </li>
            ))}
          </ul>

          {activeSlide.visualIdea && (
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-700/70 flex items-start gap-2.5 text-xs text-amber-200">
              <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold uppercase tracking-wider text-amber-300">Saran Visual / Media: </span>
                <span className="text-slate-200">{activeSlide.visualIdea}</span>
              </div>
            </div>
          )}

          {showNotes && activeSlide.teacherNotes && (
            <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-800/60 text-xs sm:text-sm text-blue-100">
              <p className="font-bold text-blue-300 mb-1">Catatan Pemandu Guru:</p>
              <p className="leading-relaxed">{activeSlide.teacherNotes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom 9-Stage Strip + Navigation */}
      <footer className="px-4 sm:px-6 py-3 border-t border-slate-800 bg-slate-900/95 shrink-0 space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {orderedSlides.map((s, idx) => (
            <button
              key={s.stageNumber}
              type="button"
              onClick={() => setCurrentIdx(idx)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                idx === currentIdx
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {s.stageNumber}. {s.stageTitle}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((p) => Math.max(0, p - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            Slide Sebelumnya
          </button>
          <p className="hidden sm:block text-xs text-slate-400">
            Gunakan tombol panah &larr; / &rarr; pada keyboard untuk navigasi cepat
          </p>
          <button
            type="button"
            disabled={currentIdx === orderedSlides.length - 1}
            onClick={() => setCurrentIdx((p) => Math.min(orderedSlides.length - 1, p + 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold disabled:opacity-40"
          >
            Slide Berikutnya
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );
}
