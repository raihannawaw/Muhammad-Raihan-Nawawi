export type UserRole = 'admin' | 'guru' | 'siswa';
export type Semester = 'Ganjil' | 'Genap';

export type StudentStatus =
  | 'Aktif'
  | 'Lulus/Tamat Belajar (Alumni)'
  | 'Mutasi Keluar/Pindah Sekolah'
  | 'Mengundurkan Diri'
  | 'Dikeluarkan';

export type PpdbTrack = 'Zonasi' | 'Afirmasi' | 'Prestasi' | 'Perpindahan';
export type PpdbStatus = 'Menunggu' | 'Terverifikasi' | 'Diterima' | 'Cadangan' | 'Ditolak';

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpa';
export type LeaveStatus = 'Menunggu' | 'Disetujui' | 'Ditolak';
export type SppStatus = 'Belum Bayar' | 'Menunggu Verifikasi' | 'Lunas' | 'Ditolak';

export interface SchoolSettings {
  id: string;
  schoolName: string;
  npsn: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  website: string;
  principalName: string;
  principalNip: string;
  archivistName: string;
  archivistNip: string;
  logoUrl: string;
  activeAcademicYear: string;
  activeSemester: Semester;
  updatedBy?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  photoUrl: string;
  email?: string;
  phone?: string;
  address?: string;
  nip?: string;
  nis?: string;
  subject?: string;
  homeroomClassId?: string;
  studentClassId?: string;
  status: 'Aktif' | 'Nonaktif';
}

export interface SchoolClass {
  id: string;
  name: string;
  level: string;
  major: string;
  academicYear: string;
  homeroomTeacherId: string;
  homeroomTeacherName: string;
  capacity: number;
  room: string;
}

export interface Student {
  id: string;
  nis: string;
  nisn: string;
  nik: string;
  fullName: string;
  gender: 'L' | 'P';
  birthPlace: string;
  birthDate: string;
  religion: string;
  nationality: string;
  childOrder: string;
  siblingsCount: string;
  photoUrl: string;
  address: string;
  rtRw: string;
  village: string;
  district: string;
  city: string;
  postalCode: string;
  phone: string;
  email: string;
  bloodType: string;
  heightCm: string;
  weightKg: string;
  medicalHistory: string;
  disabilityNotes: string;
  previousSchool: string;
  prevDiplomaNo: string;
  prevDiplomaDate: string;
  studyDuration: string;
  fatherName: string;
  fatherJob: string;
  fatherIncome: string;
  motherName: string;
  motherJob: string;
  guardianName: string;
  parentPhone: string;
  parentAddress: string;
  hobbies: string;
  achievements: string[];
  classId: string;
  className: string;
  academicYear: string;
  statusKeberadaan: StudentStatus;
  exitDate: string;
  destinationSchool: string;
  diplomaSerialNo: string;
  ownerUid?: string;
}

export interface PpdbRegistration {
  id: string;
  regNumber: string;
  fullName: string;
  nisn: string;
  nik: string;
  gender: 'L' | 'P';
  birthPlace: string;
  birthDate: string;
  originSchool: string;
  parentName: string;
  parentPhone: string;
  address: string;
  track: PpdbTrack;
  score: number;
  status: PpdbStatus;
  academicYear: string;
  docPhotoUrl: string;
  docKkUrl: string;
  docAktaUrl: string;
  docSklUrl: string;
  notes: string;
  verifiedBy?: string;
}

export interface ScheduleItem {
  id: string;
  academicYear: string;
  semester: Semester;
  day: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
  startTime: string;
  endTime: string;
  subject: string;
  classId: string;
  className: string;
  teacherId: string;
  teacherName: string;
  room: string;
}

export interface AcademicEvent {
  id: string;
  academicYear: string;
  semester: Semester;
  title: string;
  category: 'Ujian' | 'Libur' | 'Kegiatan Sekolah' | 'Rapat';
  startDate: string;
  endDate: string;
  description: string;
  createdBy?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: string;
  targetRole: 'Semua' | 'Guru' | 'Siswa';
  academicYear: string;
  authorId: string;
  authorName: string;
  pinned: boolean;
  createdDateLabel?: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  academicYear: string;
  semester: Semester;
  classId: string;
  className: string;
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
  recordedBy: string;
  notes: string;
}

