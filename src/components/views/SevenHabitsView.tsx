import React, { useMemo, useState } from 'react';
import { Check, Filter, HeartHandshake, Save } from 'lucide-react';
import { useEduData } from '../../context/EduDataContext';
import type { HabitLog } from '../../types/edu';
import { calculateHabitScore, formatDateId, sanitizeFirestoreId } from '../../utils/eduHelpers';

const HABITS_LIST: Array<{
  key: keyof Pick<
    HabitLog,
    'bangunPagi' | 'beribadah' | 'berolahraga' | 'makanSehat' | 'gemarBelajar' | 'bermasyarakat' | 'tidurCepat'
  >;
  title: string;
  shortLabel: string;
  desc: string;
}> = [
  { key: 'bangunPagi', title: '1. Bangun Pagi', shortLabel: 'Bangun Pagi', desc: 'Bangun tepat waktu sebelum subuh / pukul 05.30 WIB.' },
  { key: 'beribadah', title: '2. Beribadah', shortLabel: 'Beribadah', desc: 'Melaksanakan ibadah wajib & berdoa sesuai keyakinan.' },
  { key: 'berolahraga', title: '3. Berolahraga', shortLabel: 'Olahraga', desc: 'Aktivitas fisik / peregangan minimal 20 menit.' },
  { key: 'makanSehat', title: '4. Makan Sehat & Bergizi', shortLabel: 'Makan Sehat', desc: 'Konsumsi gizi seimbang, sayur, buah & cukup air.' },
  { key: 'gemarBelajar', title: '5. Gemar Belajar', shortLabel: 'Gemar Belajar', desc: 'Membaca buku atau mengulang materi pelajaran di rumah.' },
  { key: 'bermasyarakat', title: '6. Bermasyarakat', shortLabel: 'Bermasyarakat', desc: 'Membantu orang tua, sopan santun, dan peduli sesama.' },
  { key: 'tidurCepat', title: '7. Tidur Cepat', shortLabel: 'Tidur Cepat', desc: 'Istirahat malam teratur maksimal pukul 21.30 WIB.' },
];

