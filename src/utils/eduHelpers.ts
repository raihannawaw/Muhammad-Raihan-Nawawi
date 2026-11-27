import type {
  AiMcqItem,
  AttendanceRecord,
  BankSoalContent,
  HabitLog,
  OfficialLetterContent,
  PerangkatAjarContent,
  PpdbRegistration,
  PpdbStatus,
  PpdbTrack,
  QuizQuestion,
  SchoolSettings,
  SlideStageItem,
  SppBill,
  Student,
  TeacherPortfolio,
} from '../types/edu';

/**
 * Menghitung persentase kelengkapan data Buku Induk Siswa (0 - 100).
 * Menggunakan 24 field kunci di 7 bagian utama Buku Induk.
 */
export function calculateStudentCompleteness(student: Partial<Student>): number {
  const fields: Array<boolean> = [
    Boolean(student.photoUrl && student.photoUrl.trim().length > 0),
    Boolean(student.nis && student.nis.trim().length > 0),
    Boolean(student.nisn && student.nisn.trim().length > 0),
    Boolean(student.nik && student.nik.trim().length > 0),
    Boolean(student.fullName && student.fullName.trim().length > 0),
    Boolean(student.gender),
    Boolean(student.birthPlace && student.birthPlace.trim().length > 0),
    Boolean(student.birthDate && student.birthDate.trim().length > 0),
    Boolean(student.religion && student.religion.trim().length > 0),
    Boolean(student.address && student.address.trim().length > 0),
    Boolean(student.city && student.city.trim().length > 0),
    Boolean(student.phone && student.phone.trim().length > 0),
    Boolean(student.email && student.email.trim().length > 0),
    Boolean(student.bloodType && student.bloodType.trim().length > 0),
    Boolean(student.heightCm && student.heightCm.trim().length > 0),
    Boolean(student.weightKg && student.weightKg.trim().length > 0),
    Boolean(student.previousSchool && student.previousSchool.trim().length > 0),
    Boolean(student.prevDiplomaNo && student.prevDiplomaNo.trim().length > 0),
    Boolean(student.fatherName && student.fatherName.trim().length > 0),
    Boolean(student.fatherJob && student.fatherJob.trim().length > 0),
    Boolean(student.motherName && student.motherName.trim().length > 0),
    Boolean(student.parentPhone && student.parentPhone.trim().length > 0),
    Boolean(student.hobbies && student.hobbies.trim().length > 0),
    Boolean(student.className && student.className.trim().length > 0),
  ];

  const filledCount = fields.filter(Boolean).length;
  return Math.round((filledCount / fields.length) * 100);
}

export function clampScore(val: number): number {
  return Math.max(0, Math.min(100, Number.isFinite(val) ? val : 0));
}

/**
 * Menghitung nilai akhir berbobot (30% Tugas, 30% UTS, 40% UAS).
 */
export function calculateFinalGrade(taskScore: number, midtermScore: number, finalScore: number): number {
  const weighted = clampScore(taskScore) * 0.3 + clampScore(midtermScore) * 0.3 + clampScore(finalScore) * 0.4;
  return Math.round(weighted * 10) / 10;
}

/**
 * Menghitung rata-rata Formatif (F1-F4) dengan mengabaikan nilai kosong/null jika hanya sebagian diisi, atau rata-rata 4 nilai.
 */
export function calculateFormativeAverage(f1: number, f2: number, f3: number, f4: number): number {
  const vals = [f1, f2, f3, f4].map((v) => clampScore(v));
  const avg = (vals[0] + vals[1] + vals[2] + vals[3]) / 4;
  return Math.round(avg * 10) / 10;
}

/**
 * Menghitung Nilai Akhir (NA) E-Raport Kurikulum Merdeka:
 * 40% Rata-rata Formatif (F1-F4) + 25% PTS + 35% PAS.
 */
export function calculateRaportFinalGrade(
  f1: number,
  f2: number,
  f3: number,
  f4: number,
  pts: number,
  pas: number
): { formativeAvg: number; finalGrade: number; predicate: string } {
  const formativeAvg = calculateFormativeAverage(f1, f2, f3, f4);
  const weighted = formativeAvg * 0.4 + clampScore(pts) * 0.25 + clampScore(pas) * 0.35;
  const finalGrade = Math.round(weighted * 10) / 10;
  return {
    formativeAvg,
    finalGrade,
    predicate: getGradePredicate(finalGrade),
  };
}

