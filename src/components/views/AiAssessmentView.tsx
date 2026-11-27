import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookCheck,
  Check,
  ClipboardList,
  Copy,
  FileQuestion,
  Loader2,
  Printer,
  Save,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useEduData } from '../../context/EduDataContext';
import type {
  BankSoalContent,
  DifficultyLevel,
  LmsItem,
  TeacherPortfolio,
} from '../../types/edu';
import {
  formatPortfolioPlainText,
  mapAiBankSoalToLmsQuestions,
} from '../../utils/eduHelpers';
import { useToast } from '../ToastProvider';
import { PortfolioPrintModal } from './PortfolioPrintModal';

type BankSoalPreviewTab = 'soal' | 'kisi' | 'kunci';
type QuestionTypeChoice = 'Pilihan Ganda' | 'Esai' | 'Campuran (PG & Esai)';

const DIFFICULTIES: DifficultyLevel[] = ['HOTS', 'MOTS', 'LOTS', 'Campuran'];
const QUESTION_TYPES: QuestionTypeChoice[] = ['Pilihan Ganda', 'Esai', 'Campuran (PG & Esai)'];

export function AiAssessmentView() {
  const {
    currentUser,
    schoolSettings,
    activeAcademicYear,
    activeSemester,
    classes,
    teacherPortfolios,
    saveTeacherPortfolio,
    saveLmsItem,
  } = useEduData();
  const { showToast } = useToast();

  const yearClasses = useMemo(
    () => classes.filter((c) => c.academicYear === activeAcademicYear),
    [classes, activeAcademicYear]
  );

  // Form inputs
  const [educationLevel, setEducationLevel] = useState('SMA');
  const [gradeLevel, setGradeLevel] = useState('Kelas XI / Fase F');
  const [subject, setSubject] = useState(currentUser?.subject || 'Matematika Lanjut');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('HOTS');
  const [questionType, setQuestionType] = useState<QuestionTypeChoice>('Campuran (PG & Esai)');
  const [questionCount, setQuestionCount] = useState<number>(5);

  const [generating, setGenerating] = useState(false);
  const [apiError, setApiError] = useState('');
  const [previewTab, setPreviewTab] = useState<BankSoalPreviewTab>('soal');
  const [copied, setCopied] = useState(false);

  const savedBankSoalList = useMemo(
    () => teacherPortfolios.filter((p) => p.portfolioType === 'Bank Soal AI'),
    [teacherPortfolios]
  );

  const [activeMeta, setActiveMeta] = useState<{
    id: string;
    title: string;
    educationLevel: string;
    gradeLevel: string;
    subject: string;
    topic: string;
    difficulty: DifficultyLevel;
  } | null>(() => {
    const first = savedBankSoalList[0];
    if (!first) return null;
    return {
      id: first.id,
      title: first.title,
      educationLevel: first.educationLevel || 'SMA',
      gradeLevel: first.gradeLevel || 'Kelas XI / Fase F',
      subject: first.subject,
      topic: first.topic,
      difficulty: (first.difficulty as DifficultyLevel) || 'HOTS',
    };
  });

  const [activeContent, setActiveContent] = useState<BankSoalContent | null>(() =>
    savedBankSoalList[0] ? (savedBankSoalList[0].content as BankSoalContent) : null
  );

  // Publish to LMS CBT modal
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishClassId, setPublishClassId] = useState(yearClasses[0]?.id || classes[0]?.id || '');
  const [publishTitle, setPublishTitle] = useState('');
  const [publishDuration, setPublishDuration] = useState(30);
  const [publishDueDate, setPublishDueDate] = useState('2026-12-08');
  const [printPortfolio, setPrintPortfolio] = useState<TeacherPortfolio | null>(null);

  const buildCurrentPortfolio = (): TeacherPortfolio | null => {
    if (!activeMeta || !activeContent || !currentUser) return null;
    return {
      id: activeMeta.id,
      teacherId: currentUser.uid,
      teacherName: currentUser.displayName,
      portfolioType: 'Bank Soal AI',
      title: activeMeta.title,
      educationLevel: activeMeta.educationLevel,
      gradeLevel: activeMeta.gradeLevel,
      subject: activeMeta.subject,
      topic: activeMeta.topic,
      difficulty: activeMeta.difficulty,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      content: activeContent,
    };
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !topic.trim() || !currentUser) {
      showToast('Mata pelajaran dan topik soal wajib diisi.', 'error');
      return;
    }

    setGenerating(true);
    setApiError('');
    try {
      const res = await fetch('/api/ai/bank-soal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          educationLevel,
          gradeLevel: gradeLevel.trim(),
          subject: subject.trim(),
          topic: topic.trim(),
          difficulty,
          questionType,
          questionCount,
          academicYear: activeAcademicYear,
          semester: activeSemester,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyusun Bank Soal AI.');
      }
      const bankSoal = data.bankSoal as BankSoalContent;
      setActiveMeta({
        id: `pf_soal_${Date.now()}`,
        title: `Bank Soal ${difficulty}: ${topic.trim()}`,
        educationLevel,
        gradeLevel: gradeLevel.trim(),
        subject: subject.trim(),
        topic: topic.trim(),
        difficulty,
      });
      setActiveContent(bankSoal);
      setPreviewTab('soal');
      showToast('Bank Soal AI beserta Kisi-Kisi dan Kunci Jawaban berhasil dibuat!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi layanan AI.';
      setApiError(msg);
      showToast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveToPortfolio = async () => {
    const pf = buildCurrentPortfolio();
    if (!pf) return;
    await saveTeacherPortfolio(pf);
  };

  const handleOpenPublishModal = () => {
    if (!activeContent || !activeMeta) return;
    const mcqs = mapAiBankSoalToLmsQuestions(activeContent.soalPg);
    if (mcqs.length === 0) {
      showToast('Minimal harus ada 1 soal Pilihan Ganda untuk dipublikasikan ke Ujian CBT LMS.', 'error');
      return;
    }
    setPublishTitle(`Ujian CBT: ${activeMeta.topic}`);
    setPublishClassId(yearClasses[0]?.id || classes[0]?.id || '');
    setShowPublishModal(true);
  };

  const handlePublishToCbt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeContent || !activeMeta || !currentUser) return;
    const targetCls = classes.find((c) => c.id === publishClassId) || yearClasses[0] || classes[0];
    const questions = mapAiBankSoalToLmsQuestions(activeContent.soalPg);
    if (!targetCls || questions.length === 0) {
      showToast('Kelas tujuan atau daftar soal PG belum lengkap.', 'error');
      return;
    }

    const newLms: LmsItem = {
      id: `lms_cbt_${Date.now()}`,
      type: 'Kuis',
      mediaType: 'Kuis Game/Ujian CBT',
      gradeLevel: activeMeta.gradeLevel,
      title: publishTitle.trim() || activeMeta.title,
      subject: activeMeta.subject,
      classId: targetCls.id,
      className: targetCls.name,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      description: `${activeContent.ringkasanAsesmen || activeMeta.topic} (${activeMeta.difficulty})`,
      content: `Ujian CBT Online (${questions.length} butir Pilihan Ganda, tingkat ${activeMeta.difficulty}).`,
      durationMinutes: Number(publishDuration) || 30,
      dueDate: publishDueDate,
      teacherId: currentUser.uid,
      teacherName: currentUser.displayName,
      questions,
    };

    await saveLmsItem(newLms, true);
    setShowPublishModal(false);
    showToast(
      `${questions.length} soal Pilihan Ganda dipublikasikan ke Ujian CBT kelas ${targetCls.name}!`,
      'success'
    );
  };

  const handleCopyBankSoal = async () => {
    const pf = buildCurrentPortfolio();
    if (!pf) return;
    await navigator.clipboard.writeText(formatPortfolioPlainText(pf, schoolSettings));
    setCopied(true);
    showToast('Bank soal, kisi-kisi & kunci jawaban disalin ke clipboard.', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const currentPortfolio = buildCurrentPortfolio();
  const pgQuestionsCount = mapAiBankSoalToLmsQuestions(activeContent?.soalPg).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form Generator Bank Soal */}
        <form
          onSubmit={handleGenerate}
          className="xl:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <FileQuestion className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Generator Bank Soal (AI)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Buat soal PG/Esai sesuai level kognitif LOTS, MOTS, atau HOTS lengkap dengan kisi-kisi &amp; kunci.
              </p>
            </div>
          </div>

          {apiError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{apiError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="bs-jenjang" className="block text-xs font-semibold text-slate-700 mb-1">
                Jenjang
              </label>
              <select
                id="bs-jenjang"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="SD">SD</option>
                <option value="SMP">SMP</option>
                <option value="SMA">SMA</option>
                <option value="SMK">SMK</option>
              </select>
            </div>
            <div>
              <label htmlFor="bs-kelas" className="block text-xs font-semibold text-slate-700 mb-1">
                Kelas / Fase
              </label>
              <input
                id="bs-kelas"
                type="text"
                required
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label htmlFor="bs-mapel" className="block text-xs font-semibold text-slate-700 mb-1">
              Mata Pelajaran
            </label>
            <input
              id="bs-mapel"
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="bs-topik" className="block text-xs font-semibold text-slate-700 mb-1">
              Topik / Indikator Materi
            </label>
            <textarea
              id="bs-topik"
              rows={2}
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Contoh: Matriks & Transformasi Geometri Bidang"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">Tingkat Kesulitan</span>
            <div className="grid grid-cols-4 gap-1.5">
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  className={`py-1.5 px-1 rounded-lg text-[11px] font-bold border transition-colors ${
                    difficulty === diff
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label htmlFor="bs-jenis" className="block text-xs font-semibold text-slate-700 mb-1">
                Format Soal
              </label>
              <select
                id="bs-jenis"
                value={questionType}
                onChange={(e) => setQuestionType(e.target.value as QuestionTypeChoice)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {QUESTION_TYPES.map((qt) => (
                  <option key={qt} value={qt}>
                    {qt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bs-jumlah" className="block text-xs font-semibold text-slate-700 mb-1">
                Jumlah (3–15)
              </label>
              <input
                id="bs-jumlah"
                type="number"
                min={3}
                max={15}
                value={questionCount}
                onChange={(e) => setQuestionCount(Math.max(3, Math.min(15, Number(e.target.value) || 5)))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={generating}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg disabled:opacity-60 transition-colors"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Menyusun Soal &amp; Kisi-Kisi...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Buat Bank Soal AI
              </>
            )}
          </button>

          {savedBankSoalList.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Bank Soal Tersimpan di Portofolio
              </p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {savedBankSoalList.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveMeta({
                        id: item.id,
                        title: item.title,
                        educationLevel: item.educationLevel || 'SMA',
                        gradeLevel: item.gradeLevel || 'Kelas XI',
                        subject: item.subject,
                        topic: item.topic,
                        difficulty: (item.difficulty as DifficultyLevel) || 'HOTS',
                      });
                      setActiveContent(item.content as BankSoalContent);
                      showToast(`Memuat "${item.title}" ke pratinjau.`, 'info');
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                      activeMeta?.id === item.id
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-900 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <p className="truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {item.subject} &middot; {item.difficulty || 'HOTS'}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Preview & Publish Panel */}
        <div className="xl:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
          {!activeContent || !activeMeta ? (
            <div className="p-10 text-center space-y-2">
              <FileQuestion className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-800">Belum Ada Bank Soal Aktif</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Konfigurasikan mapel, topik, dan level kesulitan di samping lalu klik &ldquo;Buat Bank Soal AI&rdquo;.
              </p>
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[11px] font-bold">
                      {activeMeta.difficulty}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 truncate">{activeMeta.title}</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activeMeta.subject} &middot; {activeMeta.gradeLevel} &middot;{' '}
                    {activeContent.soalPg?.length || 0} PG &amp; {activeContent.soalEsai?.length || 0} Esai
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenPublishModal}
                    disabled={pgQuestionsCount === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Publikasikan ke CBT / LMS
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveToPortfolio}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Simpan ke Portofolio
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintPortfolio(currentPortfolio)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Cetak PDF
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyBankSoal}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    Salin
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="px-5 py-2.5 border-b border-slate-200 flex flex-wrap gap-2 bg-white">
                <button
                  type="button"
                  onClick={() => setPreviewTab('soal')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    previewTab === 'soal'
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <FileQuestion className="w-3.5 h-3.5" />
                  Naskah Soal
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('kisi')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    previewTab === 'kisi'
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  Kisi-Kisi ({activeContent.kisiKisi?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('kunci')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    previewTab === 'kunci'
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <BookCheck className="w-3.5 h-3.5" />
                  Kunci &amp; Pedoman Penskoran
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <strong className="text-slate-800">Ringkasan Instrumen:</strong> {activeContent.ringkasanAsesmen}
                </p>

                {previewTab === 'soal' && (
                  <div className="space-y-5">
                    {activeContent.soalPg && activeContent.soalPg.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Bagian A &mdash; Pilihan Ganda
                        </h4>
                        {activeContent.soalPg.map((q, idx) => (
                          <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-900 leading-relaxed">
                                {idx + 1}. {q.question}
                              </p>
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold shrink-0">
                                {q.cognitiveLevel}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {q.options.map((opt, oi) => {
                                const isAns = oi === q.correctIndex;
                                return (
                                  <div
                                    key={oi}
                                    className={`px-3 py-2 rounded-lg border text-xs ${
                                      isAns
                                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                                        : 'bg-slate-50 border-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {String.fromCharCode(65 + oi)}. {opt}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {activeContent.soalEsai && activeContent.soalEsai.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Bagian B &mdash; Soal Uraian / Esai
                        </h4>
                        {activeContent.soalEsai.map((e, idx) => (
                          <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-900 leading-relaxed">
                                {idx + 1}. {e.question}
                              </p>
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold shrink-0">
                                {e.cognitiveLevel} &middot; {e.maxScore} Poin
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {previewTab === 'kisi' && (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="p-3 w-12 text-center">No</th>
                          <th className="p-3">Indikator Pencapaian Soal</th>
                          <th className="p-3 text-center">Level Kognitif</th>
                          <th className="p-3 text-center">Bentuk</th>
                          <th className="p-3 text-center">Kategori</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(activeContent.kisiKisi || []).map((row, idx) => (
                          <tr key={idx}>
                            <td className="p-3 text-center font-mono">{row.no || idx + 1}</td>
                            <td className="p-3 text-slate-800">{row.indikator}</td>
                            <td className="p-3 text-center">{row.levelKognitif}</td>
                            <td className="p-3 text-center">{row.bentukSoal}</td>
                            <td className="p-3 text-center font-semibold text-indigo-700">{row.tingkatKesulitan}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {previewTab === 'kunci' && (
                  <div className="space-y-4 text-xs">
                    {activeContent.soalPg && activeContent.soalPg.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="font-bold text-slate-900">Kunci Jawaban &amp; Pembahasan Pilihan Ganda</h4>
                        {activeContent.soalPg.map((q, idx) => (
                          <div key={idx} className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-200">
                            <p className="font-bold text-emerald-900">
                              No. {idx + 1} &rarr; Jawaban {String.fromCharCode(65 + (q.correctIndex || 0))} (
                              {q.options[q.correctIndex] || '-'})
                            </p>
                            <p className="text-slate-700 mt-1">{q.explanation}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {activeContent.soalEsai && activeContent.soalEsai.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="font-bold text-slate-900">Rubrik Jawaban Esai</h4>
                        {activeContent.soalEsai.map((e, idx) => (
                          <div key={idx} className="p-3 rounded-lg bg-amber-50/50 border border-amber-200">
                            <p className="font-bold text-amber-900">
                              Esai No. {idx + 1} (Skor Maksimal {e.maxScore})
                            </p>
                            <p className="text-slate-700 mt-1">{e.rubricAnswer}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <h4 className="font-bold text-slate-900 mb-1">Pedoman Penskoran Akhir</h4>
                      <p className="text-slate-700">{activeContent.pedomanPenskoran}</p>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Publish to LMS CBT Modal */}
      {showPublishModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Publikasikan Bank Soal ke Ujian CBT LMS"
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handlePublishToCbt}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Publikasikan ke Ujian CBT Online</h3>
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                aria-label="Tutup modal publikasi CBT"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Sebanyak <strong>{pgQuestionsCount} butir soal Pilihan Ganda</strong> beserta kunci jawabannya akan
              langsung diterbitkan ke modul <strong>LMS &amp; Ujian CBT Siswa</strong>.
            </p>

            <div>
              <label htmlFor="pub-title" className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Ujian CBT di LMS
              </label>
              <input
                id="pub-title"
                type="text"
                required
                value={publishTitle}
                onChange={(e) => setPublishTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="pub-class" className="block text-xs font-semibold text-slate-700 mb-1">
                Kelas Tujuan
              </label>
              <select
                id="pub-class"
                value={publishClassId}
                onChange={(e) => setPublishClassId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {(yearClasses.length > 0 ? yearClasses : classes).map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.level})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pub-dur" className="block text-xs font-semibold text-slate-700 mb-1">
                  Durasi Timer (Menit)
                </label>
                <input
                  id="pub-dur"
                  type="number"
                  min={5}
                  max={180}
                  value={publishDuration}
                  onChange={(e) => setPublishDuration(Number(e.target.value) || 30)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
                />
              </div>
              <div>
                <label htmlFor="pub-due" className="block text-xs font-semibold text-slate-700 mb-1">
                  Batas Pengumpulan
                </label>
                <input
                  id="pub-due"
                  type="date"
                  value={publishDueDate}
                  onChange={(e) => setPublishDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
              >
                <Send className="w-3.5 h-3.5" />
                Terbitkan ke Siswa
              </button>
            </div>
          </form>
        </div>
      )}

      {printPortfolio && (
        <PortfolioPrintModal
          portfolio={printPortfolio}
          schoolSettings={schoolSettings}
          onClose={() => setPrintPortfolio(null)}
        />
      )}
    </div>
  );
}