export function SevenHabitsView() {
  const { currentUser, activeAcademicYear, activeSemester, classes, students, habitLogs, saveHabitLog } = useEduData();
  const isStudent = currentUser?.role === 'siswa';

  const yearClasses = useMemo(
    () => classes.filter((c) => c.academicYear === activeAcademicYear),
    [classes, activeAcademicYear]
  );

  const studentClassName = useMemo(() => {
    if (!currentUser) return 'XI-IPA-1';
    const matchedStudent = students.find(
      (s) =>
        s.ownerUid === currentUser.uid ||
        (currentUser.nis && s.nis === currentUser.nis) ||
        s.fullName === currentUser.displayName
    );
    if (matchedStudent?.className) return matchedStudent.className;
    const matchedClass = classes.find((c) => c.id === currentUser.studentClassId);
    return matchedClass?.name || 'XI-IPA-1';
  }, [currentUser, students, classes]);

  const [date, setDate] = useState('2026-11-26');
  const [classFilter, setClassFilter] = useState('Semua');
  const [checks, setChecks] = useState({
    bangunPagi: true,
    beribadah: true,
    berolahraga: false,
    makanSehat: true,
    gemarBelajar: true,
    bermasyarakat: true,
    tidurCepat: false,
  });
  const [reflection, setReflection] = useState('');

  const scoreCount = calculateHabitScore(checks);

  const visibleLogs = useMemo(() => {
    return habitLogs.filter((h) => {
      if (h.academicYear !== activeAcademicYear || h.semester !== activeSemester) return false;
      if (isStudent) return h.studentUid === currentUser?.uid || h.studentName === currentUser?.displayName;
      if (classFilter !== 'Semua' && h.className !== classFilter) return false;
      return true;
    });
  }, [habitLogs, activeAcademicYear, activeSemester, isStudent, currentUser, classFilter]);

  const habitStats = useMemo(() => {
    const total = visibleLogs.length;
    const avgScore =
      total > 0
        ? Math.round((visibleLogs.reduce((acc, l) => acc + (l.scoreCount || 0), 0) / total) * 10) / 10
        : 0;
    const perHabit = HABITS_LIST.map((item) => {
      const done = visibleLogs.filter((l) => Boolean(l[item.key])).length;
      return {
        key: item.key,
        shortLabel: item.shortLabel,
        pct: total > 0 ? Math.round((done / total) * 100) : 0,
      };
    });
    return { total, avgScore, perHabit };
  }, [visibleLogs]);

  const handleToggle = (key: keyof typeof checks) => {
    setChecks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const matchedStudent = students.find(
      (s) =>
        s.ownerUid === currentUser.uid ||
        (currentUser.nis && s.nis === currentUser.nis) ||
        s.fullName === currentUser.displayName
    );
    const payload: HabitLog = {
      id: `hab_${sanitizeFirestoreId(currentUser.uid)}_${date}`,
      studentId: matchedStudent?.id || currentUser.uid,
      studentUid: currentUser.uid,
      studentName: matchedStudent?.fullName || currentUser.displayName,
      className: studentClassName,
      date,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      ...checks,
      reflection: reflection.trim(),
      scoreCount,
    };
    await saveHabitLog(payload);
    setReflection('');
  };

  return (
    <div className="space-y-6">
      {isStudent && (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <HeartHandshake className="w-5 h-5 text-blue-600" />
              <div>
                <h2 className="text-base font-bold text-slate-900">Jurnal Harian 7 Kebiasaan Anak Hebat</h2>
                <p className="text-xs text-slate-500">
                  Kelas {studentClassName} &middot; Catat kebiasaan positif Anda hari ini ({scoreCount}/7 tercapai).
                </p>
              </div>
            </div>
            <input
              type="date"
              aria-label="Tanggal jurnal kebiasaan"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {HABITS_LIST.map((item) => {
              const active = checks[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleToggle(item.key)}
                  aria-pressed={active}
                  className={`text-left p-4 rounded-xl border transition-colors flex items-start gap-3 ${
                    active ? 'bg-emerald-50/70 border-emerald-300' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 mt-0.5 ${
                      active ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-300'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{item.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div>
            <label htmlFor="hab-ref" className="block text-xs font-medium text-slate-700 mb-1">
              Refleksi Singkat Hari Ini
            </label>
            <textarea
              id="hab-ref"
              rows={2}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="Tuliskan hal baik yang Anda lakukan atau target perbaikan esok hari..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800"
            >
              <Save className="w-4 h-4" />
              Simpan Jurnal ({scoreCount}/7)
            </button>
          </div>
        </form>
      )}

      {/* Teacher / Admin Class Breakdown Analytics */}
      {!isStudent && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Pemantauan Karakter 7 Kebiasaan Anak Hebat</h2>
              <p className="text-xs text-slate-500">
                Rata-rata capaian: <strong className="text-slate-900 tabular-nums">{habitStats.avgScore}/7</strong> dari{' '}
                <strong className="text-slate-900 tabular-nums">{habitStats.total}</strong> jurnal tercatat.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                aria-label="Filter kelas pemantauan 7 kebiasaan"
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Semua">Semua Kelas</option>
                {yearClasses.map((c) => (
                  <option key={c.id} value={c.name}>
                    Kelas {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {habitStats.perHabit.map((item) => (
              <div key={item.key} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs font-medium text-slate-600 truncate">{item.shortLabel}</p>
                <p className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5">{item.pct}%</p>
                <div className="w-full h-1.5 bg-slate-200 rounded-full mt-1.5 overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${item.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Monitoring & History Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            {isStudent ? 'Riwayat Jurnal Kebiasaan Saya' : `Rekap Jurnal Siswa (${visibleLogs.length})`}
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {visibleLogs.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">Belum ada catatan jurnal kebiasaan pada filter ini.</p>
          ) : (
            visibleLogs.map((log) => (
              <div key={log.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-bold text-slate-900 text-sm">{log.studentName}</span>
                    <span aria-hidden="true">&middot;</span>
                    <span className="font-medium text-blue-700">Kelas {log.className}</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>{formatDateId(log.date)}</span>
                  </div>
                  <p className="text-sm text-slate-700">{log.reflection || 'Tidak ada catatan refleksi.'}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {HABITS_LIST.map((h) => {
                      const done = Boolean(log[h.key]);
                      return (
                        <span
                          key={h.key}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border ${
                            done
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-50 text-slate-400 border-slate-200 line-through'
                          }`}
                        >
                          {done && <Check className="w-3 h-3" />}
                          {h.shortLabel}
                        </span>
                      );
                    })}
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-3">
                  <div className="w-28 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full"
                      style={{ width: `${Math.round((log.scoreCount / 7) * 100)}%` }}
                    />
                  </div>
                  <span className="font-mono font-bold text-sm text-emerald-700 tabular-nums">
                    {log.scoreCount}/7
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
