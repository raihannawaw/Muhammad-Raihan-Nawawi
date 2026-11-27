import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Plus,
  Printer,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEduData } from '../../context/EduDataContext';
import type {
  ExtracurricularCategory,
  ExtracurricularPredicate,
  ExtracurricularRecord,
  GradeRecord,
  LmsItem,
  LmsMediaType,
  LmsSubmission,
  QuizQuestion,
} from '../../types/edu';
import {
  buildLmsProgressCsv,
  calculateRaportFinalGrade,
  clampScore,
  generateCompetencyDescription,
  getFaseByLevel,
  sanitizeFirestoreId,
} from '../../utils/eduHelpers';
import { StatusBadge } from '../StatusBadge';
import { useToast } from '../ToastProvider';
import { ERaportPrintModal } from './ERaportPrintModal';

const MEDIA_TYPES: LmsMediaType[] = [
  'Materi Teks',
  'PDF',
  'Slide',
  'Video',
  'Pretest',
  'Kuis Game/Ujian CBT',
];

const DEFAULT_SUBJECTS = [
  'Matematika Lanjut',
  'Matematika Wajib',
  'Bahasa Indonesia',
  'Bahasa Inggris',
  'Informatika & AI Dasar',
  'Informatika & Pemrograman',
  'Fisika',
  'Kimia',
  'Biologi',
];

interface DraftGradeRow {
  f1: number;
  f2: number;
  f3: number;
  f4: number;
  pts: number;
  pas: number;
  affectiveScore: string;
  psychomotorScore: number;
  competencyDesc: string;
  customDescEdited?: boolean;
}

