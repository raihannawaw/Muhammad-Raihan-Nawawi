import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Eye,
  FileText,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEduData } from '../../context/EduDataContext';
import { ASSET_IMAGES } from '../../data/seedData';
import type { PpdbRegistration, PpdbStatus, PpdbTrack } from '../../types/edu';
import { compressImageFile, summarizePpdbStats } from '../../utils/eduHelpers';
import { StatusBadge } from '../StatusBadge';
import { useToast } from '../ToastProvider';
import { PpdbPrintModal } from './PpdbPrintModal';

const TRACK_QUOTAS: Record<PpdbTrack, number> = {
  Zonasi: 70,
  Afirmasi: 25,
  Prestasi: 35,
  Perpindahan: 10,
};

const TRACKS: PpdbTrack[] = ['Zonasi', 'Afirmasi', 'Prestasi', 'Perpindahan'];
const STATUSES: PpdbStatus[] = ['Menunggu', 'Terverifikasi', 'Diterima', 'Cadangan', 'Ditolak'];

export function PpdbView() {
  const {
    currentUser,
    activeAcademicYear,
    schoolSettings,
    ppdbRegistrations,
    savePpdb,
    deletePpdb,
  } = useEduData();
  const { showToast } = useToast();

  const [trackFilter, setTrackFilter] = useState<'Semua' | PpdbTrack>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | PpdbStatus>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [verifyingReg, setVerifyingReg] = useState<PpdbRegistration | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ label: string; url: string } | null>(null);
  const [printState, setPrintState] = useState<{ reg: PpdbRegistration; mode: 'formulir' | 'kartu' } | null>(null);

  const [newReg, setNewReg] = useState<Omit<PpdbRegistration, 'id'>>({
    regNumber: `PPDB-2026-${String(ppdbRegistrations.length + 1).padStart(3, '0')}`,
    fullName: '',
    nisn: '',
    nik: '',
    gender: 'L',
    birthPlace: '',
    birthDate: '',
    originSchool: '',
    parentName: '',
    parentPhone: '',
    address: '',
    track: 'Zonasi',
    score: 85,
    status: 'Menunggu',
    academicYear: activeAcademicYear,
    docPhotoUrl: ASSET_IMAGES.studentPhoto,
    docKkUrl: '',
    docAktaUrl: '',
    docSklUrl: '',
    notes: '',
  });

  const yearRegs = useMemo(
    () => ppdbRegistrations.filter((r) => r.academicYear === activeAcademicYear),
    [ppdbRegistrations, activeAcademicYear]
  );

  const stats = useMemo(() => summarizePpdbStats(yearRegs), [yearRegs]);
  const totalQuota = Object.values(TRACK_QUOTAS).reduce((a, b) => a + b, 0);

  const filteredRegs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return yearRegs.filter((r) => {
      if (trackFilter !== 'Semua' && r.track !== trackFilter) return false;
      if (statusFilter !== 'Semua' && r.status !== statusFilter) return false;
      if (q && !`${r.fullName} ${r.regNumber} ${r.nisn} ${r.originSchool}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [yearRegs, trackFilter, statusFilter, searchQuery]);

  const handleUploadNewDoc = async (
    field: 'docPhotoUrl' | 'docKkUrl' | 'docAktaUrl' | 'docSklUrl',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 640, 0.78);
      setNewReg((p) => ({ ...p, [field]: compressed }));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal unggah berkas', 'error');
    }
  };

  const handleCreateReg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReg.fullName.trim() || !newReg.originSchool.trim()) {
      showToast('Nama calon siswa dan asal sekolah wajib diisi.', 'error');
      return;
    }
    await savePpdb({
      ...newReg,
      id: `ppdb_${Date.now()}`,
      academicYear: activeAcademicYear,
    });
    setShowAddModal(false);
    setNewReg((prev) => ({
      ...prev,
      regNumber: `PPDB-2026-${String(ppdbRegistrations.length + 2).padStart(3, '0')}`,
      fullName: '',
      nisn: '',
      nik: '',
      originSchool: '',
      parentName: '',
      parentPhone: '',
      address: '',
      notes: '',
    }));
  };

  const handleSaveVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingReg) return;
    await savePpdb({
      ...verifyingReg,
      verifiedBy: currentUser?.displayName || 'Panitia PPDB',
    });
    setVerifyingReg(null);
  };

  return (
    <div className="space-y-6">
      {/* Quota & Status Statistics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-medium text-slate-500">Kuota Penerimaan</p>
          <p className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-1">
            {stats.byStatus.Diterima} / {totalQuota}
          </p>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full"
              style={{ width: `${Math.min(100, Math.round((stats.byStatus.Diterima / totalQuota) * 100))}%` }}
            />
          </div>
        </div>
        {STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter((prev) => (prev === st ? 'Semua' : st))}
            className={`text-left bg-white border rounded-xl p-4 transition-colors ${
              statusFilter === st ? 'border-blue-500 ring-1 ring-blue-500' : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <p className="text-xs font-medium text-slate-500">{st}</p>
            <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">{stats.byStatus[st]}</p>
          </button>
        ))}
      </section>

      {/* Filter & Track Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, no daftar, NISN..."
              aria-label="Cari pendaftar PPDB"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(['Semua', ...TRACKS] as const).map((tr) => (
              <button
                key={tr}
                type="button"
                onClick={() => setTrackFilter(tr)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  trackFilter === tr ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tr === 'Semua' ? 'Semua Jalur' : `${tr} (${stats.byTrack[tr]}/${TRACK_QUOTAS[tr]})`}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Pendaftar PPDB
        </button>
      </div>

      {/* PPDB Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">No. Daftar &amp; Nama</th>
                <th className="py-3 px-4">Asal Sekolah</th>
                <th className="py-3 px-4">Jalur &amp; Skor</th>
                <th className="py-3 px-4">Kelengkapan Berkas</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi &amp; Cetak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredRegs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Belum ada data pendaftar PPDB untuk filter ini.
                  </td>
                </tr>
              ) : (
                filteredRegs.map((reg) => {
                  const docsReady = [reg.docPhotoUrl, reg.docKkUrl, reg.docAktaUrl, reg.docSklUrl].filter(Boolean).length;
                  return (
                    <tr key={reg.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={reg.docPhotoUrl || ASSET_IMAGES.studentPhoto}
                            alt={reg.fullName}
                            referrerPolicy="no-referrer"
                            className="w-9 h-10 rounded-md object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <p className="font-semibold text-slate-900">{reg.fullName}</p>
                            <p className="text-xs font-mono text-slate-500 tabular-nums">
                              {reg.regNumber} &middot; NISN {reg.nisn || '-'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        <p className="font-medium text-slate-900">{reg.originSchool}</p>
                        <p className="text-slate-500">Ortu: {reg.parentName}</p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-xs font-semibold text-slate-800">{reg.track}</span>
                        <div className="text-xs font-mono text-blue-700 tabular-nums">Skor: {reg.score}</div>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">{docsReady}/4 berkas</span>
                        <div className="text-[11px] text-slate-500">Foto, KK, Akta, SKL</div>
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={reg.status} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setVerifyingReg(reg)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Verifikasi
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintState({ reg, mode: 'formulir' })}
                            title="Cetak Formulir Pendaftaran"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-slate-100 text-slate-800 hover:bg-slate-200 rounded-lg"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            Formulir
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintState({ reg, mode: 'kartu' })}
                            title="Cetak Kartu Peserta PPDB"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-slate-100 text-slate-800 hover:bg-slate-200 rounded-lg"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            Kartu
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePpdb(reg.id)}
                            aria-label={`Hapus pendaftar ${reg.fullName}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {/* Add Applicant Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Pendaftar PPDB"
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleCreateReg}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Pendaftaran PPDB Baru ({activeAcademicYear})</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Tutup modal pendaftaran"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="ppdb-no" className="block text-xs font-medium text-slate-700 mb-1">
                  No. Pendaftaran
                </label>
                <input
                  id="ppdb-no"
                  type="text"
                  value={newReg.regNumber}
                  onChange={(e) => setNewReg((p) => ({ ...p, regNumber: e.target.value }))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label htmlFor="ppdb-track" className="block text-xs font-medium text-slate-700 mb-1">
                  Jalur Pendaftaran
                </label>
                <select
                  id="ppdb-track"
                  value={newReg.track}
                  onChange={(e) => setNewReg((p) => ({ ...p, track: e.target.value as PpdbTrack }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {TRACKS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ppdb-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap Calon Siswa <span className="text-red-600">*</span>
                </label>
                <input
                  id="ppdb-name"
                  type="text"
                  value={newReg.fullName}
                  onChange={(e) => setNewReg((p) => ({ ...p, fullName: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label htmlFor="ppdb-nisn" className="block text-xs font-medium text-slate-700 mb-1">
                  NISN
                </label>
                <input
                  id="ppdb-nisn"
                  type="text"
                  value={newReg.nisn}
                  onChange={(e) => setNewReg((p) => ({ ...p, nisn: e.target.value }))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="ppdb-score" className="block text-xs font-medium text-slate-700 mb-1">
                  Skor / Nilai Rapor Seleksi
                </label>
                <input
                  id="ppdb-score"
                  type="number"
                  step="0.1"
                  value={newReg.score}
                  onChange={(e) => setNewReg((p) => ({ ...p, score: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="ppdb-origin" className="block text-xs font-medium text-slate-700 mb-1">
                  Sekolah Asal (SMP/MTs) <span className="text-red-600">*</span>
                </label>
                <input
                  id="ppdb-origin"
                  type="text"
                  value={newReg.originSchool}
                  onChange={(e) => setNewReg((p) => ({ ...p, originSchool: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label htmlFor="ppdb-parent" className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Orang Tua &amp; HP
                </label>
                <input
                  id="ppdb-parent"
                  type="text"
                  value={newReg.parentName}
                  onChange={(e) => setNewReg((p) => ({ ...p, parentName: e.target.value }))}
                  placeholder="Nama Orang Tua"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ppdb-addr" className="block text-xs font-medium text-slate-700 mb-1">
                  Alamat Domisili
                </label>
                <input
                  id="ppdb-addr"
                  type="text"
                  value={newReg.address}
                  onChange={(e) => setNewReg((p) => ({ ...p, address: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {/* Upload 4 Berkas */}
            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-700 mb-2">Unggah Berkas Persyaratan</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                {[
                  { key: 'docPhotoUrl' as const, label: 'Pas Foto 3x4' },
                  { key: 'docKkUrl' as const, label: 'Kartu Keluarga' },
                  { key: 'docAktaUrl' as const, label: 'Akta Kelahiran' },
                  { key: 'docSklUrl' as const, label: 'Ijazah / SKL' },
                ].map((docItem) => (
                  <label
                    key={docItem.key}
                    className="flex flex-col items-center justify-center p-3 border border-dashed border-slate-300 rounded-xl cursor-pointer hover:bg-slate-50 text-center"
                  >
                    <Upload className="w-4 h-4 text-slate-500 mb-1" />
                    <span className="font-medium text-slate-700">{docItem.label}</span>
                    <span className="text-[10px] text-emerald-700 mt-0.5">
                      {newReg[docItem.key] ? 'Terlampir' : 'Pilih File'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUploadNewDoc(docItem.key, e)}
                      className="sr-only"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-sm border border-slate-300 rounded-lg text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-medium bg-[#0F172A] text-white rounded-lg hover:bg-slate-800"
              >
                Simpan Pendaftar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Verification & Document Preview Modal */}
      {verifyingReg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Verifikasi Berkas ${verifyingReg.fullName}`}
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleSaveVerification}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">Verifikasi Berkas PPDB: {verifyingReg.fullName}</h2>
                <p className="text-xs text-slate-500">
                  {verifyingReg.regNumber} &middot; Jalur {verifyingReg.track} &middot; {verifyingReg.originSchool}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVerifyingReg(null)}
                aria-label="Tutup modal verifikasi"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 4 Attachment Cards with Preview */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Pas Foto 3x4', url: verifyingReg.docPhotoUrl },
                { label: 'Kartu Keluarga', url: verifyingReg.docKkUrl },
                { label: 'Akta Kelahiran', url: verifyingReg.docAktaUrl },
                { label: 'Ijazah / SKL', url: verifyingReg.docSklUrl },
              ].map((docItem) => (
                <div key={docItem.label} className="border border-slate-200 rounded-xl p-2.5 bg-slate-50">
                  <p className="text-xs font-semibold text-slate-800 mb-2">{docItem.label}</p>
                  {docItem.url ? (
                    <button
                      type="button"
                      onClick={() => setPreviewDoc({ label: docItem.label, url: docItem.url })}
                      className="w-full h-28 rounded-lg overflow-hidden border border-slate-200 bg-white group relative"
                    >
                      <img
                        src={docItem.url}
                        alt={docItem.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-slate-900/75 text-white text-[10px] py-1">
                        Pratinjau Dokumen
                      </span>
                    </button>
                  ) : (
                    <div className="w-full h-28 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-[11px] text-red-600 bg-white">
                      Belum Diunggah
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ver-status" className="block text-xs font-medium text-slate-700 mb-1">
                  Keputusan Status PPDB
                </label>
                <select
                  id="ver-status"
                  value={verifyingReg.status}
                  onChange={(e) =>
                    setVerifyingReg((p) => (p ? { ...p, status: e.target.value as PpdbStatus } : null))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ver-notes" className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Verifikator
                </label>
                <input
                  id="ver-notes"
                  type="text"
                  value={verifyingReg.notes}
                  onChange={(e) => setVerifyingReg((p) => (p ? { ...p, notes: e.target.value } : null))}
                  placeholder="Catatan kelengkapan dokumen..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setVerifyingReg(null)}
                className="px-4 py-2 text-sm border border-slate-300 rounded-lg text-slate-700"
              >
                Tutup
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-medium bg-[#0F172A] text-white rounded-lg hover:bg-slate-800"
              >
                Simpan Hasil Verifikasi
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lightbox Document Preview */}
      {previewDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau ${previewDoc.label}`}
          className="fixed inset-0 z-[60] bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div className="bg-white rounded-xl max-w-xl w-full p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Pratinjau: {previewDoc.label}</h3>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                aria-label="Tutup pratinjau"
                className="p-1 rounded text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewDoc.url}
              alt={previewDoc.label}
              referrerPolicy="no-referrer"
              className="w-full max-h-[70vh] object-contain rounded-lg border border-slate-200 bg-slate-50"
            />
          </div>
        </div>
      )}

      {printState && (
        <PpdbPrintModal
          registration={printState.reg}
          mode={printState.mode}
          schoolSettings={schoolSettings}
          onClose={() => setPrintState(null)}
        />
      )}
    </div>
  );
}
