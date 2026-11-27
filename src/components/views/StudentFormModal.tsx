import React, { useState } from 'react';
import { Plus, Save, Trash2, Upload, X } from 'lucide-react';
import type { SchoolClass, Student, StudentStatus } from '../../types/edu';
import { ACADEMIC_YEARS, ASSET_IMAGES } from '../../data/seedData';
import { calculateStudentCompleteness, compressImageFile } from '../../utils/eduHelpers';
import { useToast } from '../ToastProvider';

interface StudentFormModalProps {
  initialStudent: Student | null;
  classes: SchoolClass[];
  activeAcademicYear: string;
  onClose: () => void;
  onSave: (student: Student) => Promise<void>;
}

const STATUS_OPTIONS: StudentStatus[] = [
  'Aktif',
  'Lulus/Tamat Belajar (Alumni)',
  'Mutasi Keluar/Pindah Sekolah',
  'Mengundurkan Diri',
  'Dikeluarkan',
];

const TABS = [
  { id: 'identitas', label: '1. Foto & Identitas' },
  { id: 'alamat', label: '2. Alamat & Kontak' },
  { id: 'kesehatan', label: '3. Kesehatan Jasmani' },
  { id: 'pendidikan', label: '4. Pendidikan Asal' },
  { id: 'ortu', label: '5. Orang Tua / Wali' },
  { id: 'prestasi', label: '6. Prestasi & Bakat' },
  { id: 'status', label: '7. Status Keberadaan' },
] as const;

