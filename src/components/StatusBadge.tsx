import React from 'react';
import { CheckCircle2, Clock, Info, XCircle } from 'lucide-react';

type Tone = 'green' | 'amber' | 'red' | 'blue' | 'slate';

const STATUS_MAP: Record<string, { tone: Tone; icon: 'check' | 'clock' | 'x' | 'info' }> = {
  Aktif: { tone: 'green', icon: 'check' },
  Lunas: { tone: 'green', icon: 'check' },
  Disetujui: { tone: 'green', icon: 'check' },
  Diterima: { tone: 'green', icon: 'check' },
  Hadir: { tone: 'green', icon: 'check' },
  Terverifikasi: { tone: 'blue', icon: 'check' },
  'Lulus/Tamat Belajar (Alumni)': { tone: 'blue', icon: 'info' },
  Menunggu: { tone: 'amber', icon: 'clock' },
  'Menunggu Verifikasi': { tone: 'amber', icon: 'clock' },
  Cadangan: { tone: 'amber', icon: 'clock' },
  Izin: { tone: 'blue', icon: 'info' },
  Sakit: { tone: 'amber', icon: 'info' },
  'Mutasi Keluar/Pindah Sekolah': { tone: 'slate', icon: 'info' },
  'Belum Bayar': { tone: 'amber', icon: 'clock' },
  'Mengundurkan Diri': { tone: 'red', icon: 'x' },
  Dikeluarkan: { tone: 'red', icon: 'x' },
  Ditolak: { tone: 'red', icon: 'x' },
  Alpa: { tone: 'red', icon: 'x' },
  Nonaktif: { tone: 'slate', icon: 'x' },
  'Dinas Luar': { tone: 'blue', icon: 'info' },
  'Sangat Baik': { tone: 'green', icon: 'check' },
  Baik: { tone: 'blue', icon: 'check' },
  Cukup: { tone: 'amber', icon: 'info' },
  Kurang: { tone: 'red', icon: 'x' },
};

const TONE_CLASSES: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-800 border-red-200',
  blue: 'bg-blue-50 text-blue-800 border-blue-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_MAP[status] || { tone: 'slate' as Tone, icon: 'info' as const };
  const Icon =
    cfg.icon === 'check'
      ? CheckCircle2
      : cfg.icon === 'clock'
      ? Clock
      : cfg.icon === 'x'
      ? XCircle
      : Info;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-md border whitespace-nowrap ${TONE_CLASSES[cfg.tone]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}
