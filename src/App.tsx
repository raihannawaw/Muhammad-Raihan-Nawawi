import React, { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/ToastProvider';
import { EduDataProvider, useEduData } from './context/EduDataContext';
import { AuthScreen } from './components/AuthScreen';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/views/DashboardView';
import { StudentsView } from './components/views/StudentsView';
import { PpdbView } from './components/views/PpdbView';
import { ClassesScheduleView } from './components/views/ClassesScheduleView';
import { AttendanceLeaveView } from './components/views/AttendanceLeaveView';
import { TeacherJournalAiView } from './components/views/TeacherJournalAiView';
import { AiPerangkatAjarView } from './components/views/AiPerangkatAjarView';
import { AiAssessmentView } from './components/views/AiAssessmentView';
import { TeacherPortfolioView } from './components/views/TeacherPortfolioView';
import { LmsGradesView } from './components/views/LmsGradesView';
import { SevenHabitsView } from './components/views/SevenHabitsView';
import { SppFinanceView } from './components/views/SppFinanceView';
import { SchoolSettingsView } from './components/views/SchoolSettingsView';
import type { ActiveMenuId } from './types/edu';

function EduAdminShell() {
  const {
    authMode,
    currentUser,
    isLoadingData,
    schoolSettings,
    activeAcademicYear,
    activeSemester,
    leaveRequests,
    sppBills,
    logout,
  } = useEduData();

  const [activeMenu, setActiveMenu] = useState<ActiveMenuId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pendingLeavesCount = useMemo(
    () => leaveRequests.filter((l) => l.academicYear === activeAcademicYear && l.status === 'Menunggu').length,
    [leaveRequests, activeAcademicYear]
  );

  const pendingSppCount = useMemo(
    () =>
      sppBills.filter(
        (b) =>
          b.academicYear === activeAcademicYear &&
          b.semester === activeSemester &&
          b.status === 'Menunggu Verifikasi'
      ).length,
    [sppBills, activeAcademicYear, activeSemester]
  );

  if (authMode === 'loading' || isLoadingData) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-700">
        <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
        <p className="text-sm font-medium">Memuat sesi dan data sekolah Edu Admin...</p>
      </div>
    );
  }

  if (authMode === 'unauthenticated' || !currentUser) {
    return <AuthScreen />;
  }

  // Ensure role-restricted menus redirect cleanly if role changed
  const safeMenu: ActiveMenuId =
    currentUser.role === 'siswa' &&
    (activeMenu === 'students' ||
      activeMenu === 'ppdb' ||
      activeMenu === 'journal_ai' ||
      activeMenu === 'ai_teaching_tools' ||
      activeMenu === 'ai_assessment' ||
      activeMenu === 'teacher_portfolio')
      ? 'dashboard'
      : currentUser.role === 'guru' && activeMenu === 'ppdb'
      ? 'dashboard'
      : activeMenu;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        currentUser={currentUser}
        schoolName={schoolSettings.schoolName}
        schoolLogo={schoolSettings.logoUrl}
        activeMenu={safeMenu}
        onSelectMenu={setActiveMenu}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onLogout={logout}
        pendingLeavesCount={pendingLeavesCount}
        pendingSppCount={pendingSppCount}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar activeMenu={safeMenu} onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {safeMenu === 'dashboard' && <DashboardView onNavigate={setActiveMenu} />}
          {safeMenu === 'students' && <StudentsView />}
          {safeMenu === 'ppdb' && <PpdbView />}
          {safeMenu === 'classes_schedule' && <ClassesScheduleView />}
          {safeMenu === 'attendance_leave' && <AttendanceLeaveView />}
          {safeMenu === 'journal_ai' && <TeacherJournalAiView />}
          {safeMenu === 'ai_teaching_tools' && <AiPerangkatAjarView />}
          {safeMenu === 'ai_assessment' && <AiAssessmentView />}
          {safeMenu === 'teacher_portfolio' && <TeacherPortfolioView />}
          {safeMenu === 'lms_grades' && <LmsGradesView />}
          {safeMenu === 'seven_habits' && <SevenHabitsView />}
          {safeMenu === 'spp_finance' && <SppFinanceView />}
          {safeMenu === 'settings' && <SchoolSettingsView />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <EduDataProvider>
          <EduAdminShell />
        </EduDataProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
