import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../firebase/config';
import {
  ASSET_IMAGES,
  DEFAULT_SCHOOL_SETTINGS,
  DEMO_ACCOUNTS,
  SEED_ANNOUNCEMENTS,
  SEED_ATTENDANCE,
  SEED_CLASSES,
  SEED_EVENTS,
  SEED_EXTRACURRICULARS,
  SEED_GRADES,
  SEED_GTK_ATTENDANCE,
  SEED_HABITS,
  SEED_JOURNALS,
  SEED_LEAVE_REQUESTS,
  SEED_LESSON_PLANS,
  SEED_LMS_ITEMS,
  SEED_LMS_SUBMISSIONS,
  SEED_PPDB,
  SEED_PORTFOLIOS,
  SEED_SCHEDULES,
  SEED_SPP_BILLS,
  SEED_STUDENTS,
  SEED_USERS,
} from '../data/seedData';
import type {
  AcademicEvent,
  Announcement,
  AttendanceRecord,
  ExtracurricularRecord,
  GradeRecord,
  GtkAttendanceRecord,
  HabitLog,
  LeaveRequest,
  LessonPlan,
  LmsItem,
  LmsSubmission,
  PpdbRegistration,
  ScheduleItem,
  SchoolClass,
  SchoolSettings,
  Semester,
  SppBill,
  Student,
  TeacherJournal,
  TeacherPortfolio,
  UserProfile,
  UserRole,
} from '../types/edu';
import { useToast } from '../components/ToastProvider';

export type AuthMode = 'loading' | 'unauthenticated' | 'firebase' | 'demo';

interface EduDataContextValue {
  authMode: AuthMode;
  firebaseUser: User | null;
  currentUser: UserProfile | null;
  isEmailVerified: boolean;
  isLoadingData: boolean;
  activeAcademicYear: string;
  activeSemester: Semester;
  setActiveAcademicYear: (year: string) => void;
  setActiveSemester: (sem: Semester) => void;

  // Auth actions
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  enterDemoMode: (role: UserRole) => void;
  logout: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthVerification: () => Promise<void>;
  seedFirestoreDatabase: () => Promise<void>;

  // Data collections
  schoolSettings: SchoolSettings;
  users: UserProfile[];
  classes: SchoolClass[];
  students: Student[];
  ppdbRegistrations: PpdbRegistration[];
  schedules: ScheduleItem[];
  academicEvents: AcademicEvent[];
  announcements: Announcement[];
  attendanceRecords: AttendanceRecord[];
  gtkAttendance: GtkAttendanceRecord[];
  leaveRequests: LeaveRequest[];
  teacherJournals: TeacherJournal[];
  lmsItems: LmsItem[];
  lmsSubmissions: LmsSubmission[];
  grades: GradeRecord[];
  extracurriculars: ExtracurricularRecord[];
  lessonPlans: LessonPlan[];
  teacherPortfolios: TeacherPortfolio[];
  habitLogs: HabitLog[];
  sppBills: SppBill[];

  // CRUD operations
  saveSchoolSettings: (settings: SchoolSettings) => Promise<void>;
  saveUserProfile: (profile: UserProfile) => Promise<void>;
  saveClass: (cls: SchoolClass) => Promise<void>;
  deleteClass: (id: string) => Promise<void>;
  saveStudent: (student: Student) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;
  savePpdb: (reg: PpdbRegistration) => Promise<void>;
  deletePpdb: (id: string) => Promise<void>;
  saveSchedule: (sch: ScheduleItem) => Promise<void>;
  deleteSchedule: (id: string) => Promise<void>;
  saveEvent: (evt: AcademicEvent) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  saveAnnouncement: (ann: Announcement) => Promise<void>;
  deleteAnnouncement: (id: string) => Promise<void>;
  saveAttendance: (att: AttendanceRecord, silentToast?: boolean) => Promise<void>;
  saveGtkAttendance: (rec: GtkAttendanceRecord) => Promise<void>;
  deleteGtkAttendance: (id: string) => Promise<void>;
  saveLeaveRequest: (req: LeaveRequest) => Promise<void>;
  deleteLeaveRequest: (id: string) => Promise<void>;
  saveJournal: (journal: TeacherJournal) => Promise<void>;
  deleteJournal: (id: string) => Promise<void>;
  saveLmsItem: (item: LmsItem, silentToast?: boolean) => Promise<void>;
  deleteLmsItem: (id: string) => Promise<void>;
  submitLmsQuiz: (sub: LmsSubmission) => Promise<void>;
  saveGrade: (grade: GradeRecord, silentToast?: boolean) => Promise<void>;
  saveExtracurricular: (eks: ExtracurricularRecord) => Promise<void>;
  deleteExtracurricular: (id: string) => Promise<void>;
  saveLessonPlan: (plan: LessonPlan) => Promise<void>;
  deleteLessonPlan: (id: string) => Promise<void>;
  saveTeacherPortfolio: (portfolio: TeacherPortfolio) => Promise<void>;
  deleteTeacherPortfolio: (id: string) => Promise<void>;
  duplicateTeacherPortfolio: (portfolio: TeacherPortfolio) => Promise<TeacherPortfolio>;
  saveHabitLog: (log: HabitLog) => Promise<void>;
  saveSppBill: (bill: SppBill) => Promise<void>;
  createSppBillsBulk: (bills: SppBill[]) => Promise<void>;
  deleteSppBill: (id: string) => Promise<void>;
}