export interface LeaveRequest {
  id: string;
  studentId: string;
  studentUid: string;
  studentName: string;
  classId: string;
  className: string;
  academicYear: string;
  semester: Semester;
  type: 'Izin' | 'Sakit';
  startDate: string;
  endDate: string;
  reason: string;
  proofPhotoUrl: string;
  status: LeaveStatus;
  reviewedBy?: string;
  reviewNotes?: string;
}

export type GtkAttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Dinas Luar';
export type LmsMediaType =
  | 'Materi Teks'
  | 'PDF'
  | 'Slide'
  | 'Video'
  | 'Pretest'
  | 'Kuis Game/Ujian CBT';
export type ExtracurricularCategory = 'Ekstrakurikuler' | 'Kokurikuler';
export type ExtracurricularPredicate = 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang';

export interface GtkAttendanceRecord {
  id: string;
  userUid: string;
  userName: string;
  roleLabel?: string;
  date: string;
  academicYear: string;
  semester: Semester;
  status: GtkAttendanceStatus;
  checkInTime: string;
  checkOutTime?: string;
  notes?: string;
}

export interface ExtracurricularRecord {
  id: string;
  studentId: string;
  studentUid?: string;
  studentName: string;
  classId?: string;
  className: string;
  academicYear: string;
  semester: Semester;
  category: ExtracurricularCategory;
  activityName: string;
  predicate: ExtracurricularPredicate;
  description?: string;
  teacherId: string;
}

