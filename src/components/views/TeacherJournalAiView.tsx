import React, { useMemo, useState } from 'react';
import { BookOpenCheck, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useEduData } from '../../context/EduDataContext';
import type { LessonPlan, TeacherJournal } from '../../types/edu';
import { formatDateId } from '../../utils/eduHelpers';
import { useToast } from '../ToastProvider';

interface ParsedModul {
  identitasModul?: string;
  tujuanPembelajaran?: string[];
  pertanyaanPemantik?: string[];
  kegiatanPembelajaran?: {
    pendahuluan?: string;
    inti?: string;
    penutup?: string;
  };
  asesmen?: string;
  lkpdRingkas?: string;
}

export function TeacherJournalAiView() {
  const {
    currentUser,
    activeAcademicYear,
    activeSemester,
    classes,
    teacherJournals,
    lessonPlans,
    saveJournal,
    deleteJournal,
    saveLessonPlan,
    deleteLessonPlan,
  } = useEduData();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'journal' | 'ai'>('journal');

  // Journal form
  const yearClasses = useMemo(
    () => classes.filter((c) => c.academicYear === activeAcademicYear),
    [classes, activeAcademicYear]
  );
  const [jDate, setJDate] = useState('2026-11-26');
  const [jLessonHours, setJLessonHours] = useState('Jam ke-1 s.d. 2 (07:30-09:00)');
  const [jClassId, setJClassId] = useState(yearClasses[0]?.id || classes[0]?.id || '');
  const [jSubject, setJSubject] = useState(currentUser?.subject || 'Matematika');
  const [jTopic, setJTopic] = useState('');
  const [jMethod, setJMethod] = useState('Problem Based Learning (PBL)');
  const [jReflection, setJReflection] = useState('');
  const [filterClassId, setFilterClassId] = useState('all');
  const [filterQuery, setFilterQuery] = useState('');

  // AI Generator form
  const [aiSubject, setAiSubject] = useState(currentUser?.subject || 'Matematika');
  const [aiGrade, setAiGrade] = useState('Kelas XI / Fase F');
  const [aiTopic, setAiTopic] = useState('');
  const [aiDuration, setAiDuration] = useState('2 x 45 Menit');
  const [aiModel, setAiModel] = useState('Problem Based Learning (PBL)');
  const [generating, setGenerating] = useState(false);
  const [activeModul, setActiveModul] = useState<ParsedModul | null>(null);

  const visibleJournals = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    return teacherJournals.filter((j) => {
      if (j.academicYear !== activeAcademicYear || j.semester !== activeSemester) return false;
      if (filterClassId !== 'all' && j.classId !== filterClassId) return false;
      if (q && !`${j.subject} ${j.topic} ${j.teacherName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [teacherJournals, activeAcademicYear, activeSemester, filterClassId, filterQuery]);

  const handleAddJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !jTopic.trim()) {
      showToast('Materi/topik pembelajaran wajib diisi.', 'error');
      return;
    }
    const cls = classes.find((c) => c.id === jClassId) || yearClasses[0];
    const journal: TeacherJournal = {
      id: `jrn_${Date.now()}`,
      teacherId: currentUser.uid,
      teacherName: currentUser.displayName,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      date: jDate,
      lessonHours: jLessonHours.trim() || 'Jam ke-1 s.d. 2',
      classId: cls?.id || jClassId,
      className: cls?.name || '-',
      subject: jSubject.trim(),
      topic: jTopic.trim(),
      method: jMethod.trim(),
      reflection: jReflection.trim(),
      attendanceSummary: 'Tercatat lengkap',
    };
    await saveJournal(journal);
    setJTopic('');
    setJReflection('');
  };

  const handleGenerateAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiSubject.trim() || !aiTopic.trim() || !currentUser) {
      showToast('Mata pelajaran dan topik pembelajaran wajib diisi.', 'error');
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch('/api/ai/perangkat-ajar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: aiSubject,
          gradeLevel: aiGrade,
          topic: aiTopic,
          duration: aiDuration,
          modelType: aiModel,
          academicYear: activeAcademicYear,
          semester: activeSemester,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyusun perangkat ajar AI.');
      }
      const modul = data.modul as ParsedModul;
      setActiveModul(modul);
      const plan: LessonPlan = {
        id: `lp_${Date.now()}`,
        teacherId: currentUser.uid,
        teacherName: currentUser.displayName,
        academicYear: activeAcademicYear,
        semester: activeSemester,
        subject: aiSubject.trim(),
        gradeLevel: aiGrade.trim(),
        topic: aiTopic.trim(),
        duration: aiDuration.trim(),
        modelType: aiModel.trim(),
        generatedContent: JSON.stringify(modul),
      };
      await saveLessonPlan(plan);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Layanan AI tidak dapat diakses.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const renderModul = (modul: ParsedModul) => (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-sm">
      {modul.identitasModul && (
        <div>
          <h4 className="text-xs font-bold uppercase text-slate-500 mb-1">Identitas &amp; Profil Pelajar Pancasila</h4>
          <p className="text-slate-800">{modul.identitasModul}</p>
        </div>
      )}
      {modul.tujuanPembelajaran && modul.tujuanPembelajaran.length > 0 && (
        <div>
          <h4 className="text-xs font-bold uppercase text-slate-500 mb-1">Tujuan Pembelajaran</h4>
          <ul className="list-disc ml-5 space-y-1 text-slate-800">
            {modul.tujuanPembelajaran.map((t, idx) => (
              <li key={idx}>{t}</li>
            ))}
          </ul>
        </div>
      )}
      {modul.pertanyaanPemantik && modul.pertanyaanPemantik.length > 0 && (
        <div>
          <h4 className="text-xs font-bold uppercase text-slate-500 mb-1">Pertanyaan Pemantik</h4>
          <ul className="list-disc ml-5 space-y-1 text-slate-800">
            {modul.pertanyaanPemantik.map((q, idx) => (
              <li key={idx}>{q}</li>
            ))}
          </ul>
        </div>
      )}
      {modul.kegiatanPembelajaran && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
            <p className="text-xs font-bold text-slate-900 mb-1">Pendahuluan</p>
            <p className="text-xs text-slate-700 leading-relaxed">{modul.kegiatanPembelajaran.pendahuluan}</p>
          </div>
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
            <p className="text-xs font-bold text-slate-900 mb-1">Kegiatan Inti</p>
            <p className="text-xs text-slate-700 leading-relaxed">{modul.kegiatanPembelajaran.inti}</p>
          </div>
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
            <p className="text-xs font-bold text-slate-900 mb-1">Penutup</p>
            <p className="text-xs text-slate-700 leading-relaxed">{modul.kegiatanPembelajaran.penutup}</p>
          </div>
        </div>
      )}
      {modul.asesmen && (
        <div>
          <h4 className="text-xs font-bold uppercase text-slate-500 mb-1">Rancangan Asesmen</h4>
          <p className="text-slate-800">{modul.asesmen}</p>
        </div>
      )}
      {modul.lkpdRingkas && (
        <div className="p-3.5 bg-blue-50/60 border border-blue-200 rounded-lg">
          <h4 className="text-xs font-bold uppercase text-blue-800 mb-1">LKPD / Tugas Ringkas</h4>
          <p className="text-xs text-slate-800">{modul.lkpdRingkas}</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setTab('journal')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            tab === 'journal' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BookOpenCheck className="w-3.5 h-3.5" />
          Jurnal Mengajar Guru
        </button>
        <button
          type="button"
          onClick={() => setTab('ai')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            tab === 'ai' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Generator Perangkat Ajar AI
        </button>
      </div>

      {tab === 'journal' && (
        <div className="space-y-5">
          <form onSubmit={handleAddJournal} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Catat Jurnal Mengajar Harian</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label htmlFor="jrn-date" className="block text-xs font-medium text-slate-700 mb-1">
                  Tanggal Mengajar
                </label>
                <input
                  id="jrn-date"
                  type="date"
                  value={jDate}
                  onChange={(e) => setJDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="jrn-hours" className="block text-xs font-medium text-slate-700 mb-1">
                  Jam Pelajaran
                </label>
                <input
                  id="jrn-hours"
                  type="text"
                  value={jLessonHours}
                  onChange={(e) => setJLessonHours(e.target.value)}
                  placeholder="Jam ke-1 s.d. 2 (07:30-09:00)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="jrn-cls" className="block text-xs font-medium text-slate-700 mb-1">
                  Kelas
                </label>
                <select
                  id="jrn-cls"
                  value={jClassId}
                  onChange={(e) => setJClassId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {yearClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="jrn-subj" className="block text-xs font-medium text-slate-700 mb-1">
                  Mata Pelajaran
                </label>
                <input
                  id="jrn-subj"
                  type="text"
                  value={jSubject}
                  onChange={(e) => setJSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label htmlFor="jrn-method" className="block text-xs font-medium text-slate-700 mb-1">
                  Metode Pembelajaran
                </label>
                <input
                  id="jrn-method"
                  type="text"
                  value={jMethod}
                  onChange={(e) => setJMethod(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label htmlFor="jrn-topic" className="block text-xs font-medium text-slate-700 mb-1">
                Materi / Topik Pembelajaran <span className="text-red-600">*</span>
              </label>
              <input
                id="jrn-topic"
                type="text"
                value={jTopic}
                onChange={(e) => setJTopic(e.target.value)}
                placeholder="Contoh: Aplikasi Integral Tentu dalam Menghitung Luas Bidang"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label htmlFor="jrn-ref" className="block text-xs font-medium text-slate-700 mb-1">
                Refleksi &amp; Catatan Kelas
              </label>
              <textarea
                id="jrn-ref"
                rows={2}
                value={jReflection}
                onChange={(e) => setJReflection(e.target.value)}
                placeholder="Catatan keaktifan siswa atau kendala pembelajaran..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800"
              >
                <Plus className="w-4 h-4" />
                Simpan Jurnal
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">
                Riwayat Agenda Mengajar ({visibleJournals.length})
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter jurnal per kelas"
                  value={filterClassId}
                  onChange={(e) => setFilterClassId(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="all">Semua Kelas</option>
                  {yearClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      Kelas {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="search"
                  aria-label="Cari materi atau mapel jurnal"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="Cari mapel / materi..."
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {visibleJournals.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">Belum ada catatan jurnal guru pada filter ini.</p>
              ) : (
                visibleJournals.map((j) => (
                  <div key={j.id} className="p-5 flex items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-blue-700">{j.className}</span>
                        <span aria-hidden="true">&middot;</span>
                        <span className="font-medium text-slate-800">{j.subject}</span>
                        {j.lessonHours && (
                          <>
                            <span aria-hidden="true">&middot;</span>
                            <span className="font-mono text-slate-700">{j.lessonHours}</span>
                          </>
                        )}
                        <span aria-hidden="true">&middot;</span>
                        <span>{formatDateId(j.date)}</span>
                        <span aria-hidden="true">&middot;</span>
                        <span>{j.teacherName}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mt-1">{j.topic}</h3>
                      {j.method && <p className="text-xs text-slate-600 mt-1">Metode: {j.method}</p>}
                      {j.reflection && <p className="text-sm text-slate-700 mt-1.5">{j.reflection}</p>}
                    </div>
                    {(currentUser?.role === 'admin' || currentUser?.uid === j.teacherId) && (
                      <button
                        type="button"
                        onClick={() => deleteJournal(j.id)}
                        aria-label={`Hapus jurnal ${j.topic}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'ai' && (
        <div className="space-y-6">
          <form onSubmit={handleGenerateAi} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Generator Modul Ajar Kurikulum Merdeka</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Susun tujuan pembelajaran, pertanyaan pemantik, skenario pembelajaran, dan asesmen otomatis.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label htmlFor="ai-subj" className="block text-xs font-medium text-slate-700 mb-1">
                  Mata Pelajaran <span className="text-red-600">*</span>
                </label>
                <input
                  id="ai-subj"
                  type="text"
                  value={aiSubject}
                  onChange={(e) => setAiSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label htmlFor="ai-grade" className="block text-xs font-medium text-slate-700 mb-1">
                  Kelas / Fase
                </label>
                <input
                  id="ai-grade"
                  type="text"
                  value={aiGrade}
                  onChange={(e) => setAiGrade(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="ai-dur" className="block text-xs font-medium text-slate-700 mb-1">
                  Alokasi Waktu
                </label>
                <input
                  id="ai-dur"
                  type="text"
                  value={aiDuration}
                  onChange={(e) => setAiDuration(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="ai-model" className="block text-xs font-medium text-slate-700 mb-1">
                  Model Pembelajaran
                </label>
                <select
                  id="ai-model"
                  value={aiModel}
                  onChange={(e) => setAiModel(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="Problem Based Learning (PBL)">Problem Based Learning (PBL)</option>
                  <option value="Project Based Learning (PjBL)">Project Based Learning (PjBL)</option>
                  <option value="Discovery Learning">Discovery Learning</option>
                  <option value="Inquiry Learning">Inquiry Learning</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="ai-topic" className="block text-xs font-medium text-slate-700 mb-1">
                Topik / Materi Pokok <span className="text-red-600">*</span>
              </label>
              <input
                id="ai-topic"
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Contoh: Sistem Persamaan Linear Tiga Variabel dan Penerapannya"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={generating}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {generating ? 'Menyusun Modul Ajar...' : 'Generate Perangkat Ajar AI'}
              </button>
            </div>
          </form>

          {activeModul && renderModul(activeModul)}

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Arsip Perangkat Ajar Tersimpan ({lessonPlans.length})</h3>
            {lessonPlans.map((lp) => {
              let parsed: ParsedModul = {};
              try {
                parsed = JSON.parse(lp.generatedContent) as ParsedModul;
              } catch {
                parsed = { identitasModul: lp.generatedContent };
              }
              return (
                <div key={lp.id} className="space-y-2">
                  <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-5 py-3.5">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {lp.subject} &middot; {lp.topic}
                      </p>
                      <p className="text-xs text-slate-500">
                        {lp.gradeLevel} &middot; {lp.modelType} &middot; {lp.duration}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveModul(parsed)}
                        className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg"
                      >
                        Buka Modul
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLessonPlan(lp.id)}
                        aria-label={`Hapus modul ${lp.topic}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
