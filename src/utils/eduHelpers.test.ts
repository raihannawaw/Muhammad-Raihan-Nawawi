import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLmsProgressCsv,
  buildSlidesExportHtml,
  calculateAttendancePercentage,
  calculateFinalGrade,
  calculateFormativeAverage,
  calculateHabitScore,
  calculateRaportFinalGrade,
  calculateStudentCompleteness,
  formatPortfolioPlainText,
  generateCompetencyDescription,
  generateQrMatrix,
  getDateRange,
  getFaseByLevel,
  getGradePredicate,
  mapAiBankSoalToLmsQuestions,
  normalizeNineSlides,
  sanitizeFirestoreId,
  summarizeMonthlyAttendance,
  summarizePpdbStats,
  summarizeSppStats,
} from './eduHelpers';
import type {
  AttendanceRecord,
  OfficialLetterContent,
  PpdbRegistration,
  SppBill,
  Student,
  TeacherPortfolio,
} from '../types/edu';

test('calculateStudentCompleteness accurately computes percentage for partial and complete students', () => {
  assert.equal(calculateStudentCompleteness({}), 0);
  const half = calculateStudentCompleteness({
    photoUrl: 'a.jpg',
    nis: '1001',
    nisn: '0011223344',
    nik: '3201010101010001',
    fullName: 'Budi Santoso',
    gender: 'L',
    birthPlace: 'Bandung',
    birthDate: '2009-05-12',
    religion: 'Islam',
    address: 'Jl. Merdeka 1',
    city: 'Bandung',
    phone: '08123456789',
  });
  assert.equal(half, 50);

  const full = calculateStudentCompleteness({
    photoUrl: 'a.jpg',
    nis: '1001',
    nisn: '0011223344',
    nik: '3201010101010001',
    fullName: 'Budi Santoso',
    gender: 'L',
    birthPlace: 'Bandung',
    birthDate: '2009-05-12',
    religion: 'Islam',
    address: 'Jl. Merdeka 1',
    city: 'Bandung',
    phone: '08123456789',
    email: 'budi@siswa.sch.id',
    bloodType: 'O',
    heightCm: '168',
    weightKg: '56',
    previousSchool: 'SMPN 1 Bandung',
    prevDiplomaNo: 'DN-01/2024',
    fatherName: 'Ahmad',
    fatherJob: 'PNS',
    motherName: 'Siti',
    parentPhone: '08129999888',
    hobbies: 'Basket',
    className: 'XI-IPA-1',
  });
  assert.equal(full, 100);
});

test('calculateFinalGrade and getGradePredicate apply 30/30/40 weights and bounds', () => {
  assert.equal(calculateFinalGrade(80, 90, 85), 85);
  assert.equal(calculateFinalGrade(120, -10, 100), 70);
  assert.equal(getGradePredicate(92), 'A');
  assert.equal(getGradePredicate(84), 'B');
  assert.equal(getGradePredicate(72), 'C');
  assert.equal(getGradePredicate(65), 'D');
});

test('calculateFormativeAverage, calculateRaportFinalGrade, and generateCompetencyDescription work properly', () => {
  assert.equal(calculateFormativeAverage(80, 90, 85, 85), 85);
  const res = calculateRaportFinalGrade(90, 92, 88, 90, 88, 94);
  assert.equal(res.formativeAvg, 90);
  assert.equal(res.finalGrade, 90.9);
  assert.equal(res.predicate, 'A');
  assert.match(generateCompetencyDescription('Matematika Lanjut', 90.9, 'A'), /sangat baik/i);
  assert.match(generateCompetencyDescription('Fisika', 65, 'D'), /bimbingan intensif/i);
});

test('getFaseByLevel, sanitizeFirestoreId, and getDateRange return deterministic values', () => {
  assert.equal(getFaseByLevel('X-A'), 'Fase E');
  assert.equal(getFaseByLevel('XI-IPA-1'), 'Fase F');
  assert.equal(getFaseByLevel('XII-IPS-1'), 'Fase F');
  assert.equal(sanitizeFirestoreId('Matematika Lanjut / Bab 1!'), 'Matematika_Lanjut_Bab_1');
  assert.deepEqual(getDateRange('2026-11-26', '2026-11-28'), ['2026-11-26', '2026-11-27', '2026-11-28']);
  assert.deepEqual(getDateRange('2026-11-26', '2026-11-24'), ['2026-11-26']);
});

