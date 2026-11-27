import React from 'react';
import { Printer, X } from 'lucide-react';
import type { SchoolSettings, Student } from '../../types/edu';
import { ASSET_IMAGES } from '../../data/seedData';
import { formatDateId } from '../../utils/eduHelpers';

interface BukuIndukPrintModalProps {
  student: Student;
  schoolSettings: SchoolSettings;
  onClose: () => void;
}

export function BukuIndukPrintModal({ student, schoolSettings, onClose }: BukuIndukPrintModalProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau Cetak Buku Induk ${student.fullName}`}
      className="fixed inset-0 z-50 bg-slate-950/70 flex flex-col items-center justify-start p-4 overflow-y-auto print:static print:bg-white print:p-0"
    >
      {/* Print Toolbar */}
      <div className="no-print w-full max-w-[210mm] bg-white border border-slate-200 rounded-xl px-5 py-3 mb-4 flex items-center justify-between shadow-sm">
        <div>
          <p className="text-sm font-bold text-slate-900">Lembar Buku Induk Siswa (Format A4 Resmi)</p>
          <p className="text-xs text-slate-500">
            {student.fullName} &middot; NIS: {student.nis}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0F172A] text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
          >
            <Printer className="w-4 h-4" />
            Cetak / Simpan PDF (A4)
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau cetak"
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* A4 Sheet */}
      <article className="print-sheet bg-white w-full max-w-[210mm] p-8 sm:p-10 border border-slate-300 shadow-md text-black text-[11px] leading-snug">
        {/* Kop Sekolah */}
        <header className="flex items-center gap-4 pb-3 border-b-[3px] border-double border-black">
          <img
            src={schoolSettings.logoUrl || ASSET_IMAGES.logo}
            alt="Logo Sekolah"
            referrerPolicy="no-referrer"
            className="w-16 h-16 object-contain shrink-0 mix-blend-multiply"
          />
          <div className="flex-1 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-wider">
              Pemerintah Provinsi &middot; Dinas Pendidikan
            </p>
            <h1 className="text-lg font-bold uppercase tracking-tight">{schoolSettings.schoolName}</h1>
            <p className="text-[10px]">
              NPSN: <span className="font-mono">{schoolSettings.npsn}</span> &middot; {schoolSettings.address},{' '}
              {schoolSettings.city}
            </p>
            <p className="text-[10px]">
              Telp: {schoolSettings.phone} &middot; Email: {schoolSettings.email}
            </p>
          </div>
          <div className="w-16 shrink-0" />
        </header>

        {/* Document Title & Pas Foto */}
        <div className="flex items-start justify-between gap-4 my-4">
          <div className="flex-1">
            <h2 className="text-sm font-bold uppercase underline">Lembar Buku Induk Peserta Didik</h2>
            <p className="text-[11px] mt-1">
              Nomor Induk Siswa (NIS): <strong className="font-mono">{student.nis}</strong> &middot; NISN:{' '}
              <strong className="font-mono">{student.nisn || '-'}</strong>
            </p>
            <p className="text-[11px]">
              Kelas / Rombel: <strong>{student.className}</strong> &middot; Tahun Ajaran:{' '}
              <strong>{student.academicYear}</strong>
            </p>
          </div>
          <div className="w-[26mm] h-[34mm] border border-black flex items-center justify-center overflow-hidden shrink-0">
            <img
              src={student.photoUrl || ASSET_IMAGES.studentPhoto}
              alt={`Foto ${student.fullName}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Biodata Tables */}
        <div className="space-y-3">
          <section className="print-break-inside-avoid">
            <h3 className="font-bold bg-slate-100 border border-black px-2 py-1 uppercase text-[10px]">
              A. Keterangan Pribadi Siswa
            </h3>
            <table className="w-full border-collapse border border-black">
              <tbody>
                <tr>
                  <td className="border border-black px-2 py-1 w-[38%]">1. Nama Lengkap</td>
                  <td className="border border-black px-2 py-1 font-semibold">{student.fullName}</td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">2. NIK</td>
                  <td className="border border-black px-2 py-1 font-mono">{student.nik || '-'}</td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">3. Jenis Kelamin</td>
                  <td className="border border-black px-2 py-1">
                    {student.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">4. Tempat, Tanggal Lahir</td>
                  <td className="border border-black px-2 py-1">
                    {student.birthPlace || '-'}, {formatDateId(student.birthDate)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">5. Agama / Kewarganegaraan</td>
                  <td className="border border-black px-2 py-1">
                    {student.religion || '-'} / {student.nationality || 'Indonesia'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">6. Anak ke- / Jumlah Saudara</td>
                  <td className="border border-black px-2 py-1">
                    {student.childOrder || '-'} dari {student.siblingsCount || '-'} bersaudara
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="print-break-inside-avoid">
            <h3 className="font-bold bg-slate-100 border border-black px-2 py-1 uppercase text-[10px]">
              B. Alamat, Kontak &amp; Kesehatan Jasmani
            </h3>
            <table className="w-full border-collapse border border-black">
              <tbody>
                <tr>
                  <td className="border border-black px-2 py-1 w-[38%]">1. Alamat Lengkap</td>
                  <td className="border border-black px-2 py-1">
                    {student.address || '-'} {student.rtRw ? `RT/RW ${student.rtRw}` : ''}{' '}
                    {student.village ? `Kel. ${student.village}` : ''} {student.district ? `Kec. ${student.district}` : ''}{' '}
                    {student.city}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">2. No. Telepon / Email</td>
                  <td className="border border-black px-2 py-1">
                    {student.phone || '-'} / {student.email || '-'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">3. Gol. Darah / Tinggi / Berat</td>
                  <td className="border border-black px-2 py-1">
                    {student.bloodType || '-'} / {student.heightCm || '-'} cm / {student.weightKg || '-'} kg
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">4. Riwayat Kesehatan / Kelainan</td>
                  <td className="border border-black px-2 py-1">
                    {student.medicalHistory || 'Sehat'} ({student.disabilityNotes || 'Tidak ada kelainan'})
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="print-break-inside-avoid">
            <h3 className="font-bold bg-slate-100 border border-black px-2 py-1 uppercase text-[10px]">
              C. Pendidikan Asal &amp; Keterangan Orang Tua / Wali
            </h3>
            <table className="w-full border-collapse border border-black">
              <tbody>
                <tr>
                  <td className="border border-black px-2 py-1 w-[38%]">1. Sekolah Asal &amp; No. Ijazah</td>
                  <td className="border border-black px-2 py-1">
                    {student.previousSchool || '-'} (No. {student.prevDiplomaNo || '-'})
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">2. Nama &amp; Pekerjaan Ayah</td>
                  <td className="border border-black px-2 py-1">
                    {student.fatherName || '-'} ({student.fatherJob || '-'})
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">3. Nama &amp; Pekerjaan Ibu</td>
                  <td className="border border-black px-2 py-1">
                    {student.motherName || '-'} ({student.motherJob || '-'})
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">4. Nama Wali / Telp. Orang Tua</td>
                  <td className="border border-black px-2 py-1">
                    {student.guardianName || '-'} / {student.parentPhone || '-'}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="print-break-inside-avoid">
            <h3 className="font-bold bg-slate-100 border border-black px-2 py-1 uppercase text-[10px]">
              D. Prestasi, Bakat &amp; Status Keberadaan
            </h3>
            <table className="w-full border-collapse border border-black">
              <tbody>
                <tr>
                  <td className="border border-black px-2 py-1 w-[38%]">1. Hobi / Bakat</td>
                  <td className="border border-black px-2 py-1">{student.hobbies || '-'}</td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">2. Catatan Prestasi</td>
                  <td className="border border-black px-2 py-1">
                    {student.achievements.length > 0 ? student.achievements.join('; ') : '-'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1">3. Status Keberadaan</td>
                  <td className="border border-black px-2 py-1 font-semibold">{student.statusKeberadaan}</td>
                </tr>
                {student.statusKeberadaan !== 'Aktif' && (
                  <>
                    <tr>
                      <td className="border border-black px-2 py-1">4. Tanggal Keluar / Tamat</td>
                      <td className="border border-black px-2 py-1">{formatDateId(student.exitDate)}</td>
                    </tr>
                    <tr>
                      <td className="border border-black px-2 py-1">5. Sekolah Tujuan / No. Ijazah</td>
                      <td className="border border-black px-2 py-1">
                        {student.destinationSchool || '-'} (Seri Ijazah: {student.diplomaSerialNo || '-'})
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </section>
        </div>

        {/* Signatures */}
        <footer className="print-break-inside-avoid grid grid-cols-2 gap-8 mt-8 pt-4 text-[11px]">
          <div className="text-center">
            <p>Mengetahui,</p>
            <p className="font-semibold">Kepala {schoolSettings.schoolName}</p>
            <div className="h-16" />
            <p className="font-bold underline">{schoolSettings.principalName}</p>
            <p className="font-mono text-[10px]">NIP. {schoolSettings.principalNip || '-'}</p>
          </div>
          <div className="text-center">
            <p>
              {schoolSettings.city},{' '}
              {new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date())}
            </p>
            <p className="font-semibold">Pengelola Buku Induk</p>
            <div className="h-16" />
            <p className="font-bold underline">{schoolSettings.archivistName || 'Petugas Tata Usaha'}</p>
            <p className="font-mono text-[10px]">NIP. {schoolSettings.archivistNip || '-'}</p>
          </div>
        </footer>
      </article>
    </div>
  );
}