export interface TeacherJournal {
  id: string;
  teacherId: string;
  teacherName: string;
  academicYear: string;
  semester: Semester;
  date: string;
  lessonHours?: string;
  classId: string;
  className: string;
  subject: string;
  topic: string;
  method: string;
  reflection: string;
  attendanceSummary: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface LmsItem {
  id: string;
  type: 'Materi' | 'Kuis';
  mediaType?: LmsMediaType;
  gradeLevel?: string;
  title: string;
  subject: string;
  classId: string;
  className: string;
  academicYear: string;
  semester: Semester;
  description: string;
  content: string;
  resourceUrl?: string;
  durationMinutes?: number;
  dueDate: string;
  teacherId: string;
  teacherName: string;
  questions: QuizQuestion[];
}

export interface LmsSubmission {
  id: string;
  itemId: string;
  studentId: string;
  studentUid: string;
  studentName: string;
  className: string;
  academicYear: string;
  semester: Semester;
  answers: number[];
  score: number;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  studentUid?: string;
  studentName: string;
  classId: string;
  className: string;
  subject: string;
  academicYear: string;
  semester: Semester;
  taskScore: number;
  midtermScore: number;
  finalScore: number;
  f1?: number;
  f2?: number;
  f3?: number;
  f4?: number;
  formativeAvg?: number;
  pts?: number;
  pas?: number;
  affectiveScore?: string;
  psychomotorScore?: number;
  competencyDesc?: string;
  sourceQuizId?: string;
  finalGrade: number;
  predicate: string;
  notes: string;
  teacherId: string;
}

export interface LessonPlan {
  id: string;
  teacherId: string;
  teacherName: string;
  academicYear: string;
  semester: Semester;
  subject: string;
  gradeLevel: string;
  topic: string;
  duration: string;
  modelType: string;
  generatedContent: string;
}

export interface HabitLog {
  id: string;
  studentId: string;
  studentUid: string;
  studentName: string;
  className: string;
  date: string;
  academicYear: string;
  semester: Semester;
  bangunPagi: boolean;
  beribadah: boolean;
  berolahraga: boolean;
  makanSehat: boolean;
  gemarBelajar: boolean;
  bermasyarakat: boolean;
  tidurCepat: boolean;
  reflection: string;
  scoreCount: number;
}

export interface SppBill {
  id: string;
  studentId: string;
  studentUid?: string;
  studentName: string;
  classId: string;
  className: string;
  academicYear: string;
  semester: Semester;
  month: string;
  amount: number;
  dueDate: string;
  status: SppStatus;
  proofUrl: string;
  paidAt: string;
  verifiedBy?: string;
  notes: string;
}

export type PortfolioType = 'Perangkat Ajar' | 'Bank Soal AI' | 'Surat Resmi';
export type DifficultyLevel = 'LOTS' | 'MOTS' | 'HOTS' | 'Campuran';
export type OfficialLetterType =
  | 'Surat Undangan Wali Murid'
  | 'Surat Keterangan Siswa'
  | 'Surat Tugas Guru';

export interface SlideStageItem {
  stageNumber: number;
  stageTitle: string;
  headline: string;
  bulletPoints: string[];
  visualIdea?: string;
  teacherNotes?: string;
}

export interface AtpRowItem {
  tahap: string;
  tp: string;
  materiPokok: string;
  alokasiJp: string;
  dimensiProfil: string;
}

export interface ProtaRowItem {
  semester: string;
  topikUtama: string;
  alokasiJp: string;
  keterangan: string;
}

export interface PromesRowItem {
  bulan: string;
  mingguKe: string;
  topikSubtopik: string;
  alokasiJp: string;
  metode: string;
}

export interface PerangkatAjarContent {
  identitas: {
    fase: string;
    elemen: string;
    profilPelajarPancasila: string[];
    kompetensiAwal: string;
    saranaPrasarana: string;
  };
  cpTpAtp: {
    capaianPembelajaran: string;
    tujuanPembelajaran: string[];
    alurTujuanPembelajaran: AtpRowItem[];
  };
  prota: ProtaRowItem[];
  promes: PromesRowItem[];
  modulAjar: {
    pemahamanBermakna: string;
    pertanyaanPemantik: string[];
    pendahuluan: string;
    inti: string;
    penutup: string;
    asesmenDiagnostik: string;
    asesmenFormatif: string;
    asesmenSumatif: string;
    bahanAjarRingkas: string;
    lkpdTugas: string;
  };
  slides: SlideStageItem[];
}

export interface OfficialLetterContent {
  nomorSuratSaran: string;
  lampiran: string;
  hal: string;
  tujuanSurat: string;
  paragrafPembuka: string;
  detailAgenda: Array<{ label: string; value: string }>;
  paragrafIsi: string;
  paragrafPenutup: string;
  jabatanPenandatangan: string;
}

export interface KisiKisiItem {
  no: number;
  indikator: string;
  levelKognitif: string;
  bentukSoal: string;
  tingkatKesulitan: string;
}

export interface AiMcqItem {
  no: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  cognitiveLevel: string;
}

export interface AiEssayItem {
  no: number;
  question: string;
  rubricAnswer: string;
  maxScore: number;
  cognitiveLevel: string;
}

export interface BankSoalContent {
  ringkasanAsesmen: string;
  kisiKisi: KisiKisiItem[];
  soalPg: AiMcqItem[];
  soalEsai: AiEssayItem[];
  pedomanPenskoran: string;
}

export interface TeacherPortfolio {
  id: string;
  teacherId: string;
  teacherName: string;
  portfolioType: PortfolioType;
  title: string;
  educationLevel?: string;
  gradeLevel?: string;
  subject: string;
  topic: string;
  duration?: string;
  modelType?: string;
  difficulty?: string;
  letterType?: string;
  academicYear: string;
  semester: Semester;
  content: PerangkatAjarContent | BankSoalContent | OfficialLetterContent;
}

export type ActiveMenuId =
  | 'dashboard'
  | 'students'
  | 'ppdb'
  | 'classes_schedule'
  | 'attendance_leave'
  | 'journal_ai'
  | 'ai_teaching_tools'
  | 'ai_assessment'
  | 'teacher_portfolio'
  | 'lms_grades'
  | 'seven_habits'
  | 'spp_finance'
  | 'settings';

