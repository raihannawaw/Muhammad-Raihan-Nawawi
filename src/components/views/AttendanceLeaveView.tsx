import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Camera,
  Check,
  ClipboardCheck,
  Eye,
  QrCode,
  Trash2,
  Upload,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useEduData } from '../../context/EduDataContext';
import type {
  AttendanceStatus,
  GtkAttendanceRecord,
  GtkAttendanceStatus,
  LeaveRequest,
} from '../../types/edu';
import {
  compressImageFile,
  formatDateId,
  generateQrMatrix,
  getDateRange,
  sanitizeFirestoreId,
  summarizeMonthlyAttendance,
} from '../../utils/eduHelpers';
import { StatusBadge } from '../StatusBadge';
import { useToast } from '../ToastProvider';

function QrSvg({ code, size = 76 }: { code: string; size?: number }) {
  const matrix = useMemo(() => generateQrMatrix(code, 21), [code]);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 21 21"
      role="img"
      aria-label={`Kode QR ${code}`}
      className="bg-white p-1 border border-slate-200 rounded"
    >
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0F172A" /> : null
        )
      )}
    </svg>
  );
}

export function AttendanceLeaveView() {
  const {
    currentUser,
    activeAcademicYear,
    activeSemester,
    classes,
    students,
    attendanceRecords,
    gtkAttendance,
    leaveRequests,
    saveAttendance,
    saveGtkAttendance,
    deleteGtkAttendance,
    saveLeaveRequest,
  } = useEduData();
  const { showToast } = useToast();

  const isStaff = currentUser?.role === 'admin' || currentUser?.role === 'guru';
  const isAdmin = currentUser?.role === 'admin';

  const yearClasses = useMemo(
    () => classes.filter((c) => c.academicYear === activeAcademicYear),
    [classes, activeAcademicYear]
  );

  const [staffTab, setStaffTab] = useState<'daily' | 'monthly' | 'gtk' | 'leave'>('daily');
  const [selectedClassId, setSelectedClassId] = useState(yearClasses[0]?.id || classes[0]?.id || 'cls_xi_ipa_1');
  const [selectedDate, setSelectedDate] = useState('2026-11-26');
  const [selectedMonth, setSelectedMonth] = useState('2026-11');
  const [previewProof, setPreviewProof] = useState<string | null>(null);

  // QR Scanner state
  const [qrInput, setQrInput] = useState('');
  const [lastScanned, setLastScanned] = useState<{ name: string; nis: string; time: string } | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // GTK Attendance Form
  const [gtkDate, setGtkDate] = useState('2026-11-26');
  const [gtkStatus, setGtkStatus] = useState<GtkAttendanceStatus>('Hadir');
  const [gtkCheckIn, setGtkCheckIn] = useState('07:00');
  const [gtkCheckOut, setGtkCheckOut] = useState('');
  const [gtkNotes, setGtkNotes] = useState('');

  // Teacher review notes per leave request
  const [reviewNotesById, setReviewNotesById] = useState<Record<string, string>>({});

  // Student Leave Form
  const [leaveType, setLeaveType] = useState<'Izin' | 'Sakit'>('Izin');
  const [leaveStart, setLeaveStart] = useState('2026-11-27');
  const [leaveEnd, setLeaveEnd] = useState('2026-11-27');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveProof, setLeaveProof] = useState('');

  const classStudents = useMemo(
    () =>
      students.filter(
        (s) =>
          s.academicYear === activeAcademicYear &&
          s.statusKeberadaan === 'Aktif' &&
          s.classId === selectedClassId
      ),
    [students, activeAcademicYear, selectedClassId]
  );

  const allActiveYearStudents = useMemo(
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

  const monthlySummary = useMemo(
    () =>
      summarizeMonthlyAttendance(
        classStudents,
        attendanceRecords.filter((a) => a.academicYear === activeAcademicYear),
        selectedMonth
      ),
    [classStudents, attendanceRecords, activeAcademicYear, selectedMonth]
  );

  const visibleGtk = useMemo(
    () =>
      gtkAttendance.filter(
        (g) => g.academicYear === activeAcademicYear && g.semester === activeSemester
      ),
    [gtkAttendance, activeAcademicYear, activeSemester]
  );

  const visibleLeaves = useMemo(() => {
    return leaveRequests.filter((l) => {
      if (l.academicYear !== activeAcademicYear) return false;
      if (currentUser?.role === 'siswa') {
        return l.studentUid === currentUser.uid || l.studentName === currentUser.displayName;
      }
      return true;
    });
  }, [leaveRequests, activeAcademicYear, currentUser]);

  const pendingLeaveCount = useMemo(
    () => visibleLeaves.filter((l) => l.status === 'Menunggu').length,
    [visibleLeaves]
  );

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleMarkAttendance = async (
    studentId: string,
    studentName: string,
    status: AttendanceStatus,
    classIdOverride?: string,
    classNameOverride?: string,
    notes = ''
  ) => {
    if (!currentUser) return;
    const cls = classes.find((c) => c.id === (classIdOverride || selectedClassId));
    const id = `att_${selectedDate}_${sanitizeFirestoreId(studentId)}`;
    await saveAttendance({
      id,
      date: selectedDate,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      classId: classIdOverride || selectedClassId,
      className: classNameOverride || cls?.name || '-',
      studentId,
      studentName,
      status,
      recordedBy: currentUser.uid,
      notes,
    });
  };

  const handleQrScanValue = async (rawCode: string) => {
    const cleaned = rawCode.trim().replace(/^EDU:/i, '');
    if (!cleaned) {
      showToast('Masukkan atau pindai kode NIS / QR Kartu Siswa.', 'error');
      return;
    }
    const target = allActiveYearStudents.find(
      (s) => s.nis.toLowerCase() === cleaned.toLowerCase() || s.id.toLowerCase() === cleaned.toLowerCase()
    );
    if (!target) {
      showToast(`Siswa dengan kode/NIS "${cleaned}" tidak ditemukan pada TA ${activeAcademicYear}.`, 'error');
      return;
    }
    const timeStr = new Date().toTimeString().slice(0, 5);
    await handleMarkAttendance(
      target.id,
      target.fullName,
      'Hadir',
      target.classId,
      target.className,
      `Scan QR Kartu Siswa (${timeStr})`
    );
    setLastScanned({ name: target.fullName, nis: target.nis, time: timeStr });
    setQrInput('');
  };

  const toggleCameraScanner = async () => {
    if (cameraActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraActive(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('Kamera tidak tersedia di browser ini. Gunakan input NIS atau Simulasi Scan Kartu.', 'info');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      showToast('Izin kamera belum tersedia. Gunakan Simulasi Scan QR atau input kode NIS.', 'info');
    }
  };

  const handleSaveGtk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const rec: GtkAttendanceRecord = {
      id: `gtk_${sanitizeFirestoreId(currentUser.uid)}_${gtkDate}`,
      userUid: currentUser.uid,
      userName: currentUser.displayName,
      roleLabel: currentUser.subject || (isAdmin ? 'Kepala Sekolah / Admin' : 'Guru'),
      date: gtkDate,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      status: gtkStatus,
      checkInTime: gtkCheckIn || '07:00',
      checkOutTime: gtkCheckOut,
      notes: gtkNotes.trim(),
    };
    await saveGtkAttendance(rec);
    setGtkNotes('');
  };

  const handleGtkClockOut = async (rec: GtkAttendanceRecord) => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    await saveGtkAttendance({
      ...rec,
      checkOutTime: nowTime,
    });
  };

  const handleUploadProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 640, 0.78);
      setLeaveProof(compressed);
      showToast('Bukti foto izin berhasil dilampirkan.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal unggah foto', 'error');
    }
  };

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !leaveReason.trim()) {
      showToast('Alasan pengajuan izin/sakit wajib diisi.', 'error');
      return;
    }
    const cls = classes.find((c) => c.id === (myStudentProfile?.classId || currentUser.studentClassId));
    const req: LeaveRequest = {
      id: `lv_${Date.now()}`,
      studentId: myStudentProfile?.id || currentUser.uid,
      studentUid: currentUser.uid,
      studentName: myStudentProfile?.fullName || currentUser.displayName,
      classId: cls?.id || myStudentProfile?.classId || 'cls_xi_ipa_1',
      className: cls?.name || myStudentProfile?.className || 'XI-IPA-1',
      academicYear: activeAcademicYear,
      semester: activeSemester,
      type: leaveType,
      startDate: leaveStart,
      endDate: leaveEnd || leaveStart,
      reason: leaveReason.trim(),
      proofPhotoUrl: leaveProof,
      status: 'Menunggu',
    };
    await saveLeaveRequest(req);
    setLeaveReason('');
    setLeaveProof('');
  };

  const handleReviewLeave = async (req: LeaveRequest, decision: 'Disetujui' | 'Ditolak') => {
    const customNote = (reviewNotesById[req.id] || '').trim();
    const noteText =
      customNote ||
      (decision === 'Disetujui'
        ? 'Disetujui dan tercatat otomatis pada rekap kehadiran siswa.'
        : 'Ditolak karena keterangan/bukti belum sesuai.');

    await saveLeaveRequest({
      ...req,
      status: decision,
      reviewedBy: currentUser?.displayName || 'Guru / Admin',
      reviewNotes: noteText,
    });

    if (decision === 'Disetujui' && currentUser) {
      const dates = getDateRange(req.startDate, req.endDate);
      for (const d of dates) {
        await saveAttendance(
          {
            id: `att_${d}_${sanitizeFirestoreId(req.studentId)}`,
            date: d,
            academicYear: req.academicYear,
            semester: req.semester,
            classId: req.classId,
            className: req.className,
            studentId: req.studentId,
            studentName: req.studentName,
            status: req.type,
            recordedBy: currentUser.uid,
            notes: `Izin disetujui (${req.type}): ${req.reason.slice(0, 120)}`,
          },
          true
        );
      }
      showToast(
        `Izin ${req.studentName} disetujui & ${dates.length} hari otomatis tercatat ke Rekap Kehadiran Siswa.`,
        'success'
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Staff Navigation Tabs */}
      {isStaff && (
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setStaffTab('daily')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
              staffTab === 'daily' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            Presensi &amp; Scan QR Siswa
          </button>
          <button
            type="button"
            onClick={() => setStaffTab('monthly')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
              staffTab === 'monthly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            Rekap Bulanan Siswa
          </button>
          <button
            type="button"
            onClick={() => setStaffTab('gtk')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
              staffTab === 'gtk' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Absensi Mandiri GTK
          </button>
          <button
            type="button"
            onClick={() => setStaffTab('leave')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
              staffTab === 'leave' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Verifikasi Izin ({pendingLeaveCount})
          </button>
        </div>
      )}

      {/* TAB 1: DAILY ATTENDANCE & REAL-TIME QR SCANNER */}
      {isStaff && staffTab === 'daily' && (
        <div className="space-y-6">
          {/* QR Scan Panel */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <QrCode className="w-5 h-5 text-blue-600" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">Absensi Scan Real-time (QR Kartu Siswa)</h2>
                  <p className="text-xs text-slate-500">
                    Pindai QR kartu pelajar atau masukkan NIS siswa untuk mencatat kehadiran otomatis pada tanggal{' '}
                    <span className="font-semibold text-slate-700">{formatDateId(selectedDate)}</span>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleCameraScanner}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg"
              >
                <Camera className="w-3.5 h-3.5" />
                {cameraActive ? 'Matikan Kamera' : 'Aktifkan Kamera QR'}
              </button>
            </div>

            {cameraActive && (
              <div className="bg-slate-950 rounded-xl p-3 flex flex-col items-center gap-2">
                <video ref={videoRef} autoPlay playsInline muted className="max-h-48 rounded-lg" />
                <p className="text-xs text-slate-300">Arahkan QR Kartu Siswa ke kamera, atau gunakan input NIS di bawah.</p>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleQrScanValue(qrInput);
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                aria-label="Kode QR atau NIS siswa"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="Ketik / pindai kode QR (contoh: EDU:25261001 atau 25261001)..."
                className="flex-1 px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#0F172A] text-white text-sm font-semibold rounded-lg hover:bg-slate-800 shrink-0"
              >
                Catat Hadir (Scan)
              </button>
            </form>

            {lastScanned && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5 flex items-center justify-between text-xs text-emerald-900">
                <span>
                  <strong>Scan Berhasil:</strong> {lastScanned.name} (NIS {lastScanned.nis}) tercatat{' '}
                  <strong>Hadir</strong> pukul {lastScanned.time}.
                </span>
                <StatusBadge status="Hadir" />
              </div>
            )}

            {/* Quick QR Cards Strip */}
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2.5">
                Simulasi Kartu QR Siswa Kelas Terpilih (Klik untuk Scan Otomatis):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {classStudents.map((st) => {
                  const qrCode = `EDU:${st.nis}`;
                  const existing = attendanceRecords.find(
                    (a) => a.date === selectedDate && a.studentId === st.id
                  );
                  return (
                    <div
                      key={st.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/60"
                    >
                      <QrSvg code={qrCode} size={64} />
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-xs font-bold text-slate-900 truncate">{st.fullName}</p>
                        <p className="text-[11px] font-mono text-slate-500">{qrCode}</p>
                        <div className="flex items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleQrScanValue(qrCode)}
                            className="px-2.5 py-1 text-[11px] font-semibold bg-blue-600 text-white rounded-md hover:bg-blue-700"
                          >
                            Simulasi Scan QR
                          </button>
                          {existing && <StatusBadge status={existing.status} />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Daily Attendance Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-blue-600" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">Input Presensi Harian Siswa</h2>
                  <p className="text-xs text-slate-500">Pilih kelas dan tanggal untuk mencatat atau memperbarui kehadiran.</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Pilih kelas presensi"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {yearClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      Kelas {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  aria-label="Tanggal presensi"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">NIS</th>
                    <th className="py-3 px-4">Nama Siswa</th>
                    <th className="py-3 px-4">Status Saat Ini</th>
                    <th className="py-3 px-4">Keterangan</th>
                    <th className="py-3 px-4 text-right">Tandai Kehadiran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {classStudents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        Tidak ada siswa aktif di kelas ini untuk TA {activeAcademicYear}.
                      </td>
                    </tr>
                  ) : (
                    classStudents.map((st) => {
                      const existing = attendanceRecords.find(
                        (a) => a.date === selectedDate && a.studentId === st.id
                      );
                      return (
                        <tr key={st.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">{st.nis}</td>
                          <td className="py-3 px-4 font-semibold text-slate-900">{st.fullName}</td>
                          <td className="py-3 px-4">
                            {existing ? (
                              <StatusBadge status={existing.status} />
                            ) : (
                              <span className="text-xs text-slate-400">Belum dicatat</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-500 max-w-[200px] truncate">
                            {existing?.notes || '-'}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-1.5">
                              {(['Hadir', 'Izin', 'Sakit', 'Alpa'] as AttendanceStatus[]).map((statusOption) => (
                                <button
                                  key={statusOption}
                                  type="button"
                                  onClick={() => handleMarkAttendance(st.id, st.fullName, statusOption)}
                                  className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                                    existing?.status === statusOption
                                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                  }`}
                                >
                                  {statusOption}
                                </button>
                              ))}
                            </div>
                          </td>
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

      {/* TAB 2: MONTHLY ATTENDANCE RECAP */}
      {isStaff && staffTab === 'monthly' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Rekap Kehadiran Bulanan Siswa</h2>
              <p className="text-xs text-slate-500">
                Akumulasi presensi Hadir, Sakit, Izin, dan Alpa (termasuk izin yang disetujui otomatis).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Pilih kelas rekap bulanan"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                {yearClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    Kelas {c.name}
                  </option>
                ))}
              </select>
              <input
                type="month"
                aria-label="Pilih bulan rekap"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">NIS</th>
                  <th className="py-3 px-4">Nama Siswa</th>
                  <th className="py-3 px-4 text-center">Hadir</th>
                  <th className="py-3 px-4 text-center">Sakit</th>
                  <th className="py-3 px-4 text-center">Izin</th>
                  <th className="py-3 px-4 text-center">Alpa</th>
                  <th className="py-3 px-4 text-center">Total Hari</th>
                  <th className="py-3 px-4 text-right">% Kehadiran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {monthlySummary.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      Tidak ada siswa aktif di kelas ini.
                    </td>
                  </tr>
                ) : (
                  monthlySummary.map((row) => (
                    <tr key={row.studentId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">{row.nis}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{row.studentName}</td>
                      <td className="py-3 px-4 text-center font-mono text-emerald-700 font-bold tabular-nums">{row.hadir}</td>
                      <td className="py-3 px-4 text-center font-mono text-amber-700 font-semibold tabular-nums">{row.sakit}</td>
                      <td className="py-3 px-4 text-center font-mono text-blue-700 font-semibold tabular-nums">{row.izin}</td>
                      <td className="py-3 px-4 text-center font-mono text-red-700 font-semibold tabular-nums">{row.alpa}</td>
                      <td className="py-3 px-4 text-center font-mono text-slate-600 tabular-nums">{row.total}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                        {row.percentage}%
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: ABSENSI MANDIRI GTK */}
      {isStaff && staffTab === 'gtk' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveGtk} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Absensi Mandiri Guru &amp; Tenaga Kependidikan (GTK)</h2>
              <p className="text-xs text-slate-500">
                Catat jam masuk, status kehadiran harian, dan jam pulang Anda ({currentUser?.displayName}).
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label htmlFor="gtk-date" className="block text-xs font-medium text-slate-700 mb-1">
                  Tanggal
                </label>
                <input
                  id="gtk-date"
                  type="date"
                  value={gtkDate}
                  onChange={(e) => setGtkDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="gtk-status" className="block text-xs font-medium text-slate-700 mb-1">
                  Status Kehadiran
                </label>
                <select
                  id="gtk-status"
                  value={gtkStatus}
                  onChange={(e) => setGtkStatus(e.target.value as GtkAttendanceStatus)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="Hadir">Hadir</option>
                  <option value="Dinas Luar">Dinas Luar</option>
                  <option value="Izin">Izin</option>
                  <option value="Sakit">Sakit</option>
                </select>
              </div>
              <div>
                <label htmlFor="gtk-in" className="block text-xs font-medium text-slate-700 mb-1">
                  Jam Masuk
                </label>
                <input
                  id="gtk-in"
                  type="time"
                  value={gtkCheckIn}
                  onChange={(e) => setGtkCheckIn(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label htmlFor="gtk-out" className="block text-xs font-medium text-slate-700 mb-1">
                  Jam Pulang (Opsional)
                </label>
                <input
                  id="gtk-out"
                  type="time"
                  value={gtkCheckOut}
                  onChange={(e) => setGtkCheckOut(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="gtk-notes" className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Aktivitas
                </label>
                <input
                  id="gtk-notes"
                  type="text"
                  value={gtkNotes}
                  onChange={(e) => setGtkNotes(e.target.value)}
                  placeholder="Contoh: Piket pagi / Rapat"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800"
              >
                <UserCheck className="w-4 h-4" />
                Simpan Presensi GTK
              </button>
            </div>
          </form>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Log Kehadiran GTK ({visibleGtk.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Nama GTK</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 font-mono">Masuk</th>
                    <th className="py-3 px-4 font-mono">Pulang</th>
                    <th className="py-3 px-4">Catatan</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {visibleGtk.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        Belum ada data absensi GTK pada semester ini.
                      </td>
                    </tr>
                  ) : (
                    visibleGtk.map((g) => (
                      <tr key={g.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 text-xs text-slate-600">{formatDateId(g.date)}</td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{g.userName}</p>
                          {g.roleLabel && <p className="text-xs text-slate-500">{g.roleLabel}</p>}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={g.status} />
                        </td>
                        <td className="py-3 px-4 font-mono text-xs tabular-nums">{g.checkInTime}</td>
                        <td className="py-3 px-4 font-mono text-xs tabular-nums">{g.checkOutTime || '-'}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{g.notes || '-'}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            {!g.checkOutTime && g.userUid === currentUser?.uid && (
                              <button
                                type="button"
                                onClick={() => handleGtkClockOut(g)}
                                className="px-2.5 py-1 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700"
                              >
                                Catat Pulang
                              </button>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => deleteGtkAttendance(g.id)}
                                aria-label={`Hapus presensi ${g.userName}`}
                                className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Student QR Card + Leave Submission Form */}
      {currentUser?.role === 'siswa' && (
        <>
          <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <QrSvg code={`EDU:${myStudentProfile?.nis || currentUser.nis || '25261001'}`} size={76} />
              <div>
                <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Kartu Presensi QR Siswa</p>
                <h2 className="text-base font-bold text-slate-900">
                  {myStudentProfile?.fullName || currentUser.displayName}
                </h2>
                <p className="text-xs text-slate-600 font-mono">
                  NIS: {myStudentProfile?.nis || currentUser.nis || '25261001'} &middot; Kelas{' '}
                  {myStudentProfile?.className || 'XI-IPA-1'}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 max-w-xs">
              Tunjukkan kode QR ini kepada guru piket atau pemindai sekolah saat tiba untuk mencatat kehadiran otomatis.
            </p>
          </section>

          <form onSubmit={handleSubmitLeave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Ajukan Izin / Surat Keterangan Sakit</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="lv-type" className="block text-xs font-medium text-slate-700 mb-1">
                  Jenis Pengajuan
                </label>
                <select
                  id="lv-type"
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as 'Izin' | 'Sakit')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="Izin">Izin Kegiatan / Keluarga</option>
                  <option value="Sakit">Sakit</option>
                </select>
              </div>
              <div>
                <label htmlFor="lv-start" className="block text-xs font-medium text-slate-700 mb-1">
                  Tanggal Mulai
                </label>
                <input
                  id="lv-start"
                  type="date"
                  value={leaveStart}
                  onChange={(e) => setLeaveStart(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label htmlFor="lv-end" className="block text-xs font-medium text-slate-700 mb-1">
                  Tanggal Selesai
                </label>
                <input
                  id="lv-end"
                  type="date"
                  value={leaveEnd}
                  onChange={(e) => setLeaveEnd(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label htmlFor="lv-reason" className="block text-xs font-medium text-slate-700 mb-1">
                Keterangan / Alasan Lengkap <span className="text-red-600">*</span>
              </label>
              <textarea
                id="lv-reason"
                rows={2}
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                placeholder="Jelaskan alasan izin atau sakit secara jelas..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium rounded-lg cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{leaveProof ? 'Bukti Foto Terlampir (Ganti)' : 'Unggah Bukti Foto / Surat Dokter'}</span>
                <input type="file" accept="image/*" onChange={handleUploadProof} className="sr-only" />
              </label>
              <button
                type="submit"
                className="px-5 py-2 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800"
              >
                Kirim Pengajuan Izin
              </button>
            </div>
          </form>
        </>
      )}

      {/* TAB 4 (Staff) or Leave History (Student) */}
      {(!isStaff || staffTab === 'leave') && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              {isStaff ? 'Pusat Verifikasi Izin & Ketidakhadiran Siswa' : 'Riwayat Pengajuan Izin Saya'}
            </h2>
            {isStaff && (
              <p className="text-xs text-slate-500 mt-0.5">
                Menyetujui izin akan otomatis mencatat status Sakit/Izin ke Rekap Kehadiran Siswa sesuai rentang tanggal.
              </p>
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {visibleLeaves.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">Belum ada pengajuan izin atau sakit.</p>
            ) : (
              visibleLeaves.map((req) => (
                <div key={req.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{req.studentName}</span>
                      <span className="text-xs text-slate-500">Kelas {req.className}</span>
                      <StatusBadge status={req.type} />
                      <StatusBadge status={req.status} />
                    </div>
                    <p className="text-xs text-slate-500">
                      Tanggal: {formatDateId(req.startDate)}
                      {req.endDate && req.endDate !== req.startDate ? ` s.d. ${formatDateId(req.endDate)}` : ''}
                    </p>
                    <p className="text-sm text-slate-700">{req.reason}</p>
                    {req.reviewNotes && (
                      <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                        <strong>Catatan Guru ({req.reviewedBy || 'Verifikator'}):</strong> {req.reviewNotes}
                      </p>
                    )}
                    {isStaff && req.status === 'Menunggu' && (
                      <div className="pt-1 max-w-md">
                        <input
                          type="text"
                          aria-label={`Catatan guru untuk ${req.studentName}`}
                          value={reviewNotesById[req.id] || ''}
                          onChange={(e) =>
                            setReviewNotesById((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="Tulis catatan verifikasi guru (opsional)..."
                          className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {req.proofPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewProof(req.proofPhotoUrl)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Lihat Bukti
                      </button>
                    )}
                    {isStaff && req.status === 'Menunggu' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleReviewLeave(req, 'Disetujui')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewLeave(req, 'Ditolak')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-red-600 text-white hover:bg-red-700 rounded-lg"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Tolak
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {previewProof && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Bukti Izin"
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setPreviewProof(null)}
        >
          <div className="bg-white rounded-xl max-w-lg w-full p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Bukti Lampiran Izin / Sakit</h3>
              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                aria-label="Tutup pratinjau bukti"
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewProof}
              alt="Bukti surat izin"
              referrerPolicy="no-referrer"
              className="w-full max-h-[65vh] object-contain rounded-lg border border-slate-200"
            />
          </div>
        </div>
      )}
    </div>
  );
}
