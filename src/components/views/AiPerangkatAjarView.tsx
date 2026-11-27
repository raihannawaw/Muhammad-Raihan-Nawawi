import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarRange,
  Check,
  Copy,
  Download,
  FileCheck2,
  FileText,
  Layers,
  Loader2,
  Mail,
  Play,
  Printer,
  Save,
  Sparkles,
} from 'lucide-react';
import { useEduData } from '../../context/EduDataContext';
import { ASSET_IMAGES } from '../../data/seedData';
import type {
  OfficialLetterContent,
  OfficialLetterType,
  PerangkatAjarContent,
  SlideStageItem,
  TeacherPortfolio,
} from '../../types/edu';
import {
  buildSlidesExportHtml,
  formatPortfolioPlainText,
  normalizeNineSlides,
} from '../../utils/eduHelpers';
import { useToast } from '../ToastProvider';
import { PortfolioPrintModal } from './PortfolioPrintModal';
import { SlidePresentationModal } from './SlidePresentationModal';

type SubTab = 'paket' | 'slides' | 'surat';
type PackagePreviewSection = 'cover' | 'cp_atp' | 'prota_promes' | 'modul' | 'slides';

const EDUCATION_LEVELS = ['SD', 'SMP', 'SMA', 'SMK'] as const;
const LEARNING_MODELS = [
  'Problem Based Learning (PBL)',
  'Project Based Learning (PjBL)',
  'Discovery Learning',
  'Inquiry Learning',
  'Cooperative Learning',
  'Differentiated Instruction',
];
const LETTER_TYPES: OfficialLetterType[] = [
  'Surat Undangan Wali Murid',
  'Surat Keterangan Siswa',
  'Surat Tugas Guru',
];