export function getGradePredicate(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  return 'D';
}

export function generateCompetencyDescription(
  subject: string,
  finalGrade: number,
  predicate?: string
): string {
  const pred = predicate || getGradePredicate(finalGrade);
  const subj = subject.trim() || 'mata pelajaran ini';
  if (pred === 'A') {
    return `Menunjukkan penguasaan sangat baik dalam memahami konsep, analisis kritis, serta penerapan materi ${subj} secara mandiri dan konsisten.`;
  }
  if (pred === 'B') {
    return `Menunjukkan penguasaan baik pada capaian pembelajaran ${subj} dan mampu menyelesaikan evaluasi dengan tepat.`;
  }
  if (pred === 'C') {
    return `Cukup memahami konsep dasar ${subj}, namun perlu pendalaman lebih lanjut pada latihan pemecahan masalah terstruktur.`;
  }
  return `Memerlukan bimbingan intensif dan penguatan pemahaman materi dasar ${subj} agar mencapai ketuntasan belajar.`;
}

export function getFaseByLevel(classNameOrLevel: string): 'Fase E' | 'Fase F' {
  const upper = (classNameOrLevel || '').trim().toUpperCase();
  if (upper.startsWith('XII') || upper.startsWith('XI') || upper.includes('FASE F')) {
    return 'Fase F';
  }
  return 'Fase E';
}

export function sanitizeFirestoreId(raw: string): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return (cleaned || 'doc').slice(0, 100);
}

/**
 * Mengembalikan daftar tanggal YYYY-MM-DD dari startDate sampai endDate (inklusif, maks maxDays hari).
 */
export function getDateRange(startDate: string, endDate?: string, maxDays = 14): string[] {
  if (!startDate) return [];
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${(endDate && endDate >= startDate ? endDate : startDate)}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [startDate];

  const dates: string[] = [];
  const cursor = new Date(start);
  while (cursor <= end && dates.length < maxDays) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

export interface MonthlyAttendanceSummaryRow {
  studentId: string;
  nis: string;
  studentName: string;
  className: string;
  hadir: number;
  izin: number;
  sakit: number;
  alpa: number;
  total: number;
  percentage: number;
}

export function summarizeMonthlyAttendance(
  students: Student[],
  records: AttendanceRecord[],
  yearMonth: string
): MonthlyAttendanceSummaryRow[] {
  return students.map((st) => {
    const studentRecs = records.filter(
      (r) => r.studentId === st.id && (!yearMonth || r.date.startsWith(yearMonth))
    );
    const hadir = studentRecs.filter((r) => r.status === 'Hadir').length;
    const izin = studentRecs.filter((r) => r.status === 'Izin').length;
    const sakit = studentRecs.filter((r) => r.status === 'Sakit').length;
    const alpa = studentRecs.filter((r) => r.status === 'Alpa').length;
    const total = studentRecs.length;
    const percentage = total > 0 ? Math.round((hadir / total) * 100) : 100;
    return {
      studentId: st.id,
      nis: st.nis,
      studentName: st.fullName,
      className: st.className,
      hadir,
      izin,
      sakit,
      alpa,
      total,
      percentage,
    };
  });
}

/**
 * Menghasilkan matriks boolean deterministik ukuran size x size untuk visualisasi QR Kartu Siswa
 * lengkap dengan 3 finder pattern di pojok kiri atas, kanan atas, dan kiri bawah.
 */
export function generateQrMatrix(code: string, size = 21): boolean[][] {
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        if (r0 + r < size && c0 + c < size) {
          grid[r0 + r][c0 + c] = isBorder || isCenter;
        }
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < code.length; i += 1) {
    hash ^= code.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      hash ^= (r * 31 + c * 17 + 7) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 0) % 2 === 0;
    }
  }
  return grid;
}

