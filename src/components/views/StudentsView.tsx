import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Printer, Search, Trash2, Users } from 'lucide-react';
import { useEduData } from '../../context/EduDataContext';
import { ASSET_IMAGES } from '../../data/seedData';
import type { Student, StudentStatus } from '../../types/edu';
import { calculateStudentCompleteness } from '../../utils/eduHelpers';
import { StatusBadge } from '../StatusBadge';
import { StudentFormModal } from './StudentFormModal';
import { BukuIndukPrintModal } from './BukuIndukPrintModal';

const STATUS_FILTERS: Array<'Semua' | StudentStatus> = [
  'Semua',
  'Aktif',
  'Lulus/Tamat Belajar (Alumni)',
  'Mutasi Keluar/Pindah Sekolah',
  'Mengundurkan Diri',
  'Dikeluarkan',
];

export function StudentsView() {
  const {
    currentUser,
    activeAcademicYear,
    schoolSettings,
    students,
    classes,
    saveStudent,
    deleteStudent,
  } = useEduData();

  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | StudentStatus>('Semua');
  const [showAllYears, setShowAllYears] = useState(false);

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [printingStudent, setPrintingStudent] = useState<Student | null>(null);

  const yearClasses = useMemo(
    () => (showAllYears ? classes : classes.filter((c) => c.academicYear === activeAcademicYear)),
    [classes, activeAcademicYear, showAllYears]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (!showAllYears && s.academicYear !== activeAcademicYear) return false;
      if (classFilter !== 'Semua' && s.classId !== classFilter && s.className !== classFilter) return false;
      if (statusFilter !== 'Semua' && s.statusKeberadaan !== statusFilter) return false;
      if (q) {
        const hay = `${s.fullName} ${s.nis} ${s.nisn} ${s.nik}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, activeAcademicYear, showAllYears, classFilter, statusFilter, searchQuery]);

  const handleOpenCreate = () => {
    setEditingStudent(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (student: Student) => {
    setEditingStudent(student);
    setIsFormOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Filter & Action Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari Nama, NIS, NISN, atau NIK..."
              aria-label="Cari siswa berdasarkan nama, NIS, NISN, atau NIK"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            aria-label="Filter Rombel atau Kelas"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="Semua">Semua Rombel / Kelas</option>
            {yearClasses.map((c) => (
              <option key={c.id} value={c.id}>
                Kelas {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter Status Keberadaan"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'Semua' | StudentStatus)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {STATUS_FILTERS.map((st) => (
              <option key={st} value={st}>
                {st === 'Semua' ? 'Semua Status Keberadaan' : st}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-slate-600 px-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showAllYears}
              onChange={(e) => setShowAllYears(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Tampilkan Semua Tahun</span>
          </label>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Siswa
        </button>
      </div>

      {/* Students Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Buku Induk Siswa ({filteredStudents.length} data)
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            {showAllYears ? 'Lintas Tahun Ajaran' : `Tahun Ajaran ${activeAcademicYear}`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Siswa</th>
                <th className="py-3 px-4">NIS / NISN / NIK</th>
                <th className="py-3 px-4">Rombel</th>
                <th className="py-3 px-4">Kelengkapan Data</th>
                <th className="py-3 px-4">Status Keberadaan</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Tidak ada data siswa yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => {
                  const pct = calculateStudentCompleteness(student);
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={student.photoUrl || ASSET_IMAGES.studentPhoto}
                            alt={student.fullName}
                            referrerPolicy="no-referrer"
                            className="w-9 h-10 rounded-md object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{student.fullName}</p>
                            <p className="text-xs text-slate-500">
                              {student.gender === 'L' ? 'Laki-laki' : 'Perempuan'} &middot; {student.birthPlace || '-'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                        <div>NIS: {student.nis}</div>
                        <div className="text-slate-500">NISN: {student.nisn || '-'}</div>
                        <div className="text-slate-400">NIK: {student.nik || '-'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-800">{student.className}</span>
                        <div className="text-xs text-slate-500">{student.academicYear}</div>
                      </td>
                      <td className="py-3 px-4 min-w-[160px]">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-slate-600">Buku Induk</span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">{pct}%</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              pct >= 80 ? 'bg-emerald-600' : pct >= 50 ? 'bg-blue-600' : 'bg-amber-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={student.statusKeberadaan} />
                        {student.statusKeberadaan !== 'Aktif' && student.destinationSchool && (
                          <p className="text-[11px] text-slate-500 mt-1 max-w-[180px] truncate">
                            {student.destinationSchool}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPrintingStudent(student)}
                            title="Cetak Lembar Buku Induk A4"
                            aria-label={`Cetak Buku Induk ${student.fullName}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Cetak</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(student)}
                            aria-label={`Edit data ${student.fullName}`}
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {currentUser?.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => deleteStudent(student.id)}
                              aria-label={`Hapus siswa ${student.fullName}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isFormOpen && (
        <StudentFormModal
          initialStudent={editingStudent}
          classes={classes}
          activeAcademicYear={activeAcademicYear}
          onClose={() => setIsFormOpen(false)}
          onSave={saveStudent}
        />
      )}

      {printingStudent && (
        <BukuIndukPrintModal
          student={printingStudent}
          schoolSettings={schoolSettings}
          onClose={() => setPrintingStudent(null)}
        />
      )}
    </div>
  );
}
