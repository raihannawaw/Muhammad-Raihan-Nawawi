import React from 'react';
import { Printer, X } from 'lucide-react';
import { ASSET_IMAGES } from '../../data/seedData';
import type {
  BankSoalContent,
  OfficialLetterContent,
  PerangkatAjarContent,
  SchoolSettings,
  TeacherPortfolio,
} from '../../types/edu';
import { normalizeNineSlides } from '../../utils/eduHelpers';

interface PortfolioPrintModalProps {
  portfolio: TeacherPortfolio;
  schoolSettings: SchoolSettings;
  onClose: () => void;
}

export function PortfolioPrintModal({
  portfolio,
  schoolSettings,
  onClose,
}: PortfolioPrintModalProps) {
  const renderSchoolKop = () => (
    <div className="flex items-center gap-4 border-b-2 border-slate-900 pb-3 mb-5">
      <img
        src={schoolSettings.logoUrl || ASSET_IMAGES.logo}
        alt="Logo Sekolah"
        referrerPolicy="no-referrer"
        className="w-16 h-16 object-contain shrink-0"
      />
      <div className="flex-1 text-center">
        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-600">
          Kementerian Pendidikan Dasar dan Menengah &middot; Dokumen Administrasi Resmi
        </p>
        <h2 className="text-lg font-extrabold uppercase tracking-tight text-slate-900 mt-0.5">
          {schoolSettings.schoolName}
        </h2>
        <p className="text-[11px] text-slate-700">
          NPSN: {schoolSettings.npsn} &middot; {schoolSettings.address}, {schoolSettings.city}
        </p>
        <p className="text-[10px] text-slate-600">
          Telp: {schoolSettings.phone} &middot; Email: {schoolSettings.email} &middot; {schoolSettings.website}
        </p>
      </div>
    </div>
  );

  const renderPerangkatAjar = (c: PerangkatAjarContent) => {
    const orderedSlides = normalizeNineSlides(c.slides, portfolio.topic);
    return (
      <div className="space-y-6 text-[12px] text-slate-900 leading-relaxed">
        {/* COVER ADMINISTRASI GURU */}
        <section className="border-2 border-slate-900 rounded-lg p-7 text-center space-y-5 print-break-inside-avoid">
          <img
            src={schoolSettings.logoUrl || ASSET_IMAGES.logo}
            alt="Logo Sekolah"
            referrerPolicy="no-referrer"
            className="w-20 h-20 object-contain mx-auto"
          />
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-600">
              ADMINISTRASI PERANGKAT PEMBELAJARAN KURIKULUM MERDEKA
            </p>
            <h3 className="text-xl font-extrabold uppercase mt-2 text-slate-900">
              {portfolio.title}
            </h3>
            <p className="text-sm font-semibold text-blue-800 mt-1">{portfolio.subject}</p>
          </div>
          <div className="max-w-md mx-auto border border-slate-300 rounded-lg p-4 text-left text-xs space-y-1.5 bg-slate-50">
            <p><strong>Jenjang / Kelas:</strong> {portfolio.educationLevel || 'SMA'} &middot; {portfolio.gradeLevel || '-'}</p>
            <p><strong>Topik / Materi Pokok:</strong> {portfolio.topic}</p>
            <p><strong>Alokasi Waktu:</strong> {portfolio.duration || '2 x 45 Menit'}</p>
            <p><strong>Model Pembelajaran:</strong> {portfolio.modelType || '-'}</p>
            <p><strong>Tahun Ajaran / Semester:</strong> {portfolio.academicYear} ({portfolio.semester})</p>
            <p><strong>Penyusun (Guru):</strong> {portfolio.teacherName}</p>
          </div>
          <div className="pt-2">
            <p className="text-sm font-bold uppercase">{schoolSettings.schoolName}</p>
            <p className="text-xs text-slate-600">{schoolSettings.city} &middot; NPSN {schoolSettings.npsn}</p>
          </div>
        </section>

        {/* CP, TP & ATP */}
        <section className="space-y-3">
          <h4 className="text-sm font-bold uppercase border-b border-slate-400 pb-1">
            A. Identitas &amp; Pemetaan CP, TP, dan ATP
          </h4>
          <p>
            <strong>Fase / Elemen:</strong> {c.identitas?.fase || '-'} / {c.identitas?.elemen || '-'}
          </p>
          <p>
            <strong>Profil Pelajar Pancasila:</strong>{' '}
            {(c.identitas?.profilPelajarPancasila || []).join(', ') || '-'}
          </p>
          <p>
            <strong>Capaian Pembelajaran (CP):</strong> {c.cpTpAtp?.capaianPembelajaran || '-'}
          </p>
          <div>
            <p className="font-bold mb-1">Tujuan Pembelajaran (TP):</p>
            <ul className="list-disc ml-5 space-y-0.5">
              {(c.cpTpAtp?.tujuanPembelajaran || []).map((tp, i) => (
                <li key={i}>{tp}</li>
              ))}
            </ul>
          </div>
          {(c.cpTpAtp?.alurTujuanPembelajaran || []).length > 0 && (
            <table className="w-full border-collapse border border-slate-400 text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-400 p-1.5 text-left">Tahap</th>
                  <th className="border border-slate-400 p-1.5 text-left">Kode TP</th>
                  <th className="border border-slate-400 p-1.5 text-left">Materi Pokok</th>
                  <th className="border border-slate-400 p-1.5 text-center">JP</th>
                  <th className="border border-slate-400 p-1.5 text-left">Dimensi Profil</th>
                </tr>
              </thead>
              <tbody>
                {c.cpTpAtp.alurTujuanPembelajaran.map((row, idx) => (
                  <tr key={idx}>
                    <td className="border border-slate-400 p-1.5 font-semibold">{row.tahap}</td>
                    <td className="border border-slate-400 p-1.5">{row.tp}</td>
                    <td className="border border-slate-400 p-1.5">{row.materiPokok}</td>
                    <td className="border border-slate-400 p-1.5 text-center">{row.alokasiJp}</td>
                    <td className="border border-slate-400 p-1.5">{row.dimensiProfil}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* PROTA & PROMES */}
        <section className="space-y-3 print-break-inside-avoid">
          <h4 className="text-sm font-bold uppercase border-b border-slate-400 pb-1">
            B. Program Tahunan (Prota) &amp; Program Semester (Promes)
          </h4>
          {(c.prota || []).length > 0 && (
            <table className="w-full border-collapse border border-slate-400 text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-400 p-1.5 text-left">Semester</th>
                  <th className="border border-slate-400 p-1.5 text-left">Topik / Lingkup Materi</th>
                  <th className="border border-slate-400 p-1.5 text-center">Alokasi</th>
                  <th className="border border-slate-400 p-1.5 text-left">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {c.prota.map((row, idx) => (
                  <tr key={idx}>
                    <td className="border border-slate-400 p-1.5">{row.semester}</td>
                    <td className="border border-slate-400 p-1.5 font-medium">{row.topikUtama}</td>
                    <td className="border border-slate-400 p-1.5 text-center">{row.alokasiJp}</td>
                    <td className="border border-slate-400 p-1.5">{row.keterangan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {(c.promes || []).length > 0 && (
            <table className="w-full border-collapse border border-slate-400 text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-400 p-1.5 text-left">Bulan / Minggu</th>
                  <th className="border border-slate-400 p-1.5 text-left">Subtopik</th>
                  <th className="border border-slate-400 p-1.5 text-center">JP</th>
                  <th className="border border-slate-400 p-1.5 text-left">Metode</th>
                </tr>
              </thead>
              <tbody>
                {c.promes.map((row, idx) => (
                  <tr key={idx}>
                    <td className="border border-slate-400 p-1.5">
                      {row.bulan} ({row.mingguKe})
                    </td>
                    <td className="border border-slate-400 p-1.5">{row.topikSubtopik}</td>
                    <td className="border border-slate-400 p-1.5 text-center">{row.alokasiJp}</td>
                    <td className="border border-slate-400 p-1.5">{row.metode}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* MODUL AJAR & BAHAN AJAR */}
        <section className="space-y-2.5">
          <h4 className="text-sm font-bold uppercase border-b border-slate-400 pb-1">
            C. Modul Ajar / RPM &amp; Bahan Ajar
          </h4>
          <p><strong>Pemahaman Bermakna:</strong> {c.modulAjar?.pemahamanBermakna || '-'}</p>
          <p><strong>Kegiatan Pendahuluan:</strong> {c.modulAjar?.pendahuluan || '-'}</p>
          <p><strong>Kegiatan Inti:</strong> {c.modulAjar?.inti || '-'}</p>
          <p><strong>Kegiatan Penutup:</strong> {c.modulAjar?.penutup || '-'}</p>
          <p><strong>Asesmen:</strong> Diagnostik: {c.modulAjar?.asesmenDiagnostik || '-'} | Formatif: {c.modulAjar?.asesmenFormatif || '-'} | Sumatif: {c.modulAjar?.asesmenSumatif || '-'}</p>
          <p><strong>Bahan Ajar Ringkas:</strong> {c.modulAjar?.bahanAjarRingkas || '-'}</p>
          <p><strong>LKPD / Tugas Siswa:</strong> {c.modulAjar?.lkpdTugas || '-'}</p>
        </section>

        {/* 9 SLIDES SUMMARY */}
        <section className="space-y-2 print-break-inside-avoid">
          <h4 className="text-sm font-bold uppercase border-b border-slate-400 pb-1">
            D. Kerangka Slide Presentasi 9 Tahap Pembelajaran
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
            {orderedSlides.map((s) => (
              <div key={s.stageNumber} className="border border-slate-300 rounded p-2">
                <p className="font-bold text-slate-900">
                  {s.stageNumber}. {s.stageTitle}: {s.headline}
                </p>
                <ul className="list-disc ml-4 mt-1 text-slate-700">
                  {s.bulletPoints.slice(0, 3).map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* SIGNATURES */}
        <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs print-break-inside-avoid">
          <div>
            <p>Mengetahui,</p>
            <p className="font-semibold">Kepala Sekolah</p>
            <div className="h-14" />
            <p className="font-bold underline">{schoolSettings.principalName}</p>
            <p className="text-[11px] text-slate-600">NIP. {schoolSettings.principalNip || '-'}</p>
          </div>
          <div>
            <p>
              {schoolSettings.city || 'Jakarta'}, TA {portfolio.academicYear}
            </p>
            <p className="font-semibold">Guru Pengampu Mata Pelajaran</p>
            <div className="h-14" />
            <p className="font-bold underline">{portfolio.teacherName}</p>
            <p className="text-[11px] text-slate-600">Pendidik {schoolSettings.schoolName}</p>
          </div>
        </div>
      </div>
    );
  };

  const renderBankSoal = (b: BankSoalContent) => (
    <div className="space-y-5 text-[12px] text-slate-900 leading-relaxed">
      {renderSchoolKop()}
      <div className="border border-slate-300 rounded-lg p-3.5 bg-slate-50 grid grid-cols-2 gap-2 text-xs">
        <p><strong>Judul Asesmen:</strong> {portfolio.title}</p>
        <p><strong>Mata Pelajaran:</strong> {portfolio.subject}</p>
        <p><strong>Jenjang / Kelas:</strong> {portfolio.educationLevel || 'SMA'} / {portfolio.gradeLevel || '-'}</p>
        <p><strong>Kesulitan / Periode:</strong> {portfolio.difficulty || 'HOTS'} &middot; TA {portfolio.academicYear} ({portfolio.semester})</p>
      </div>

      {b.kisiKisi && b.kisiKisi.length > 0 && (
        <section className="space-y-2">
          <h4 className="text-xs font-bold uppercase text-slate-800">A. Kisi-Kisi Soal</h4>
          <table className="w-full border-collapse border border-slate-400 text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-400 p-1.5 w-10 text-center">No</th>
                <th className="border border-slate-400 p-1.5 text-left">Indikator Soal</th>
                <th className="border border-slate-400 p-1.5 text-center">Level</th>
                <th className="border border-slate-400 p-1.5 text-center">Bentuk</th>
                <th className="border border-slate-400 p-1.5 text-center">Kesulitan</th>
              </tr>
            </thead>
            <tbody>
              {b.kisiKisi.map((k, idx) => (
                <tr key={idx}>
                  <td className="border border-slate-400 p-1.5 text-center">{k.no || idx + 1}</td>
                  <td className="border border-slate-400 p-1.5">{k.indikator}</td>
                  <td className="border border-slate-400 p-1.5 text-center">{k.levelKognitif}</td>
                  <td className="border border-slate-400 p-1.5 text-center">{k.bentukSoal}</td>
                  <td className="border border-slate-400 p-1.5 text-center">{k.tingkatKesulitan}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {b.soalPg && b.soalPg.length > 0 && (
        <section className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase text-slate-800">B. Soal Pilihan Ganda</h4>
          {b.soalPg.map((q, idx) => (
            <div key={idx} className="print-break-inside-avoid">
              <p className="font-medium">
                {idx + 1}. {q.question}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0.5 ml-4 mt-1">
                {q.options.map((opt, oi) => (
                  <p key={oi}>
                    {String.fromCharCode(65 + oi)}. {opt}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {b.soalEsai && b.soalEsai.length > 0 && (
        <section className="space-y-2">
          <h4 className="text-xs font-bold uppercase text-slate-800">C. Soal Uraian / Esai</h4>
          {b.soalEsai.map((e, idx) => (
            <p key={idx} className="print-break-inside-avoid">
              {idx + 1}. {e.question} <span className="text-slate-600">(Skor maks: {e.maxScore})</span>
            </p>
          ))}
        </section>
      )}

      <section className="border-t border-slate-400 pt-3 space-y-1.5 print-break-inside-avoid">
        <h4 className="text-xs font-bold uppercase text-slate-800">D. Kunci Jawaban &amp; Pedoman Penskoran</h4>
        {b.soalPg?.map((q, idx) => (
          <p key={idx} className="text-[11px]">
            <strong>No. {idx + 1}:</strong> {String.fromCharCode(65 + (q.correctIndex || 0))} &mdash; {q.explanation}
          </p>
        ))}
        {b.soalEsai?.map((e, idx) => (
          <p key={idx} className="text-[11px]">
            <strong>Esai {idx + 1}:</strong> {e.rubricAnswer}
          </p>
        ))}
        <p className="text-[11px] pt-1"><strong>Pedoman Penskoran:</strong> {b.pedomanPenskoran}</p>
      </section>
    </div>
  );

  const renderSuratResmi = (l: OfficialLetterContent) => (
    <div className="space-y-5 text-[13px] text-slate-900 leading-relaxed">
      {renderSchoolKop()}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div className="space-y-0.5">
          <p><strong>Nomor</strong> : {l.nomorSuratSaran || '-'}</p>
          <p><strong>Lampiran</strong> : {l.lampiran || '-'}</p>
          <p><strong>Perihal</strong> : <strong>{l.hal || portfolio.title}</strong></p>
        </div>
        <div className="sm:text-right text-xs">
          <p>{schoolSettings.city || 'Jakarta'}, 26 November 2026</p>
        </div>
      </div>

      <div className="whitespace-pre-line text-xs font-medium">
        {l.tujuanSurat}
      </div>

      <p className="text-justify">{l.paragrafPembuka}</p>

      {l.detailAgenda && l.detailAgenda.length > 0 && (
        <table className="ml-4 text-xs border-collapse">
          <tbody>
            {l.detailAgenda.map((item, i) => (
              <tr key={i}>
                <td className="py-0.5 pr-4 font-semibold align-top">{item.label}</td>
                <td className="py-0.5 pr-2 align-top">:</td>
                <td className="py-0.5">{item.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p className="text-justify">{l.paragrafIsi}</p>
      <p className="text-justify">{l.paragrafPenutup}</p>

      <div className="flex justify-end pt-6 print-break-inside-avoid">
        <div className="w-64 text-left text-xs">
          <p>{l.jabatanPenandatangan || 'Kepala Sekolah'},</p>
          <div className="h-16" />
          <p className="font-bold underline">{schoolSettings.principalName}</p>
          <p className="text-slate-600">NIP. {schoolSettings.principalNip || '-'}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau Cetak PDF ${portfolio.title}`}
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden my-auto">
        <div className="no-print px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-bold truncate">Pratinjau Cetak PDF A4 &mdash; {portfolio.portfolioType}</h3>
            <p className="text-xs text-slate-300 truncate">{portfolio.title}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF A4
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau cetak"
              className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="print-sheet p-6 sm:p-10 max-h-[82vh] overflow-y-auto print:max-h-none print:overflow-visible bg-white">
          {portfolio.portfolioType === 'Perangkat Ajar' &&
            renderPerangkatAjar(portfolio.content as PerangkatAjarContent)}
          {portfolio.portfolioType === 'Bank Soal AI' &&
            renderBankSoal(portfolio.content as BankSoalContent)}
          {portfolio.portfolioType === 'Surat Resmi' &&
            renderSuratResmi(portfolio.content as OfficialLetterContent)}
        </div>
      </div>
    </div>
  );
}