export function AiPerangkatAjarView() {
  const {
    currentUser,
    schoolSettings,
    activeAcademicYear,
    activeSemester,
    students,
    users,
    teacherPortfolios,
    saveTeacherPortfolio,
  } = useEduData();
  const { showToast } = useToast();

  const [subTab, setSubTab] = useState<SubTab>('paket');

  // --- TAB 1: Perangkat Ajar Lengkap Form ---
  const [educationLevel, setEducationLevel] = useState<string>('SMA');
  const [gradeLevel, setGradeLevel] = useState<string>('Kelas XI / Fase F');
  const [subject, setSubject] = useState<string>(currentUser?.subject || 'Matematika Lanjut');
  const [topic, setTopic] = useState<string>('');
  const [duration, setDuration] = useState<string>('2 x 45 Menit');
  const [modelType, setModelType] = useState<string>(LEARNING_MODELS[0]);

  const [generatingPackage, setGeneratingPackage] = useState(false);
  const [packageError, setPackageError] = useState<string>('');
  const [previewSection, setPreviewSection] = useState<PackagePreviewSection>('cover');

  const initialPerangkat = useMemo(
    () => teacherPortfolios.find((p) => p.portfolioType === 'Perangkat Ajar') || null,
    [teacherPortfolios]
  );

  const [activePackageMeta, setActivePackageMeta] = useState<{
    id: string;
    title: string;
    educationLevel: string;
    gradeLevel: string;
    subject: string;
    topic: string;
    duration: string;
    modelType: string;
  } | null>(() =>
    initialPerangkat
      ? {
          id: initialPerangkat.id,
          title: initialPerangkat.title,
          educationLevel: initialPerangkat.educationLevel || 'SMA',
          gradeLevel: initialPerangkat.gradeLevel || 'Kelas XI / Fase F',
          subject: initialPerangkat.subject,
          topic: initialPerangkat.topic,
          duration: initialPerangkat.duration || '2 x 45 Menit',
          modelType: initialPerangkat.modelType || LEARNING_MODELS[0],
        }
      : null
  );

  const [activePackageContent, setActivePackageContent] = useState<PerangkatAjarContent | null>(() =>
    initialPerangkat ? (initialPerangkat.content as PerangkatAjarContent) : null
  );

  // --- TAB 2: 9-Stage Slide Editor ---
  const [selectedSlideStageIdx, setSelectedSlideStageIdx] = useState<number>(0);

  // --- TAB 3: Official Letter Generator ---
  const [letterType, setLetterType] = useState<OfficialLetterType>('Surat Undangan Wali Murid');
  const [letterRecipient, setLetterRecipient] = useState<string>(
    'Bapak/Ibu Orang Tua / Wali Peserta Didik Kelas XI-IPA-1'
  );
  const [letterPurpose, setLetterPurpose] = useState<string>(
    'Undangan Rapat Pembagian E-Raport Semester Ganjil & Evaluasi Akademik'
  );
  const [letterDate, setLetterDate] = useState<string>('Sabtu, 19 Desember 2026');
  const [letterTime, setLetterTime] = useState<string>('08.00 – 11.30 WIB');
  const [letterLocation, setLetterLocation] = useState<string>(
    `Aula ${schoolSettings.schoolName}`
  );
  const [letterNotes, setLetterNotes] = useState<string>(
    'Dimohon membawa kartu identitas wali murid.'
  );
  const [generatingLetter, setGeneratingLetter] = useState(false);
  const [letterError, setLetterError] = useState<string>('');

  const initialLetter = useMemo(
    () => teacherPortfolios.find((p) => p.portfolioType === 'Surat Resmi') || null,
    [teacherPortfolios]
  );
  const [activeLetterId, setActiveLetterId] = useState<string>(
    () => initialLetter?.id || `pf_surat_${Date.now()}`
  );
  const [activeLetterTitle, setActiveLetterTitle] = useState<string>(
    () => initialLetter?.title || 'Draf Surat Resmi Sekolah'
  );
  const [activeLetterContent, setActiveLetterContent] = useState<OfficialLetterContent | null>(() =>
    initialLetter ? (initialLetter.content as OfficialLetterContent) : null
  );

  // Modals & Copy Feedback
  const [showSlideViewer, setShowSlideViewer] = useState(false);
  const [printPortfolio, setPrintPortfolio] = useState<TeacherPortfolio | null>(null);
  const [copiedFlag, setCopiedFlag] = useState<string>('');

  const normalizedSlides = useMemo<SlideStageItem[]>(
    () =>
      normalizeNineSlides(
        activePackageContent?.slides,
        activePackageMeta?.topic || topic || 'Materi Pembelajaran'
      ),
    [activePackageContent?.slides, activePackageMeta?.topic, topic]
  );

  const buildCurrentPackagePortfolio = (): TeacherPortfolio | null => {
    if (!activePackageContent || !activePackageMeta || !currentUser) return null;
    return {
      id: activePackageMeta.id,
      teacherId: currentUser.uid,
      teacherName: currentUser.displayName,
      portfolioType: 'Perangkat Ajar',
      title: activePackageMeta.title,
      educationLevel: activePackageMeta.educationLevel,
      gradeLevel: activePackageMeta.gradeLevel,
      subject: activePackageMeta.subject,
      topic: activePackageMeta.topic,
      duration: activePackageMeta.duration,
      modelType: activePackageMeta.modelType,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      content: {
        ...activePackageContent,
        slides: normalizeNineSlides(activePackageContent.slides, activePackageMeta.topic),
      },
    };
  };

  const buildCurrentLetterPortfolio = (): TeacherPortfolio | null => {
    if (!activeLetterContent || !currentUser) return null;
    return {
      id: activeLetterId,
      teacherId: currentUser.uid,
      teacherName: currentUser.displayName,
      portfolioType: 'Surat Resmi',
      title: activeLetterContent.hal || activeLetterTitle,
      educationLevel,
      gradeLevel,
      subject: 'Administrasi Sekolah',
      topic: letterPurpose.trim() || activeLetterContent.hal,
      letterType,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      content: activeLetterContent,
    };
  };

  const handleGeneratePerangkat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !gradeLevel.trim() || !topic.trim() || !currentUser) {
      showToast('Jenjang, kelas, mata pelajaran, dan topik pembelajaran wajib diisi.', 'error');
      return;
    }

    setGeneratingPackage(true);
    setPackageError('');
    try {
      const res = await fetch('/api/ai/perangkat-ajar-lengkap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          educationLevel,
          gradeLevel: gradeLevel.trim(),
          subject: subject.trim(),
          topic: topic.trim(),
          duration: duration.trim(),
          modelType,
          academicYear: activeAcademicYear,
          semester: activeSemester,
          schoolName: schoolSettings.schoolName,
          teacherName: currentUser.displayName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyusun Perangkat Ajar AI.');
      }
      const raw = data.perangkatAjar as PerangkatAjarContent;
      const sanitized: PerangkatAjarContent = {
        ...raw,
        slides: normalizeNineSlides(raw.slides, topic.trim()),
      };
      const newId = `pf_ajar_${Date.now()}`;
      setActivePackageMeta({
        id: newId,
        title: `Perangkat Ajar: ${topic.trim()}`,
        educationLevel,
        gradeLevel: gradeLevel.trim(),
        subject: subject.trim(),
        topic: topic.trim(),
        duration: duration.trim(),
        modelType,
      });
      setActivePackageContent(sanitized);
      setPreviewSection('cover');
      showToast('Perangkat Ajar lengkap beserta 9 Slide Presentasi berhasil disusun AI!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi layanan AI.';
      setPackageError(msg);
      showToast(msg, 'error');
    } finally {
      setGeneratingPackage(false);
    }
  };

  const handleSavePackageToPortfolio = async () => {
    const pf = buildCurrentPackagePortfolio();
    if (!pf) return;
    await saveTeacherPortfolio(pf);
  };

  const handleUpdateSlideField = (
    idx: number,
    patch: Partial<Pick<SlideStageItem, 'headline' | 'bulletPoints' | 'visualIdea' | 'teacherNotes'>>
  ) => {
    if (!activePackageContent) return;
    const baseSlides = normalizeNineSlides(
      activePackageContent.slides,
      activePackageMeta?.topic || 'Pembelajaran'
    );
    const updated = baseSlides.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    setActivePackageContent({ ...activePackageContent, slides: updated });
  };

  const handleExportSlidesHtml = () => {
    if (!activePackageMeta) return;
    const html = buildSlidesExportHtml(
      activePackageMeta.title,
      `${activePackageMeta.subject} · ${activePackageMeta.gradeLevel} · TA ${activeAcademicYear} (${activeSemester})`,
      normalizedSlides
    );
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Slide-9-Tahap-${activePackageMeta.subject.replace(/[^a-zA-Z0-9]+/g, '-')}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File presentasi HTML 9 tahap berhasil diunduh.', 'success');
  };

  const handleCopyText = async (key: string, portfolio: TeacherPortfolio | null) => {
    if (!portfolio) return;
    const text = formatPortfolioPlainText(portfolio, schoolSettings);
    await navigator.clipboard.writeText(text);
    setCopiedFlag(key);
    showToast('Teks dokumen berhasil disalin ke clipboard.', 'success');
    setTimeout(() => setCopiedFlag(''), 2000);
  };

  const handleGenerateLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!letterPurpose.trim() || !currentUser) {
      showToast('Perihal / keperluan surat wajib diisi.', 'error');
      return;
    }

    setGeneratingLetter(true);
    setLetterError('');
    try {
      const res = await fetch('/api/ai/surat-resmi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          letterType,
          recipient: letterRecipient.trim(),
          purpose: letterPurpose.trim(),
          eventDate: letterDate.trim(),
          eventTime: letterTime.trim(),
          eventLocation: letterLocation.trim(),
          additionalNotes: letterNotes.trim(),
          schoolName: schoolSettings.schoolName,
          academicYear: activeAcademicYear,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyusun surat resmi AI.');
      }
      const surat = data.surat as OfficialLetterContent;
      setActiveLetterId(`pf_surat_${Date.now()}`);
      setActiveLetterTitle(`${letterType}: ${letterPurpose.trim().slice(0, 70)}`);
      setActiveLetterContent(surat);
      showToast('Draf Surat Resmi Sekolah berhasil dibuat AI!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi layanan AI.';
      setLetterError(msg);
      showToast(msg, 'error');
    } finally {
      setGeneratingLetter(false);
    }
  };

  const handleSaveLetterToPortfolio = async () => {
    const pf = buildCurrentLetterPortfolio();
    if (!pf) return;
    await saveTeacherPortfolio(pf);
  };

  const handleQuickPickRecipient = (type: OfficialLetterType) => {
    setLetterType(type);
    if (type === 'Surat Undangan Wali Murid') {
      setLetterRecipient('Bapak/Ibu Orang Tua / Wali Peserta Didik Kelas XI-IPA-1');
      setLetterPurpose('Undangan Rapat Pembagian E-Raport & Evaluasi Belajar');
    } else if (type === 'Surat Keterangan Siswa') {
      const st = students[0];
      setLetterRecipient(
        st ? `${st.fullName} (NIS/NISN: ${st.nis}/${st.nisn}, Kelas ${st.className})` : 'Siswa Aktif'
      );
      setLetterPurpose('Surat Keterangan Siswa Aktif untuk Keperluan Beasiswa / Lomba OSN');
    } else {
      const guru = users.find((u) => u.role === 'guru');
      setLetterRecipient(
        guru
          ? `${guru.displayName} (NIP: ${guru.nip || '-'}, Guru ${guru.subject || 'Mata Pelajaran'})`
          : currentUser?.displayName || 'Guru Pengampu'
      );
      setLetterPurpose('Surat Tugas Pendampingan Lomba / Workshop Kurikulum Merdeka');
    }
  };

  const selectedSlide = normalizedSlides[selectedSlideStageIdx] || normalizedSlides[0];
  const currentPackagePortfolio = buildCurrentPackagePortfolio();
  const currentLetterPortfolio = buildCurrentLetterPortfolio();

  return (
    <div className="space-y-6">
      {/* Top Sub-Navigation */}
      <div className="bg-white rounded-xl border border-slate-200 p-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('paket')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            subTab === 'paket'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Perangkat Ajar Lengkap (AI)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('slides')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            subTab === 'slides'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-4 h-4" />
          Media Presentasi (9 Tahap)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('surat')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            subTab === 'surat'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Mail className="w-4 h-4" />
          Generator Surat Resmi (AI)
        </button>
      </div>

      {/* TAB 1: GENERATOR PERANGKAT AJAR LENGKAP */}
      {subTab === 'paket' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Input Generator Card */}
          <form
            onSubmit={handleGeneratePerangkat}
            className="xl:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Susun Perangkat Ajar AI</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Otomatis menghasilkan Cover, CP/TP/ATP, Prota/Promes, Modul Ajar &amp; 9 Slide Presentasi.
                </p>
              </div>
            </div>

            {packageError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{packageError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pa-jenjang" className="block text-xs font-semibold text-slate-700 mb-1">
                  Jenjang
                </label>
                <select
                  id="pa-jenjang"
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {EDUCATION_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pa-kelas" className="block text-xs font-semibold text-slate-700 mb-1">
                  Kelas / Fase
                </label>
                <input
                  id="pa-kelas"
                  type="text"
                  required
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  placeholder="Contoh: Kelas XI / Fase F"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label htmlFor="pa-mapel" className="block text-xs font-semibold text-slate-700 mb-1">
                Mata Pelajaran
              </label>
              <input
                id="pa-mapel"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Contoh: Matematika Lanjut / Biologi"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="pa-topik" className="block text-xs font-semibold text-slate-700 mb-1">
                Topik / Materi Pokok
              </label>
              <textarea
                id="pa-topik"
                rows={2}
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Contoh: Optimasi Turunan Fungsi Trigonometri dalam Kehidupan Sehari-hari"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="pa-waktu" className="block text-xs font-semibold text-slate-700 mb-1">
                  Alokasi Waktu
                </label>
                <input
                  id="pa-waktu"
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="2 x 45 Menit"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="pa-model" className="block text-xs font-semibold text-slate-700 mb-1">
                  Model Pembelajaran
                </label>
                <select
                  id="pa-model"
                  value={modelType}
                  onChange={(e) => setModelType(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {LEARNING_MODELS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={generatingPackage}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg disabled:opacity-60 transition-colors"
            >
              {generatingPackage ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  AI Sedang Menyusun Perangkat...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Perangkat Ajar (AI)
                </>
              )}
            </button>

            {teacherPortfolios.filter((p) => p.portfolioType === 'Perangkat Ajar').length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Muat dari Portofolio Tersimpan
                </p>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {teacherPortfolios
                    .filter((p) => p.portfolioType === 'Perangkat Ajar')
                    .map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActivePackageMeta({
                            id: item.id,
                            title: item.title,
                            educationLevel: item.educationLevel || 'SMA',
                            gradeLevel: item.gradeLevel || 'Kelas XI',
                            subject: item.subject,
                            topic: item.topic,
                            duration: item.duration || '2 x 45 Menit',
                            modelType: item.modelType || LEARNING_MODELS[0],
                          });
                          setActivePackageContent(item.content as PerangkatAjarContent);
                          showToast(`Memuat "${item.title}" ke pratinjau.`, 'info');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                          activePackageMeta?.id === item.id
                            ? 'bg-blue-50 border-blue-200 text-blue-900 font-semibold'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <p className="truncate">{item.title}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {item.subject} &middot; {item.gradeLevel}
                        </p>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </form>

          {/* Structured Output Preview */}
          <div className="xl:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
            {!activePackageContent || !activePackageMeta ? (
              <div className="p-10 text-center space-y-3">
                <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
                <h3 className="text-sm font-bold text-slate-800">Belum Ada Perangkat Ajar Aktif</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Isi form di sebelah kiri lalu klik &ldquo;Generate Perangkat Ajar (AI)&rdquo; untuk menyusun Cover,
                  CP/TP/ATP, Prota/Promes, Modul Ajar, dan 9 Slide Presentasi otomatis.
                </p>
              </div>
            ) : (
              <>
                {/* Toolbar */}
                <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 truncate">{activePackageMeta.title}</h3>
                    <p className="text-xs text-slate-500">
                      {activePackageMeta.educationLevel} &middot; {activePackageMeta.gradeLevel} &middot;{' '}
                      {activePackageMeta.subject} &middot; {activePackageMeta.duration}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSlideViewer(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Slide Viewer
                    </button>
                    <button
                      type="button"
                      onClick={handleSavePackageToPortfolio}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Simpan ke Portofolio
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintPortfolio(currentPackagePortfolio)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Cetak PDF A4
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyText('pkg', currentPackagePortfolio)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg"
                    >
                      {copiedFlag === 'pkg' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      Salin
                    </button>
                  </div>
                </div>

                {/* Section Switcher */}
                <div className="px-5 py-2.5 border-b border-slate-200 flex flex-wrap gap-1.5 bg-white">
                  {[
                    { id: 'cover', label: '1. Cover Administrasi', icon: FileCheck2 },
                    { id: 'cp_atp', label: '2. CP, TP & ATP', icon: BookOpen },
                    { id: 'prota_promes', label: '3. Prota & Promes', icon: CalendarRange },
                    { id: 'modul', label: '4. Modul Ajar & Bahan Ajar', icon: FileText },
                    { id: 'slides', label: '5. Slide Presentasi (9 Tahap)', icon: Layers },
                  ].map((sec) => {
                    const Icon = sec.icon;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setPreviewSection(sec.id as PackagePreviewSection)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          previewSection === sec.id
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'text-slate-600 hover:bg-slate-100 border border-transparent'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {sec.label}
                      </button>
                    );
                  })}
                </div>

                {/* Section Content */}
                <div className="p-5 sm:p-6">
                  {previewSection === 'cover' && (
                    <div className="border-2 border-slate-800 rounded-xl p-6 sm:p-8 text-center space-y-5 bg-slate-50/40">
                      <img
                        src={schoolSettings.logoUrl || ASSET_IMAGES.logo}
                        alt="Logo Sekolah"
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 object-contain mx-auto bg-white p-1.5 rounded-xl border border-slate-200"
                      />
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest text-blue-700">
                          Administrasi Perangkat Ajar Guru &middot; Kurikulum Merdeka
                        </p>
                        <h4 className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1.5">
                          {activePackageMeta.title}
                        </h4>
                        <p className="text-sm font-semibold text-slate-700 mt-1">{activePackageMeta.subject}</p>
                      </div>
                      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-4 text-left text-xs space-y-1.5">
                        <p>
                          <strong>Sekolah:</strong> {schoolSettings.schoolName} (NPSN {schoolSettings.npsn})
                        </p>
                        <p>
                          <strong>Jenjang / Kelas:</strong> {activePackageMeta.educationLevel} &middot;{' '}
                          {activePackageMeta.gradeLevel}
                        </p>
                        <p>
                          <strong>Fase / Elemen:</strong> {activePackageContent.identitas?.fase || '-'} /{' '}
                          {activePackageContent.identitas?.elemen || '-'}
                        </p>
                        <p>
                          <strong>Topik / Materi Pokok:</strong> {activePackageMeta.topic}
                        </p>
                        <p>
                          <strong>Model Pembelajaran:</strong> {activePackageMeta.modelType} ({activePackageMeta.duration})
                        </p>
                        <p>
                          <strong>Tahun Ajaran / Semester:</strong> {activeAcademicYear} ({activeSemester})
                        </p>
                        <p>
                          <strong>Guru Pengampu:</strong> {currentUser?.displayName}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-4 max-w-lg mx-auto pt-2 text-xs text-slate-700">
                        <div>
                          <p className="text-slate-500">Mengetahui Kepala Sekolah,</p>
                          <p className="font-bold mt-4">{schoolSettings.principalName}</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Guru Mata Pelajaran,</p>
                          <p className="font-bold mt-4">{currentUser?.displayName}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewSection === 'cp_atp' && (
                    <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <h4 className="font-bold text-slate-900">Capaian Pembelajaran (CP)</h4>
                        <p>{activePackageContent.cpTpAtp?.capaianPembelajaran}</p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(activePackageContent.identitas?.profilPelajarPancasila || []).map((dim) => (
                            <span
                              key={dim}
                              className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-medium text-[11px]"
                            >
                              {dim}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-bold text-slate-900 mb-2">Tujuan Pembelajaran (TP)</h4>
                        <ul className="space-y-1.5">
                          {(activePackageContent.cpTpAtp?.tujuanPembelajaran || []).map((tp, i) => (
                            <li
                              key={i}
                              className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-start gap-2"
                            >
                              <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] shrink-0">
                                {i + 1}
                              </span>
                              <span>{tp}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="font-bold text-slate-900 mb-2">Alur Tujuan Pembelajaran (ATP)</h4>
                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                              <tr>
                                <th className="p-2.5">Tahap</th>
                                <th className="p-2.5">Kode TP</th>
                                <th className="p-2.5">Materi Pokok</th>
                                <th className="p-2.5 text-center">JP</th>
                                <th className="p-2.5">Dimensi Profil</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {(activePackageContent.cpTpAtp?.alurTujuanPembelajaran || []).map((row, idx) => (
                                <tr key={idx}>
                                  <td className="p-2.5 font-semibold text-slate-900">{row.tahap}</td>
                                  <td className="p-2.5">{row.tp}</td>
                                  <td className="p-2.5">{row.materiPokok}</td>
                                  <td className="p-2.5 text-center font-mono">{row.alokasiJp}</td>
                                  <td className="p-2.5">{row.dimensiProfil}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewSection === 'prota_promes' && (
                    <div className="space-y-5 text-xs">
                      <div>
                        <h4 className="font-bold text-slate-900 mb-2">Program Tahunan (Prota)</h4>
                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                          <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                              <tr>
                                <th className="p-2.5">Semester</th>
                                <th className="p-2.5">Pokok Bahasan / Lingkup Materi</th>
                                <th className="p-2.5 text-center">Alokasi JP</th>
                                <th className="p-2.5">Keterangan</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {(activePackageContent.prota || []).map((row, i) => (
                                <tr key={i}>
                                  <td className="p-2.5 font-semibold">{row.semester}</td>
                                  <td className="p-2.5">{row.topikUtama}</td>
                                  <td className="p-2.5 text-center font-mono">{row.alokasiJp}</td>
                                  <td className="p-2.5 text-slate-600">{row.keterangan}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-bold text-slate-900 mb-2">
                          Program Semester (Promes) &mdash; Semester {activeSemester}
                        </h4>
                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                          <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                              <tr>
                                <th className="p-2.5">Bulan</th>
                                <th className="p-2.5">Minggu</th>
                                <th className="p-2.5">Subtopik / Materi</th>
                                <th className="p-2.5 text-center">JP</th>
                                <th className="p-2.5">Metode</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {(activePackageContent.promes || []).map((row, i) => (
                                <tr key={i}>
                                  <td className="p-2.5 font-semibold">{row.bulan}</td>
                                  <td className="p-2.5">{row.mingguKe}</td>
                                  <td className="p-2.5">{row.topikSubtopik}</td>
                                  <td className="p-2.5 text-center font-mono">{row.alokasiJp}</td>
                                  <td className="p-2.5 text-slate-600">{row.metode}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewSection === 'modul' && (
                    <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
                      <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 space-y-2">
                        <p>
                          <strong className="text-slate-900">Pemahaman Bermakna:</strong>{' '}
                          {activePackageContent.modulAjar?.pemahamanBermakna}
                        </p>
                        <div>
                          <strong className="text-slate-900">Pertanyaan Pemantik:</strong>
                          <ul className="list-disc ml-5 mt-1 space-y-0.5">
                            {(activePackageContent.modulAjar?.pertanyaanPemantik || []).map((q, i) => (
                              <li key={i}>{q}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                          <h5 className="font-bold text-slate-900 mb-1">Pendahuluan</h5>
                          <p>{activePackageContent.modulAjar?.pendahuluan}</p>
                        </div>
                        <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                          <h5 className="font-bold text-slate-900 mb-1">Kegiatan Inti</h5>
                          <p>{activePackageContent.modulAjar?.inti}</p>
                        </div>
                        <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                          <h5 className="font-bold text-slate-900 mb-1">Penutup</h5>
                          <p>{activePackageContent.modulAjar?.penutup}</p>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                        <h5 className="font-bold text-slate-900">Rencana Asesmen</h5>
                        <p>
                          <strong>Diagnostik:</strong> {activePackageContent.modulAjar?.asesmenDiagnostik}
                        </p>
                        <p>
                          <strong>Formatif:</strong> {activePackageContent.modulAjar?.asesmenFormatif}
                        </p>
                        <p>
                          <strong>Sumatif:</strong> {activePackageContent.modulAjar?.asesmenSumatif}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="p-4 rounded-xl border border-slate-200 bg-white">
                          <h5 className="font-bold text-slate-900 mb-1">Bahan Ajar Ringkas</h5>
                          <p className="whitespace-pre-line">{activePackageContent.modulAjar?.bahanAjarRingkas}</p>
                        </div>
                        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40">
                          <h5 className="font-bold text-slate-900 mb-1">LKPD / Lembar Aktivitas Siswa</h5>
                          <p className="whitespace-pre-line">{activePackageContent.modulAjar?.lkpdTugas}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewSection === 'slides' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-slate-600">
                          Alur presentasi terstruktur tepat 9 tahap pembelajaran siap tayangkan di kelas.
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSubTab('slides')}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Edit Isi Slide
                          </button>
                          <button
                            type="button"
                            onClick={handleExportSlidesHtml}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Ekspor HTML
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowSlideViewer(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                          >
                            <Play className="w-3.5 h-3.5" />
                            Mode Layar Penuh
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {normalizedSlides.map((s) => (
                          <div
                            key={s.stageNumber}
                            className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
                          >
                            <span className="inline-block px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">
                              {s.stageNumber}. {s.stageTitle}
                            </span>
                            <h5 className="text-xs font-bold text-slate-900">{s.headline}</h5>
                            <ul className="list-disc ml-4 text-[11px] text-slate-600 space-y-0.5">
                              {s.bulletPoints.slice(0, 3).map((b, i) => (
                                <li key={i}>{b}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: EDITOR SLIDE 9 TAHAP */}
      {subTab === 'slides' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Editor Media Presentasi 9 Tahap Alur Pembelajaran
              </h2>
              <p className="text-xs text-slate-500">
                {activePackageMeta?.title || 'Sesuaikan konten slide sebelum ditampilkan di proyektor kelas'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportSlidesHtml}
                disabled={!activePackageMeta}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                Ekspor Slide (.HTML)
              </button>
              <button
                type="button"
                onClick={handleSavePackageToPortfolio}
                disabled={!activePackageMeta}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                Simpan Perubahan
              </button>
              <button
                type="button"
                onClick={() => setShowSlideViewer(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
              >
                <Play className="w-3.5 h-3.5" />
                Putar Slide Viewer
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Stage Selector Sidebar */}
            <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 p-4 space-y-1.5 bg-slate-50/40">
              {normalizedSlides.map((s, idx) => (
                <button
                  key={s.stageNumber}
                  type="button"
                  onClick={() => setSelectedSlideStageIdx(idx)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs transition-colors flex items-center gap-2.5 ${
                    selectedSlideStageIdx === idx
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 ${
                      selectedSlideStageIdx === idx ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {s.stageNumber}
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold truncate">{s.stageTitle}</p>
                    <p
                      className={`text-[11px] truncate ${
                        selectedSlideStageIdx === idx ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      {s.headline}
                    </p>
                  </div>
                </button>
              ))}
            </div>

            {/* Active Slide Editor */}
            <div className="lg:col-span-8 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">
                  Tahap {selectedSlide.stageNumber} / 9 &middot; {selectedSlide.stageTitle}
                </span>
                {!activePackageContent && (
                  <span className="text-[11px] text-amber-700">
                    Buat atau muat Perangkat Ajar terlebih dahulu agar perubahan dapat disimpan.
                  </span>
                )}
              </div>

              <div>
                <label htmlFor="slide-headline" className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul / Headline Slide
                </label>
                <input
                  id="slide-headline"
                  type="text"
                  value={selectedSlide.headline}
                  onChange={(e) => handleUpdateSlideField(selectedSlideStageIdx, { headline: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-semibold"
                />
              </div>

              <div>
                <label htmlFor="slide-bullets" className="block text-xs font-semibold text-slate-700 mb-1">
                  Poin Utama Slide (1 poin per baris)
                </label>
                <textarea
                  id="slide-bullets"
                  rows={5}
                  value={selectedSlide.bulletPoints.join('\n')}
                  onChange={(e) =>
                    handleUpdateSlideField(selectedSlideStageIdx, {
                      bulletPoints: e.target.value.split('\n').map((l) => l.trim()).filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="slide-visual" className="block text-xs font-semibold text-slate-700 mb-1">
                    Ide Visual / Media Pendukung
                  </label>
                  <textarea
                    id="slide-visual"
                    rows={3}
                    value={selectedSlide.visualIdea || ''}
                    onChange={(e) =>
                      handleUpdateSlideField(selectedSlideStageIdx, { visualIdea: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="slide-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                    Catatan Pemandu Guru
                  </label>
                  <textarea
                    id="slide-notes"
                    rows={3}
                    value={selectedSlide.teacherNotes || ''}
                    onChange={(e) =>
                      handleUpdateSlideField(selectedSlideStageIdx, { teacherNotes: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GENERATOR SURAT RESMI (AI) */}
      {subTab === 'surat' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleGenerateLetter}
            className="xl:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Generator Surat Resmi Sekolah (AI)</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Susun surat undangan wali murid, surat keterangan siswa, atau surat tugas guru lengkap dengan kop
                  sekolah.
                </p>
              </div>
            </div>

            {letterError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{letterError}</span>
              </div>
            )}

            <div>
              <label htmlFor="surat-jenis" className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis Surat Resmi
              </label>
              <select
                id="surat-jenis"
                value={letterType}
                onChange={(e) => handleQuickPickRecipient(e.target.value as OfficialLetterType)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {LETTER_TYPES.map((lt) => (
                  <option key={lt} value={lt}>
                    {lt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="surat-penerima" className="block text-xs font-semibold text-slate-700 mb-1">
                Tujuan / Nama Subjek Surat
              </label>
              <input
                id="surat-penerima"
                type="text"
                required
                value={letterRecipient}
                onChange={(e) => setLetterRecipient(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="surat-perihal" className="block text-xs font-semibold text-slate-700 mb-1">
                Perihal / Keperluan Surat
              </label>
              <textarea
                id="surat-perihal"
                rows={2}
                required
                value={letterPurpose}
                onChange={(e) => setLetterPurpose(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="surat-tgl" className="block text-xs font-semibold text-slate-700 mb-1">
                  Hari / Tanggal
                </label>
                <input
                  id="surat-tgl"
                  type="text"
                  value={letterDate}
                  onChange={(e) => setLetterDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="surat-waktu" className="block text-xs font-semibold text-slate-700 mb-1">
                  Waktu / Masa Berlaku
                </label>
                <input
                  id="surat-waktu"
                  type="text"
                  value={letterTime}
                  onChange={(e) => setLetterTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label htmlFor="surat-tempat" className="block text-xs font-semibold text-slate-700 mb-1">
                Tempat / Lokasi
              </label>
              <input
                id="surat-tempat"
                type="text"
                value={letterLocation}
                onChange={(e) => setLetterLocation(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="surat-catatan" className="block text-xs font-semibold text-slate-700 mb-1">
                Catatan Tambahan
              </label>
              <input
                id="surat-catatan"
                type="text"
                value={letterNotes}
                onChange={(e) => setLetterNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={generatingLetter}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg disabled:opacity-60 transition-colors"
            >
              {generatingLetter ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  AI Sedang Menyusun Draf Surat...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Buat Draf Surat Resmi (AI)
                </>
              )}
            </button>
          </form>

          {/* Formal Letter Preview with School Kop */}
          <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
            {!activeLetterContent ? (
              <div className="p-10 text-center space-y-2">
                <Mail className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-800">Belum Ada Draf Surat Aktif</p>
                <p className="text-xs text-slate-500">
                  Pilih jenis surat dan klik &ldquo;Buat Draf Surat Resmi (AI)&rdquo; untuk membuat surat dinas lengkap
                  dengan kop resmi sekolah.
                </p>
              </div>
            ) : (
              <>
                <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-800">Pratinjau Surat Resmi Kop Sekolah</h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveLetterToPortfolio}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Simpan ke Portofolio
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintPortfolio(currentLetterPortfolio)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Cetak PDF A4
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyText('surat', currentLetterPortfolio)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg"
                    >
                      {copiedFlag === 'surat' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      Salin Surat
                    </button>
                  </div>
                </div>

                {/* Live Kop Surat Sheet */}
                <div className="p-6 sm:p-8 text-[13px] text-slate-900 space-y-4 leading-relaxed">
                  <div className="flex items-center gap-4 border-b-2 border-slate-900 pb-3">
                    <img
                      src={schoolSettings.logoUrl || ASSET_IMAGES.logo}
                      alt="Logo Sekolah"
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 object-contain shrink-0"
                    />
                    <div className="flex-1 text-center">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600">
                        Kementerian Pendidikan Dasar dan Menengah &middot; Tata Usaha Sekolah
                      </p>
                      <h4 className="text-base font-extrabold uppercase text-slate-900">
                        {schoolSettings.schoolName}
                      </h4>
                      <p className="text-[11px] text-slate-700">
                        NPSN: {schoolSettings.npsn} &middot; {schoolSettings.address}, {schoolSettings.city}
                      </p>
                      <p className="text-[10px] text-slate-600">
                        Telp: {schoolSettings.phone} &middot; Email: {schoolSettings.email}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="space-y-0.5">
                      <p>
                        <strong>Nomor</strong> : {activeLetterContent.nomorSuratSaran}
                      </p>
                      <p>
                        <strong>Lampiran</strong> : {activeLetterContent.lampiran}
                      </p>
                      <p>
                        <strong>Hal</strong> : <strong>{activeLetterContent.hal}</strong>
                      </p>
                    </div>
                    <p className="sm:text-right text-slate-600">
                      {schoolSettings.city || 'Jakarta'}, 26 November 2026
                    </p>
                  </div>

                  <p className="whitespace-pre-line text-xs font-medium">{activeLetterContent.tujuanSurat}</p>
                  <p className="text-justify">{activeLetterContent.paragrafPembuka}</p>

                  {activeLetterContent.detailAgenda && activeLetterContent.detailAgenda.length > 0 && (
                    <table className="ml-4 text-xs">
                      <tbody>
                        {activeLetterContent.detailAgenda.map((item, idx) => (
                          <tr key={idx}>
                            <td className="py-0.5 pr-4 font-semibold align-top">{item.label}</td>
                            <td className="py-0.5 pr-2 align-top">:</td>
                            <td className="py-0.5">{item.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  <p className="text-justify">{activeLetterContent.paragrafIsi}</p>
                  <p className="text-justify">{activeLetterContent.paragrafPenutup}</p>

                  <div className="flex justify-end pt-4">
                    <div className="w-60 text-xs">
                      <p>{activeLetterContent.jabatanPenandatangan || 'Kepala Sekolah'},</p>
                      <div className="h-12" />
                      <p className="font-bold underline">{schoolSettings.principalName}</p>
                      <p className="text-slate-600">NIP. {schoolSettings.principalNip || '-'}</p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showSlideViewer && (
        <SlidePresentationModal
          title={activePackageMeta?.title || 'Media Presentasi Pembelajaran 9 Tahap'}
          subtitle={`${activePackageMeta?.subject || subject} · ${activePackageMeta?.gradeLevel || gradeLevel}`}
          slides={normalizedSlides}
          onClose={() => setShowSlideViewer(false)}
        />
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
