import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Megaphone,
  Plus,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { useEduData } from '../../context/EduDataContext';
import {
  calculateAttendancePercentage,
  formatDateId,
  formatRupiah,
  summarizePpdbStats,
  summarizeSppStats,
} from '../../utils/eduHelpers';
import type { ActiveMenuId, Announcement } from '../../types/edu';

export function DashboardView({ onNavigate }: { onNavigate: (menu: ActiveMenuId) => void }) {
  const {
    currentUser,
    activeAcademicYear,
    activeSemester,
    users,
    students,
    attendanceRecords,
    leaveRequests,
    sppBills,
    ppdbRegistrations,
    announcements,
    academicEvents,
    saveAnnouncement,
    deleteAnnouncement,
  } = useEduData();

  const [showAddAnn, setShowAddAnn] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annTarget, setAnnTarget] = useState<'Semua' | 'Guru' | 'Siswa'>('Semua');
  const [annCategory, setAnnCategory] = useState('Akademik');
  const [savingAnn, setSavingAnn] = useState(false);

  const isStaff = currentUser?.role === 'admin' || currentUser?.role === 'guru';

  const yearStudents = useMemo(
    () => students.filter((s) => s.academicYear === activeAcademicYear),
    [students, activeAcademicYear]
  );
  const activeStudentsCount = useMemo(
    () => yearStudents.filter((s) => s.statusKeberadaan === 'Aktif').length,
    [yearStudents]
  );
  const teachersCount = useMemo(
    () => users.filter((u) => u.role === 'guru' && u.status === 'Aktif').length,
    [users]
  );
  const yearAttendance = useMemo(
    () => attendanceRecords.filter((a) => a.academicYear === activeAcademicYear && a.semester === activeSemester),
    [attendanceRecords, activeAcademicYear, activeSemester]
  );
  const attendanceRate = useMemo(() => calculateAttendancePercentage(yearAttendance), [yearAttendance]);

  const pendingLeaves = useMemo(
    () => leaveRequests.filter((l) => l.academicYear === activeAcademicYear && l.status === 'Menunggu'),
    [leaveRequests, activeAcademicYear]
  );

  const yearSpp = useMemo(
    () => sppBills.filter((b) => b.academicYear === activeAcademicYear && b.semester === activeSemester),
    [sppBills, activeAcademicYear, activeSemester]
  );
  const sppStats = useMemo(() => summarizeSppStats(yearSpp), [yearSpp]);

  const yearPpdb = useMemo(
    () => ppdbRegistrations.filter((p) => p.academicYear === activeAcademicYear),
    [ppdbRegistrations, activeAcademicYear]
  );
  const ppdbStats = useMemo(() => summarizePpdbStats(yearPpdb), [yearPpdb]);

  const visibleAnnouncements = useMemo(() => {
    return announcements.filter((a) => {
      if (a.academicYear !== activeAcademicYear) return false;
      if (currentUser?.role === 'siswa' && a.targetRole === 'Guru') return false;
      if (currentUser?.role === 'guru' && a.targetRole === 'Siswa') return false;
      return true;
    });
  }, [announcements, activeAcademicYear, currentUser]);

  const upcomingEvents = useMemo(
    () =>
      academicEvents
        .filter((e) => e.academicYear === activeAcademicYear && e.semester === activeSemester)
        .slice(0, 4),
    [academicEvents, activeAcademicYear, activeSemester]
  );

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim() || !currentUser) return;
    setSavingAnn(true);
    try {
      const item: Announcement = {
        id: `ann_${Date.now()}`,
        title: annTitle.trim(),
        content: annContent.trim(),
        category: annCategory,
        targetRole: annTarget,
        academicYear: activeAcademicYear,
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        pinned: false,
        createdDateLabel: new Intl.DateTimeFormat('id-ID', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        }).format(new Date()),
      };
      await saveAnnouncement(item);
      setAnnTitle('');
      setAnnContent('');
      setShowAddAnn(false);
    } finally {
      setSavingAnn(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Stats Row */}
      <section aria-label="Ringkasan Statistik Sekolah" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">Siswa Aktif ({activeAcademicYear})</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">{activeStudentsCount}</p>
          <p className="text-xs text-slate-500 mt-1">Total tercatat: {yearStudents.length} siswa</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">Guru &amp; Tenaga Pendidik</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">{teachersCount}</p>
          <p className="text-xs text-slate-500 mt-1">Status keaktifan terverifikasi</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">Kehadiran Hari Ini</span>
            <ClipboardCheck className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">{attendanceRate}%</p>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
            <div className="h-full bg-blue-600 rounded-full" style={{ width: `${attendanceRate}%` }} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">Pengajuan Izin Pending</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">{pendingLeaves.length}</p>
          <button
            type="button"
            onClick={() => onNavigate('attendance_leave')}
            className="text-xs font-medium text-blue-600 hover:text-blue-700 mt-1"
          >
            Tinjau pengajuan &rarr;
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">Realisasi SPP ({activeSemester})</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 font-mono tabular-nums">
            {formatRupiah(sppStats.paidAmount)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {sppStats.collectionRate}% lunas · {sppStats.pendingCount} menunggu verifikasi
          </p>
        </div>
      </section>

      {/* Main Content Split: Announcements + Right Rail Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Papan Pengumuman Sekolah */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <Megaphone className="w-5 h-5 text-blue-600" />
              <div>
                <h2 className="text-base font-bold text-slate-900">Papan Pengumuman Sekolah</h2>
                <p className="text-xs text-slate-500">Informasi resmi untuk civitas akademika TA {activeAcademicYear}</p>
              </div>
            </div>
            {isStaff && (
              <button
                type="button"
                onClick={() => setShowAddAnn((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F172A] text-white text-xs font-medium rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                {showAddAnn ? 'Tutup Form' : 'Buat Pengumuman'}
              </button>
            )}
          </div>

          {showAddAnn && isStaff && (
            <form onSubmit={handleAddAnnouncement} className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="ann-title" className="block text-xs font-medium text-slate-700 mb-1">
                    Judul Pengumuman
                  </label>
                  <input
                    id="ann-title"
                    type="text"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="Contoh: Jadwal Penilaian Akhir Semester"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="ann-target" className="block text-xs font-medium text-slate-700 mb-1">
                    Target Pembaca
                  </label>
                  <select
                    id="ann-target"
                    value={annTarget}
                    onChange={(e) => setAnnTarget(e.target.value as 'Semua' | 'Guru' | 'Siswa')}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="Semua">Semua Warga Sekolah</option>
                    <option value="Guru">Khusus Guru</option>
                    <option value="Siswa">Khusus Siswa</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="ann-cat" className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    id="ann-cat"
                    value={annCategory}
                    onChange={(e) => setAnnCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="Akademik">Akademik</option>
                    <option value="Administrasi">Administrasi</option>
                    <option value="Kesiswaan">Kesiswaan</option>
                    <option value="Keuangan">Keuangan</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="ann-content" className="block text-xs font-medium text-slate-700 mb-1">
                    Isi Pengumuman
                  </label>
                  <textarea
                    id="ann-content"
                    rows={2}
                    value={annContent}
                    onChange={(e) => setAnnContent(e.target.value)}
                    placeholder="Tulis instruksi atau informasi lengkap..."
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingAnn}
                  className="px-4 py-2 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingAnn ? 'Menyimpan...' : 'Terbitkan Pengumuman'}
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-100 mt-2">
            {visibleAnnouncements.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Belum ada pengumuman untuk tahun ajaran {activeAcademicYear}.
              </p>
            ) : (
              visibleAnnouncements.map((ann) => (
                <article key={ann.id} className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{ann.title}</h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                        <span>{ann.category || 'Umum'}</span>
                        <span aria-hidden="true">&middot;</span>
                        <span>Untuk: {ann.targetRole}</span>
                        <span aria-hidden="true">&middot;</span>
                        <span>{ann.authorName}</span>
                        {ann.createdDateLabel && (
                          <>
                            <span aria-hidden="true">&middot;</span>
                            <span>{ann.createdDateLabel}</span>
                          </>
                        )}
                      </div>
                    </div>
                    {(currentUser?.role === 'admin' || currentUser?.uid === ann.authorId) && (
                      <button
                        type="button"
                        onClick={() => deleteAnnouncement(ann.id)}
                        aria-label={`Hapus pengumuman ${ann.title}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{ann.content}</p>
                </article>
              ))
            )}
          </div>
        </section>

        {/* Right Column: PPDB Summary + Kalender Agenda */}
        <div className="lg:col-span-4 space-y-6">
          {currentUser?.role !== 'siswa' && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900">Ringkasan PPDB {activeAcademicYear}</h2>
                {currentUser?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('ppdb')}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    Kelola &rarr;
                  </button>
                )}
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Total Pendaftar</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">{ppdbStats.total}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Diterima</span>
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                    {ppdbStats.byStatus.Diterima}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-600">Menunggu Verifikasi</span>
                  <span className="font-mono font-semibold text-amber-700 tabular-nums">
                    {ppdbStats.byStatus.Menunggu}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-slate-600">Terverifikasi</span>
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">
                    {ppdbStats.byStatus.Terverifikasi}
                  </span>
                </div>
              </div>
            </section>
          )}

          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">Agenda Kalender Akademik</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('classes_schedule')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                Semua &rarr;
              </button>
            </div>
            <div className="space-y-3">
              {upcomingEvents.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada agenda pada semester ini.</p>
              ) : (
                upcomingEvents.map((evt) => (
                  <div key={evt.id} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                    <p className="text-sm font-semibold text-slate-900">{evt.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {evt.category} &middot; {formatDateId(evt.startDate)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