export interface LmsProgressCsvRow {
  studentName: string;
  className: string;
  quizTitle: string;
  subject: string;
  score: number;
  academicYear: string;
  semester: string;
}

export function buildLmsProgressCsv(rows: LmsProgressCsvRow[]): string {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const header = ['Nama Siswa', 'Kelas', 'Evaluasi/Kuis', 'Mata Pelajaran', 'Skor', 'Tahun Ajaran', 'Semester'];
  const lines = [
    header.map(escapeCell).join(','),
    ...rows.map((r) =>
      [r.studentName, r.className, r.quizTitle, r.subject, r.score, r.academicYear, r.semester]
        .map(escapeCell)
        .join(',')
    ),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}

export function calculateAttendancePercentage(records: AttendanceRecord[]): number {
  if (records.length === 0) return 100;
  const presentCount = records.filter((r) => r.status === 'Hadir').length;
  return Math.round((presentCount / records.length) * 100);
}

export function calculateHabitScore(habit: Pick<
  HabitLog,
  'bangunPagi' | 'beribadah' | 'berolahraga' | 'makanSehat' | 'gemarBelajar' | 'bermasyarakat' | 'tidurCepat'
>): number {
  const checks = [
    habit.bangunPagi,
    habit.beribadah,
    habit.berolahraga,
    habit.makanSehat,
    habit.gemarBelajar,
    habit.bermasyarakat,
    habit.tidurCepat,
  ];
  return checks.filter(Boolean).length;
}

export function summarizeSppStats(bills: SppBill[]) {
  const totalAmount = bills.reduce((sum, b) => sum + (b.amount || 0), 0);
  const paidBills = bills.filter((b) => b.status === 'Lunas');
  const pendingBills = bills.filter((b) => b.status === 'Menunggu Verifikasi');
  const unpaidBills = bills.filter((b) => b.status === 'Belum Bayar' || b.status === 'Ditolak');

  const paidAmount = paidBills.reduce((sum, b) => sum + (b.amount || 0), 0);
  const unpaidAmount = totalAmount - paidAmount;
  const collectionRate = totalAmount > 0 ? Math.round((paidAmount / totalAmount) * 100) : 0;

  return {
    totalBills: bills.length,
    paidCount: paidBills.length,
    pendingCount: pendingBills.length,
    unpaidCount: unpaidBills.length,
    totalAmount,
    paidAmount,
    unpaidAmount,
    collectionRate,
  };
}

export function summarizePpdbStats(regs: PpdbRegistration[]) {
  const byStatus: Record<PpdbStatus, number> = {
    Menunggu: 0,
    Terverifikasi: 0,
    Diterima: 0,
    Cadangan: 0,
    Ditolak: 0,
  };
  const byTrack: Record<PpdbTrack, number> = {
    Zonasi: 0,
    Afirmasi: 0,
    Prestasi: 0,
    Perpindahan: 0,
  };

  for (const r of regs) {
    if (byStatus[r.status] !== undefined) byStatus[r.status] += 1;
    if (byTrack[r.track] !== undefined) byTrack[r.track] += 1;
  }

  return {
    total: regs.length,
    byStatus,
    byTrack,
  };
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatDateId(isoDate: string): string {
  if (!isoDate) return '-';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

/**
 * Mengompresi gambar unggahan user menjadi data URL ringkas agar aman disimpan di Firestore (< 400KB).
 */
export function compressImageFile(file: File, maxWidth = 720, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak didukung browser ini.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length > 380000) {
          resolve(canvas.toDataURL('image/jpeg', 0.55));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const NINE_SLIDE_STAGES: ReadonlyArray<{ stageNumber: number; stageTitle: string }> = [
  { stageNumber: 1, stageTitle: 'Pembuka' },
  { stageNumber: 2, stageTitle: 'Tujuan' },
  { stageNumber: 3, stageTitle: 'Pemantik' },
  { stageNumber: 4, stageTitle: 'Materi Inti' },
  { stageNumber: 5, stageTitle: 'Aktivitas Siswa' },
  { stageNumber: 6, stageTitle: 'Contoh' },
  { stageNumber: 7, stageTitle: 'Kesimpulan' },
  { stageNumber: 8, stageTitle: 'Refleksi' },
  { stageNumber: 9, stageTitle: 'Penutup' },
];

export function normalizeNineSlides(
  slides: Partial<SlideStageItem>[] | undefined,
  topic = 'Materi Pembelajaran'
): SlideStageItem[] {
  const input = Array.isArray(slides) ? slides : [];
  return NINE_SLIDE_STAGES.map((stage, idx) => {
    const found =
      input.find((s) => Number(s?.stageNumber) === stage.stageNumber) ||
      input[idx] ||
      {};
    const bullets = Array.isArray(found.bulletPoints)
      ? found.bulletPoints.map((b) => String(b || '').trim()).filter(Boolean)
      : [];
    return {
      stageNumber: stage.stageNumber,
      stageTitle: stage.stageTitle,
      headline: String(found.headline || `${stage.stageTitle}: ${topic}`).trim(),
      bulletPoints:
        bullets.length > 0 ? bullets : [`Poin pembahasan tahap ${stage.stageTitle} untuk topik ${topic}.`],
      visualIdea: String(found.visualIdea || 'Diagram konsep & ilustrasi pendukung pembelajaran.').trim(),
      teacherNotes: String(found.teacherNotes || `Pandu siswa pada tahap ${stage.stageTitle}.`).trim(),
    };
  });
}

export function mapAiBankSoalToLmsQuestions(soalPg: AiMcqItem[] | undefined): QuizQuestion[] {
  if (!Array.isArray(soalPg)) return [];
  return soalPg
    .slice(0, 20)
    .filter((item) => item && typeof item.question === 'string' && item.question.trim().length > 0)
    .map((item) => {
      const cleanOpts = (Array.isArray(item.options) ? item.options : [])
        .map((o) => String(o ?? '').trim())
        .filter(Boolean)
        .slice(0, 4);
      while (cleanOpts.length < 4) {
        cleanOpts.push(`Opsi ${String.fromCharCode(65 + cleanOpts.length)}`);
      }
      const idx = Number.isInteger(item.correctIndex)
        ? Math.max(0, Math.min(cleanOpts.length - 1, item.correctIndex))
        : 0;
      return {
        question: item.question.trim(),
        options: cleanOpts,
        correctIndex: idx,
      };
    });
}

export function formatPortfolioPlainText(
  portfolio: TeacherPortfolio,
  schoolSettings?: Pick<SchoolSettings, 'schoolName' | 'npsn' | 'principalName'>
): string {
  const header = [
    schoolSettings?.schoolName ? schoolSettings.schoolName.toUpperCase() : 'EDU ADMIN',
    `${portfolio.portfolioType.toUpperCase()} — ${portfolio.title}`,
    `Mata Pelajaran: ${portfolio.subject} | Kelas: ${portfolio.gradeLevel || '-'} | Topik: ${portfolio.topic}`,
    `TA ${portfolio.academicYear} (${portfolio.semester}) | Guru: ${portfolio.teacherName}`,
    '====================================================',
  ].join('\n');

  if (portfolio.portfolioType === 'Perangkat Ajar') {
    const c = portfolio.content as PerangkatAjarContent;
    const tps = (c.cpTpAtp?.tujuanPembelajaran || []).map((t, i) => `  ${i + 1}. ${t}`).join('\n');
    const slidesTxt = normalizeNineSlides(c.slides, portfolio.topic)
      .map((s) => `  [${s.stageNumber}. ${s.stageTitle}] ${s.headline}\n    - ${s.bulletPoints.join('\n    - ')}`)
      .join('\n');
    return [
      header,
      `FASE / ELEMEN: ${c.identitas?.fase || '-'} / ${c.identitas?.elemen || '-'}`,
      `CAPAIAN PEMBELAJARAN:\n${c.cpTpAtp?.capaianPembelajaran || '-'}`,
      `TUJUAN PEMBELAJARAN:\n${tps || '-'}`,
      `MODUL AJAR / KEGIATAN PEMBELAJARAN:\n- Pendahuluan: ${c.modulAjar?.pendahuluan || '-'}\n- Inti: ${c.modulAjar?.inti || '-'}\n- Penutup: ${c.modulAjar?.penutup || '-'}`,
      `BAHAN AJAR & LKPD:\n${c.modulAjar?.bahanAjarRingkas || '-'}\nLKPD: ${c.modulAjar?.lkpdTugas || '-'}`,
      `SLIDE PRESENTASI (9 TAHAP):\n${slidesTxt}`,
    ].join('\n\n');
  }

  if (portfolio.portfolioType === 'Bank Soal AI') {
    const b = portfolio.content as BankSoalContent;
    const pg = (b.soalPg || [])
      .map(
        (q, i) =>
          `${i + 1}. ${q.question}\n` +
          q.options.map((opt, oi) => `   ${String.fromCharCode(65 + oi)}. ${opt}`).join('\n') +
          `\n   Kunci: ${String.fromCharCode(65 + (q.correctIndex || 0))} — ${q.explanation || ''}`
      )
      .join('\n\n');
    const esai = (b.soalEsai || [])
      .map((e, i) => `Esai ${i + 1}. ${e.question}\n   Rubrik (${e.maxScore} poin): ${e.rubricAnswer}`)
      .join('\n\n');
    return [
      header,
      `RINGKASAN ASESMEN: ${b.ringkasanAsesmen || '-'}`,
      pg ? `SOAL PILIHAN GANDA:\n${pg}` : '',
      esai ? `SOAL ESAI:\n${esai}` : '',
      `PEDOMAN PENSKORAN:\n${b.pedomanPenskoran || '-'}`,
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  const l = portfolio.content as OfficialLetterContent;
  const agenda = (l.detailAgenda || []).map((d) => `  ${d.label}: ${d.value}`).join('\n');
  return [
    header,
    `Nomor: ${l.nomorSuratSaran || '-'}`,
    `Lampiran: ${l.lampiran || '-'}`,
    `Hal: ${l.hal || portfolio.title}`,
    `Kepada Yth. ${l.tujuanSurat || '-'}`,
    l.paragrafPembuka || '',
    agenda,
    l.paragrafIsi || '',
    l.paragrafPenutup || '',
    `Hormat kami,\n${l.jabatanPenandatangan || 'Kepala Sekolah'}\n${schoolSettings?.principalName || ''}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function buildSlidesExportHtml(
  title: string,
  subtitle: string,
  slides: SlideStageItem[]
): string {
  const esc = (s: string) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const ordered = normalizeNineSlides(slides, title);
  const cards = ordered
    .map(
      (s) => `<section class="slide">
  <div class="badge">Tahap ${s.stageNumber} / 9 &middot; ${esc(s.stageTitle)}</div>
  <h2>${esc(s.headline)}</h2>
  <ul>${s.bulletPoints.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
  <div class="notes"><strong>Catatan Guru:</strong> ${esc(s.teacherNotes || '-')}</div>
</section>`
    )
    .join('\n');
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>${esc(title)} — Slide Pembelajaran</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 32px; }
  header { max-width: 960px; margin: 0 auto 28px; border-bottom: 1px solid #334155; padding-bottom: 16px; }
  h1 { margin: 0 0 6px; font-size: 26px; }
  .sub { color: #94a3b8; font-size: 14px; }
  .slide { max-width: 960px; margin: 0 auto 24px; background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 28px; page-break-inside: avoid; }
  .badge { display: inline-block; background: #2563eb; color: #fff; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 6px; margin-bottom: 12px; }
  h2 { margin: 0 0 14px; font-size: 22px; color: #fff; }
  ul { margin: 0 0 16px; padding-left: 20px; line-height: 1.7; color: #e2e8f0; }
  .notes { font-size: 13px; color: #cbd5e1; background: #0f172a; padding: 12px 14px; border-radius: 10px; border: 1px solid #334155; }
  @media print { body { background: #fff; color: #0f172a; } .slide { background: #fff; border-color: #cbd5e1; color: #0f172a; } h2, ul, .notes { color: #0f172a; background: #f8fafc; } }
</style>
</head>
<body>
<header><h1>${esc(title)}</h1><div class="sub">${esc(subtitle)}</div></header>
${cards}
</body>
</html>`;
}