export function LmsGradesView() {
  const {
    currentUser,
    schoolSettings,
    activeAcademicYear,
    activeSemester,
    classes,
    students,
    attendanceRecords,
    lmsItems,
    lmsSubmissions,
    grades,
    extracurriculars,
    saveLmsItem,
    deleteLmsItem,
    submitLmsQuiz,
    saveGrade,
    saveExtracurricular,
    deleteExtracurricular,
  } = useEduData();
  const { showToast } = useToast();

  const isStaff = currentUser?.role === 'admin' || currentUser?.role === 'guru';
  const [tab, setTab] = useState<'lms' | 'progress' | 'grades' | 'raport'>('lms');

  const yearClasses = useMemo(
    () => classes.filter((c) => c.academicYear === activeAcademicYear),
    [classes, activeAcademicYear]
  );

  const yearStudents = useMemo(
    () => students.filter((s) => s.academicYear === activeAcademicYear && s.statusKeberadaan === 'Aktif'),
    [students, activeAcademicYear]
  );

  const myStudentProfile = useMemo(() => {
    if (!currentUser) return null;
    return (
      students.find(
        (s) =>
          s.ownerUid === currentUser.uid ||
          (currentUser.nis && s.nis === currentUser.nis) ||
          s.fullName === currentUser.displayName
      ) || null
    );
  }, [currentUser, students]);

  // Tab 1: LMS Filters
  const [filterLevel, setFilterLevel] = useState('Semua');
  const [filterClassId, setFilterClassId] = useState('Semua');
  const [filterSubject, setFilterSubject] = useState('Semua');
  const [filterMedia, setFilterMedia] = useState('Semua');

  // Tab 1: LMS Create Form
  const [lmsType, setLmsType] = useState<'Materi' | 'Kuis'>('Materi');
  const [lmsMediaType, setLmsMediaType] = useState<LmsMediaType>('Materi Teks');
  const [lmsTitle, setLmsTitle] = useState('');
  const [lmsSubject, setLmsSubject] = useState('Matematika Lanjut');
  const [lmsClassId, setLmsClassId] = useState(yearClasses[0]?.id || classes[0]?.id || '');
  const [lmsContent, setLmsContent] = useState('');
  const [lmsResourceUrl, setLmsResourceUrl] = useState('');
  const [lmsDuration, setLmsDuration] = useState(15);

  const [draftQuestions, setDraftQuestions] = useState<QuizQuestion[]>([
    { question: '', options: ['', '', '', ''], correctIndex: 0 },
  ]);

  // Student quiz runner + countdown timer
  const [activeQuiz, setActiveQuiz] = useState<LmsItem | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const autoSubmittedRef = useRef(false);

  // Tab 2: Progress filter
  const [progressQuizFilter, setProgressQuizFilter] = useState('Semua');
  const [progressClassFilter, setProgressClassFilter] = useState('Semua');

  // Tab 3: Input Nilai Mapel Grid
  const [gradeClassId, setGradeClassId] = useState(
    currentUser?.homeroomClassId || yearClasses[2]?.id || yearClasses[0]?.id || 'cls_xi_ipa_1'
  );
  const [gradeSubject, setGradeSubject] = useState('Matematika Lanjut');
  const [draftRows, setDraftRows] = useState<Record<string, DraftGradeRow>>({});

  // Tab 4: Ekskul & E-Raport Modal
  const [eksStudentId, setEksStudentId] = useState(yearStudents[0]?.id || 'std_001');
  const [eksCategory, setEksCategory] = useState<ExtracurricularCategory>('Ekstrakurikuler');
  const [eksActivity, setEksActivity] = useState('');
  const [eksPredicate, setEksPredicate] = useState<ExtracurricularPredicate>('Sangat Baik');
  const [eksDesc, setEksDesc] = useState('');
  const [raportStudentId, setRaportStudentId] = useState(yearStudents[0]?.id || 'std_001');
  const [openRaportModal, setOpenRaportModal] = useState(false);

  const subjectOptions = useMemo(() => {
    const set = new Set(DEFAULT_SUBJECTS);
    lmsItems.forEach((l) => l.subject && set.add(l.subject));
    grades.forEach((g) => g.subject && set.add(g.subject));
    return Array.from(set);
  }, [lmsItems, grades]);

  const visibleLms = useMemo(() => {
    return lmsItems.filter((l) => {
      if (l.academicYear !== activeAcademicYear || l.semester !== activeSemester) return false;
      const cls = classes.find((c) => c.id === l.classId);
      const level = l.gradeLevel || cls?.level || l.className.split('-')[0] || '';
      if (filterLevel !== 'Semua' && level !== filterLevel) return false;
      if (filterClassId !== 'Semua' && l.classId !== filterClassId) return false;
      if (filterSubject !== 'Semua' && l.subject !== filterSubject) return false;
      const mType = l.mediaType || (l.type === 'Kuis' ? 'Kuis Game/Ujian CBT' : 'Materi Teks');
      if (filterMedia !== 'Semua' && mType !== filterMedia) return false;
      return true;
    });
  }, [lmsItems, classes, activeAcademicYear, activeSemester, filterLevel, filterClassId, filterSubject, filterMedia]);

  const visibleSubmissions = useMemo(() => {
    return lmsSubmissions.filter((sub) => {
      if (sub.academicYear !== activeAcademicYear || sub.semester !== activeSemester) return false;
      if (!isStaff && sub.studentUid !== currentUser?.uid && sub.studentId !== myStudentProfile?.id) return false;
      if (progressQuizFilter !== 'Semua' && sub.itemId !== progressQuizFilter) return false;
      if (progressClassFilter !== 'Semua' && sub.className !== progressClassFilter) return false;
      return true;
    });
  }, [lmsSubmissions, activeAcademicYear, activeSemester, isStaff, currentUser, myStudentProfile, progressQuizFilter, progressClassFilter]);

  const progressStats = useMemo(() => {
    const total = visibleSubmissions.length;
    const avg = total > 0 ? Math.round((visibleSubmissions.reduce((s, r) => s + r.score, 0) / total) * 10) / 10 : 0;
    const passed = visibleSubmissions.filter((r) => r.score >= 75).length;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;
    const quizCount = lmsItems.filter(
      (i) => i.academicYear === activeAcademicYear && i.semester === activeSemester && i.type === 'Kuis'
    ).length;
    return { total, avg, passRate, quizCount };
  }, [visibleSubmissions, lmsItems, activeAcademicYear, activeSemester]);

  const gradeClassStudents = useMemo(
    () =>
      yearStudents.filter((s) => s.classId === gradeClassId),
    [yearStudents, gradeClassId]
  );

  // Sync draft grid rows when class, subject, or saved grades change
  useEffect(() => {
    const next: Record<string, DraftGradeRow> = {};
    for (const st of gradeClassStudents) {
      const existing = grades.find(
        (g) =>
          g.studentId === st.id &&
          g.subject.toLowerCase() === gradeSubject.trim().toLowerCase() &&
          g.academicYear === activeAcademicYear &&
          g.semester === activeSemester
      );
      const f1 = existing?.f1 ?? existing?.taskScore ?? 85;
      const f2 = existing?.f2 ?? existing?.taskScore ?? 85;
      const f3 = existing?.f3 ?? existing?.taskScore ?? 85;
      const f4 = existing?.f4 ?? existing?.taskScore ?? 85;
      const pts = existing?.pts ?? existing?.midtermScore ?? 85;
      const pas = existing?.pas ?? existing?.finalScore ?? 85;
      const calc = calculateRaportFinalGrade(f1, f2, f3, f4, pts, pas);
      next[st.id] = {
        f1,
        f2,
        f3,
        f4,
        pts,
        pas,
        affectiveScore: existing?.affectiveScore || 'Baik',
        psychomotorScore: existing?.psychomotorScore ?? Math.round(calc.finalGrade),
        competencyDesc:
          existing?.competencyDesc ||
          existing?.notes ||
          generateCompetencyDescription(gradeSubject, calc.finalGrade, calc.predicate),
        customDescEdited: Boolean(existing?.competencyDesc),
      };
    }
    setDraftRows(next);
  }, [gradeClassStudents, grades, gradeSubject, activeAcademicYear, activeSemester]);

  const visibleGrades = useMemo(() => {
    return grades.filter((g) => {
      if (g.academicYear !== activeAcademicYear || g.semester !== activeSemester) return false;
      if (currentUser?.role === 'siswa') {
        return (
          g.studentUid === currentUser.uid ||
          (myStudentProfile && g.studentId === myStudentProfile.id) ||
          g.studentName === currentUser.displayName
        );
      }
      return true;
    });
  }, [grades, activeAcademicYear, activeSemester, currentUser, myStudentProfile]);

  const visibleExtracurriculars = useMemo(() => {
    return extracurriculars.filter((e) => {
      if (e.academicYear !== activeAcademicYear || e.semester !== activeSemester) return false;
      if (!isStaff) {
        return (
          e.studentUid === currentUser?.uid ||
          (myStudentProfile && e.studentId === myStudentProfile.id) ||
          e.studentName === currentUser?.displayName
        );
      }
      return true;
    });
  }, [extracurriculars, activeAcademicYear, activeSemester, isStaff, currentUser, myStudentProfile]);

  // Quiz countdown effect
  const submitQuizAnswers = async (quiz: LmsItem, answers: number[]) => {
    if (!currentUser) return;
    const total = quiz.questions.length || 1;
    let correct = 0;
    quiz.questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) correct += 1;
    });
    const score = Math.round((correct / total) * 100);
    await submitLmsQuiz({
      id: `sub_${sanitizeFirestoreId(quiz.id)}_${sanitizeFirestoreId(currentUser.uid)}_${Date.now().toString().slice(-4)}`,
      itemId: quiz.id,
      studentId: myStudentProfile?.id || currentUser.uid,
      studentUid: currentUser.uid,
      studentName: myStudentProfile?.fullName || currentUser.displayName,
      className: myStudentProfile?.className || quiz.className || 'XI-IPA-1',
      academicYear: activeAcademicYear,
      semester: activeSemester,
      answers: answers.map((a) => (a < 0 ? 0 : a)),
      score,
    });
    setActiveQuiz(null);
  };

  useEffect(() => {
    if (!activeQuiz || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            submitQuizAnswers(activeQuiz, quizAnswers);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeQuiz, secondsLeft]);

  const handleAddQuestionDraft = () => {
    if (draftQuestions.length >= 20) {
      showToast('Maksimal 20 butir soal per kuis/ujian CBT.', 'info');
      return;
    }
    setDraftQuestions((prev) => [...prev, { question: '', options: ['', '', '', ''], correctIndex: 0 }]);
  };

  const handleCreateLms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !lmsTitle.trim()) {
      showToast('Judul materi/kuis wajib diisi.', 'error');
      return;
    }
    const cls = classes.find((c) => c.id === lmsClassId) || yearClasses[0];
    const isQuiz = lmsType === 'Kuis' || lmsMediaType === 'Pretest' || lmsMediaType === 'Kuis Game/Ujian CBT';
    const validQuestions = isQuiz
      ? draftQuestions
          .filter((q) => q.question.trim().length > 0)
          .map((q) => ({
            question: q.question.trim(),
            options: q.options.map((o, idx) => o.trim() || `Pilihan ${String.fromCharCode(65 + idx)}`),
            correctIndex: q.correctIndex,
          }))
      : [];

    if (isQuiz && validQuestions.length === 0) {
      showToast('Tambahkan minimal 1 butir soal untuk kuis/pretest/CBT.', 'error');
      return;
    }

    const item: LmsItem = {
      id: `lms_${Date.now()}`,
      type: isQuiz ? 'Kuis' : 'Materi',
      mediaType: lmsMediaType,
      gradeLevel: cls?.level || cls?.name.split('-')[0] || 'XI',
      title: lmsTitle.trim(),
      subject: lmsSubject.trim(),
      classId: cls?.id || lmsClassId,
      className: cls?.name || '-',
      academicYear: activeAcademicYear,
      semester: activeSemester,
      description: lmsContent.slice(0, 140) || lmsTitle.trim(),
      content: lmsContent.trim() || lmsTitle.trim(),
      resourceUrl: lmsResourceUrl.trim(),
      durationMinutes: isQuiz ? Math.max(1, Math.min(240, Math.round(Number(lmsDuration) || 15))) : 0,
      dueDate: '2026-12-10',
      teacherId: currentUser.uid,
      teacherName: currentUser.displayName,
      questions: validQuestions,
    };
    await saveLmsItem(item);
    setLmsTitle('');
    setLmsContent('');
    setLmsResourceUrl('');
    setDraftQuestions([{ question: '', options: ['', '', '', ''], correctIndex: 0 }]);
  };

  const handleStartQuiz = (quiz: LmsItem) => {
    autoSubmittedRef.current = false;
    setActiveQuiz(quiz);
    setQuizAnswers(new Array(quiz.questions.length).fill(-1));
    setSecondsLeft((quiz.durationMinutes || 15) * 60);
  };

  const handlePushSubmissionToGrade = async (sub: LmsSubmission) => {
    if (!currentUser || !isStaff) return;
    const quizItem = lmsItems.find((i) => i.id === sub.itemId);
    if (!quizItem) {
      showToast('Item kuis/evaluasi tidak ditemukan.', 'error');
      return;
    }
    const matchedStudent =
      students.find(
        (s) =>
          s.id === sub.studentId ||
          (sub.studentUid && s.ownerUid === sub.studentUid) ||
          s.fullName === sub.studentName
      ) || null;

    const studentId = matchedStudent?.id || sub.studentId;
    const classId = matchedStudent?.classId || quizItem.classId;
    const className = matchedStudent?.className || sub.className || quizItem.className;
    const docId = `grd_${sanitizeFirestoreId(studentId)}_${sanitizeFirestoreId(quizItem.subject)}`;
    const existing = grades.find(
      (g) =>
        (g.id === docId || (g.studentId === studentId && g.subject === quizItem.subject)) &&
        g.academicYear === activeAcademicYear &&
        g.semester === activeSemester
    );

    const f1 = quizItem.mediaType === 'Pretest' ? sub.score : existing?.f1 ?? sub.score;
    const f2 = existing?.f2 ?? sub.score;
    const f3 = existing?.f3 ?? sub.score;
    const f4 = quizItem.mediaType === 'Pretest' ? existing?.f4 ?? sub.score : sub.score;
    const pts = existing?.pts ?? existing?.midtermScore ?? sub.score;
    const pas = quizItem.mediaType === 'Kuis Game/Ujian CBT' ? sub.score : existing?.pas ?? sub.score;

    const calc = calculateRaportFinalGrade(f1, f2, f3, f4, pts, pas);
    const competencyDesc = generateCompetencyDescription(quizItem.subject, calc.finalGrade, calc.predicate);

    const record: GradeRecord = {
      id: existing?.id || docId,
      studentId,
      studentUid: matchedStudent?.ownerUid || sub.studentUid || studentId,
      studentName: matchedStudent?.fullName || sub.studentName,
      classId,
      className,
      subject: quizItem.subject,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      taskScore: calc.formativeAvg,
      midtermScore: pts,
      finalScore: pas,
      f1,
      f2,
      f3,
      f4,
      formativeAvg: calc.formativeAvg,
      pts,
      pas,
      affectiveScore: existing?.affectiveScore || 'Baik',
      psychomotorScore: existing?.psychomotorScore ?? Math.round(calc.finalGrade),
      competencyDesc,
      sourceQuizId: quizItem.id,
      finalGrade: calc.finalGrade,
      predicate: calc.predicate,
      notes: `Sinkron otomatis dari LMS: ${quizItem.title} (Skor ${sub.score})`,
      teacherId: existing?.teacherId || currentUser.uid,
    };

    await saveGrade(record);
  };

  const handleExportProgressCsv = () => {
    const rows = visibleSubmissions.map((sub) => {
      const quizItem = lmsItems.find((i) => i.id === sub.itemId);
      return {
        studentName: sub.studentName,
        className: sub.className,
        quizTitle: quizItem?.title || sub.itemId,
        subject: quizItem?.subject || '-',
        score: sub.score,
        academicYear: sub.academicYear,
        semester: sub.semester,
      };
    });
    const csv = buildLmsProgressCsv(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `rekap-progres-lms-${activeAcademicYear.replace('/', '-')}-${activeSemester}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Rekap progres belajar berhasil diunduh (.csv).', 'success');
  };

  const updateDraftField = (studentId: string, patch: Partial<DraftGradeRow>) => {
    setDraftRows((prev) => {
      const cur = prev[studentId];
      if (!cur) return prev;
      const merged = { ...cur, ...patch };
      const calc = calculateRaportFinalGrade(merged.f1, merged.f2, merged.f3, merged.f4, merged.pts, merged.pas);
      if (!merged.customDescEdited && patch.competencyDesc === undefined) {
        merged.competencyDesc = generateCompetencyDescription(gradeSubject, calc.finalGrade, calc.predicate);
      }
      return { ...prev, [studentId]: merged };
    });
  };

  const saveStudentGradeRow = async (studentId: string, silent = false) => {
    if (!currentUser) return;
    const st = students.find((s) => s.id === studentId);
    const row = draftRows[studentId];
    if (!st || !row) return;

    const f1 = clampScore(row.f1);
    const f2 = clampScore(row.f2);
    const f3 = clampScore(row.f3);
    const f4 = clampScore(row.f4);
    const pts = clampScore(row.pts);
    const pas = clampScore(row.pas);
    const calc = calculateRaportFinalGrade(f1, f2, f3, f4, pts, pas);
    const docId = `grd_${sanitizeFirestoreId(st.id)}_${sanitizeFirestoreId(gradeSubject)}`;
    const existing = grades.find(
      (g) =>
        (g.id === docId || (g.studentId === st.id && g.subject.toLowerCase() === gradeSubject.trim().toLowerCase())) &&
        g.academicYear === activeAcademicYear &&
        g.semester === activeSemester
    );

    await saveGrade(
      {
        id: existing?.id || docId,
        studentId: st.id,
        studentUid: st.ownerUid || st.id,
        studentName: st.fullName,
        classId: st.classId,
        className: st.className,
        subject: gradeSubject.trim(),
        academicYear: activeAcademicYear,
        semester: activeSemester,
        taskScore: calc.formativeAvg,
        midtermScore: pts,
        finalScore: pas,
        f1,
        f2,
        f3,
        f4,
        formativeAvg: calc.formativeAvg,
        pts,
        pas,
        affectiveScore: row.affectiveScore || 'Baik',
        psychomotorScore: clampScore(row.psychomotorScore),
        competencyDesc:
          row.competencyDesc.trim() || generateCompetencyDescription(gradeSubject, calc.finalGrade, calc.predicate),
        finalGrade: calc.finalGrade,
        predicate: calc.predicate,
        notes: row.competencyDesc.trim(),
        teacherId: existing?.teacherId || currentUser.uid,
      },
      silent
    );
  };

  const handleSaveAllClassGrades = async () => {
    for (const st of gradeClassStudents) {
      await saveStudentGradeRow(st.id, true);
    }
    showToast(`Seluruh nilai ${gradeSubject} (${gradeClassStudents.length} siswa) berhasil disimpan.`, 'success');
  };

  const handleSaveEkskul = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !eksStudentId || !eksActivity.trim()) {
      showToast('Pilih siswa dan isi nama kegiatan ekstrakurikuler/kokurikuler.', 'error');
      return;
    }
    const st = students.find((s) => s.id === eksStudentId);
    if (!st) return;
    const rec: ExtracurricularRecord = {
      id: `eks_${sanitizeFirestoreId(st.id)}_${Date.now()}`,
      studentId: st.id,
      studentUid: st.ownerUid || st.id,
      studentName: st.fullName,
      classId: st.classId,
      className: st.className,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      category: eksCategory,
      activityName: eksActivity.trim(),
      predicate: eksPredicate,
      description: eksDesc.trim(),
      teacherId: currentUser.uid,
    };
    await saveExtracurricular(rec);
    setEksActivity('');
    setEksDesc('');
  };

  const activeRaportStudent = useMemo(() => {
    if (!isStaff) {
      return myStudentProfile || yearStudents[0] || students[0];
    }
    return yearStudents.find((s) => s.id === raportStudentId) || yearStudents[0] || students[0];
  }, [isStaff, myStudentProfile, yearStudents, students, raportStudentId]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Sub-Module Navigation */}
      <div className="no-print flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setTab('lms')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            tab === 'lms' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Katalog Materi &amp; LMS
        </button>
        <button
          type="button"
          onClick={() => setTab('progress')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            tab === 'progress' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Progres Belajar Siswa
        </button>
        <button
          type="button"
          onClick={() => setTab('grades')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            tab === 'grades' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          {isStaff ? 'Input Nilai Mapel' : 'Nilai Mapel Saya'}
        </button>
        <button
          type="button"
          onClick={() => setTab('raport')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            tab === 'raport' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          Ekskul &amp; E-Raport A4
        </button>
      </div>

      {/* TAB 1: KATALOG MATERI & LMS */}
      {tab === 'lms' && (
        <div className="space-y-6">
          {/* Multi-Filter Bar */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label htmlFor="flt-lvl" className="block text-[11px] font-semibold text-slate-500 mb-1">
                Filter Jenjang
              </label>
              <select
                id="flt-lvl"
                value={filterLevel}
                onChange={(e) => setFilterLevel(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="Semua">Semua Jenjang</option>
                <option value="X">Kelas X (Fase E)</option>
                <option value="XI">Kelas XI (Fase F)</option>
                <option value="XII">Kelas XII (Fase F)</option>
              </select>
            </div>
            <div>
              <label htmlFor="flt-cls" className="block text-[11px] font-semibold text-slate-500 mb-1">
                Filter Kelas
              </label>
              <select
                id="flt-cls"
                value={filterClassId}
                onChange={(e) => setFilterClassId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="Semua">Semua Kelas</option>
                {yearClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="flt-subj" className="block text-[11px] font-semibold text-slate-500 mb-1">
                Filter Mata Pelajaran
              </label>
              <select
                id="flt-subj"
                value={filterSubject}
                onChange={(e) => setFilterSubject(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="Semua">Semua Mata Pelajaran</option>
                {subjectOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="flt-media" className="block text-[11px] font-semibold text-slate-500 mb-1">
                Filter Tipe Media
              </label>
              <select
                id="flt-media"
                value={filterMedia}
                onChange={(e) => setFilterMedia(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="Semua">Semua Tipe Media</option>
                {MEDIA_TYPES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Staff Create Material / CBT Quiz */}
          {isStaff && (
            <form onSubmit={handleCreateLms} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900">Tambah Materi Ajar atau Ujian CBT / Pretest</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <div>
                  <label htmlFor="lms-type" className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    id="lms-type"
                    value={lmsType}
                    onChange={(e) => {
                      const val = e.target.value as 'Materi' | 'Kuis';
                      setLmsType(val);
                      setLmsMediaType(val === 'Kuis' ? 'Kuis Game/Ujian CBT' : 'Materi Teks');
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="Materi">Materi Belajar</option>
                    <option value="Kuis">Kuis / Ujian CBT</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="lms-media" className="block text-xs font-medium text-slate-700 mb-1">
                    Tipe Media
                  </label>
                  <select
                    id="lms-media"
                    value={lmsMediaType}
                    onChange={(e) => {
                      const mt = e.target.value as LmsMediaType;
                      setLmsMediaType(mt);
                      if (mt === 'Pretest' || mt === 'Kuis Game/Ujian CBT') {
                        setLmsType('Kuis');
                      } else {
                        setLmsType('Materi');
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {MEDIA_TYPES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="lms-cls" className="block text-xs font-medium text-slate-700 mb-1">
                    Kelas Tujuan
                  </label>
                  <select
                    id="lms-cls"
                    value={lmsClassId}
                    onChange={(e) => setLmsClassId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {yearClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="lms-subj" className="block text-xs font-medium text-slate-700 mb-1">
                    Mata Pelajaran
                  </label>
                  <input
                    id="lms-subj"
                    type="text"
                    list="lms-subject-list"
                    value={lmsSubject}
                    onChange={(e) => setLmsSubject(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <datalist id="lms-subject-list">
                    {subjectOptions.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
                <div className="lg:col-span-2">
                  <label htmlFor="lms-title" className="block text-xs font-medium text-slate-700 mb-1">
                    Judul Materi / Evaluasi <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="lms-title"
                    type="text"
                    value={lmsTitle}
                    onChange={(e) => setLmsTitle(e.target.value)}
                    placeholder="Contoh: Ujian Harian Matriks & Determinan"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="lms-url" className="block text-xs font-medium text-slate-700 mb-1">
                    Tautan Dokumen PDF / Slide / Video (Opsional)
                  </label>
                  <input
                    id="lms-url"
                    type="url"
                    value={lmsResourceUrl}
                    onChange={(e) => setLmsResourceUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                {lmsType === 'Kuis' && (
                  <div>
                    <label htmlFor="lms-dur" className="block text-xs font-medium text-slate-700 mb-1">
                      Timer Ujian (Menit)
                    </label>
                    <input
                      id="lms-dur"
                      type="number"
                      min={1}
                      max={240}
                      value={lmsDuration}
                      onChange={(e) => setLmsDuration(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                )}
              </div>

              <textarea
                rows={2}
                aria-label="Isi materi atau instruksi kuis"
                value={lmsContent}
                onChange={(e) => setLmsContent(e.target.value)}
                placeholder="Isi ringkasan materi pembelajaran atau petunjuk pengerjaan kuis..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />

              {lmsType === 'Kuis' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-800">
                      Bank Soal Pilihan Ganda ({draftQuestions.length} butir)
                    </p>
                    <button
                      type="button"
                      onClick={handleAddQuestionDraft}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Soal
                    </button>
                  </div>
                  {draftQuestions.map((q, qIdx) => (
                    <div key={qIdx} className="p-3.5 bg-white border border-slate-200 rounded-lg space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-700">Soal #{qIdx + 1}</span>
                        {draftQuestions.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraftQuestions((prev) => prev.filter((_, idx) => idx !== qIdx))
                            }
                            className="text-xs text-red-600 hover:underline"
                          >
                            Hapus Soal
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        aria-label={`Pertanyaan nomor ${qIdx + 1}`}
                        value={q.question}
                        onChange={(e) =>
                          setDraftQuestions((prev) =>
                            prev.map((item, idx) => (idx === qIdx ? { ...item, question: e.target.value } : item))
                          )
                        }
                        placeholder="Tulis pertanyaan pilihan ganda..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                        {q.options.map((opt, optIdx) => (
                          <input
                            key={optIdx}
                            type="text"
                            value={opt}
                            onChange={(e) =>
                              setDraftQuestions((prev) =>
                                prev.map((item, idx) =>
                                  idx === qIdx
                                    ? {
                                        ...item,
                                        options: item.options.map((o, oi) => (oi === optIdx ? e.target.value : o)),
                                      }
                                    : item
                                )
                              )
                            }
                            placeholder={`Pilihan ${String.fromCharCode(65 + optIdx)}`}
                            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                        ))}
                        <select
                          aria-label={`Kunci jawaban soal ${qIdx + 1}`}
                          value={q.correctIndex}
                          onChange={(e) =>
                            setDraftQuestions((prev) =>
                              prev.map((item, idx) =>
                                idx === qIdx ? { ...item, correctIndex: Number(e.target.value) } : item
                              )
                            )
                          }
                          className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-slate-50 font-semibold"
                        >
                          <option value={0}>Kunci: A</option>
                          <option value={1}>Kunci: B</option>
                          <option value={2}>Kunci: C</option>
                          <option value={3}>Kunci: D</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800"
                >
                  <Plus className="w-4 h-4" />
                  Terbitkan ke LMS
                </button>
              </div>
            </form>
          )}

          {/* Active Timed Quiz / CBT Runner */}
          {activeQuiz && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuizAnswers(activeQuiz, quizAnswers);
              }}
              className="bg-white border-2 border-blue-600 rounded-xl p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{activeQuiz.title}</h3>
                  <p className="text-xs text-slate-500">
                    {activeQuiz.subject} &middot; {activeQuiz.mediaType || activeQuiz.type}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-mono text-xs font-bold tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    Sisa Waktu: {formatTimer(secondsLeft)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveQuiz(null)}
                    className="text-xs text-slate-500 hover:text-slate-900"
                  >
                    Batal
                  </button>
                </div>
              </div>
              {activeQuiz.questions.map((q, qIdx) => (
                <div key={qIdx} className="space-y-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, optIdx) => (
                      <label
                        key={optIdx}
                        className={`flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer text-sm ${
                          quizAnswers[qIdx] === optIdx
                            ? 'bg-blue-50 border-blue-500 text-blue-900 font-medium'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`quiz_q_${qIdx}`}
                          checked={quizAnswers[qIdx] === optIdx}
                          onChange={() =>
                            setQuizAnswers((prev) => prev.map((v, i) => (i === qIdx ? optIdx : v)))
                          }
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700"
                >
                  Kumpulkan Jawaban &amp; Hitung Skor
                </button>
              </div>
            </form>
          )}

          {/* LMS Cards Catalog */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleLms.length === 0 ? (
              <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                Belum ada materi atau kuis yang cocok dengan filter yang dipilih.
              </div>
            ) : (
              visibleLms.map((item) => {
                const mySub = lmsSubmissions.find(
                  (s) => s.itemId === item.id && s.studentUid === currentUser?.uid
                );
                const mediaLabel = item.mediaType || (item.type === 'Kuis' ? 'Kuis Game/Ujian CBT' : 'Materi Teks');
                return (
                  <article key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-blue-700">
                          {mediaLabel} &middot; {item.subject} &middot; Kelas {item.className}
                        </p>
                        <h3 className="text-base font-bold text-slate-900 mt-1">{item.title}</h3>
                      </div>
                      {isStaff && (
                        <button
                          type="button"
                          onClick={() => deleteLmsItem(item.id)}
                          aria-label={`Hapus ${item.title}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 whitespace-pre-line">{item.content}</p>
                    {item.resourceUrl && (
                      <a
                        href={item.resourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Buka Lampiran Media ({mediaLabel})
                      </a>
                    )}
                    {item.type === 'Kuis' && item.questions.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-xs text-slate-500 font-mono tabular-nums">
                          {item.questions.length} Soal &middot; {item.durationMinutes || 15} Menit
                        </span>
                        {mySub ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4" />
                            Skor Anda: {mySub.score}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStartQuiz(item)}
                            className="px-3.5 py-1.5 bg-[#0F172A] text-white text-xs font-medium rounded-lg hover:bg-slate-800"
                          >
                            Kerjakan Kuis / CBT
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PROGRES BELAJAR SISWA */}
      {tab === 'progress' && (
        <div className="space-y-6">
          {/* Analytics Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total Evaluasi Dikerjakan</p>
              <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">{progressStats.total}</p>
              <p className="text-xs text-slate-500 mt-1">Submisi kuis/CBT tercatat</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Rata-rata Skor Evaluasi</p>
              <p className="text-2xl font-bold text-blue-700 font-mono tabular-nums mt-1">{progressStats.avg}</p>
              <p className="text-xs text-slate-500 mt-1">Skala penilaian 0 - 100</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Ketuntasan (&ge; 75)</p>
              <p className="text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-1">{progressStats.passRate}%</p>
              <p className="text-xs text-slate-500 mt-1">Mencapai KKTP sekolah</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Evaluasi / CBT Aktif</p>
              <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">{progressStats.quizCount}</p>
              <p className="text-xs text-slate-500 mt-1">Semester {activeSemester}</p>
            </div>
          </section>

          {/* Submissions Table + Push to Grades + CSV Export */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {isStaff ? 'Progres & Rekap Nilai Evaluasi LMS Siswa' : 'Riwayat Skor Evaluasi LMS Saya'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isStaff
                    ? 'Klik "Kirim ke Nilai Mapel" untuk menyinkronkan skor kuis/CBT langsung ke tabel penilaian E-Raport.'
                    : 'Daftar skor kuis dan ujian CBT yang telah Anda selesaikan.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter evaluasi LMS"
                  value={progressQuizFilter}
                  onChange={(e) => setProgressQuizFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Semua">Semua Kuis / CBT</option>
                  {lmsItems
                    .filter((i) => i.type === 'Kuis' && i.academicYear === activeAcademicYear)
                    .map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.title}
                      </option>
                    ))}
                </select>
                {isStaff && (
                  <select
                    aria-label="Filter kelas progres LMS"
                    value={progressClassFilter}
                    onChange={(e) => setProgressClassFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Semua">Semua Kelas</option>
                    {yearClasses.map((c) => (
                      <option key={c.id} value={c.name}>
                        Kelas {c.name}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={handleExportProgressCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh Excel/CSV Rekap
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Nama Siswa</th>
                    <th className="py-3 px-4">Kelas</th>
                    <th className="py-3 px-4">Judul Kuis / Evaluasi</th>
                    <th className="py-3 px-4">Mata Pelajaran</th>
                    <th className="py-3 px-4 text-right">Skor</th>
                    {isStaff && <th className="py-3 px-4 text-right">Integrasi E-Raport</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {visibleSubmissions.length === 0 ? (
                    <tr>
                      <td colSpan={isStaff ? 6 : 5} className="py-8 text-center text-slate-500">
                        Belum ada submisi kuis/ujian pada filter ini.
                      </td>
                    </tr>
                  ) : (
                    visibleSubmissions.map((sub) => {
                      const quizItem = lmsItems.find((i) => i.id === sub.itemId);
                      const alreadySynced = grades.some(
                        (g) =>
                          g.sourceQuizId === sub.itemId &&
                          (g.studentId === sub.studentId ||
                            g.studentUid === sub.studentUid ||
                            g.studentName === sub.studentName) &&
                          g.academicYear === activeAcademicYear &&
                          g.semester === activeSemester
                      );
                      return (
                        <tr key={sub.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-semibold text-slate-900">{sub.studentName}</td>
                          <td className="py-3 px-4 text-xs text-slate-600">{sub.className}</td>
                          <td className="py-3 px-4 text-slate-800">{quizItem?.title || sub.itemId}</td>
                          <td className="py-3 px-4 text-xs text-slate-600">{quizItem?.subject || '-'}</td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-blue-700 tabular-nums">
                            {sub.score}
                          </td>
                          {isStaff && (
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handlePushSubmissionToGrade(sub)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                                  alreadySynced
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-[#0F172A] text-white hover:bg-slate-800'
                                }`}
                              >
                                <Send className="w-3.5 h-3.5" />
                                {alreadySynced ? 'Perbarui Nilai Mapel' : 'Kirim ke Nilai Mapel'}
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: INPUT NILAI MAPEL (F1-F4, PTS, PAS, NA, AFEKTIF, PSIKOMOTOR, DESKRIPSI) */}
      {tab === 'grades' && (
        <div className="space-y-6">
          {isStaff ? (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Input Nilai Mata Pelajaran (Formatif F1–F4, PTS, PAS &amp; Capaian Kompetensi)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Nilai Akhir (NA = 40% Rata2 Formatif + 25% PTS + 35% PAS), Predikat, dan Deskripsi Kompetensi terhitung otomatis.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Pilih kelas input nilai"
                    value={gradeClassId}
                    onChange={(e) => setGradeClassId(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {yearClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        Kelas {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    aria-label="Mata pelajaran penilaian"
                    list="grade-subject-list"
                    value={gradeSubject}
                    onChange={(e) => setGradeSubject(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <datalist id="grade-subject-list">
                    {subjectOptions.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                  <button
                    type="button"
                    onClick={handleSaveAllClassGrades}
                    className="px-4 py-2 bg-[#0F172A] text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
                  >
                    Simpan Semua Nilai Kelas
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                      <th className="py-3 px-2.5 min-w-[136px]">Nama Siswa</th>
                      <th className="py-3 px-1 text-center w-11">F1</th>
                      <th className="py-3 px-1 text-center w-11">F2</th>
                      <th className="py-3 px-1 text-center w-11">F3</th>
                      <th className="py-3 px-1 text-center w-11">F4</th>
                      <th className="py-3 px-1.5 text-center w-12 bg-slate-100">Rata2</th>
                      <th className="py-3 px-1 text-center w-11">PTS</th>
                      <th className="py-3 px-1 text-center w-11">PAS</th>
                      <th className="py-3 px-1.5 text-center w-12 bg-blue-50 text-blue-900">NA</th>
                      <th className="py-3 px-1 text-center w-10">Pred</th>
                      <th className="py-3 px-1.5 w-[108px] min-w-[108px]">Afektif</th>
                      <th className="py-3 px-1 text-center w-12">Psiko</th>
                      <th className="py-3 px-2 min-w-[175px]">Deskripsi Capaian Kompetensi</th>
                      <th className="py-3 px-2.5 text-right w-[74px]">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {gradeClassStudents.length === 0 ? (
                      <tr>
                        <td colSpan={14} className="py-8 text-center text-slate-500">
                          Tidak ada siswa aktif di kelas ini.
                        </td>
                      </tr>
                    ) : (
                      gradeClassStudents.map((st) => {
                        const row = draftRows[st.id];
                        if (!row) return null;
                        const calc = calculateRaportFinalGrade(row.f1, row.f2, row.f3, row.f4, row.pts, row.pas);
                        const numInputCls =
                          'w-11 px-1 py-1 text-center font-mono tabular-nums border border-slate-300 rounded [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';
                        return (
                          <tr key={st.id} className="hover:bg-slate-50/70 align-top">
                            <td className="py-2.5 px-2.5">
                              <p className="font-semibold text-slate-900 leading-tight">{st.fullName}</p>
                              <p className="text-[11px] font-mono text-slate-500">{st.nis}</p>
                            </td>
                            {(['f1', 'f2', 'f3', 'f4'] as const).map((field) => (
                              <td key={field} className="py-2 px-0.5 text-center">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  aria-label={`${field.toUpperCase()} ${st.fullName}`}
                                  value={row[field]}
                                  onChange={(e) => updateDraftField(st.id, { [field]: Number(e.target.value) })}
                                  className={numInputCls}
                                />
                              </td>
                            ))}
                            <td className="py-2.5 px-1.5 text-center font-mono font-semibold text-slate-700 bg-slate-50 tabular-nums">
                              {calc.formativeAvg}
                            </td>
                            <td className="py-2 px-0.5 text-center">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                aria-label={`PTS ${st.fullName}`}
                                value={row.pts}
                                onChange={(e) => updateDraftField(st.id, { pts: Number(e.target.value) })}
                                className={numInputCls}
                              />
                            </td>
                            <td className="py-2 px-0.5 text-center">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                aria-label={`PAS ${st.fullName}`}
                                value={row.pas}
                                onChange={(e) => updateDraftField(st.id, { pas: Number(e.target.value) })}
                                className={numInputCls}
                              />
                            </td>
                            <td className="py-2.5 px-1.5 text-center font-mono font-bold text-blue-700 bg-blue-50/50 tabular-nums">
                              {calc.finalGrade}
                            </td>
                            <td className="py-2.5 px-1 text-center font-bold text-slate-900">{calc.predicate}</td>
                            <td className="py-2 px-1.5">
                              <select
                                aria-label={`Afektif ${st.fullName}`}
                                value={row.affectiveScore}
                                onChange={(e) => updateDraftField(st.id, { affectiveScore: e.target.value })}
                                className="w-[104px] px-1.5 py-1 border border-slate-300 rounded bg-white text-[11px]"
                              >
                                <option value="Sangat Baik">Sangat Baik</option>
                                <option value="Baik">Baik</option>
                                <option value="Cukup">Cukup</option>
                                <option value="Kurang">Kurang</option>
                              </select>
                            </td>
                            <td className="py-2 px-0.5 text-center">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                aria-label={`Psikomotor ${st.fullName}`}
                                value={row.psychomotorScore}
                                onChange={(e) =>
                                  updateDraftField(st.id, { psychomotorScore: Number(e.target.value) })
                                }
                                className={numInputCls}
                              />
                            </td>
                            <td className="py-2 px-1.5">
                              <div className="flex items-start gap-1">
                                <textarea
                                  rows={2}
                                  aria-label={`Deskripsi kompetensi ${st.fullName}`}
                                  value={row.competencyDesc}
                                  onChange={(e) =>
                                    updateDraftField(st.id, {
                                      competencyDesc: e.target.value,
                                      customDescEdited: true,
                                    })
                                  }
                                  className="w-full px-2 py-1 border border-slate-300 rounded text-[11px]"
                                />
                                <button
                                  type="button"
                                  title="Reset Deskripsi Otomatis"
                                  onClick={() =>
                                    updateDraftField(st.id, {
                                      customDescEdited: false,
                                      competencyDesc: generateCompetencyDescription(
                                        gradeSubject,
                                        calc.finalGrade,
                                        calc.predicate
                                      ),
                                    })
                                  }
                                  className="p-1 text-blue-600 hover:bg-blue-50 rounded shrink-0"
                                >
                                  <Sparkles className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                            <td className="py-2 px-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => saveStudentGradeRow(st.id)}
                                className="px-2.5 py-1.5 bg-[#0F172A] text-white font-semibold rounded-md hover:bg-slate-800 whitespace-nowrap"
                              >
                                Simpan
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          ) : (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Nilai Mata Pelajaran Saya ({activeAcademicYear} &middot; {activeSemester})
                </h2>
                <button
                  type="button"
                  onClick={() => setOpenRaportModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0F172A] text-white text-xs font-semibold rounded-lg"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Lihat E-Raport A4
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Mata Pelajaran</th>
                      <th className="py-3 px-3 text-right">Rata2 Formatif</th>
                      <th className="py-3 px-3 text-right">PTS</th>
                      <th className="py-3 px-3 text-right">PAS</th>
                      <th className="py-3 px-3 text-right">Nilai Akhir</th>
                      <th className="py-3 px-3 text-center">Predikat</th>
                      <th className="py-3 px-4">Capaian Kompetensi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleGrades.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          Belum ada nilai tercatat pada periode ini.
                        </td>
                      </tr>
                    ) : (
                      visibleGrades.map((g) => (
                        <tr key={g.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-semibold text-slate-900">{g.subject}</td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">
                            {g.formativeAvg ?? g.taskScore}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">{g.pts ?? g.midtermScore}</td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">{g.pas ?? g.finalScore}</td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-blue-700 tabular-nums">
                            {g.finalGrade}
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-slate-900">{g.predicate}</td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            {g.competencyDesc || g.notes || '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 4: EKSKUL, KOKURIKULER & E-RAPORT A4 */}
      {tab === 'raport' && (
        <div className="space-y-6">
          {/* E-Raport Launcher Card */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Dokumen E-Raport Siswa Siap Cetak (Format A4)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Menampilkan identitas sekolah, Fase Kurikulum Merdeka, nilai mapel + deskripsi, ekstrakurikuler/kokurikuler,
                rekap ketidakhadiran otomatis, dan 3 blok tanda tangan resmi.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isStaff && (
                <select
                  aria-label="Pilih siswa untuk cetak E-Raport"
                  value={raportStudentId}
                  onChange={(e) => setRaportStudentId(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {yearStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.className} &middot; {getFaseByLevel(s.className)})
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                disabled={!activeRaportStudent}
                onClick={() => setOpenRaportModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#0F172A] text-white text-sm font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-50"
              >
                <Printer className="w-4 h-4" />
                Buka &amp; Cetak E-Raport A4
              </button>
            </div>
          </section>

          {/* Staff Input Nilai Ekskul & Kokurikuler */}
          {isStaff && (
            <form onSubmit={handleSaveEkskul} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900">Input Nilai Ekstrakurikuler &amp; Kokurikuler (P5)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label htmlFor="eks-std" className="block text-xs font-medium text-slate-700 mb-1">
                    Siswa
                  </label>
                  <select
                    id="eks-std"
                    value={eksStudentId}
                    onChange={(e) => setEksStudentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {yearStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} ({s.className})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="eks-cat" className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    id="eks-cat"
                    value={eksCategory}
                    onChange={(e) => setEksCategory(e.target.value as ExtracurricularCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="Ekstrakurikuler">Ekstrakurikuler</option>
                    <option value="Kokurikuler">Kokurikuler (P5)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="eks-act" className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Kegiatan <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="eks-act"
                    type="text"
                    value={eksActivity}
                    onChange={(e) => setEksActivity(e.target.value)}
                    placeholder="Pramuka / Basket / Projek P5"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="eks-pred" className="block text-xs font-medium text-slate-700 mb-1">
                    Predikat
                  </label>
                  <select
                    id="eks-pred"
                    value={eksPredicate}
                    onChange={(e) => setEksPredicate(e.target.value as ExtracurricularPredicate)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="Sangat Baik">Sangat Baik</option>
                    <option value="Baik">Baik</option>
                    <option value="Cukup">Cukup</option>
                    <option value="Kurang">Kurang</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="eks-desc" className="block text-xs font-medium text-slate-700 mb-1">
                    Keterangan
                  </label>
                  <input
                    id="eks-desc"
                    type="text"
                    value={eksDesc}
                    onChange={(e) => setEksDesc(e.target.value)}
                    placeholder="Catatan keaktifan..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800"
                >
                  <Plus className="w-4 h-4" />
                  Simpan Nilai Kegiatan
                </button>
              </div>
            </form>
          )}

          {/* List of Ekskul & Kokurikuler */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                Daftar Nilai Ekstrakurikuler &amp; Kokurikuler ({visibleExtracurriculars.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Siswa</th>
                    <th className="py-3 px-4">Kelas</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Nama Kegiatan</th>
                    <th className="py-3 px-4">Predikat</th>
                    <th className="py-3 px-4">Keterangan</th>
                    {isStaff && <th className="py-3 px-4 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleExtracurriculars.length === 0 ? (
                    <tr>
                      <td colSpan={isStaff ? 7 : 6} className="py-8 text-center text-slate-500">
                        Belum ada data ekstrakurikuler atau kokurikuler pada periode ini.
                      </td>
                    </tr>
                  ) : (
                    visibleExtracurriculars.map((e) => (
                      <tr key={e.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-semibold text-slate-900">{e.studentName}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{e.className}</td>
                        <td className="py-3 px-4 text-xs font-medium text-blue-700">{e.category}</td>
                        <td className="py-3 px-4 font-medium text-slate-800">{e.activityName}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={e.predicate} />
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{e.description || '-'}</td>
                        {isStaff && (
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => deleteExtracurricular(e.id)}
                              aria-label={`Hapus kegiatan ${e.activityName}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* E-Raport A4 Printable Modal */}
      {openRaportModal && activeRaportStudent && (
        <ERaportPrintModal
          student={activeRaportStudent}
          schoolSettings={schoolSettings}
          schoolClass={classes.find((c) => c.id === activeRaportStudent.classId)}
          academicYear={activeAcademicYear}
          semester={activeSemester}
          grades={grades.filter(
            (g) =>
              (g.studentId === activeRaportStudent.id || g.studentName === activeRaportStudent.fullName) &&
              g.academicYear === activeAcademicYear &&
              g.semester === activeSemester
          )}
          extracurriculars={extracurriculars.filter(
            (e) =>
              (e.studentId === activeRaportStudent.id || e.studentName === activeRaportStudent.fullName) &&
              e.academicYear === activeAcademicYear &&
              e.semester === activeSemester
          )}
          attendanceRecords={attendanceRecords}
          onClose={() => setOpenRaportModal(false)}
        />
      )}
    </div>
  );
}