test('summarizeMonthlyAttendance, generateQrMatrix, and buildLmsProgressCsv produce valid outputs', () => {
  const stds: Student[] = [
    {
      id: 's1',
      nis: '1001',
      nisn: '',
      nik: '',
      fullName: 'Raka',
      gender: 'L',
      birthPlace: '',
      birthDate: '',
      religion: '',
      nationality: '',
      childOrder: '',
      siblingsCount: '',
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
      studyDuration: '',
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
      classId: 'c1',
      className: 'XI-IPA-1',
      academicYear: '2026/2027',
      statusKeberadaan: 'Aktif',
      exitDate: '',
      destinationSchool: '',
      diplomaSerialNo: '',
    },
  ];
  const recs: AttendanceRecord[] = [
    { id: '1', date: '2026-11-01', academicYear: '2026/2027', semester: 'Ganjil', classId: 'c1', className: 'XI-IPA-1', studentId: 's1', studentName: 'Raka', status: 'Hadir', recordedBy: 'g1', notes: '' },
    { id: '2', date: '2026-11-02', academicYear: '2026/2027', semester: 'Ganjil', classId: 'c1', className: 'XI-IPA-1', studentId: 's1', studentName: 'Raka', status: 'Izin', recordedBy: 'g1', notes: '' },
  ];
  const monthly = summarizeMonthlyAttendance(stds, recs, '2026-11');
  assert.equal(monthly[0].hadir, 1);
  assert.equal(monthly[0].izin, 1);
  assert.equal(monthly[0].percentage, 50);

  const qr = generateQrMatrix('EDU:25261001', 21);
  assert.equal(qr.length, 21);
  assert.equal(qr[0][0], true);
  assert.equal(qr[1][1], false);

  const csv = buildLmsProgressCsv([
    {
      studentName: 'Raka, Pratama',
      className: 'XI-IPA-1',
      quizTitle: 'Kuis "Turunan"',
      subject: 'Matematika',
      score: 100,
      academicYear: '2026/2027',
      semester: 'Ganjil',
    },
  ]);
  assert.ok(csv.startsWith('\uFEFFNama Siswa,Kelas'));
  assert.ok(csv.includes('"Raka, Pratama"'));
  assert.ok(csv.includes('"Kuis ""Turunan"""'));
});

test('calculateAttendancePercentage returns accurate present ratio', () => {
  const sample: AttendanceRecord[] = [
    { id: '1', date: '2026-11-26', academicYear: '2026/2027', semester: 'Ganjil', classId: 'c1', className: 'X-A', studentId: 's1', studentName: 'A', status: 'Hadir', recordedBy: 'g1', notes: '' },
    { id: '2', date: '2026-11-26', academicYear: '2026/2027', semester: 'Ganjil', classId: 'c1', className: 'X-A', studentId: 's2', studentName: 'B', status: 'Hadir', recordedBy: 'g1', notes: '' },
    { id: '3', date: '2026-11-26', academicYear: '2026/2027', semester: 'Ganjil', classId: 'c1', className: 'X-A', studentId: 's3', studentName: 'C', status: 'Sakit', recordedBy: 'g1', notes: '' },
    { id: '4', date: '2026-11-26', academicYear: '2026/2027', semester: 'Ganjil', classId: 'c1', className: 'X-A', studentId: 's4', studentName: 'D', status: 'Alpa', recordedBy: 'g1', notes: '' },
  ];
  assert.equal(calculateAttendancePercentage(sample), 50);
  assert.equal(calculateAttendancePercentage([]), 100);
});

test('calculateHabitScore counts checked 7 Kebiasaan items', () => {
  assert.equal(
    calculateHabitScore({
      bangunPagi: true,
      beribadah: true,
      berolahraga: false,
      makanSehat: true,
      gemarBelajar: true,
      bermasyarakat: false,
      tidurCepat: true,
    }),
    5
  );
});

