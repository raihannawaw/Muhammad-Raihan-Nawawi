import React, { useMemo, useState } from 'react';
import { Check, Eye, Lock, Plus, Upload, X, XCircle } from 'lucide-react';
import { useEduData } from '../../context/EduDataContext';
import type { SppBill } from '../../types/edu';
import { compressImageFile, formatRupiah, summarizeSppStats } from '../../utils/eduHelpers';
import { StatusBadge } from '../StatusBadge';
import { useToast } from '../ToastProvider';

export function SppFinanceView() {
  const {
    currentUser,
    activeAcademicYear,
    activeSemester,
    classes,
    students,
    sppBills,
    saveSppBill,
    createSppBillsBulk,
  } = useEduData();
  const { showToast } = useToast();

  const isAdmin = currentUser?.role === 'admin';
  const isGuru = currentUser?.role === 'guru';
  const isStudent = currentUser?.role === 'siswa';

  const yearClasses = useMemo(
    () => classes.filter((c) => c.academicYear === activeAcademicYear),
    [classes, activeAcademicYear]
  );

  const yearStudents = useMemo(
    () => students.filter((s) => s.academicYear === activeAcademicYear && s.statusKeberadaan === 'Aktif'),
    [students, activeAcademicYear]
  );

  const homeroomClass = useMemo(
    () => classes.find((c) => c.id === currentUser?.homeroomClassId),
    [classes, currentUser?.homeroomClassId]
  );

  const [billMode, setBillMode] = useState<'class' | 'student'>('class');
  const [bClassId, setBClassId] = useState(yearClasses[0]?.id || classes[0]?.id || '');
  const [bStudentId, setBStudentId] = useState(yearStudents[0]?.id || '');
  const [bMonth, setBMonth] = useState('Desember 2026');
  const [bAmount, setBAmount] = useState(450000);
  const [bDue, setBDue] = useState('2026-12-10');
  const [filterClassId, setFilterClassId] = useState('all');
  const [previewProof, setPreviewProof] = useState<string | null>(null);

  const visibleBills = useMemo(() => {
    return sppBills.filter((b) => {
      if (b.academicYear !== activeAcademicYear || b.semester !== activeSemester) return false;
      if (isStudent) return b.studentUid === currentUser?.uid || b.studentName === currentUser?.displayName;
      if (isGuru && currentUser?.homeroomClassId) {
        return b.classId === currentUser.homeroomClassId || b.className === homeroomClass?.name;
      }
      if (isAdmin && filterClassId !== 'all') {
        return b.classId === filterClassId;
      }
      return true;
    });
  }, [sppBills, activeAcademicYear, activeSemester, isStudent, isGuru, isAdmin, currentUser, homeroomClass, filterClassId]);

  const stats = useMemo(() => summarizeSppStats(visibleBills), [visibleBills]);

  const handleCreateBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const monthLabel = bMonth.trim();
    if (!monthLabel) {
      showToast('Bulan tagihan wajib diisi.', 'error');
      return;
    }

    if (billMode === 'class') {
      const targetStudents = yearStudents.filter((s) => s.classId === bClassId);
      if (targetStudents.length === 0) {
        showToast('Tidak ada siswa aktif di kelas tersebut.', 'error');
        return;
      }
      const toCreate: SppBill[] = [];
      for (const st of targetStudents) {
        const alreadyExists = sppBills.some(
          (b) =>
            b.studentId === st.id &&
            b.academicYear === activeAcademicYear &&
            b.semester === activeSemester &&
            b.month.toLowerCase() === monthLabel.toLowerCase()
        );
        if (!alreadyExists) {
          toCreate.push({
            id: `spp_${st.id}_${monthLabel.replace(/[^a-zA-Z0-9]+/g, '_')}_${Date.now().toString().slice(-4)}`,
            studentId: st.id,
            studentUid: st.ownerUid || st.id,
            studentName: st.fullName,
            classId: st.classId,
            className: st.className,
            academicYear: activeAcademicYear,
            semester: activeSemester,
            month: monthLabel,
            amount: Number(bAmount) || 450000,
            dueDate: bDue,
            status: 'Belum Bayar',
            proofUrl: '',
            paidAt: '',
            notes: '',
          });
        }
      }
      if (toCreate.length === 0) {
        showToast(`Semua siswa kelas ini sudah memiliki tagihan ${monthLabel}.`, 'info');
        return;
      }
      await createSppBillsBulk(toCreate);
      return;
    }

    if (!bStudentId) return;
    const st = students.find((s) => s.id === bStudentId);
    if (!st) return;
    const payload: SppBill = {
      id: `spp_${st.id}_${Date.now()}`,
      studentId: st.id,
      studentUid: st.ownerUid || st.id,
      studentName: st.fullName,
      classId: st.classId,
      className: st.className,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      month: monthLabel,
      amount: Number(bAmount) || 450000,
      dueDate: bDue,
      status: 'Belum Bayar',
      proofUrl: '',
      paidAt: '',
      notes: '',
    };
    await saveSppBill(payload);
  };

  const handleUploadTransferProof = async (bill: SppBill, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 640, 0.78);
      await saveSppBill({
        ...bill,
        proofUrl: compressed,
        paidAt: new Date().toISOString().slice(0, 10),
        status: 'Menunggu Verifikasi',
        notes: 'Bukti transfer diunggah oleh siswa/wali.',
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal unggah bukti transfer', 'error');
    }
  };

  const handleVerifySpp = async (bill: SppBill, decision: 'Lunas' | 'Ditolak') => {
    if (!isAdmin) return;
    await saveSppBill({
      ...bill,
      status: decision,
      verifiedBy: currentUser?.displayName || 'Admin Keuangan',
      notes: decision === 'Lunas' ? 'Pembayaran terverifikasi lunas.' : 'Bukti transfer ditolak, silakan unggah ulang.',
    });
  };

  return (
    <div className="space-y-6">
      {/* Guru Read-Only Notice */}
      {isGuru && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-5 py-3.5 flex items-center gap-3 text-sm text-blue-900">
          <Lock className="w-4 h-4 text-blue-700 shrink-0" />
          <p>
            <strong>Mode Pantau (Read-Only):</strong> Guru memantau status pembayaran SPP siswa di kelas binaannya
            {homeroomClass ? ` (${homeroomClass.name})` : ''}. Verifikasi bukti transfer dan penerbitan tagihan dilakukan oleh Administrator.
          </p>
        </div>
      )}

      {/* Stats Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Tagihan SPP</p>
          <p className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-1">
            {formatRupiah(stats.totalAmount)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{stats.totalBills} tagihan tercatat</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Sudah Lunas</p>
          <p className="text-xl font-bold text-emerald-700 font-mono tabular-nums mt-1">
            {formatRupiah(stats.paidAmount)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{stats.paidCount} tagihan lunas ({stats.collectionRate}%)</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Menunggu Verifikasi</p>
          <p className="text-2xl font-bold text-amber-700 font-mono tabular-nums mt-1">{stats.pendingCount}</p>
          <p className="text-xs text-slate-500 mt-1">Bukti transfer perlu diperiksa</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Sisa Belum Terbayar</p>
          <p className="text-xl font-bold text-red-700 font-mono tabular-nums mt-1">
            {formatRupiah(stats.unpaidAmount)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{stats.unpaidCount} tagihan belum lunas</p>
        </div>
      </section>

      {/* Admin Create Bill Form (Bulk per Class or Single Student) */}
      {isAdmin && (
        <form onSubmit={handleCreateBill} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Terbitkan Tagihan SPP Baru</h2>
              <p className="text-xs text-slate-500">Buat tagihan massal untuk seluruh siswa dalam 1 kelas atau per siswa.</p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setBillMode('class')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  billMode === 'class' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Massal Per Kelas
              </button>
              <button
                type="button"
                onClick={() => setBillMode('student')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  billMode === 'student' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Per Siswa
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            {billMode === 'class' ? (
              <div className="lg:col-span-2">
                <label htmlFor="spp-cls" className="block text-xs font-medium text-slate-700 mb-1">
                  Target Kelas (Massal)
                </label>
                <select
                  id="spp-cls"
                  value={bClassId}
                  onChange={(e) => setBClassId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {yearClasses.map((c) => {
                    const count = yearStudents.filter((s) => s.classId === c.id).length;
                    return (
                      <option key={c.id} value={c.id}>
                        Kelas {c.name} ({count} siswa aktif)
                      </option>
                    );
                  })}
                </select>
              </div>
            ) : (
              <div className="lg:col-span-2">
                <label htmlFor="spp-std" className="block text-xs font-medium text-slate-700 mb-1">
                  Pilih Siswa
                </label>
                <select
                  id="spp-std"
                  value={bStudentId}
                  onChange={(e) => setBStudentId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {yearStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.className})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="spp-month" className="block text-xs font-medium text-slate-700 mb-1">
                Bulan Tagihan
              </label>
              <input
                id="spp-month"
                type="text"
                value={bMonth}
                onChange={(e) => setBMonth(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label htmlFor="spp-amt" className="block text-xs font-medium text-slate-700 mb-1">
                Nominal (Rp)
              </label>
              <input
                id="spp-amt"
                type="number"
                value={bAmount}
                onChange={(e) => setBAmount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label htmlFor="spp-due" className="block text-xs font-medium text-slate-700 mb-1">
                Jatuh Tempo
              </label>
              <input
                id="spp-due"
                type="date"
                value={bDue}
                onChange={(e) => setBDue(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800"
              >
                <Plus className="w-4 h-4" />
                {billMode === 'class' ? 'Terbitkan Kelas' : 'Buat Tagihan'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Bills Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            Daftar Tagihan &amp; Pembayaran SPP ({visibleBills.length})
          </h2>
          {isAdmin && (
            <select
              aria-label="Filter tagihan SPP per kelas"
              value={filterClassId}
              onChange={(e) => setFilterClassId(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">Semua Kelas</option>
              {yearClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  Kelas {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Siswa</th>
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4">Bulan</th>
                <th className="py-3 px-4 text-right">Nominal</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Catatan</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {visibleBills.map((bill) => (
                <tr key={bill.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-slate-900">{bill.studentName}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{bill.className}</td>
                  <td className="py-3 px-4 text-slate-800">{bill.month}</td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {formatRupiah(bill.amount)}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={bill.status} />
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 max-w-[200px] truncate">{bill.notes || '-'}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      {bill.proofUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewProof(bill.proofUrl)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Bukti
                        </button>
                      )}
                      {isStudent && bill.status !== 'Lunas' && (
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Unggah Bukti</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleUploadTransferProof(bill, e)}
                            className="sr-only"
                          />
                        </label>
                      )}
                      {isAdmin && bill.status !== 'Lunas' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleVerifySpp(bill, 'Lunas')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 text-white text-xs font-medium rounded-lg hover:bg-emerald-700"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Verifikasi Lunas
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerifySpp(bill, 'Ditolak')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-600 text-white text-xs font-medium rounded-lg hover:bg-red-700"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Tolak
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {previewProof && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Bukti Transfer SPP"
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setPreviewProof(null)}
        >
          <div className="bg-white rounded-xl max-w-lg w-full p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Bukti Transfer Pembayaran SPP</h3>
              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                aria-label="Tutup pratinjau bukti SPP"
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewProof}
              alt="Bukti Transfer SPP"
              referrerPolicy="no-referrer"
              className="w-full max-h-[65vh] object-contain rounded-lg border border-slate-200"
            />
          </div>
        </div>
      )}
    </div>
  );
}
