import React, { useMemo, useState } from 'react';
import { CalendarDays, Clock, Layers, Plus, Trash2 } from 'lucide-react';
import { useEduData } from '../../context/EduDataContext';
import type { AcademicEvent, ScheduleItem, SchoolClass } from '../../types/edu';
import { formatDateId } from '../../utils/eduHelpers';
import { useToast } from '../ToastProvider';

const DAYS: ScheduleItem['day'][] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function ClassesScheduleView() {
  const {
    currentUser,
    activeAcademicYear,
    activeSemester,
    users,
    classes,
    schedules,
    academicEvents,
    saveClass,
    deleteClass,
    saveSchedule,
    deleteSchedule,
    saveEvent,
    deleteEvent,
  } = useEduData();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'classes' | 'schedules' | 'calendar'>('classes');
  const [scheduleClassFilter, setScheduleClassFilter] = useState('Semua');

  const isAdmin = currentUser?.role === 'admin';
  const teachers = useMemo(() => users.filter((u) => u.role === 'guru'), [users]);

  const yearClasses = useMemo(
    () => classes.filter((c) => c.academicYear === activeAcademicYear),
    [classes, activeAcademicYear]
  );

  const yearSchedules = useMemo(
    () =>
      schedules.filter(
        (s) =>
          s.academicYear === activeAcademicYear &&
          s.semester === activeSemester &&
          (scheduleClassFilter === 'Semua' || s.classId === scheduleClassFilter)
      ),
    [schedules, activeAcademicYear, activeSemester, scheduleClassFilter]
  );

  const yearEvents = useMemo(
    () => academicEvents.filter((e) => e.academicYear === activeAcademicYear && e.semester === activeSemester),
    [academicEvents, activeAcademicYear, activeSemester]
  );

  // Class Form
  const [clsName, setClsName] = useState('');
  const [clsLevel, setClsLevel] = useState('X');
  const [clsMajor, setClsMajor] = useState('Fase E (Umum)');
  const [clsTeacherId, setClsTeacherId] = useState(teachers[0]?.uid || '');
  const [clsRoom, setClsRoom] = useState('Ruang 103');
  const [clsCap, setClsCap] = useState(36);

  // Schedule Form
  const [schDay, setSchDay] = useState<ScheduleItem['day']>('Senin');
  const [schStart, setSchStart] = useState('07:30');
  const [schEnd, setSchEnd] = useState('09:00');
  const [schSubject, setSchSubject] = useState('');
  const [schClassId, setSchClassId] = useState(yearClasses[0]?.id || classes[0]?.id || '');
  const [schTeacherId, setSchTeacherId] = useState(teachers[0]?.uid || '');
  const [schRoom, setSchRoom] = useState('Ruang 201');

  // Event Form
  const [evtTitle, setEvtTitle] = useState('');
  const [evtCat, setEvtCat] = useState<AcademicEvent['category']>('Kegiatan Sekolah');
  const [evtStart, setEvtStart] = useState('2026-12-01');
  const [evtEnd, setEvtEnd] = useState('2026-12-01');
  const [evtDesc, setEvtDesc] = useState('');

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clsName.trim()) {
      showToast('Nama kelas wajib diisi.', 'error');
      return;
    }
    const teacher = teachers.find((t) => t.uid === clsTeacherId);
    const payload: SchoolClass = {
      id: `cls_${Date.now()}`,
      name: clsName.trim(),
      level: clsLevel,
      major: clsMajor.trim(),
      academicYear: activeAcademicYear,
      homeroomTeacherId: teacher?.uid || '',
      homeroomTeacherName: teacher?.displayName || 'Belum Ditugaskan',
      capacity: Number(clsCap) || 36,
      room: clsRoom.trim(),
    };
    await saveClass(payload);
    setClsName('');
  };

  const handleAssignTeacher = async (cls: SchoolClass, teacherUid: string) => {
    const teacher = teachers.find((t) => t.uid === teacherUid);
    await saveClass({
      ...cls,
      homeroomTeacherId: teacherUid,
      homeroomTeacherName: teacher?.displayName || 'Belum Ditugaskan',
    });
  };

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schSubject.trim() || !schClassId) {
      showToast('Mata pelajaran dan kelas wajib diisi.', 'error');
      return;
    }
    const cls = classes.find((c) => c.id === schClassId);
    const teacher = teachers.find((t) => t.uid === schTeacherId);
    const payload: ScheduleItem = {
      id: `sch_${Date.now()}`,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      day: schDay,
      startTime: schStart,
      endTime: schEnd,
      subject: schSubject.trim(),
      classId: schClassId,
      className: cls?.name || '-',
      teacherId: teacher?.uid || '',
      teacherName: teacher?.displayName || 'Guru Mapel',
      room: schRoom.trim(),
    };
    await saveSchedule(payload);
    setSchSubject('');
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evtTitle.trim() || !evtStart) {
      showToast('Judul agenda dan tanggal mulai wajib diisi.', 'error');
      return;
    }
    const payload: AcademicEvent = {
      id: `evt_${Date.now()}`,
      academicYear: activeAcademicYear,
      semester: activeSemester,
      title: evtTitle.trim(),
      category: evtCat,
      startDate: evtStart,
      endDate: evtEnd || evtStart,
      description: evtDesc.trim(),
      createdBy: currentUser?.uid,
    };
    await saveEvent(payload);
    setEvtTitle('');
    setEvtDesc('');
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setTab('classes')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            tab === 'classes' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Struktur Kelas &amp; Wali Kelas
        </button>
        <button
          type="button"
          onClick={() => setTab('schedules')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            tab === 'schedules' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Jadwal Pelajaran &amp; Mengajar
        </button>
        <button
          type="button"
          onClick={() => setTab('calendar')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            tab === 'calendar' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CalendarDays className="w-3.5 h-3.5" />
          Kalender Akademik
        </button>
      </div>

      {/* Tab 1: Struktur Kelas */}
      {tab === 'classes' && (
        <div className="space-y-5">
          {isAdmin && (
            <form onSubmit={handleAddClass} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-900">Tambah Rombongan Belajar ({activeAcademicYear})</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <div>
                  <label htmlFor="cls-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Rombel
                  </label>
                  <input
                    id="cls-name"
                    type="text"
                    value={clsName}
                    onChange={(e) => setClsName(e.target.value)}
                    placeholder="Contoh: XI-IPA-2"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="cls-lvl" className="block text-xs font-medium text-slate-700 mb-1">
                    Tingkat
                  </label>
                  <select
                    id="cls-lvl"
                    value={clsLevel}
                    onChange={(e) => setClsLevel(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="X">Kelas X</option>
                    <option value="XI">Kelas XI</option>
                    <option value="XII">Kelas XII</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cls-maj" className="block text-xs font-medium text-slate-700 mb-1">
                    Fase / Peminatan
                  </label>
                  <input
                    id="cls-maj"
                    type="text"
                    value={clsMajor}
                    onChange={(e) => setClsMajor(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="cls-wali" className="block text-xs font-medium text-slate-700 mb-1">
                    Wali Kelas
                  </label>
                  <select
                    id="cls-wali"
                    value={clsTeacherId}
                    onChange={(e) => setClsTeacherId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {teachers.map((t) => (
                      <option key={t.uid} value={t.uid}>
                        {t.displayName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="cls-room" className="block text-xs font-medium text-slate-700 mb-1">
                    Ruang &amp; Kuota
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      id="cls-room"
                      type="text"
                      value={clsRoom}
                      onChange={(e) => setClsRoom(e.target.value)}
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="number"
                      aria-label="Kapasitas kelas"
                      value={clsCap}
                      onChange={(e) => setClsCap(Number(e.target.value))}
                      className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {yearClasses.map((cls) => (
              <div key={cls.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Kelas {cls.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {cls.major} &middot; {cls.room}
                      </p>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => deleteClass(cls.id)}
                        aria-label={`Hapus kelas ${cls.name}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Kapasitas Rombel</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">{cls.capacity} siswa</span>
                    </div>
                    <div>
                      <label htmlFor={`wali-${cls.id}`} className="block text-slate-500 mb-1">
                        Wali Kelas:
                      </label>
                      {isAdmin ? (
                        <select
                          id={`wali-${cls.id}`}
                          value={cls.homeroomTeacherId}
                          onChange={(e) => handleAssignTeacher(cls, e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50"
                        >
                          <option value="">Belum Ditugaskan</option>
                          {teachers.map((t) => (
                            <option key={t.uid} value={t.uid}>
                              {t.displayName}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <p className="font-semibold text-slate-800">{cls.homeroomTeacherName}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Jadwal Pelajaran */}
      {tab === 'schedules' && (
        <div className="space-y-5">
          {isAdmin && (
            <form onSubmit={handleAddSchedule} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-900">
                Tambah Jadwal Mengajar ({activeAcademicYear} &middot; {activeSemester})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <div>
                  <label htmlFor="sch-day" className="block text-xs font-medium text-slate-700 mb-1">
                    Hari
                  </label>
                  <select
                    id="sch-day"
                    value={schDay}
                    onChange={(e) => setSchDay(e.target.value as ScheduleItem['day'])}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="sch-time" className="block text-xs font-medium text-slate-700 mb-1">
                    Jam (Mulai - Selesai)
                  </label>
                  <div className="grid grid-cols-2 gap-1">
                    <input
                      id="sch-time"
                      type="time"
                      value={schStart}
                      onChange={(e) => setSchStart(e.target.value)}
                      className="w-full px-2 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                    />
                    <input
                      type="time"
                      aria-label="Jam selesai"
                      value={schEnd}
                      onChange={(e) => setSchEnd(e.target.value)}
                      className="w-full px-2 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="sch-subj" className="block text-xs font-medium text-slate-700 mb-1">
                    Mata Pelajaran
                  </label>
                  <input
                    id="sch-subj"
                    type="text"
                    value={schSubject}
                    onChange={(e) => setSchSubject(e.target.value)}
                    placeholder="Contoh: Fisika"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="sch-cls" className="block text-xs font-medium text-slate-700 mb-1">
                    Kelas
                  </label>
                  <select
                    id="sch-cls"
                    value={schClassId}
                    onChange={(e) => setSchClassId(e.target.value)}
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
                  <label htmlFor="sch-tch" className="block text-xs font-medium text-slate-700 mb-1">
                    Guru Pengampu
                  </label>
                  <select
                    id="sch-tch"
                    value={schTeacherId}
                    onChange={(e) => setSchTeacherId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {teachers.map((t) => (
                      <option key={t.uid} value={t.uid}>
                        {t.displayName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full px-4 py-2 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800"
                  >
                    Simpan Jadwal
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">Jadwal Pelajaran Mingguan ({yearSchedules.length})</h3>
              <select
                aria-label="Filter jadwal per kelas"
                value={scheduleClassFilter}
                onChange={(e) => setScheduleClassFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              >
                <option value="Semua">Semua Kelas</option>
                {yearClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    Kelas {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Hari</th>
                    <th className="py-3 px-4">Waktu</th>
                    <th className="py-3 px-4">Kelas</th>
                    <th className="py-3 px-4">Mata Pelajaran</th>
                    <th className="py-3 px-4">Guru Pengampu</th>
                    <th className="py-3 px-4">Ruang</th>
                    {isAdmin && <th className="py-3 px-4 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {yearSchedules.map((sch) => (
                    <tr key={sch.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900">{sch.day}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                        {sch.startTime} - {sch.endTime}
                      </td>
                      <td className="py-3 px-4 font-medium text-blue-700">{sch.className}</td>
                      <td className="py-3 px-4 font-medium text-slate-900">{sch.subject}</td>
                      <td className="py-3 px-4 text-xs text-slate-700">{sch.teacherName}</td>
                      <td className="py-3 px-4 text-xs text-slate-500">{sch.room}</td>
                      {isAdmin && (
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => deleteSchedule(sch.id)}
                            aria-label={`Hapus jadwal ${sch.subject}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Kalender Akademik */}
      {tab === 'calendar' && (
        <div className="space-y-5">
          {isAdmin && (
            <form onSubmit={handleAddEvent} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-900">
                Tambah Agenda Kalender Akademik ({activeAcademicYear} &middot; {activeSemester})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="lg:col-span-2">
                  <label htmlFor="evt-title" className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Kegiatan / Agenda
                  </label>
                  <input
                    id="evt-title"
                    type="text"
                    value={evtTitle}
                    onChange={(e) => setEvtTitle(e.target.value)}
                    placeholder="Contoh: Penilaian Tengah Semester"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="evt-cat" className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    id="evt-cat"
                    value={evtCat}
                    onChange={(e) => setEvtCat(e.target.value as AcademicEvent['category'])}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="Ujian">Ujian</option>
                    <option value="Libur">Libur</option>
                    <option value="Kegiatan Sekolah">Kegiatan Sekolah</option>
                    <option value="Rapat">Rapat</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="evt-start" className="block text-xs font-medium text-slate-700 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    id="evt-start"
                    type="date"
                    value={evtStart}
                    onChange={(e) => setEvtStart(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="evt-end" className="block text-xs font-medium text-slate-700 mb-1">
                    Tanggal Selesai
                  </label>
                  <input
                    id="evt-end"
                    type="date"
                    value={evtEnd}
                    onChange={(e) => setEvtEnd(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  aria-label="Deskripsi kegiatan"
                  value={evtDesc}
                  onChange={(e) => setEvtDesc(e.target.value)}
                  placeholder="Keterangan singkat agenda..."
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800 shrink-0"
                >
                  Simpan Agenda
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {yearEvents.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                Belum ada agenda kalender akademik untuk periode {activeAcademicYear} ({activeSemester}).
              </p>
            ) : (
              yearEvents.map((evt) => (
                <div key={evt.id} className="p-5 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-blue-700">{evt.category}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>
                        {formatDateId(evt.startDate)}
                        {evt.endDate && evt.endDate !== evt.startDate ? ` s.d. ${formatDateId(evt.endDate)}` : ''}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-1">{evt.title}</h3>
                    {evt.description && <p className="text-sm text-slate-600 mt-1">{evt.description}</p>}
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => deleteEvent(evt.id)}
                      aria-label={`Hapus agenda ${evt.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
