import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  GraduationCap,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  User,
  UserCheck,
} from 'lucide-react';
import { useEduData } from '../context/EduDataContext';
import { ASSET_IMAGES } from '../data/seedData';
import type { UserRole } from '../types/edu';

export function AuthScreen() {
  const { loginWithEmail, registerWithEmail, loginWithGoogle, enterDemoMode } = useEduData();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showConsoleGuide, setShowConsoleGuide] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setShowConsoleGuide(false);

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Masukkan alamat email yang valid.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }
    if (mode === 'register' && name.trim().length < 2) {
      setErrorMsg('Nama lengkap wajib diisi minimal 2 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail(name, email, password);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('auth/operation-not-allowed')) {
        setErrorMsg(
          'Provider Email/Password belum diaktifkan pada proyek Firebase Anda. Aktifkan di Firebase Console > Authentication > Sign-in method, atau masuk menggunakan Google / Mode Simulasi di bawah.'
        );
        setShowConsoleGuide(true);
      } else if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
        setErrorMsg('Email atau kata sandi tidak sesuai.');
      } else if (msg.includes('auth/email-already-in-use')) {
        setErrorMsg('Email ini sudah terdaftar. Silakan masuk.');
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(`Gagal masuk dengan Google: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  const demoCards: Array<{
    role: UserRole;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      role: 'admin',
      title: 'Masuk sebagai Admin',
      subtitle: 'Akses penuh Data Induk, PPDB, Pengaturan & SPP',
      icon: ShieldCheck,
    },
    {
      role: 'guru',
      title: 'Masuk sebagai Guru',
      subtitle: 'Absensi, Jurnal, LMS, Nilai & Generator AI',
      icon: BookOpen,
    },
    {
      role: 'siswa',
      title: 'Masuk sebagai Siswa',
      subtitle: 'LMS, Izin, 7 Kebiasaan Hebat, SPP & Rapor',
      icon: GraduationCap,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-sm">
        {/* Left Institutional Panel */}
        <div className="lg:col-span-5 bg-[#0F172A] text-white p-8 lg:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3.5 mb-8">
              <img
                src={ASSET_IMAGES.logo}
                alt="Logo Edu Admin"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover bg-white p-0.5"
              />
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white">Edu Admin</h1>
                <p className="text-xs text-slate-300">Manajemen Sekolah &amp; Perangkat Ajar</p>
              </div>
            </div>

            <h2 className="text-2xl font-bold leading-snug text-white mb-4" style={{ textWrap: 'balance' }}>
              Sistem Informasi Sekolah Terpadu Lintas Tahun Ajaran
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed mb-8">
              Platform terintegrasi berbasis Cloud Firestore untuk tata kelola Buku Induk Siswa, PPDB Online, jadwal
              pelajaran, presensi, LMS, hingga perangkat ajar Kurikulum Merdeka.
            </p>

            <div className="space-y-4 border-t border-slate-800 pt-6 text-sm text-slate-300">
              <div>
                <p className="font-semibold text-white">Sinkronisasi Multi-Perangkat</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Data guru, tata usaha, dan siswa tersimpan permanen per tahun ajaran di Cloud Firestore.
                </p>
              </div>
              <div>
                <p className="font-semibold text-white">Hak Akses 3 Peran Terpisah</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Administrator · Guru &amp; Wali Kelas · Portal Siswa
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-400 mt-8 pt-6 border-t border-slate-800">
            Edu Admin · Tahun Ajaran 2026/2027
          </p>
        </div>

        {/* Right Auth & Demo Form */}
        <div className="lg:col-span-7 p-8 lg:p-10">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {mode === 'login' ? 'Masuk ke Akun Sekolah' : 'Registrasi Akun Baru'}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Gunakan akun Firebase Email/Password atau Google Anda.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daftar
              </button>
            </div>
          </div>

          {errorMsg && (
            <div role="alert" className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p>{errorMsg}</p>
                  {showConsoleGuide && (
                    <ol className="mt-2 ml-4 list-decimal text-xs text-red-700 space-y-1">
                      <li>Buka Firebase Console untuk proyek Anda.</li>
                      <li>Pilih menu Authentication &rarr; Sign-in method.</li>
                      <li>Aktifkan provider Email/Password lalu klik Save.</li>
                    </ol>
                  )}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Raka Pratama Nugroho"
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    required
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                Alamat Email Sekolah
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@sman1nusantara.sch.id"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                {submitting ? 'Memproses...' : mode === 'login' ? 'Masuk Email' : 'Daftar Akun'}
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleLogin}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-300 text-slate-800 text-sm font-medium rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors"
              >
                <UserCheck className="w-4 h-4 text-blue-600" />
                Masuk dengan Google
              </button>
            </div>
          </form>

          <div className="mt-7 pt-6 border-t border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-700">
                Akses Cepat Simulasi Multi-Role (Pratinjau Interaktif)
              </h3>
              <span className="text-xs text-slate-500">Tanpa perlu setup akun</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {demoCards.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.role}
                    type="button"
                    onClick={() => enterDemoMode(card.role)}
                    className="text-left p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50/60 hover:border-blue-300 transition-colors group"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="text-xs font-semibold text-slate-900 group-hover:text-blue-700">
                        {card.title}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">{card.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
