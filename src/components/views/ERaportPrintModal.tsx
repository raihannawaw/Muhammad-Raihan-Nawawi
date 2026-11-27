import React from 'react';
import { Printer, X } from 'lucide-react';
import type {
  AttendanceRecord,
  ExtracurricularRecord,
  GradeRecord,
  SchoolClass,
  SchoolSettings,
  Semester,
  Student,
} from '../../types/edu';
import { generateCompetencyDescription, getFaseByLevel } from '../../utils/eduHelpers';

interface ERaportPrintModalProps {
  student: Student;
  schoolSettings: SchoolSettings;
  schoolClass?: SchoolClass;
  academicYear: string;
  semester: Semester;
  grades: GradeRecord[];
  extracurriculars: ExtracurricularRecord[];
  attendanceRecords: AttendanceRecord[];
  onClose: () => void;
}

export function ERaportPrintModal({
  student,
  schoolSettings,
  schoolClass,
  academicYear,
  semester,
  grades,
  extracurriculars,
  attendanceRecords,
  onClose,
}: ERaportPrintModalProps) {
  const fase = getFaseByLevel(schoolClass?.level || student.className);
  const sakitCount = attendanceRecords.filter(
    (a) =>
      a.studentId === student.id &&
      a.academicYear === academicYear &&
      a.semester === semester &&
      a.status === 'Sakit'
  ).length;
  const izinCount = attendanceRecords.filter(
    (a) =>
      a.studentId === student.id &&
      a.academicYear === academicYear &&
      a.semester === semester &&
      a.status === 'Izin'
  ).length;
  const alpaCount = attendanceRecords.filter(
    (a) =>
      a.studentId === student.id &&
      a.academicYear === academicYear &&
      a.semester === semester &&
      a.status === 'Alpa'
  ).length;

  const homeroomTeacher = schoolClass?.homeroomTeacherName || 'Wali Kelas';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Dokumen E-Raport ${student.fullName}`}
      className="fixed inset-0 z-50 bg-slate-950/75 overflow-y-auto p-4 sm:p-6 flex justify-center items-start"
    >
      <div className="bg-white rounded-xl max-w-4xl w-full shadow-2xl overflow-hidden print-sheet">
        {/* Top Action Bar */}
        <div className="no-print px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Pratinjau Cetak E-Raport Siswa (Format A4)</h3>
            <p className="text-xs text-slate-500">
              {student.fullName} &middot; Kelas {student.className} &middot; {fase}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F172A] text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak E-Raport (A4)
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau E-Raport"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Sheet */}
        <div className="p-8 space-y-6 text-slate-900 text-xs leading-relaxed">
          {/* Kop Sekolah */}
          <header className="flex items-center gap-4 border-b-2 border-slate-900 pb-4">
            {schoolSettings.logoUrl && (
              <img
                src={schoolSettings.logoUrl}
                alt={`Logo ${schoolSettings.schoolName}`}
                className="w-16 h-16 object-contain rounded shrink-0"
              />
            )}
            <div className="flex-1 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-600">
                Laporan Hasil Belajar Peserta Didik (E-Raport)
              </p>
              <h1 className="text-lg font-bold uppercase tracking-wide text-slate-950">
                {schoolSettings.schoolName}
              </h1>
              <p className="text-[11px] text-slate-700">
                NPSN: {schoolSettings.npsn} &middot; {schoolSettings.address}, {schoolSettings.city}
              </p>
              <p className="text-[11px] text-slate-600">
                Telp: {schoolSettings.phone} &middot; Email: {schoolSettings.email}
              </p>
            </div>
          </header>

          {/* Identitas Siswa & Akademik */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5 bg-slate-50/70 border border-slate-200 rounded-lg p-4">
            <div className="grid grid-cols-[125px_10px_1fr]">
              <span className="font-semibold">Nama Peserta Didik</span>
              <span>:</span>
              <span className="font-bold">{student.fullName}</span>
            </div>
            <div className="grid grid-cols-[125px_10px_1fr]">
              <span className="font-semibold">Kelas / Fase</span>
              <span>:</span>
              <span>
                {student.className} / {fase}
              </span>
            </div>
            <div className="grid grid-cols-[125px_10px_1fr]">
              <span className="font-semibold">NIS / NISN</span>
              <span>:</span>
              <span className="font-mono tabular-nums">
                {student.nis} / {student.nisn || '-'}
              </span>
            </div>
            <div className="grid grid-cols-[125px_10px_1fr]">
              <span className="font-semibold">Semester</span>
              <span>:</span>
              <span>{semester}</span>
            </div>
            <div className="grid grid-cols-[125px_10px_1fr]">
              <span className="font-semibold">Sekolah</span>
              <span>:</span>
              <span>{schoolSettings.schoolName}</span>
            </div>
            <div className="grid grid-cols-[125px_10px_1fr]">
              <span className="font-semibold">Tahun Ajaran</span>
              <span>:</span>
              <span className="font-mono">{academicYear}</span>
            </div>
          </section>

          {/* A. Nilai Akademik Mata Pelajaran */}
          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-900">
              A. Capaian Nilai Mata Pelajaran
            </h2>
            <table className="w-full border-collapse border border-slate-400">
              <thead>
                <tr className="bg-slate-100 text-[11px] font-bold text-slate-900">
                  <th className="border border-slate-400 py-2 px-2.5 text-center w-10">No</th>
                  <th className="border border-slate-400 py-2 px-3 text-left w-44">Mata Pelajaran</th>
                  <th className="border border-slate-400 py-2 px-2 text-center w-16">Nilai Akhir</th>
                  <th className="border border-slate-400 py-2 px-2 text-center w-16">Predikat</th>
                  <th className="border border-slate-400 py-2 px-2 text-center w-24">Afektif / Psikomotor</th>
                  <th className="border border-slate-400 py-2 px-3 text-left">Deskripsi Capaian Kompetensi</th>
                </tr>
              </thead>
              <tbody>
                {grades.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="border border-slate-400 py-5 text-center text-slate-500">
                      Belum ada nilai mata pelajaran yang diinput untuk periode ini.
                    </td>
                  </tr>
                ) : (
                  grades.map((g, idx) => (
                    <tr key={g.id}>
                      <td className="border border-slate-400 py-2 px-2.5 text-center tabular-nums">{idx + 1}</td>
                      <td className="border border-slate-400 py-2 px-3 font-semibold">{g.subject}</td>
                      <td className="border border-slate-400 py-2 px-2 text-center font-mono font-bold tabular-nums">
                        {g.finalGrade}
                      </td>
                      <td className="border border-slate-400 py-2 px-2 text-center font-bold">{g.predicate}</td>
                      <td className="border border-slate-400 py-2 px-2 text-center text-[11px] tabular-nums">
                        {g.affectiveScore || 'Baik'} / {g.psychomotorScore ?? g.finalGrade}
                      </td>
                      <td className="border border-slate-400 py-2 px-3">
                        {g.competencyDesc ||
                          g.notes ||
                          generateCompetencyDescription(g.subject, g.finalGrade, g.predicate)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>

          {/* B. Ekstrakurikuler & Kokurikuler */}
          <section className="space-y-2 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-900">
              B. Kegiatan Ekstrakurikuler &amp; Kokurikuler
            </h2>
            <table className="w-full border-collapse border border-slate-400">
              <thead>
                <tr className="bg-slate-100 text-[11px] font-bold text-slate-900">
                  <th className="border border-slate-400 py-2 px-2.5 text-center w-10">No</th>
                  <th className="border border-slate-400 py-2 px-3 text-left w-32">Kategori</th>
                  <th className="border border-slate-400 py-2 px-3 text-left w-52">Nama Kegiatan</th>
                  <th className="border border-slate-400 py-2 px-2.5 text-center w-24">Predikat</th>
                  <th className="border border-slate-400 py-2 px-3 text-left">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {extracurriculars.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="border border-slate-400 py-4 text-center text-slate-500">
                      Tidak ada catatan ekstrakurikuler atau kokurikuler pada semester ini.
                    </td>
                  </tr>
                ) : (
                  extracurriculars.map((e, idx) => (
                    <tr key={e.id}>
                      <td className="border border-slate-400 py-2 px-2.5 text-center tabular-nums">{idx + 1}</td>
                      <td className="border border-slate-400 py-2 px-3">{e.category}</td>
                      <td className="border border-slate-400 py-2 px-3 font-semibold">{e.activityName}</td>
                      <td className="border border-slate-400 py-2 px-2.5 text-center font-semibold">{e.predicate}</td>
                      <td className="border border-slate-400 py-2 px-3">{e.description || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>

          {/* C. Rekap Ketidakhadiran */}
          <section className="space-y-2 print-break-inside-avoid max-w-sm">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-900">C. Ketidakhadiran</h2>
            <table className="w-full border-collapse border border-slate-400">
              <tbody>
                <tr>
                  <td className="border border-slate-400 py-1.5 px-3 font-medium">Sakit</td>
                  <td className="border border-slate-400 py-1.5 px-3 text-right font-mono tabular-nums">
                    {sakitCount} hari
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-400 py-1.5 px-3 font-medium">Izin</td>
                  <td className="border border-slate-400 py-1.5 px-3 text-right font-mono tabular-nums">
                    {izinCount} hari
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-400 py-1.5 px-3 font-medium">Tanpa Keterangan (Alpa)</td>
                  <td className="border border-slate-400 py-1.5 px-3 text-right font-mono tabular-nums">
                    {alpaCount} hari
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* Tanda Tangan 3 Pihak */}
          <footer className="grid grid-cols-3 gap-6 pt-6 text-center print-break-inside-avoid">
            <div className="space-y-16">
              <div>
                <p>Mengetahui,</p>
                <p className="font-semibold">Orang Tua / Wali Siswa</p>
              </div>
              <div className="border-b border-slate-800 w-44 mx-auto pb-1 font-semibold">
                {student.fatherName || student.guardianName || '( .................................... )'}
              </div>
            </div>

            <div className="space-y-16">
              <div>
                <p>
                  {schoolSettings.city}, {semester === 'Ganjil' ? '19 Desember 2026' : '19 Juni 2027'}
                </p>
                <p className="font-semibold">Wali Kelas {student.className}</p>
              </div>
              <div>
                <p className="font-bold underline">{homeroomTeacher}</p>
                <p className="text-[10px] text-slate-600">NIP. -</p>
              </div>
            </div>

            <div className="space-y-16">
              <div>
                <p>Mengetahui,</p>
                <p className="font-semibold">Kepala Sekolah</p>
              </div>
              <div>
                <p className="font-bold underline">{schoolSettings.principalName}</p>
                <p className="text-[10px] text-slate-600 font-mono">NIP. {schoolSettings.principalNip}</p>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
