import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Edit3,
  FileQuestion,
  FolderArchive,
  Layers,
  Mail,
  Play,
  Printer,
  Save,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useEduData } from '../../context/EduDataContext';
import type {
  BankSoalContent,
  LmsItem,
  OfficialLetterContent,
  PerangkatAjarContent,
  PortfolioType,
  TeacherPortfolio,
} from '../../types/edu';
import {
  formatPortfolioPlainText,
  mapAiBankSoalToLmsQuestions,
  normalizeNineSlides,
} from '../../utils/eduHelpers';
import { useToast } from '../ToastProvider';
import { PortfolioPrintModal } from './PortfolioPrintModal';
import { SlidePresentationModal } from './SlidePresentationModal';

type CategoryFilter = 'Semua' | PortfolioType;

export function TeacherPortfolioView() {
  const {
    currentUser,
    schoolSettings,
    activeAcademicYear,
    activeSemester,
    classes,
    teacherPortfolios,
    saveTeacherPortfolio,
    deleteTeacherPortfolio,
    duplicateTeacherPortfolio,
    saveLmsItem,
  } = useEduData();
  const { showToast } = useToast();

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyActivePeriod, setOnlyActivePeriod] = useState(true);
  const [copiedId, setCopiedId] = useState<string>('');

  // Modal states
  const [editingItem, setEditingItem] = useState<TeacherPortfolio | null>(null);
  const [printItem, setPrintItem] = useState<TeacherPortfolio | null>(null);
  const [slideItem, setSlideItem] = useState<TeacherPortfolio | null>(null);
  const [publishItem, setPublishItem] = useState<TeacherPortfolio | null>(null);
  const [publishClassId, setPublishClassId] = useState('');
  const [publishTitle, setPublishTitle] = useState('');
  const [publishDuration, setPublishDuration] = useState(30);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string>('');

  const yearClasses = useMemo(
    () => classes.filter((c) => c.academicYear === activeAcademicYear),
    [classes, activeAcademicYear]
  );

  const scopedPortfolios = useMemo(() => {
    if (!currentUser) return [];
    const base =
      currentUser.role === 'admin'
        ? teacherPortfolios
        : teacherPortfolios.filter((p) => p.teacherId === currentUser.uid);

    const q = searchQuery.trim().toLowerCase();
    return base.filter((p) => {
      if (onlyActivePeriod && (p.academicYear !== activeAcademicYear || p.semester !== activeSemester)) {
        return false;
      }
      if (categoryFilter !== 'Semua' && p.portfolioType !== categoryFilter) {
        return false;
      }
      if (
        q &&
        !`${p.title} ${p.subject} ${p.topic} ${p.teacherName} ${p.gradeLevel || ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    currentUser,
    teacherPortfolios,
    onlyActivePeriod,
    activeAcademicYear,
    activeSemester,
    categoryFilter,
    searchQuery,
  ]);

  const stats = useMemo(() => {
    const mine =
      currentUser?.role === 'admin'
        ? teacherPortfolios
        : teacherPortfolios.filter((p) => p.teacherId === currentUser?.uid);
    return {
      total: mine.length,
      perangkat: mine.filter((p) => p.portfolioType === 'Perangkat Ajar').length,
      bankSoal: mine.filter((p) => p.portfolioType === 'Bank Soal AI').length,
      surat: mine.filter((p) => p.portfolioType === 'Surat Resmi').length,
    };
  }, [currentUser, teacherPortfolios]);

  const handleCopyPlain = async (item: TeacherPortfolio) => {
    await navigator.clipboard.writeText(formatPortfolioPlainText(item, schoolSettings));
    setCopiedId(item.id);
    showToast(`Isi "${item.title}" disalin ke clipboard.`, 'success');
    setTimeout(() => setCopiedId(''), 2000);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.title.trim()) {
      showToast('Judul dokumen wajib diisi.', 'error');
      return;
    }
    await saveTeacherPortfolio(editingItem);
    setEditingItem(null);
  };

  const handleOpenPublishCbt = (item: TeacherPortfolio) => {
    const bank = item.content as BankSoalContent;
    const mcqs = mapAiBankSoalToLmsQuestions(bank.soalPg);
    if (mcqs.length === 0) {
      showToast('Bank soal ini belum memiliki soal Pilihan Ganda untuk ujian CBT.', 'error');
      return;
    }
    setPublishItem(item);
    setPublishTitle(`Ujian CBT: ${item.topic}`);
    setPublishClassId(yearClasses[0]?.id || classes[0]?.id || '');
    setPublishDuration(30);
  };

  const handleConfirmPublishCbt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publishItem || !currentUser) return;
    const bank = publishItem.content as BankSoalContent;
    const questions = mapAiBankSoalToLmsQuestions(bank.soalPg);
    const cls = classes.find((c) => c.id === publishClassId) || yearClasses[0] || classes[0];
    if (!cls || questions.length === 0) return;

    const newLms: LmsItem = {
      id: `lms_cbt_${Date.now()}`,
      type: 'Kuis',
      mediaType: 'Kuis Game/Ujian CBT',
      gradeLevel: publishItem.gradeLevel || 'XI',
      title: publishTitle.trim() || publishItem.title,
      subject: publishItem.subject,
      classId: cls.id,
      className: cls.name,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      description: bank.ringkasanAsesmen || publishItem.topic,
      content: `Ujian CBT Online (${questions.length} butir Pilihan Ganda).`,
      durationMinutes: Number(publishDuration) || 30,
      dueDate: '2026-12-10',
      teacherId: currentUser.uid,
      teacherName: currentUser.displayName,
      questions,
    };
    await saveLmsItem(newLms, true);
    setPublishItem(null);
    showToast(`Dipublikasikan ke Ujian CBT kelas ${cls.name}.`, 'success');
  };

  const typeBadge = (type: PortfolioType) => {
    if (type === 'Perangkat Ajar') {
      return 'bg-blue-50 text-blue-700 border-blue-200';
    }
    if (type === 'Bank Soal AI') {
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    }
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  };

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <FolderArchive className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Portofolio</p>
            <p className="text-xl font-bold text-slate-900 tabular-nums">{stats.total}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Perangkat Ajar</p>
            <p className="text-xl font-bold text-slate-900 tabular-nums">{stats.perangkat}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <FileQuestion className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Bank Soal AI</p>
            <p className="text-xl font-bold text-slate-900 tabular-nums">{stats.bankSoal}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Surat Resmi</p>
            <p className="text-xl font-bold text-slate-900 tabular-nums">{stats.surat}</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['Semua', 'Perangkat Ajar', 'Bank Soal AI', 'Surat Resmi'] as CategoryFilter[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                categoryFilter === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 flex-1 sm:flex-initial justify-end">
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyActivePeriod}
              onChange={(e) => setOnlyActivePeriod(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Hanya TA {activeAcademicYear} ({activeSemester})</span>
          </label>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, mapel, topik..."
              aria-label="Cari dokumen portofolio"
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* Portfolio Cards */}
      {scopedPortfolios.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
          <FolderArchive className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-800">Portofolio Administrasi Kosong</p>
          <p className="text-xs text-slate-500">
            Susun Perangkat Ajar, Surat Resmi, atau Bank Soal melalui menu AI lalu klik &ldquo;Simpan ke
            Portofolio&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scopedPortfolios.map((item) => (
            <article
              key={item.id}
              className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className={`px-2 py-0.5 rounded border text-[11px] font-bold ${typeBadge(item.portfolioType)}`}>
                    {item.portfolioType}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    TA {item.academicYear} &middot; {item.semester}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.title}</h3>
                <p className="text-xs text-slate-600">
                  {item.subject} &middot; {item.gradeLevel || '-'}
                  {item.difficulty ? ` · ${item.difficulty}` : ''}
                  {item.letterType ? ` · ${item.letterType}` : ''}
                </p>
                <p className="text-xs text-slate-500 line-clamp-2">{item.topic}</p>
                <p className="text-[11px] text-slate-400">Penyusun: {item.teacherName}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingItem(JSON.parse(JSON.stringify(item)) as TeacherPortfolio)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Lihat / Edit
                </button>
                <button
                  type="button"
                  onClick={() => setPrintItem(item)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak PDF
                </button>

                {item.portfolioType === 'Perangkat Ajar' && (
                  <button
                    type="button"
                    onClick={() => setSlideItem(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Slide
                  </button>
                )}

                {item.portfolioType === 'Bank Soal AI' && (
                  <button
                    type="button"
                    onClick={() => handleOpenPublishCbt(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Terbitkan CBT
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleCopyPlain(item)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                >
                  {copiedId === item.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  Salin Teks
                </button>
                <button
                  type="button"
                  onClick={() => duplicateTeacherPortfolio(item)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                >
                  <Layers className="w-3.5 h-3.5" />
                  Duplikat
                </button>

                {confirmDeleteId === item.id ? (
                  <div className="inline-flex items-center gap-1 ml-auto">
                    <button
                      type="button"
                      onClick={() => {
                        deleteTeacherPortfolio(item.id);
                        setConfirmDeleteId('');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
                    >
                      Konfirmasi Hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId('')}
                      className="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`Hapus ${item.title}`}
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="ml-auto p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Edit Modal */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit ${editingItem.title}`}
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl my-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Edit Dokumen Portofolio</h3>
                <p className="text-xs text-slate-500">{editingItem.portfolioType}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                aria-label="Tutup modal edit portofolio"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="edit-pf-title" className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul Dokumen
                </label>
                <input
                  id="edit-pf-title"
                  type="text"
                  required
                  value={editingItem.title}
                  onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="edit-pf-subject" className="block text-xs font-semibold text-slate-700 mb-1">
                  Mata Pelajaran / Bidang
                </label>
                <input
                  id="edit-pf-subject"
                  type="text"
                  required
                  value={editingItem.subject}
                  onChange={(e) => setEditingItem({ ...editingItem, subject: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="edit-pf-grade" className="block text-xs font-semibold text-slate-700 mb-1">
                  Kelas / Sasaran
                </label>
                <input
                  id="edit-pf-grade"
                  type="text"
                  value={editingItem.gradeLevel || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, gradeLevel: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="edit-pf-topic" className="block text-xs font-semibold text-slate-700 mb-1">
                  Topik / Ringkasan Materi
                </label>
                <input
                  id="edit-pf-topic"
                  type="text"
                  required
                  value={editingItem.topic}
                  onChange={(e) => setEditingItem({ ...editingItem, topic: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            {editingItem.portfolioType === 'Perangkat Ajar' && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div>
                  <label htmlFor="edit-pa-cp" className="block text-xs font-semibold text-slate-700 mb-1">
                    Capaian Pembelajaran (CP)
                  </label>
                  <textarea
                    id="edit-pa-cp"
                    rows={2}
                    value={(editingItem.content as PerangkatAjarContent).cpTpAtp?.capaianPembelajaran || ''}
                    onChange={(e) => {
                      const c = editingItem.content as PerangkatAjarContent;
                      setEditingItem({
                        ...editingItem,
                        content: {
                          ...c,
                          cpTpAtp: { ...c.cpTpAtp, capaianPembelajaran: e.target.value },
                        },
                      });
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="edit-pa-inti" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kegiatan Inti Modul Ajar
                  </label>
                  <textarea
                    id="edit-pa-inti"
                    rows={3}
                    value={(editingItem.content as PerangkatAjarContent).modulAjar?.inti || ''}
                    onChange={(e) => {
                      const c = editingItem.content as PerangkatAjarContent;
                      setEditingItem({
                        ...editingItem,
                        content: {
                          ...c,
                          modulAjar: { ...c.modulAjar, inti: e.target.value },
                        },
                      });
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="edit-pa-lkpd" className="block text-xs font-semibold text-slate-700 mb-1">
                    LKPD / Aktivitas Siswa
                  </label>
                  <textarea
                    id="edit-pa-lkpd"
                    rows={2}
                    value={(editingItem.content as PerangkatAjarContent).modulAjar?.lkpdTugas || ''}
                    onChange={(e) => {
                      const c = editingItem.content as PerangkatAjarContent;
                      setEditingItem({
                        ...editingItem,
                        content: {
                          ...c,
                          modulAjar: { ...c.modulAjar, lkpdTugas: e.target.value },
                        },
                      });
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
            )}

            {editingItem.portfolioType === 'Bank Soal AI' && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div>
                  <label htmlFor="edit-bs-summary" className="block text-xs font-semibold text-slate-700 mb-1">
                    Ringkasan Instrumen Asesmen
                  </label>
                  <textarea
                    id="edit-bs-summary"
                    rows={2}
                    value={(editingItem.content as BankSoalContent).ringkasanAsesmen || ''}
                    onChange={(e) => {
                      const b = editingItem.content as BankSoalContent;
                      setEditingItem({
                        ...editingItem,
                        content: { ...b, ringkasanAsesmen: e.target.value },
                      });
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="edit-bs-rubric" className="block text-xs font-semibold text-slate-700 mb-1">
                    Pedoman Penskoran
                  </label>
                  <textarea
                    id="edit-bs-rubric"
                    rows={2}
                    value={(editingItem.content as BankSoalContent).pedomanPenskoran || ''}
                    onChange={(e) => {
                      const b = editingItem.content as BankSoalContent;
                      setEditingItem({
                        ...editingItem,
                        content: { ...b, pedomanPenskoran: e.target.value },
                      });
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
            )}

            {editingItem.portfolioType === 'Surat Resmi' && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="edit-sr-no" className="block text-xs font-semibold text-slate-700 mb-1">
                      Nomor Surat
                    </label>
                    <input
                      id="edit-sr-no"
                      type="text"
                      value={(editingItem.content as OfficialLetterContent).nomorSuratSaran || ''}
                      onChange={(e) => {
                        const l = editingItem.content as OfficialLetterContent;
                        setEditingItem({
                          ...editingItem,
                          content: { ...l, nomorSuratSaran: e.target.value },
                        });
                      }}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-sr-hal" className="block text-xs font-semibold text-slate-700 mb-1">
                      Perihal
                    </label>
                    <input
                      id="edit-sr-hal"
                      type="text"
                      value={(editingItem.content as OfficialLetterContent).hal || ''}
                      onChange={(e) => {
                        const l = editingItem.content as OfficialLetterContent;
                        setEditingItem({
                          ...editingItem,
                          content: { ...l, hal: e.target.value },
                        });
                      }}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="edit-sr-isi" className="block text-xs font-semibold text-slate-700 mb-1">
                    Paragraf Isi Surat
                  </label>
                  <textarea
                    id="edit-sr-isi"
                    rows={3}
                    value={(editingItem.content as OfficialLetterContent).paragrafIsi || ''}
                    onChange={(e) => {
                      const l = editingItem.content as OfficialLetterContent;
                      setEditingItem({
                        ...editingItem,
                        content: { ...l, paragrafIsi: e.target.value },
                      });
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
              >
                <Save className="w-3.5 h-3.5" />
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Publish to CBT Modal */}
      {publishItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Terbitkan Bank Soal ke CBT"
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleConfirmPublishCbt}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Terbitkan ke Ujian CBT / LMS</h3>
              <button
                type="button"
                onClick={() => setPublishItem(null)}
                aria-label="Tutup modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label htmlFor="pf-pub-title" className="block text-xs font-semibold text-slate-700 mb-1">
                Judul Ujian CBT
              </label>
              <input
                id="pf-pub-title"
                type="text"
                required
                value={publishTitle}
                onChange={(e) => setPublishTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="pf-pub-cls" className="block text-xs font-semibold text-slate-700 mb-1">
                  Kelas Tujuan
                </label>
                <select
                  id="pf-pub-cls"
                  value={publishClassId}
                  onChange={(e) => setPublishClassId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {(yearClasses.length > 0 ? yearClasses : classes).map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pf-pub-dur" className="block text-xs font-semibold text-slate-700 mb-1">
                  Durasi (Menit)
                </label>
                <input
                  id="pf-pub-dur"
                  type="number"
                  min={5}
                  max={180}
                  value={publishDuration}
                  onChange={(e) => setPublishDuration(Number(e.target.value) || 30)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPublishItem(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
              >
                <Send className="w-3.5 h-3.5" />
                Publikasikan
              </button>
            </div>
          </form>
        </div>
      )}

      {slideItem && (
        <SlidePresentationModal
          title={slideItem.title}
          subtitle={`${slideItem.subject} · ${slideItem.gradeLevel || '-'}`}
          slides={normalizeNineSlides((slideItem.content as PerangkatAjarContent).slides, slideItem.topic)}
          onClose={() => setSlideItem(null)}
        />
      )}

      {printItem && (
        <PortfolioPrintModal
          portfolio={printItem}
          schoolSettings={schoolSettings}
          onClose={() => setPrintItem(null)}
        />
      )}
    </div>
  );
}