export function StudentFormModal({
  initialStudent,
  classes,
  activeAcademicYear,
  onClose,
  onSave,
}: StudentFormModalProps) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]['id']>('identitas');
  const [saving, setSaving] = useState(false);
  const [newAchievement, setNewAchievement] = useState('');

  const defaultClass = classes.find((c) => c.academicYear === activeAcademicYear) || classes[0];

  const [form, setForm] = useState<Student>(
    initialStudent || {
      id: `std_${Date.now()}`,
      nis: '',
      nisn: '',
      nik: '',
      fullName: '',
      gender: 'L',
      birthPlace: '',
      birthDate: '',
      religion: 'Islam',
      nationality: 'Indonesia',
      childOrder: '1',
      siblingsCount: '1',
      photoUrl: '',
      address: '',
      rtRw: '',
      village: '',
      district: '',
      city: '',
      postalCode: '',
      phone: '',
      email: '',
      bloodType: '',
      heightCm: '',
      weightKg: '',
      medicalHistory: '',
      disabilityNotes: '',
      previousSchool: '',
      prevDiplomaNo: '',
      prevDiplomaDate: '',
      studyDuration: '3 Tahun',
      fatherName: '',
      fatherJob: '',
      fatherIncome: '',
      motherName: '',
      motherJob: '',
      guardianName: '',
      parentPhone: '',
      parentAddress: '',
      hobbies: '',
      achievements: [],
      classId: defaultClass?.id || 'cls_x_a',
      className: defaultClass?.name || 'X-A',
      academicYear: activeAcademicYear,
      statusKeberadaan: 'Aktif',
      exitDate: '',
      destinationSchool: '',
      diplomaSerialNo: '',
    }
  );

  const completeness = calculateStudentCompleteness(form);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 480, 0.82);
      setForm((p) => ({ ...p, photoUrl: compressed }));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat foto siswa', 'error');
    }
  };

  const handleClassChange = (classId: string) => {
    const found = classes.find((c) => c.id === classId);
    setForm((p) => ({
      ...p,
      classId,
      className: found ? found.name : p.className,
    }));
  };

  const addAchievement = () => {
    if (!newAchievement.trim()) return;
    setForm((p) => ({
      ...p,
      achievements: [...p.achievements, newAchievement.trim()],
    }));
    setNewAchievement('');
  };

  const removeAchievement = (idx: number) => {
    setForm((p) => ({
      ...p,
      achievements: p.achievements.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nis.trim() || !form.fullName.trim() || !form.classId) {
      showToast('NIS, Nama Lengkap, dan Rombel/Kelas wajib diisi.', 'error');
      setActiveTab('identitas');
      return;
    }
    if (form.statusKeberadaan !== 'Aktif' && !form.exitDate) {
      showToast('Tanggal keluar/lulus wajib diisi untuk status non-aktif.', 'error');
      setActiveTab('status');
      return;
    }
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Form Buku Induk Siswa"
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-lg">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {initialStudent ? `Edit Buku Induk: ${initialStudent.fullName}` : 'Tambah Siswa & Buku Induk Baru'}
            </h2>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-xs text-slate-500">Kelengkapan Data Buku Induk:</span>
              <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    completeness >= 80 ? 'bg-emerald-600' : completeness >= 50 ? 'bg-blue-600' : 'bg-amber-500'
                  }`}
                  style={{ width: `${completeness}%` }}
                />
              </div>
              <span className="text-xs font-mono font-bold text-slate-800 tabular-nums">{completeness}%</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form buku induk"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                activeTab === t.id
                  ? 'bg-[#0F172A] text-white'
                  : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeTab === 'identitas' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <img
                  src={form.photoUrl || ASSET_IMAGES.studentPhoto}
                  alt="Pas Foto Siswa"
                  referrerPolicy="no-referrer"
                  className="w-24 h-32 rounded-lg object-cover border border-slate-300 bg-white shrink-0"
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Pas Foto Resmi Siswa (3x4)</h3>
                  <p className="text-xs text-slate-500 mt-0.5 mb-3">
                    Digunakan pada Lembar Buku Induk A4 dan identitas akademik siswa.
                  </p>
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-medium rounded-lg cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah Pas Foto</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="std-nis" className="block text-xs font-medium text-slate-700 mb-1">
                    NIS (Nomor Induk Siswa) <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="std-nis"
                    type="text"
                    value={form.nis}
                    onChange={(e) => setForm((p) => ({ ...p, nis: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="std-nisn" className="block text-xs font-medium text-slate-700 mb-1">
                    NISN
                  </label>
                  <input
                    id="std-nisn"
                    type="text"
                    value={form.nisn}
                    onChange={(e) => setForm((p) => ({ ...p, nisn: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="std-nik" className="block text-xs font-medium text-slate-700 mb-1">
                    NIK (16 Digit)
                  </label>
                  <input
                    id="std-nik"
                    type="text"
                    value={form.nik}
                    onChange={(e) => setForm((p) => ({ ...p, nik: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="std-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Lengkap Siswa <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="std-name"
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="std-gender" className="block text-xs font-medium text-slate-700 mb-1">
                    Jenis Kelamin
                  </label>
                  <select
                    id="std-gender"
                    value={form.gender}
                    onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value as 'L' | 'P' }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="std-bplace" className="block text-xs font-medium text-slate-700 mb-1">
                    Tempat Lahir
                  </label>
                  <input
                    id="std-bplace"
                    type="text"
                    value={form.birthPlace}
                    onChange={(e) => setForm((p) => ({ ...p, birthPlace: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="std-bdate" className="block text-xs font-medium text-slate-700 mb-1">
                    Tanggal Lahir
                  </label>
                  <input
                    id="std-bdate"
                    type="date"
                    value={form.birthDate}
                    onChange={(e) => setForm((p) => ({ ...p, birthDate: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="std-religion" className="block text-xs font-medium text-slate-700 mb-1">
                    Agama
                  </label>
                  <select
                    id="std-religion"
                    value={form.religion}
                    onChange={(e) => setForm((p) => ({ ...p, religion: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="Islam">Islam</option>
                    <option value="Kristen">Kristen</option>
                    <option value="Katolik">Katolik</option>
                    <option value="Hindu">Hindu</option>
                    <option value="Buddha">Buddha</option>
                    <option value="Konghucu">Konghucu</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="std-class" className="block text-xs font-medium text-slate-700 mb-1">
                    Rombel / Kelas <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="std-class"
                    value={form.classId}
                    onChange={(e) => handleClassChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.academicYear})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="std-year" className="block text-xs font-medium text-slate-700 mb-1">
                    Tahun Ajaran
                  </label>
                  <select
                    id="std-year"
                    value={form.academicYear}
                    onChange={(e) => setForm((p) => ({ ...p, academicYear: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {ACADEMIC_YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="std-child" className="block text-xs font-medium text-slate-700 mb-1">
                      Anak ke-
                    </label>
                    <input
                      id="std-child"
                      type="text"
                      value={form.childOrder}
                      onChange={(e) => setForm((p) => ({ ...p, childOrder: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="std-sib" className="block text-xs font-medium text-slate-700 mb-1">
                      Jml Saudara
                    </label>
                    <input
                      id="std-sib"
                      type="text"
                      value={form.siblingsCount}
                      onChange={(e) => setForm((p) => ({ ...p, siblingsCount: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'alamat' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="std-addr" className="block text-xs font-medium text-slate-700 mb-1">
                  Alamat Jalan / Nomor Rumah
                </label>
                <input
                  id="std-addr"
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-rtrw" className="block text-xs font-medium text-slate-700 mb-1">
                  RT / RW
                </label>
                <input
                  id="std-rtrw"
                  type="text"
                  value={form.rtRw}
                  onChange={(e) => setForm((p) => ({ ...p, rtRw: e.target.value }))}
                  placeholder="004/002"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-village" className="block text-xs font-medium text-slate-700 mb-1">
                  Kelurahan / Desa
                </label>
                <input
                  id="std-village"
                  type="text"
                  value={form.village}
                  onChange={(e) => setForm((p) => ({ ...p, village: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-dist" className="block text-xs font-medium text-slate-700 mb-1">
                  Kecamatan
                </label>
                <input
                  id="std-dist"
                  type="text"
                  value={form.district}
                  onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-city" className="block text-xs font-medium text-slate-700 mb-1">
                  Kota / Kabupaten
                </label>
                <input
                  id="std-city"
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-phone" className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor HP Siswa
                </label>
                <input
                  id="std-phone"
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-email" className="block text-xs font-medium text-slate-700 mb-1">
                  Email Siswa
                </label>
                <input
                  id="std-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {activeTab === 'kesehatan' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="std-blood" className="block text-xs font-medium text-slate-700 mb-1">
                  Golongan Darah
                </label>
                <select
                  id="std-blood"
                  value={form.bloodType}
                  onChange={(e) => setForm((p) => ({ ...p, bloodType: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="">Pilih</option>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="AB">AB</option>
                  <option value="O">O</option>
                </select>
              </div>
              <div>
                <label htmlFor="std-height" className="block text-xs font-medium text-slate-700 mb-1">
                  Tinggi Badan (cm)
                </label>
                <input
                  id="std-height"
                  type="text"
                  value={form.heightCm}
                  onChange={(e) => setForm((p) => ({ ...p, heightCm: e.target.value }))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-weight" className="block text-xs font-medium text-slate-700 mb-1">
                  Berat Badan (kg)
                </label>
                <input
                  id="std-weight"
                  type="text"
                  value={form.weightKg}
                  onChange={(e) => setForm((p) => ({ ...p, weightKg: e.target.value }))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="std-med" className="block text-xs font-medium text-slate-700 mb-1">
                  Riwayat Penyakit / Alergi
                </label>
                <input
                  id="std-med"
                  type="text"
                  value={form.medicalHistory}
                  onChange={(e) => setForm((p) => ({ ...p, medicalHistory: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="std-dis" className="block text-xs font-medium text-slate-700 mb-1">
                  Kelainan Jasmani / Catatan Khusus
                </label>
                <input
                  id="std-dis"
                  type="text"
                  value={form.disabilityNotes}
                  onChange={(e) => setForm((p) => ({ ...p, disabilityNotes: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {activeTab === 'pendidikan' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="std-prevsch" className="block text-xs font-medium text-slate-700 mb-1">
                  Asal Sekolah Sebelumnya (SMP/MTs)
                </label>
                <input
                  id="std-prevsch"
                  type="text"
                  value={form.previousSchool}
                  onChange={(e) => setForm((p) => ({ ...p, previousSchool: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-prevdip" className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor Ijazah Sebelumnya
                </label>
                <input
                  id="std-prevdip"
                  type="text"
                  value={form.prevDiplomaNo}
                  onChange={(e) => setForm((p) => ({ ...p, prevDiplomaNo: e.target.value }))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-prevdate" className="block text-xs font-medium text-slate-700 mb-1">
                  Tanggal Ijazah Sebelumnya
                </label>
                <input
                  id="std-prevdate"
                  type="date"
                  value={form.prevDiplomaDate}
                  onChange={(e) => setForm((p) => ({ ...p, prevDiplomaDate: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-dur" className="block text-xs font-medium text-slate-700 mb-1">
                  Lama Belajar Sebelumnya
                </label>
                <input
                  id="std-dur"
                  type="text"
                  value={form.studyDuration}
                  onChange={(e) => setForm((p) => ({ ...p, studyDuration: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {activeTab === 'ortu' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="std-fname" className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Ayah Kandung
                </label>
                <input
                  id="std-fname"
                  type="text"
                  value={form.fatherName}
                  onChange={(e) => setForm((p) => ({ ...p, fatherName: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-fjob" className="block text-xs font-medium text-slate-700 mb-1">
                  Pekerjaan Ayah
                </label>
                <input
                  id="std-fjob"
                  type="text"
                  value={form.fatherJob}
                  onChange={(e) => setForm((p) => ({ ...p, fatherJob: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-finc" className="block text-xs font-medium text-slate-700 mb-1">
                  Penghasilan Ayah / Bulan
                </label>
                <input
                  id="std-finc"
                  type="text"
                  value={form.fatherIncome}
                  onChange={(e) => setForm((p) => ({ ...p, fatherIncome: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-mname" className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Ibu Kandung
                </label>
                <input
                  id="std-mname"
                  type="text"
                  value={form.motherName}
                  onChange={(e) => setForm((p) => ({ ...p, motherName: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-mjob" className="block text-xs font-medium text-slate-700 mb-1">
                  Pekerjaan Ibu
                </label>
                <input
                  id="std-mjob"
                  type="text"
                  value={form.motherJob}
                  onChange={(e) => setForm((p) => ({ ...p, motherJob: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-gname" className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Wali (Jika Ada)
                </label>
                <input
                  id="std-gname"
                  type="text"
                  value={form.guardianName}
                  onChange={(e) => setForm((p) => ({ ...p, guardianName: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-pphone" className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor HP Orang Tua / Wali
                </label>
                <input
                  id="std-pphone"
                  type="text"
                  value={form.parentPhone}
                  onChange={(e) => setForm((p) => ({ ...p, parentPhone: e.target.value }))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="std-paddr" className="block text-xs font-medium text-slate-700 mb-1">
                  Alamat Orang Tua / Wali
                </label>
                <input
                  id="std-paddr"
                  type="text"
                  value={form.parentAddress}
                  onChange={(e) => setForm((p) => ({ ...p, parentAddress: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {activeTab === 'prestasi' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="std-hobby" className="block text-xs font-medium text-slate-700 mb-1">
                  Kegemaran / Bakat &amp; Minat Siswa
                </label>
                <input
                  id="std-hobby"
                  type="text"
                  value={form.hobbies}
                  onChange={(e) => setForm((p) => ({ ...p, hobbies: e.target.value }))}
                  placeholder="Contoh: Olimpiade Sains, Basket, Paduan Suara"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="std-new-ach" className="block text-xs font-medium text-slate-700 mb-1">
                  Daftar Prestasi Akademik &amp; Non-Akademik
                </label>
                <div className="flex gap-2">
                  <input
                    id="std-new-ach"
                    type="text"
                    value={newAchievement}
                    onChange={(e) => setNewAchievement(e.target.value)}
                    placeholder="Contoh: Juara 1 Lomba Karya Ilmiah Remaja 2026"
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={addAchievement}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah
                  </button>
                </div>

                <ul className="mt-3 space-y-2">
                  {form.achievements.length === 0 ? (
                    <li className="text-xs text-slate-500 py-2">Belum ada catatan prestasi.</li>
                  ) : (
                    form.achievements.map((ach, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                      >
                        <span>
                          {idx + 1}. {ach}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeAchievement(idx)}
                          aria-label={`Hapus prestasi ${ach}`}
                          className="text-slate-400 hover:text-red-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'status' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="std-status" className="block text-xs font-medium text-slate-700 mb-1">
                  Status Keberadaan Siswa
                </label>
                <select
                  id="std-status"
                  value={form.statusKeberadaan}
                  onChange={(e) => setForm((p) => ({ ...p, statusKeberadaan: e.target.value as StudentStatus }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="std-exit" className="block text-xs font-medium text-slate-700 mb-1">
                  Tanggal Keluar / Lulus / Mutasi
                </label>
                <input
                  id="std-exit"
                  type="date"
                  value={form.exitDate}
                  onChange={(e) => setForm((p) => ({ ...p, exitDate: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="std-dip" className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor Seri Ijazah / Surat Pindah
                </label>
                <input
                  id="std-dip"
                  type="text"
                  value={form.diplomaSerialNo}
                  onChange={(e) => setForm((p) => ({ ...p, diplomaSerialNo: e.target.value }))}
                  placeholder="Contoh: M-SMA/K13-2026/0019284"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="std-dest" className="block text-xs font-medium text-slate-700 mb-1">
                  Sekolah Tujuan / Perguruan Tinggi Lanjutan / Alasan Keluar
                </label>
                <input
                  id="std-dest"
                  type="text"
                  value={form.destinationSchool}
                  onChange={(e) => setForm((p) => ({ ...p, destinationSchool: e.target.value }))}
                  placeholder="Contoh: Universitas Gadjah Mada atau SMA Negeri 3 Semarang"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {/* Footer Submit */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Data Buku Induk'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