test('summarizeSppStats and summarizePpdbStats aggregate totals correctly', () => {
  const bills: SppBill[] = [
    { id: 'b1', studentId: 's1', studentName: 'A', classId: 'c1', className: 'X-A', academicYear: '2026/2027', semester: 'Ganjil', month: 'Juli', amount: 350000, dueDate: '2026-07-10', status: 'Lunas', proofUrl: '', paidAt: '2026-07-05', notes: '' },
    { id: 'b2', studentId: 's2', studentName: 'B', classId: 'c1', className: 'X-A', academicYear: '2026/2027', semester: 'Ganjil', month: 'Juli', amount: 350000, dueDate: '2026-07-10', status: 'Menunggu Verifikasi', proofUrl: '', paidAt: '', notes: '' },
    { id: 'b3', studentId: 's3', studentName: 'C', classId: 'c1', className: 'X-A', academicYear: '2026/2027', semester: 'Ganjil', month: 'Juli', amount: 300000, dueDate: '2026-07-10', status: 'Belum Bayar', proofUrl: '', paidAt: '', notes: '' },
  ];
  const spp = summarizeSppStats(bills);
  assert.equal(spp.totalAmount, 1000000);
  assert.equal(spp.paidAmount, 350000);
  assert.equal(spp.collectionRate, 35);
  assert.equal(spp.pendingCount, 1);

  const regs: PpdbRegistration[] = [
    { id: 'p1', regNumber: 'PPDB-01', fullName: 'X', nisn: '1', nik: '1', gender: 'L', birthPlace: 'Jkt', birthDate: '2010-01-01', originSchool: 'SMP 1', parentName: 'P', parentPhone: '081', address: 'Jl 1', track: 'Zonasi', score: 88, status: 'Diterima', academicYear: '2026/2027', docPhotoUrl: '', docKkUrl: '', docAktaUrl: '', docSklUrl: '', notes: '' },
    { id: 'p2', regNumber: 'PPDB-02', fullName: 'Y', nisn: '2', nik: '2', gender: 'P', birthPlace: 'Jkt', birthDate: '2010-02-01', originSchool: 'SMP 2', parentName: 'Q', parentPhone: '082', address: 'Jl 2', track: 'Prestasi', score: 94, status: 'Menunggu', academicYear: '2026/2027', docPhotoUrl: '', docKkUrl: '', docAktaUrl: '', docSklUrl: '', notes: '' },
  ];
  const ppdb = summarizePpdbStats(regs);
  assert.equal(ppdb.total, 2);
  assert.equal(ppdb.byStatus.Diterima, 1);
  assert.equal(ppdb.byStatus.Menunggu, 1);
  assert.equal(ppdb.byTrack.Zonasi, 1);
  assert.equal(ppdb.byTrack.Prestasi, 1);
});

test('normalizeNineSlides guarantees strictly 9 ordered stages and HTML export escapes tags', () => {
  const normalized = normalizeNineSlides(
    [{ stageNumber: 4, stageTitle: 'Custom', headline: 'Turunan Fungsi', bulletPoints: ['Aturan pangkat'] }],
    'Kalkulus'
  );
  assert.equal(normalized.length, 9);
  assert.equal(normalized[0].stageTitle, 'Pembuka');
  assert.equal(normalized[3].headline, 'Turunan Fungsi');
  assert.equal(normalized[8].stageTitle, 'Penutup');

  const html = buildSlidesExportHtml('<script>Turunan</script>', 'Kelas XI', normalized);
  assert.ok(html.includes('&lt;script&gt;Turunan&lt;/script&gt;'));
  assert.ok(html.includes('Tahap 9 / 9'));
});

test('mapAiBankSoalToLmsQuestions and formatPortfolioPlainText work properly', () => {
  const qs = mapAiBankSoalToLmsQuestions([
    {
      no: 1,
      question: 'Berapa turunan f(x)=x^3?',
      options: ['3x^2', 'x^2', '3x', 'x^3'],
      correctIndex: 0,
      explanation: 'Aturan pangkat',
      cognitiveLevel: 'C3',
    },
  ]);
  assert.equal(qs.length, 1);
  assert.equal(qs[0].options.length, 4);
  assert.equal(qs[0].correctIndex, 0);

  const letterPortfolio: TeacherPortfolio = {
    id: 'pf_1',
    teacherId: 'guru_1',
    teacherName: 'Budi, S.Pd.',
    portfolioType: 'Surat Resmi',
    title: 'Undangan Rapat Wali Murid',
    subject: 'Administrasi Wali Kelas',
    topic: 'Pembagian Rapor Semester Ganjil',
    academicYear: '2026/2027',
    semester: 'Ganjil',
    content: {
      nomorSuratSaran: '421.3/102/SMAN1/2026',
      lampiran: '-',
      hal: 'Undangan Pengambilan Rapor',
      tujuanSurat: 'Orang Tua / Wali Siswa Kelas XI-IPA-1',
      paragrafPembuka: 'Dengan hormat,',
      detailAgenda: [{ label: 'Hari/Tanggal', value: 'Sabtu, 19 Desember 2026' }],
      paragrafIsi: 'Dimohon kehadirannya.',
      paragrafPenutup: 'Atas perhatiannya kami ucapkan terima kasih.',
      jabatanPenandatangan: 'Kepala Sekolah',
    } satisfies OfficialLetterContent,
  };
  const txt = formatPortfolioPlainText(letterPortfolio, {
    schoolName: 'SMA Negeri 1 Nusantara',
    npsn: '20219845',
    principalName: 'Dr. Hj. Ratna Kusumawardhani',
  });
  assert.ok(txt.includes('SMA NEGERI 1 NUSANTARA'));
  assert.ok(txt.includes('421.3/102/SMAN1/2026'));
  assert.ok(txt.includes('Sabtu, 19 Desember 2026'));
});

