import React from 'react';
import {
  Award,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileCheck2,
  FileQuestion,
  FolderArchive,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  NotebookPen,
  Settings,
  Sparkles,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { ActiveMenuId, UserProfile, UserRole } from '../types/edu';
import { ASSET_IMAGES } from '../data/seedData';

interface SidebarProps {
  currentUser: UserProfile;
  schoolName: string;
  schoolLogo: string;
  activeMenu: ActiveMenuId;
  onSelectMenu: (menu: ActiveMenuId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
  pendingLeavesCount: number;
  pendingSppCount: number;
}

interface MenuItem {
  id: ActiveMenuId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  badgeCount?: number;
}

export function Sidebar({
  currentUser,
  schoolName,
  schoolLogo,
  activeMenu,
  onSelectMenu,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
  pendingLeavesCount,
  pendingSppCount,
}: SidebarProps) {
  const roleLabel =
    currentUser.role === 'admin'
      ? 'Administrator'
      : currentUser.role === 'guru'
      ? 'Guru / Wali Kelas'
      : 'Siswa';

  const menuGroups: Array<{ title: string; items: MenuItem[] }> = [
    {
      title: 'Utama & Data Master',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'guru', 'siswa'] },
        { id: 'students', label: 'Data Siswa & Buku Induk', icon: Users, roles: ['admin', 'guru'] },
        { id: 'ppdb', label: 'PPDB Online', icon: UserPlus, roles: ['admin'] },
        {
          id: 'classes_schedule',
          label: 'Kelas, Jadwal & Kalender',
          icon: CalendarDays,
          roles: ['admin', 'guru', 'siswa'],
        },
      ],
    },
    {
      title: 'Akademik & Pengajaran',
      items: [
        {
          id: 'attendance_leave',
          label: currentUser.role === 'siswa' ? 'Pengajuan Izin & Sakit' : 'Absensi & Verifikasi Izin',
          icon: ClipboardCheck,
          roles: ['admin', 'guru', 'siswa'],
          badgeCount: currentUser.role !== 'siswa' ? pendingLeavesCount : 0,
        },
        {
          id: 'journal_ai',
          label: 'Jurnal Mengajar Guru',
          icon: NotebookPen,
          roles: ['admin', 'guru'],
        },
        {
          id: 'ai_teaching_tools',
          label: 'Perangkat Ajar (AI)',
          icon: Sparkles,
          roles: ['admin', 'guru'],
        },
        {
          id: 'ai_assessment',
          label: 'Asesmen (AI)',
          icon: FileQuestion,
          roles: ['admin', 'guru'],
        },
        {
          id: 'teacher_portfolio',
          label: 'Portofolio Administrasi',
          icon: FolderArchive,
          roles: ['admin', 'guru'],
        },
        {
          id: 'lms_grades',
          label: currentUser.role === 'siswa' ? 'LMS, Ujian & Rapor' : 'LMS, Nilai & E-Raport',
          icon: BookOpen,
          roles: ['admin', 'guru', 'siswa'],
        },
        {
          id: 'seven_habits',
          label: '7 Kebiasaan Anak Hebat',
          icon: HeartHandshake,
          roles: ['admin', 'guru', 'siswa'],
        },
      ],
    },
    {
      title: 'Keuangan & Sistem',
      items: [
        {
          id: 'spp_finance',
          label: currentUser.role === 'guru' ? 'Pantau Keuangan SPP' : 'Keuangan & Tagihan SPP',
          icon: Wallet,
          roles: ['admin', 'guru', 'siswa'],
          badgeCount: currentUser.role === 'admin' ? pendingSppCount : 0,
        },
        {
          id: 'settings',
          label: 'Pengaturan & Profil Saya',
          icon: Settings,
          roles: ['admin', 'guru', 'siswa'],
        },
      ],
    },
  ];

  const handleSelect = (id: ActiveMenuId) => {
    onSelectMenu(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F172A] text-slate-200 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={schoolLogo || ASSET_IMAGES.logo}
            alt="Logo Sekolah"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-lg object-cover bg-white p-0.5 shrink-0"
          />
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">Edu Admin</p>
              <p className="text-[11px] text-slate-400 truncate">{schoolName}</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          className="hidden lg:flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active User Profile at Top of Sidebar */}
      <div className={`px-3.5 py-4 border-b border-slate-800/80 shrink-0 ${collapsed ? 'flex justify-center' : ''}`}>
        <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
          <img
            src={currentUser.photoUrl || ASSET_IMAGES.adminAvatar}
            alt={currentUser.displayName}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-xl object-cover border border-slate-700 shrink-0"
          />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{currentUser.displayName}</p>
              <p className="text-xs text-blue-300 font-medium truncate flex items-center gap-1 mt-0.5">
                {currentUser.role === 'admin' && <FileCheck2 className="w-3.5 h-3.5 shrink-0" />}
                {currentUser.role === 'guru' && <Award className="w-3.5 h-3.5 shrink-0" />}
                {currentUser.role === 'siswa' && <GraduationCap className="w-3.5 h-3.5 shrink-0" />}
                <span>{roleLabel}</span>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Navigasi Utama" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {menuGroups.map((group) => {
          const visibleItems = group.items.filter((i) => i.roles.includes(currentUser.role));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title}>
              {!collapsed && (
                <p className="px-2.5 mb-2 text-[11px] font-semibold text-slate-400 tracking-wide">
                  {group.title}
                </p>
              )}
              <div className="space-y-1">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeMenu === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      title={collapsed ? item.label : undefined}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      } ${collapsed ? 'justify-center' : ''}`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!collapsed && <span className="flex-1 text-left truncate">{item.label}</span>}
                      {!collapsed && item.badgeCount && item.badgeCount > 0 ? (
                        <span className="px-1.5 py-0.5 text-[11px] font-mono tabular-nums font-semibold rounded bg-amber-500/20 text-amber-300">
                          {item.badgeCount}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom Sign Out Button */}
      <div className="p-3 border-t border-slate-800/80 shrink-0">
        <button
          type="button"
          onClick={onLogout}
          title={collapsed ? 'Keluar Sistem' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-300 hover:bg-red-950/50 hover:text-red-200 transition-colors ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Keluar Sistem</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden lg:block shrink-0 border-r border-slate-800 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[264px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={onCloseMobile} aria-hidden="true" />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
