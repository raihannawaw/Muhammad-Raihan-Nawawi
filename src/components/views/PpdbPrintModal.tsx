import React from 'react';
import { Printer, X } from 'lucide-react';
import type { PpdbRegistration, SchoolSettings } from '../../types/edu';
import { ASSET_IMAGES } from '../../data/seedData';
import { formatDateId } from '../../utils/eduHelpers';

interface PpdbPrintModalProps {
  registration: PpdbRegistration;
  mode: 'formulir' | 'kartu';
  schoolSettings: SchoolSettings;
  onClose: () => void;
}

export function PpdbPrintModal({
  registration,
  mode,
  schoolSettings,
  onClose,
}: PpdbPrintModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'kartu' ? 'Cetak Kartu Peserta PPDB' : 'Cetak Formulir Pendaftaran PPDB'}
      className="fixed inset-0 z-50 bg-slate-950/70 flex flex-col items-center justify-start p-4 overflow-y-auto print:static print:bg-white print:p-0"
    >
      <div className="no-print w-full max-w-[210mm] bg-white border border-slate-200 rounded-xl px-5 py-3 mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-slate-900">
            {mode === 'kartu' ? 'Kartu Peserta PPDB Online' : 'Formulir Pendaftaran PPDB Online'}
          </p>
          <p className="text-xs text-slate-500">
            {registration.regNumber} &middot; {registration.fullName}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0F172A] text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
          >
            <Printer className="w-4 h-4" />
            Cetak Dokumen
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau cetak PPDB"
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {mode === 'kartu' ? (
        <article className="print-sheet bg-white w-full max-w-[140mm] p-6 border-2 border-black text-black text-xs">
          <header className="flex items-center gap-3 pb-3 border-b-2 border-black">
            <img
              src={schoolSettings.logoUrl || ASSET_IMAGES.logo}
              alt="Logo Sekolah"
              referrerPolicy="no-referrer"
              className="w-12 h-12 object-contain"
            />
            <div className="flex-1">
              <p className="text-[10px] font-semibold uppercase">Panitia PPDB Tahun Ajaran {registration.academicYear}</p>
              <h1 className="text-sm font-bold uppercase">{schoolSettings.schoolName}</h1>
              <p className="text-[10px]">{schoolSettings.address}, {schoolSettings.city}</p>
            </div>
          </header>

          <div className="text-center py-2 bg-slate-100 border-b border-black font-bold uppercase tracking-wide my-3">
            Kartu Tanda Peserta Seleksi PPDB
          </div>

          <div className="flex gap-4 items-start">
            <div className="w-24 h-32 border border-black overflow-hidden shrink-0">
              <img
                src={registration.docPhotoUrl || ASSET_IMAGES.studentPhoto}
                alt={registration.fullName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <table className="flex-1 text-xs">
              <tbody>
                <tr>
                  <td className="py-1 w-32 text-slate-600">No. Pendaftaran</td>
                  <td className="py-1 font-mono font-bold">: {registration.regNumber}</td>
                </tr>
                <tr>
                  <td className="py-1 text-slate-600">Nama Lengkap</td>
                  <td className="py-1 font-bold">: {registration.fullName}</td>
                </tr>
                <tr>
                  <td className="py-1 text-slate-600">NISN</td>
                  <td className="py-1 font-mono">: {registration.nisn || '-'}</td>
                </tr>
                <tr>
                  <td className="py-1 text-slate-600">Asal Sekolah</td>
                  <td className="py-1">: {registration.originSchool}</td>
                </tr>
                <tr>
                  <td className="py-1 text-slate-600">Jalur Pendaftaran</td>
                  <td className="py-1 font-semibold">: {registration.track}</td>
                </tr>
                <tr>
                  <td className="py-1 text-slate-600">Status Berkas</td>
                  <td className="py-1 font-semibold">: {registration.status}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-6 pt-3 border-t border-dashed border-black flex items-end justify-between text-[11px]">
            <p className="max-w-[230px] text-[10px] text-slate-700">
              Harap membawa kartu ini beserta berkas asli saat verifikasi luring / daftar ulang di sekolah.
            </p>
            <div className="text-center">
              <p>Ketua Panitia PPDB</p>
              <div className="h-12" />
              <p className="font-bold underline">{schoolSettings.archivistName || 'Panitia PPDB'}</p>
            </div>
          </div>
        </article>
      ) : (
        <article className="print-sheet bg-white w-full max-w-[210mm] p-8 border border-slate-300 text-black text-xs">
          <header className="flex items-center gap-4 pb-3 border-b-[3px] border-double border-black mb-5">
            <img
              src={schoolSettings.logoUrl || ASSET_IMAGES.logo}
              alt="Logo Sekolah"
              referrerPolicy="no-referrer"
              className="w-16 h-16 object-contain"
            />
            <div className="flex-1 text-center">
              <h1 className="text-base font-bold uppercase">{schoolSettings.schoolName}</h1>
              <p className="text-[11px]">
                {schoolSettings.address}, {schoolSettings.city} &middot; Telp: {schoolSettings.phone}
              </p>
              <p className="text-xs font-bold uppercase mt-1">
                Formulir Pendaftaran Peserta Didik Baru (PPDB) TA {registration.academicYear}
              </p>
            </div>
          </header>

          <div className="flex justify-between items-start gap-4 mb-4">
            <table className="flex-1 border-collapse border border-black">
              <tbody>
                <tr>
                  <td className="border border-black px-2.5 py-1.5 w-44">Nomor Pendaftaran</td>
                  <td className="border border-black px-2.5 py-1.5 font-mono font-bold">{registration.regNumber}</td>
                </tr>
                <tr>
                  <td className="border border-black px-2.5 py-1.5">Jalur Seleksi</td>
                  <td className="border border-black px-2.5 py-1.5 font-semibold">{registration.track}</td>
                </tr>
                <tr>
                  <td className="border border-black px-2.5 py-1.5">Nama Calon Siswa</td>
                  <td className="border border-black px-2.5 py-1.5 font-semibold">{registration.fullName}</td>
                </tr>
                <tr>
                  <td className="border border-black px-2.5 py-1.5">NISN / NIK</td>
                  <td className="border border-black px-2.5 py-1.5 font-mono">
                    {registration.nisn || '-'} / {registration.nik || '-'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2.5 py-1.5">Tempat, Tanggal Lahir</td>
                  <td className="border border-black px-2.5 py-1.5">
                    {registration.birthPlace || '-'}, {formatDateId(registration.birthDate)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2.5 py-1.5">Asal Sekolah</td>
                  <td className="border border-black px-2.5 py-1.5">{registration.originSchool}</td>
                </tr>
                <tr>
                  <td className="border border-black px-2.5 py-1.5">Nama Orang Tua / Telp</td>
                  <td className="border border-black px-2.5 py-1.5">
                    {registration.parentName} ({registration.parentPhone})
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2.5 py-1.5">Alamat Domisili</td>
                  <td className="border border-black px-2.5 py-1.5">{registration.address}</td>
                </tr>
                <tr>
                  <td className="border border-black px-2.5 py-1.5">Skor / Nilai Seleksi</td>
                  <td className="border border-black px-2.5 py-1.5 font-mono font-bold">{registration.score}</td>
                </tr>
                <tr>
                  <td className="border border-black px-2.5 py-1.5">Status Verifikasi</td>
                  <td className="border border-black px-2.5 py-1.5 font-bold">{registration.status}</td>
                </tr>
              </tbody>
            </table>
            <div className="w-28 h-36 border border-black shrink-0 overflow-hidden">
              <img
                src={registration.docPhotoUrl || ASSET_IMAGES.studentPhoto}
                alt={registration.fullName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="border border-black p-3 mb-6">
            <p className="font-bold mb-1">Kelengkapan Berkas Lampiran:</p>
            <div className="grid grid-cols-2 gap-1 text-[11px]">
              <span>[ {registration.docPhotoUrl ? '✓' : ' '} ] Pas Foto 3x4</span>
              <span>[ {registration.docKkUrl ? '✓' : ' '} ] Kartu Keluarga (KK)</span>
              <span>[ {registration.docAktaUrl ? '✓' : ' '} ] Akta Kelahiran</span>
              <span>[ {registration.docSklUrl ? '✓' : ' '} ] Ijazah / SKL</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 mt-8 text-center">
            <div>
              <p>Orang Tua / Calon Peserta Didik</p>
              <div className="h-16" />
              <p className="font-bold underline">{registration.parentName || registration.fullName}</p>
            </div>
            <div>
              <p>Petugas Verifikator PPDB</p>
              <div className="h-16" />
              <p className="font-bold underline">{registration.verifiedBy || schoolSettings.archivistName}</p>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