const EduDataContext = createContext<EduDataContextValue | null>(null);

const BOOTSTRAP_ADMIN_EMAIL = 'raihannawawi6@gmail.com';

export function EduDataProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();

  const [authMode, setAuthMode] = useState<AuthMode>('loading');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);

  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [activeAcademicYear, setActiveAcademicYear] = useState<string>(DEFAULT_SCHOOL_SETTINGS.activeAcademicYear);
  const [activeSemester, setActiveSemester] = useState<Semester>(DEFAULT_SCHOOL_SETTINGS.activeSemester);

  const [users, setUsers] = useState<UserProfile[]>(SEED_USERS);
  const [classes, setClasses] = useState<SchoolClass[]>(SEED_CLASSES);
  const [students, setStudents] = useState<Student[]>(SEED_STUDENTS);
  const [ppdbRegistrations, setPpdbRegistrations] = useState<PpdbRegistration[]>(SEED_PPDB);
  const [schedules, setSchedules] = useState<ScheduleItem[]>(SEED_SCHEDULES);
  const [academicEvents, setAcademicEvents] = useState<AcademicEvent[]>(SEED_EVENTS);
  const [announcements, setAnnouncements] = useState<Announcement[]>(SEED_ANNOUNCEMENTS);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(SEED_ATTENDANCE);
  const [gtkAttendance, setGtkAttendance] = useState<GtkAttendanceRecord[]>(SEED_GTK_ATTENDANCE);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(SEED_LEAVE_REQUESTS);
  const [teacherJournals, setTeacherJournals] = useState<TeacherJournal[]>(SEED_JOURNALS);
  const [lmsItems, setLmsItems] = useState<LmsItem[]>(SEED_LMS_ITEMS);
  const [lmsSubmissions, setLmsSubmissions] = useState<LmsSubmission[]>(SEED_LMS_SUBMISSIONS);
  const [grades, setGrades] = useState<GradeRecord[]>(SEED_GRADES);
  const [extracurriculars, setExtracurriculars] = useState<ExtracurricularRecord[]>(SEED_EXTRACURRICULARS);
  const [lessonPlans, setLessonPlans] = useState<LessonPlan[]>(SEED_LESSON_PLANS);
  const [teacherPortfolios, setTeacherPortfolios] = useState<TeacherPortfolio[]>(SEED_PORTFOLIOS);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>(SEED_HABITS);
  const [sppBills, setSppBills] = useState<SppBill[]>(SEED_SPP_BILLS);

  // Test Firestore connection on initial boot
  useEffect(() => {
    testConnection();
  }, []);

  // Support ?autostart=1 or ?demo=admin|guru|siswa for quick preview / verification
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const demoParam = params.get('demo');
    const autostart = params.get('autostart');
    if (demoParam === 'admin' || demoParam === 'guru' || demoParam === 'siswa') {
      setCurrentUser(DEMO_ACCOUNTS[demoParam]);
      setAuthMode('demo');
    } else if (autostart === '1') {
      setCurrentUser(DEMO_ACCOUNTS.admin);
      setAuthMode('demo');
    }
  }, []);

  const loadDemoSeed = useCallback(() => {
    setSchoolSettings(DEFAULT_SCHOOL_SETTINGS);
    setUsers(SEED_USERS);
    setClasses(SEED_CLASSES);
    setStudents(SEED_STUDENTS);
    setPpdbRegistrations(SEED_PPDB);
    setSchedules(SEED_SCHEDULES);
    setAcademicEvents(SEED_EVENTS);
    setAnnouncements(SEED_ANNOUNCEMENTS);
    setAttendanceRecords(SEED_ATTENDANCE);
    setGtkAttendance(SEED_GTK_ATTENDANCE);
    setLeaveRequests(SEED_LEAVE_REQUESTS);
    setTeacherJournals(SEED_JOURNALS);
    setLmsItems(SEED_LMS_ITEMS);
    setLmsSubmissions(SEED_LMS_SUBMISSIONS);
    setGrades(SEED_GRADES);
    setExtracurriculars(SEED_EXTRACURRICULARS);
    setLessonPlans(SEED_LESSON_PLANS);
    setTeacherPortfolios(SEED_PORTFOLIOS);
    setHabitLogs(SEED_HABITS);
    setSppBills(SEED_SPP_BILLS);
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setFirebaseUser(null);
        setAuthMode((prev) => (prev === 'demo' ? 'demo' : 'unauthenticated'));
        return;
      }

      setFirebaseUser(user);
      setAuthMode('firebase');
      setIsLoadingData(true);

      try {
        const profileRef = doc(db, 'user_profiles', user.uid);
        const snap = await getDoc(profileRef);
        const isBootstrapAdmin = user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified;

        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setCurrentUser({ ...data, email: user.email || '' });
        } else {
          const assignedRole: UserRole = isBootstrapAdmin ? 'admin' : 'siswa';
          const newProfile: UserProfile = {
            uid: user.uid,
            displayName: user.displayName || user.email?.split('@')[0] || 'Pengguna Edu Admin',
            role: assignedRole,
            photoUrl: user.photoURL || (assignedRole === 'admin' ? ASSET_IMAGES.adminAvatar : ASSET_IMAGES.studentPhoto),
            status: 'Aktif',
          };

          if (user.emailVerified) {
            await setDoc(profileRef, {
              ...newProfile,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            await setDoc(doc(db, 'user_private', user.uid), {
              uid: user.uid,
              email: user.email || '',
              phone: '',
              address: '',
              updatedAt: serverTimestamp(),
            });
            if (isBootstrapAdmin) {
              await setDoc(doc(db, 'admins', user.uid), {
                uid: user.uid,
                grantedBy: 'bootstrap',
                createdAt: serverTimestamp(),
              });
            }
          }
          setCurrentUser({ ...newProfile, email: user.email || '' });
        }
      } catch (err) {
        console.error('Failed loading user profile:', err);
        setCurrentUser({
          uid: user.uid,
          displayName: user.displayName || user.email?.split('@')[0] || 'Pengguna',
          role: user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL ? 'admin' : 'siswa',
          photoUrl: ASSET_IMAGES.adminAvatar,
          email: user.email || '',
          status: 'Aktif',
        });
      } finally {
        setIsLoadingData(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Real-time Firestore onSnapshot subscriptions when Firebase user is authenticated & verified
  useEffect(() => {
    if (authMode !== 'firebase' || !firebaseUser || !currentUser || !firebaseUser.emailVerified) {
      return;
    }

    const unsubscribers: Array<() => void> = [];
    const role = currentUser.role;
    const isStaff = role === 'admin' || role === 'guru';

    // Public-within-school collections
    const subscribeCollection = <T extends { id: string }>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      fallbackEmpty = false
    ) => {
      const unsub = onSnapshot(
        collection(db, colName),
        (snapshot) => {
          const items = snapshot.docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id }) as T);
          if (items.length > 0 || fallbackEmpty) {
            setter(items);
          }
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, colName);
        }
      );
      unsubscribers.push(unsub);
    };

    // School settings doc
    unsubscribers.push(
      onSnapshot(
        doc(db, 'school_settings', 'main'),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as Omit<SchoolSettings, 'id'>;
            const merged = { ...data, id: snap.id };
            setSchoolSettings(merged);
            setActiveAcademicYear(merged.activeAcademicYear);
            setActiveSemester(merged.activeSemester);
          }
        },
        (error) => handleFirestoreError(error, OperationType.GET, 'school_settings/main')
      )
    );

    unsubscribers.push(
      onSnapshot(
        collection(db, 'user_profiles'),
        (snapshot) => {
          const items: UserProfile[] = snapshot.docs.map((d) => {
            const data = d.data() as Omit<UserProfile, 'uid'> & { uid?: string };
            return { ...data, uid: data.uid || d.id };
          });
          setUsers(items);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'user_profiles');
        }
      )
    );
    subscribeCollection<SchoolClass>('classes', setClasses, true);
    subscribeCollection<ScheduleItem>('schedules', setSchedules, true);
    subscribeCollection<AcademicEvent>('academic_events', setAcademicEvents, true);
    subscribeCollection<Announcement>('announcements', setAnnouncements, true);
    subscribeCollection<AttendanceRecord>('attendance', setAttendanceRecords, true);
    subscribeCollection<LmsItem>('lms_items', setLmsItems, true);

    if (isStaff) {
      subscribeCollection<Student>('students', setStudents, true);
      subscribeCollection<PpdbRegistration>('ppdb_registrations', setPpdbRegistrations, true);
      subscribeCollection<GtkAttendanceRecord>('gtk_attendance', setGtkAttendance, true);
      subscribeCollection<LeaveRequest>('leave_requests', setLeaveRequests, true);
      subscribeCollection<TeacherJournal>('teacher_journals', setTeacherJournals, true);
      subscribeCollection<LmsSubmission>('lms_submissions', setLmsSubmissions, true);
      subscribeCollection<GradeRecord>('grades', setGrades, true);
      subscribeCollection<ExtracurricularRecord>('extracurricular_grades', setExtracurriculars, true);
      subscribeCollection<HabitLog>('habits_logs', setHabitLogs, true);
      subscribeCollection<SppBill>('spp_bills', setSppBills, true);
      if (role === 'admin') {
        subscribeCollection<LessonPlan>('lesson_plans', setLessonPlans, true);
        subscribeCollection<TeacherPortfolio>('teacher_portfolios', setTeacherPortfolios, true);
      } else {
        unsubscribers.push(
          onSnapshot(
            query(collection(db, 'lesson_plans'), where('teacherId', '==', firebaseUser.uid)),
            (snapshot) => {
              const items = snapshot.docs.map((d) => ({ ...(d.data() as Omit<LessonPlan, 'id'>), id: d.id }));
              setLessonPlans(items);
            },
            (error) => handleFirestoreError(error, OperationType.LIST, 'lesson_plans')
          )
        );
        unsubscribers.push(
          onSnapshot(
            query(collection(db, 'teacher_portfolios'), where('teacherId', '==', firebaseUser.uid)),
            (snapshot) => {
              const items = snapshot.docs.map((d) => ({ ...(d.data() as Omit<TeacherPortfolio, 'id'>), id: d.id }));
              setTeacherPortfolios(items);
            },
            (error) => handleFirestoreError(error, OperationType.LIST, 'teacher_portfolios')
          )
        );
      }
    } else {
      const subscribeOwn = <T extends { id: string }>(
        colName: string,
        field: string,
        setter: React.Dispatch<React.SetStateAction<T[]>>
      ) => {
        const unsub = onSnapshot(
          query(collection(db, colName), where(field, '==', firebaseUser.uid)),
          (snapshot) => {
            const items = snapshot.docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id }) as T);
            setter(items);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, colName)
        );
        unsubscribers.push(unsub);
      };

      subscribeOwn<Student>('students', 'ownerUid', setStudents);
      subscribeOwn<LeaveRequest>('leave_requests', 'studentUid', setLeaveRequests);
      subscribeOwn<LmsSubmission>('lms_submissions', 'studentUid', setLmsSubmissions);
      subscribeOwn<GradeRecord>('grades', 'studentUid', setGrades);
      subscribeOwn<ExtracurricularRecord>('extracurricular_grades', 'studentUid', setExtracurriculars);
      subscribeOwn<HabitLog>('habits_logs', 'studentUid', setHabitLogs);
      subscribeOwn<SppBill>('spp_bills', 'studentUid', setSppBills);
    }

    return () => {
      unsubscribers.forEach((u) => u());
    };
  }, [authMode, firebaseUser, currentUser]);

  const isEmailVerified = authMode === 'demo' || Boolean(firebaseUser?.emailVerified);

  const enterDemoMode = useCallback(
    (role: UserRole) => {
      loadDemoSeed();
      setCurrentUser(DEMO_ACCOUNTS[role]);
      setAuthMode('demo');
      showToast(`Masuk sebagai ${DEMO_ACCOUNTS[role].displayName} (${role.toUpperCase()})`, 'info');
    },
    [loadDemoSeed, showToast]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      showToast('Berhasil masuk ke sistem Edu Admin.', 'success');
    },
    [showToast]
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await sendEmailVerification(cred.user);
      showToast('Akun dibuat. Silakan cek kotak masuk email Anda untuk verifikasi.', 'info');
    },
    [showToast]
  );

  const loginWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    showToast('Berhasil masuk dengan Google.', 'success');
  }, [showToast]);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    showToast('Email verifikasi telah dikirim ulang.', 'info');
  }, [showToast]);

  const refreshAuthVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    setFirebaseUser({ ...auth.currentUser } as User);
    if (auth.currentUser.emailVerified) {
      showToast('Email telah terverifikasi! Mengaktifkan sinkronisasi Firestore.', 'success');
    } else {
      showToast('Email belum terverifikasi. Silakan klik tautan di email Anda.', 'error');
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    if (authMode === 'firebase') {
      await signOut(auth);
    }
    setCurrentUser(null);
    setFirebaseUser(null);
    setAuthMode('unauthenticated');
    showToast('Anda telah keluar dari sistem.', 'info');
  }, [authMode, showToast]);

  const seedFirestoreDatabase = useCallback(async () => {
    if (authMode !== 'firebase' || !firebaseUser?.emailVerified) {
      showToast('Sinkronisasi awal hanya tersedia untuk Admin terverifikasi.', 'error');
      return;
    }
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();

      const { id: _schoolId, ...schoolSettingsRest } = DEFAULT_SCHOOL_SETTINGS;
      batch.set(doc(db, 'school_settings', 'main'), {
        ...schoolSettingsRest,
        updatedBy: firebaseUser.uid,
        updatedAt: now,
      });

      for (const cls of SEED_CLASSES) {
        const { id, ...rest } = cls;
        batch.set(doc(db, 'classes', id), { ...rest, createdAt: now, updatedAt: now });
      }
      for (const std of SEED_STUDENTS) {
        const { id, ...rest } = std;
        batch.set(doc(db, 'students', id), { ...rest, createdAt: now, updatedAt: now });
      }
      for (const ppdb of SEED_PPDB) {
        const { id, ...rest } = ppdb;
        batch.set(doc(db, 'ppdb_registrations', id), { ...rest, createdAt: now, updatedAt: now });
      }
      for (const sch of SEED_SCHEDULES) {
        const { id, ...rest } = sch;
        batch.set(doc(db, 'schedules', id), { ...rest, createdAt: now, updatedAt: now });
      }
      for (const evt of SEED_EVENTS) {
        const { id, ...rest } = evt;
        batch.set(doc(db, 'academic_events', id), { ...rest, createdBy: firebaseUser.uid, createdAt: now, updatedAt: now });
      }
      for (const ann of SEED_ANNOUNCEMENTS) {
        const { id, ...rest } = ann;
        batch.set(doc(db, 'announcements', id), {
          title: rest.title,
          content: rest.content,
          category: rest.category,
          targetRole: rest.targetRole,
          academicYear: rest.academicYear,
          authorId: firebaseUser.uid,
          authorName: currentUser?.displayName || rest.authorName,
          pinned: rest.pinned,
          createdAt: now,
          updatedAt: now,
        });
      }
      for (const spp of SEED_SPP_BILLS) {
        const { id, ...rest } = spp;
        batch.set(doc(db, 'spp_bills', id), { ...rest, createdAt: now, updatedAt: now });
      }
      for (const att of SEED_ATTENDANCE) {
        const { id, ...rest } = att;
        batch.set(doc(db, 'attendance', id), { ...rest, recordedBy: firebaseUser.uid, createdAt: now, updatedAt: now });
      }
      for (const gtk of SEED_GTK_ATTENDANCE) {
        const { id, ...rest } = gtk;
        batch.set(doc(db, 'gtk_attendance', id), { ...rest, createdAt: now, updatedAt: now });
      }
      for (const jrn of SEED_JOURNALS) {
        const { id, ...rest } = jrn;
        batch.set(doc(db, 'teacher_journals', id), {
          ...rest,
          teacherId: firebaseUser.uid,
          teacherName: currentUser?.displayName || rest.teacherName,
          createdAt: now,
          updatedAt: now,
        });
      }
      for (const lms of SEED_LMS_ITEMS) {
        const { id, ...rest } = lms;
        batch.set(doc(db, 'lms_items', id), {
          ...rest,
          teacherId: firebaseUser.uid,
          teacherName: currentUser?.displayName || rest.teacherName,
          createdAt: now,
          updatedAt: now,
        });
      }
      for (const grd of SEED_GRADES) {
        const { id, ...rest } = grd;
        batch.set(doc(db, 'grades', id), {
          ...rest,
          teacherId: firebaseUser.uid,
          createdAt: now,
          updatedAt: now,
        });
      }
      for (const eks of SEED_EXTRACURRICULARS) {
        const { id, ...rest } = eks;
        batch.set(doc(db, 'extracurricular_grades', id), {
          ...rest,
          teacherId: firebaseUser.uid,
          createdAt: now,
          updatedAt: now,
        });
      }
      for (const pf of SEED_PORTFOLIOS) {
        const { id, ...rest } = pf;
        batch.set(doc(db, 'teacher_portfolios', id), {
          ...rest,
          teacherId: firebaseUser.uid,
          teacherName: currentUser?.displayName || rest.teacherName,
          createdAt: now,
          updatedAt: now,
        });
      }

      await batch.commit();
      showToast('Data awal sekolah berhasil disinkronkan ke Cloud Firestore!', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch_seed');
    }
  }, [authMode, firebaseUser, currentUser, showToast]);

  // Helper to persist a doc in Firestore or local state
  const upsertDoc = useCallback(
    async <T extends { id: string }>(
      colName: string,
      item: T,
      localSetter: React.Dispatch<React.SetStateAction<T[]>>,
      isNew: boolean
    ) => {
      if (authMode === 'firebase' && firebaseUser?.emailVerified) {
        const { id, ...rest } = item;
        const cleanRest: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(rest as Record<string, unknown>)) {
          if (v !== undefined) cleanRest[k] = v;
        }
        const path = `${colName}/${id}`;
        try {
          const payload = isNew
            ? { ...cleanRest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
            : { ...cleanRest, updatedAt: serverTimestamp() };
          await setDoc(doc(db, colName, id), payload, { merge: true });
        } catch (err) {
          handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
        }
      } else {
        localSetter((prev) => {
          const exists = prev.some((x) => x.id === item.id);
          return exists ? prev.map((x) => (x.id === item.id ? item : x)) : [item, ...prev];
        });
      }
    },
    [authMode, firebaseUser]
  );

  const removeDoc = useCallback(
    async <T extends { id: string }>(
      colName: string,
      id: string,
      localSetter: React.Dispatch<React.SetStateAction<T[]>>
    ) => {
      if (authMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await deleteDoc(doc(db, colName, id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `${colName}/${id}`);
        }
      } else {
        localSetter((prev) => prev.filter((x) => x.id !== id));
      }
    },
    [authMode, firebaseUser]
  );

  const saveSchoolSettings = useCallback(
    async (settings: SchoolSettings) => {
      if (authMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          const { id: _id, ...rest } = settings;
          await setDoc(
            doc(db, 'school_settings', 'main'),
            {
              ...rest,
              updatedBy: firebaseUser.uid,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, 'school_settings/main');
        }
      }
      setSchoolSettings(settings);
      setActiveAcademicYear(settings.activeAcademicYear);
      setActiveSemester(settings.activeSemester);
      showToast('Pengaturan sekolah berhasil disimpan.', 'success');
    },
    [authMode, firebaseUser, showToast]
  );

  const saveUserProfile = useCallback(
    async (profile: UserProfile) => {
      if (authMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          const profileRef = doc(db, 'user_profiles', profile.uid);
          const existingSnap = await getDoc(profileRef);
          const isNewProfile = !existingSnap.exists();
          await setDoc(
            profileRef,
            {
              uid: profile.uid,
              displayName: profile.displayName,
              role: profile.role,
              photoUrl: profile.photoUrl || '',
              nip: profile.nip || '',
              nis: profile.nis || '',
              subject: profile.subject || '',
              homeroomClassId: profile.homeroomClassId || '',
              studentClassId: profile.studentClassId || '',
              status: profile.status,
              ...(isNewProfile ? { createdAt: serverTimestamp() } : {}),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
          if (profile.role === 'admin' && currentUser?.role === 'admin') {
            const adminRef = doc(db, 'admins', profile.uid);
            const adminSnap = await getDoc(adminRef);
            if (!adminSnap.exists()) {
              await setDoc(adminRef, {
                uid: profile.uid,
                grantedBy: firebaseUser.uid,
                createdAt: serverTimestamp(),
              });
            }
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `user_profiles/${profile.uid}`);
        }
      }
      setUsers((prev) => {
        const exists = prev.some((u) => u.uid === profile.uid);
        return exists ? prev.map((u) => (u.uid === profile.uid ? profile : u)) : [profile, ...prev];
      });
      if (currentUser?.uid === profile.uid) {
        setCurrentUser(profile);
      }
      showToast('Profil pengguna berhasil diperbarui.', 'success');
    },
    [authMode, firebaseUser, currentUser, showToast]
  );

  const saveClass = useCallback(
    async (cls: SchoolClass) => {
      const isNew = !classes.some((c) => c.id === cls.id);
      await upsertDoc('classes', cls, setClasses, isNew);
      showToast(`Kelas ${cls.name} berhasil disimpan.`, 'success');
    },
    [classes, upsertDoc, showToast]
  );

  const deleteClass = useCallback(
    async (id: string) => {
      await removeDoc('classes', id, setClasses);
      showToast('Kelas berhasil dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  const saveStudent = useCallback(
    async (student: Student) => {
      const isNew = !students.some((s) => s.id === student.id);
      await upsertDoc('students', student, setStudents, isNew);
      showToast(`Data Buku Induk ${student.fullName} berhasil disimpan.`, 'success');
    },
    [students, upsertDoc, showToast]
  );

  const deleteStudent = useCallback(
    async (id: string) => {
      await removeDoc('students', id, setStudents);
      showToast('Data siswa berhasil dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  const savePpdb = useCallback(
    async (reg: PpdbRegistration) => {
      const isNew = !ppdbRegistrations.some((r) => r.id === reg.id);
      await upsertDoc('ppdb_registrations', reg, setPpdbRegistrations, isNew);
      showToast(`Data pendaftar ${reg.fullName} berhasil diperbarui.`, 'success');
    },
    [ppdbRegistrations, upsertDoc, showToast]
  );

  const deletePpdb = useCallback(
    async (id: string) => {
      await removeDoc('ppdb_registrations', id, setPpdbRegistrations);
      showToast('Data pendaftar PPDB dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  const saveSchedule = useCallback(
    async (sch: ScheduleItem) => {
      const isNew = !schedules.some((s) => s.id === sch.id);
      await upsertDoc('schedules', sch, setSchedules, isNew);
      showToast(`Jadwal ${sch.subject} berhasil disimpan.`, 'success');
    },
    [schedules, upsertDoc, showToast]
  );

  const deleteSchedule = useCallback(
    async (id: string) => {
      await removeDoc('schedules', id, setSchedules);
      showToast('Jadwal pelajaran dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  const saveEvent = useCallback(
    async (evt: AcademicEvent) => {
      const isNew = !academicEvents.some((e) => e.id === evt.id);
      await upsertDoc('academic_events', evt, setAcademicEvents, isNew);
      showToast(`Agenda "${evt.title}" berhasil disimpan.`, 'success');
    },
    [academicEvents, upsertDoc, showToast]
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      await removeDoc('academic_events', id, setAcademicEvents);
      showToast('Agenda kalender dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  const saveAnnouncement = useCallback(
    async (ann: Announcement) => {
      const isNew = !announcements.some((a) => a.id === ann.id);
      const { createdDateLabel: _label, ...cleanAnn } = ann;
      await upsertDoc(
        'announcements',
        {
          ...cleanAnn,
          authorId: authMode === 'firebase' && firebaseUser ? firebaseUser.uid : cleanAnn.authorId,
        } as Announcement,
        setAnnouncements,
        isNew
      );
      showToast('Pengumuman sekolah berhasil diterbitkan.', 'success');
    },
    [announcements, authMode, firebaseUser, upsertDoc, showToast]
  );

  const deleteAnnouncement = useCallback(
    async (id: string) => {
      await removeDoc('announcements', id, setAnnouncements);
      showToast('Pengumuman dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  const saveAttendance = useCallback(
    async (att: AttendanceRecord, silentToast = false) => {
      const isNew = !attendanceRecords.some((a) => a.id === att.id);
      await upsertDoc('attendance', att, setAttendanceRecords, isNew);
      if (!silentToast) {
        showToast(`Kehadiran ${att.studentName} (${att.status}) disimpan.`, 'success');
      }
    },
    [attendanceRecords, upsertDoc, showToast]
  );

  const saveGtkAttendance = useCallback(
    async (rec: GtkAttendanceRecord) => {
      const isNew = !gtkAttendance.some((g) => g.id === rec.id);
      await upsertDoc('gtk_attendance', rec, setGtkAttendance, isNew);
      showToast(`Presensi GTK ${rec.userName} (${rec.status}) berhasil disimpan.`, 'success');
    },
    [gtkAttendance, upsertDoc, showToast]
  );

  const deleteGtkAttendance = useCallback(
    async (id: string) => {
      await removeDoc('gtk_attendance', id, setGtkAttendance);
      showToast('Catatan presensi GTK dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  const saveLeaveRequest = useCallback(
    async (req: LeaveRequest) => {
      const isNew = !leaveRequests.some((l) => l.id === req.id);
      await upsertDoc('leave_requests', req, setLeaveRequests, isNew);
      showToast(`Pengajuan izin ${req.studentName} (${req.status}) disimpan.`, 'success');
    },
    [leaveRequests, upsertDoc, showToast]
  );

  const deleteLeaveRequest = useCallback(
    async (id: string) => {
      await removeDoc('leave_requests', id, setLeaveRequests);
      showToast('Pengajuan izin dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  const saveJournal = useCallback(
    async (journal: TeacherJournal) => {
      const isNew = !teacherJournals.some((j) => j.id === journal.id);
      await upsertDoc('teacher_journals', journal, setTeacherJournals, isNew);
      showToast('Jurnal mengajar guru berhasil disimpan.', 'success');
    },
    [teacherJournals, upsertDoc, showToast]
  );

  const deleteJournal = useCallback(
    async (id: string) => {
      await removeDoc('teacher_journals', id, setTeacherJournals);
      showToast('Jurnal guru dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  const saveLmsItem = useCallback(
    async (item: LmsItem, silentToast = false) => {
      const isNew = !lmsItems.some((l) => l.id === item.id);
      await upsertDoc('lms_items', item, setLmsItems, isNew);
      if (!silentToast) {
        showToast(`${item.type} "${item.title}" berhasil disimpan.`, 'success');
      }
    },
    [lmsItems, upsertDoc, showToast]
  );

  const deleteLmsItem = useCallback(
    async (id: string) => {
      await removeDoc('lms_items', id, setLmsItems);
      showToast('Item LMS dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  const submitLmsQuiz = useCallback(
    async (sub: LmsSubmission) => {
      if (authMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          const { id, ...rest } = sub;
          await setDoc(doc(db, 'lms_submissions', id), {
            ...rest,
            submittedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `lms_submissions/${sub.id}`);
        }
      } else {
        setLmsSubmissions((prev) => [sub, ...prev]);
      }
      showToast(`Kuis selesai dikerjakan! Skor Anda: ${sub.score}`, 'success');
    },
    [authMode, firebaseUser, showToast]
  );

  const saveGrade = useCallback(
    async (grade: GradeRecord, silentToast = false) => {
      const isNew = !grades.some((g) => g.id === grade.id);
      await upsertDoc('grades', grade, setGrades, isNew);
      if (!silentToast) {
        showToast(`Nilai ${grade.studentName} (${grade.subject}) berhasil disimpan.`, 'success');
      }
    },
    [grades, upsertDoc, showToast]
  );

  const saveExtracurricular = useCallback(
    async (eks: ExtracurricularRecord) => {
      const isNew = !extracurriculars.some((e) => e.id === eks.id);
      await upsertDoc('extracurricular_grades', eks, setExtracurriculars, isNew);
      showToast(`Nilai ${eks.category} ${eks.activityName} (${eks.studentName}) disimpan.`, 'success');
    },
    [extracurriculars, upsertDoc, showToast]
  );

  const deleteExtracurricular = useCallback(
    async (id: string) => {
      await removeDoc('extracurricular_grades', id, setExtracurriculars);
      showToast('Data ekstrakurikuler/kokurikuler dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  const saveLessonPlan = useCallback(
    async (plan: LessonPlan) => {
      if (authMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          const { id, ...rest } = plan;
          await setDoc(doc(db, 'lesson_plans', id), {
            ...rest,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `lesson_plans/${plan.id}`);
        }
      } else {
        setLessonPlans((prev) => [plan, ...prev]);
      }
      showToast('Perangkat ajar AI berhasil disimpan ke arsip.', 'success');
    },
    [authMode, firebaseUser, showToast]
  );

  const deleteLessonPlan = useCallback(
    async (id: string) => {
      await removeDoc('lesson_plans', id, setLessonPlans);
      showToast('Arsip perangkat ajar dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  const saveTeacherPortfolio = useCallback(
    async (portfolio: TeacherPortfolio) => {
      const stripUndefined = (obj: unknown): unknown => {
        if (Array.isArray(obj)) return obj.map(stripUndefined);
        if (obj && typeof obj === 'object') {
          const out: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(obj)) {
            if (v !== undefined) out[k] = stripUndefined(v);
          }
          return out;
        }
        return obj;
      };

      const sanitized: TeacherPortfolio = {
        ...portfolio,
        teacherId: portfolio.teacherId || currentUser?.uid || 'unknown',
        teacherName: (portfolio.teacherName || currentUser?.displayName || 'Guru').trim().slice(0, 120),
        title: portfolio.title.trim().slice(0, 200),
        subject: portfolio.subject.trim().slice(0, 100),
        topic: portfolio.topic.trim().slice(0, 220),
        educationLevel: portfolio.educationLevel?.trim().slice(0, 30) || '',
        gradeLevel: portfolio.gradeLevel?.trim().slice(0, 50) || '',
        duration: portfolio.duration?.trim().slice(0, 60) || '',
        modelType: portfolio.modelType?.trim().slice(0, 80) || '',
        difficulty: portfolio.difficulty?.trim().slice(0, 40) || '',
        letterType: portfolio.letterType?.trim().slice(0, 80) || '',
        content: stripUndefined(portfolio.content) as TeacherPortfolio['content'],
      };

      const isNew = !teacherPortfolios.some((p) => p.id === sanitized.id);
      await upsertDoc('teacher_portfolios', sanitized, setTeacherPortfolios, isNew);
      showToast(
        isNew
          ? `${sanitized.portfolioType} berhasil disimpan ke Portofolio Administrasi.`
          : `Perubahan pada "${sanitized.title}" berhasil diperbarui.`,
        'success'
      );
    },
    [currentUser, teacherPortfolios, upsertDoc, showToast]
  );

  const deleteTeacherPortfolio = useCallback(
    async (id: string) => {
      await removeDoc('teacher_portfolios', id, setTeacherPortfolios);
      showToast('Dokumen dari Portofolio Administrasi dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  const duplicateTeacherPortfolio = useCallback(
    async (portfolio: TeacherPortfolio): Promise<TeacherPortfolio> => {
      const clonedContent = JSON.parse(JSON.stringify(portfolio.content)) as TeacherPortfolio['content'];
      const copy: TeacherPortfolio = {
        ...portfolio,
        id: `pf_${Date.now()}`,
        teacherId: currentUser?.uid || portfolio.teacherId,
        teacherName: currentUser?.displayName || portfolio.teacherName,
        title: `${portfolio.title} (Salinan)`.slice(0, 200),
        content: clonedContent,
      };
      await upsertDoc('teacher_portfolios', copy, setTeacherPortfolios, true);
      showToast(`Salinan "${copy.title}" ditambahkan ke Portofolio Anda.`, 'success');
      return copy;
    },
    [currentUser, upsertDoc, showToast]
  );

  const saveHabitLog = useCallback(
    async (log: HabitLog) => {
      const isNew = !habitLogs.some((h) => h.id === log.id);
      await upsertDoc('habits_logs', log, setHabitLogs, isNew);
      showToast(`Jurnal 7 Kebiasaan Anak Hebat tersimpan (${log.scoreCount}/7).`, 'success');
    },
    [habitLogs, upsertDoc, showToast]
  );

  const saveSppBill = useCallback(
    async (bill: SppBill) => {
      const isNew = !sppBills.some((b) => b.id === bill.id);
      await upsertDoc('spp_bills', bill, setSppBills, isNew);
      showToast(`Status tagihan SPP ${bill.studentName} (${bill.month}) diperbarui.`, 'success');
    },
    [sppBills, upsertDoc, showToast]
  );

  const createSppBillsBulk = useCallback(
    async (bills: SppBill[]) => {
      if (bills.length === 0) return;
      if (authMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          const batch = writeBatch(db);
          const now = serverTimestamp();
          for (const bill of bills) {
            const { id, ...rest } = bill;
            batch.set(doc(db, 'spp_bills', id), { ...rest, createdAt: now, updatedAt: now });
          }
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'spp_bills_bulk');
        }
      } else {
        setSppBills((prev) => {
          const existingIds = new Set(prev.map((x) => x.id));
          const toAdd = bills.filter((b) => !existingIds.has(b.id));
          return [...toAdd, ...prev];
        });
      }
      showToast(`${bills.length} tagihan SPP kelas berhasil diterbitkan.`, 'success');
    },
    [authMode, firebaseUser, showToast]
  );

  const deleteSppBill = useCallback(
    async (id: string) => {
      await removeDoc('spp_bills', id, setSppBills);
      showToast('Tagihan SPP dihapus.', 'info');
    },
    [removeDoc, showToast]
  );

  return (
    <EduDataContext.Provider
      value={{
        authMode,
        firebaseUser,
        currentUser,
        isEmailVerified,
        isLoadingData,
        activeAcademicYear,
        activeSemester,
        setActiveAcademicYear,
        setActiveSemester,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        enterDemoMode,
        logout,
        resendVerificationEmail,
        refreshAuthVerification,
        seedFirestoreDatabase,
        schoolSettings,
        users,
        classes,
        students,
        ppdbRegistrations,
        schedules,
        academicEvents,
        announcements,
        attendanceRecords,
        gtkAttendance,
        leaveRequests,
        teacherJournals,
        lmsItems,
        lmsSubmissions,
        grades,
        extracurriculars,
        lessonPlans,
        teacherPortfolios,
        habitLogs,
        sppBills,
        saveSchoolSettings,
        saveUserProfile,
        saveClass,
        deleteClass,
        saveStudent,
        deleteStudent,
        savePpdb,
        deletePpdb,
        saveSchedule,
        deleteSchedule,
        saveEvent,
        deleteEvent,
        saveAnnouncement,
        deleteAnnouncement,
        saveAttendance,
        saveGtkAttendance,
        deleteGtkAttendance,
        saveLeaveRequest,
        deleteLeaveRequest,
        saveJournal,
        deleteJournal,
        saveLmsItem,
        deleteLmsItem,
        submitLmsQuiz,
        saveGrade,
        saveExtracurricular,
        deleteExtracurricular,
        saveLessonPlan,
        deleteLessonPlan,
        saveTeacherPortfolio,
        deleteTeacherPortfolio,
        duplicateTeacherPortfolio,
        saveHabitLog,
        saveSppBill,
        createSppBillsBulk,
        deleteSppBill,
      }}
    >
      {children}
    </EduDataContext.Provider>
  );
}

export function useEduData() {
  const ctx = useContext(EduDataContext);
  if (!ctx) {
    throw new Error('useEduData must be used within EduDataProvider');
  }
  return ctx;
}
