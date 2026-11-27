import React from 'react';
import { Calendar, Database, Menu, RefreshCw } from 'lucide-react';
import { ACADEMIC_YEARS } from '../data/seedData';
import type { ActiveMenuId, Semester } from '../types/edu';
import { useEduData } from '../context/EduDataContext';

interface TopBarProps {
  activeMenu: ActiveMenuId;
  onOpenMobileMenu: () => void;
}

const MENU_TITLES: Record<ActiveMenuId, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard Utama', subtitle: 'Ringkasan akademik, kehadiran, SPP & pengumuman sekolah' },
  students: { title: 'Data Siswa & Buku Induk', subtitle: 'Direktori siswa, kelengkapan data & cetak Buku Induk A4' },
  ppdb: { title: 'PPDB Online', subtitle: 'Pendaftaran siswa baru, kuota jalur, verifikasi berkas & cetak kartu' },
  classes_schedule: { title: 'Kelas, Jadwal & Kalender', subtitle: 'Struktur rombel, wali kelas, jadwal mengajar & kalender akademik' },
  attendance_leave: { title: 'Absensi & Izin Siswa', subtitle: 'Presensi harian kelas dan verifikasi surat izin/sakit' },
  journal_ai: { title: 'Jurnal Mengajar Guru', subtitle: 'Catatan agenda KBM harian guru per kelas & refleksi pembelajaran' },
  ai_teaching_tools: {
    title: 'Perangkat Ajar (AI)',
    subtitle: 'Cover, CP/TP/ATP, Prota/Promes, Modul Ajar, Slide 9 Tahap & Surat Resmi',
  },
  ai_assessment: {
    title: 'Asesmen & Bank Soal (AI)',
    subtitle: 'Generator soal HOTS/MOTS/LOTS, kisi-kisi & publikasi langsung ke CBT LMS',
  },
  teacher_portfolio: {
    title: 'Portofolio Administrasi Guru',
    subtitle: 'Arsip perangkat ajar, bank soal & surat resmi siap edit, salin & cetak PDF A4',
  },
  lms_grades: { title: 'LMS, Ujian & E-Raport', subtitle: 'Materi belajar, kuis interaktif, rekap nilai & cetak rapor' },
  seven_habits: { title: '7 Kebiasaan Anak Hebat', subtitle: 'Jurnal karakter harian siswa dan pemantauan kebiasaan positif' },
  spp_finance: { title: 'Keuangan & Tagihan SPP', subtitle: 'Tagihan bulanan, unggah bukti transfer & verifikasi pembayaran' },
  settings: { title: 'Pengaturan Sekolah & Profil', subtitle: 'Identitas sekolah, kop cetak, akun pengguna & tahun ajaran aktif' },
};

export function TopBar({ activeMenu, onOpenMobileMenu }: TopBarProps) {
  const {
    authMode,
    currentUser,
    isEmailVerified,
    activeAcademicYear,
    activeSemester,
    setActiveAcademicYear,
    setActiveSemester,
    seedFirestoreDatabase,
    resendVerificationEmail,
    refreshAuthVerification,
    students,
  } = useEduData();

  const meta = MENU_TITLES[activeMenu];

  return (
    <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="px-4 lg:px-8 min-h-16 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-4">
        {/* Left: Mobile toggle + Page Title */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Buka menu navigasi"
            className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base lg:text-lg font-bold text-slate-900 truncate">{meta.title}</h1>
            <p className="hidden sm:block text-xs text-slate-500 truncate">{meta.subtitle}</p>
          </div>
        </div>

        {/* Right: Active Academic Year & Semester Filter + Optional Seed Button */}
        <div className="flex items-center gap-2 shrink-0 ml-auto">
          {authMode === 'firebase' && currentUser?.role === 'admin' && isEmailVerified && students.length === 0 && (
            <button
              type="button"
              onClick={seedFirestoreDatabase}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              Muat Data Awal Firestore
            </button>
          )}

          <div className="flex items-center gap-1 sm:gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 sm:px-2.5 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0 hidden sm:block" />
            <label htmlFor="filter-academic-year" className="sr-only">
              Tahun Ajaran Aktif
            </label>
            <select
              id="filter-academic-year"
              value={activeAcademicYear}
              onChange={(e) => setActiveAcademicYear(e.target.value)}
              className="bg-transparent text-[11px] sm:text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer tabular-nums"
            >
              {ACADEMIC_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  TA {yr}
                </option>
              ))}
            </select>
            <span className="text-slate-300" aria-hidden="true">
              /
            </span>
            <label htmlFor="filter-semester" className="sr-only">
              Semester Aktif
            </label>
            <select
              id="filter-semester"
              value={activeSemester}
              onChange={(e) => setActiveSemester(e.target.value as Semester)}
              className="bg-transparent text-[11px] sm:text-xs font-semibold text-blue-700 focus:outline-none cursor-pointer"
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>
        </div>
      </div>

      {/* Email Verification Notice for Email/Password Firebase signups */}
      {authMode === 'firebase' && !isEmailVerified && (
        <div className="bg-amber-50 border-t border-amber-200 px-4 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <p>
            Email Anda belum terverifikasi. Klik tautan verifikasi di kotak masuk email Anda agar sinkronisasi tulis ke
            Cloud Firestore aktif.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={resendVerificationEmail}
              className="px-3 py-1 bg-white border border-amber-300 rounded-md font-medium hover:bg-amber-100 transition-colors"
            >
              Kirim Ulang Email
            </button>
            <button
              type="button"
              onClick={refreshAuthVerification}
              className="inline-flex items-center gap-1 px-3 py-1 bg-amber-600 text-white rounded-md font-medium hover:bg-amber-700 transition-colors"
            >
              <RefreshCw className="w-3 h-3" />
              Cek Verifikasi
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
