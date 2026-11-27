import React, { useState } from 'react';
import { Building2, Save, Shield, Upload, UserCog } from 'lucide-react';
import { useEduData } from '../../context/EduDataContext';
import { ACADEMIC_YEARS, ASSET_IMAGES } from '../../data/seedData';
import type { SchoolSettings, Semester, UserProfile, UserRole } from '../../types/edu';
import { compressImageFile } from '../../utils/eduHelpers';
import { useToast } from '../ToastProvider';
import { StatusBadge } from '../StatusBadge';

export function SchoolSettingsView() {
  const {
    currentUser,
    schoolSettings,
    saveSchoolSettings,
    users,
    saveUserProfile,
    classes,
  } = useEduData();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'school' | 'profile' | 'accounts'>(
    currentUser?.role === 'admin' ? 'school' : 'profile'
  );

  // School settings form state
  const [schoolForm, setSchoolForm] = useState<SchoolSettings>(schoolSettings);
  const [savingSchool, setSavingSchool] = useState(false);

  // My Profile state
  const [profileForm, setProfileForm] = useState<UserProfile>(
    currentUser || {
      uid: 'u1',
      displayName: '',
      role: 'siswa',
      photoUrl: ASSET_IMAGES.adminAvatar,
      status: 'Aktif',
    }
  );
  const [savingProfile, setSavingProfile] = useState(false);

  // Add/Edit user state (Admin only)
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('guru');
  const [newUserNipOrNis, setNewUserNipOrNis] = useState('');
  const [newUserSubject, setNewUserSubject] = useState('');

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 480, 0.85);
      setSchoolForm((prev) => ({ ...prev, logoUrl: compressed }));
      showToast('Logo sekolah siap disimpan.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah logo', 'error');
    }
  };

  const handleProfilePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 480, 0.82);
      setProfileForm((prev) => ({ ...prev, photoUrl: compressed }));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah foto profil', 'error');
    }
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolForm.schoolName.trim() || !schoolForm.npsn.trim() || !schoolForm.principalName.trim()) {
      showToast('Nama sekolah, NPSN, dan Nama Kepala Sekolah wajib diisi.', 'error');
      return;
    }
    setSavingSchool(true);
    try {
      await saveSchoolSettings(schoolForm);
    } finally {
      setSavingSchool(false);
    }
  };

  const handleSaveMyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.displayName.trim()) {
      showToast('Nama lengkap wajib diisi.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await saveUserProfile(profileForm);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim()) {
      showToast('Nama akun baru wajib diisi.', 'error');
      return;
    }
    const uid = `usr_${Date.now()}`;
    const newProfile: UserProfile = {
      uid,
      displayName: newUserName.trim(),
      role: newUserRole,
      photoUrl: newUserRole === 'siswa' ? ASSET_IMAGES.studentPhoto : ASSET_IMAGES.teacherAvatar,
      email: newUserEmail.trim(),
      nip: newUserRole !== 'siswa' ? newUserNipOrNis.trim() : undefined,
      nis: newUserRole === 'siswa' ? newUserNipOrNis.trim() : undefined,
      subject: newUserSubject.trim(),
      status: 'Aktif',
    };
    await saveUserProfile(newProfile);
    setNewUserName('');
    setNewUserEmail('');
    setNewUserNipOrNis('');
    setNewUserSubject('');
  };

  return (
    <div className="space-y-6">
      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        {currentUser?.role === 'admin' && (
          <button
            type="button"
            onClick={() => setTab('school')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === 'school' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Pengaturan Sekolah &amp; Kop Cetak
          </button>
        )}
        <button
          type="button"
          onClick={() => setTab('profile')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            tab === 'profile' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <UserCog className="w-3.5 h-3.5" />
          Profil Saya
        </button>
        {currentUser?.role === 'admin' && (
          <button
            type="button"
            onClick={() => setTab('accounts')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === 'accounts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Manajemen Akun Guru &amp; Siswa
          </button>
        )}
      </div>

      {/* Tab 1: Pengaturan Sekolah */}
      {tab === 'school' && currentUser?.role === 'admin' && (
        <form onSubmit={handleSaveSchool} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-100">
            <img
              src={schoolForm.logoUrl || ASSET_IMAGES.logo}
              alt="Logo Sekolah"
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-xl object-cover border border-slate-200 bg-white p-1 shrink-0"
            />
            <div>
              <h2 className="text-base font-bold text-slate-900">Logo Sekolah (Untuk Kop Surat Resmi)</h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-3">
                Logo tampil pada header aplikasi, Lembar Buku Induk A4, Kartu Peserta PPDB, dan E-Raport.
              </p>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium rounded-lg cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>Unggah Logo Baru</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="sr-only" />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sch-name" className="block text-xs font-medium text-slate-700 mb-1">
                Nama Sekolah <span className="text-red-600">*</span>
              </label>
              <input
                id="sch-name"
                type="text"
                value={schoolForm.schoolName}
                onChange={(e) => setSchoolForm((p) => ({ ...p, schoolName: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label htmlFor="sch-npsn" className="block text-xs font-medium text-slate-700 mb-1">
                NPSN <span className="text-red-600">*</span>
              </label>
              <input
                id="sch-npsn"
                type="text"
                value={schoolForm.npsn}
                onChange={(e) => setSchoolForm((p) => ({ ...p, npsn: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="sch-addr" className="block text-xs font-medium text-slate-700 mb-1">
                Alamat Lengkap Sekolah
              </label>
              <input
                id="sch-addr"
                type="text"
                value={schoolForm.address}
                onChange={(e) => setSchoolForm((p) => ({ ...p, address: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="sch-city" className="block text-xs font-medium text-slate-700 mb-1">
                Kota / Kabupaten
              </label>
              <input
                id="sch-city"
                type="text"
                value={schoolForm.city}
                onChange={(e) => setSchoolForm((p) => ({ ...p, city: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="sch-phone" className="block text-xs font-medium text-slate-700 mb-1">
                Telepon &amp; Email Sekolah
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  id="sch-phone"
                  type="text"
                  value={schoolForm.phone}
                  onChange={(e) => setSchoolForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="Telepon"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="email"
                  value={schoolForm.email}
                  onChange={(e) => setSchoolForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="Email"
                  aria-label="Email sekolah"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sch-principal" className="block text-xs font-medium text-slate-700 mb-1">
                Nama Kepala Sekolah <span className="text-red-600">*</span>
              </label>
              <input
                id="sch-principal"
                type="text"
                value={schoolForm.principalName}
                onChange={(e) => setSchoolForm((p) => ({ ...p, principalName: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label htmlFor="sch-principal-nip" className="block text-xs font-medium text-slate-700 mb-1">
                NIP Kepala Sekolah
              </label>
              <input
                id="sch-principal-nip"
                type="text"
                value={schoolForm.principalNip}
                onChange={(e) => setSchoolForm((p) => ({ ...p, principalNip: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="sch-archivist" className="block text-xs font-medium text-slate-700 mb-1">
                Pengelola Buku Induk / Tata Usaha
              </label>
              <input
                id="sch-archivist"
                type="text"
                value={schoolForm.archivistName}
                onChange={(e) => setSchoolForm((p) => ({ ...p, archivistName: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="sch-archivist-nip" className="block text-xs font-medium text-slate-700 mb-1">
                NIP Pengelola Buku Induk
              </label>
              <input
                id="sch-archivist-nip"
                type="text"
                value={schoolForm.archivistNip}
                onChange={(e) => setSchoolForm((p) => ({ ...p, archivistNip: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="sch-year" className="block text-xs font-medium text-slate-700 mb-1">
                Tahun Ajaran Default Aktif
              </label>
              <select
                id="sch-year"
                value={schoolForm.activeAcademicYear}
                onChange={(e) => setSchoolForm((p) => ({ ...p, activeAcademicYear: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              >
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sch-sem" className="block text-xs font-medium text-slate-700 mb-1">
                Semester Default Aktif
              </label>
              <select
                id="sch-sem"
                value={schoolForm.activeSemester}
                onChange={(e) => setSchoolForm((p) => ({ ...p, activeSemester: e.target.value as Semester }))}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingSchool}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {savingSchool ? 'Menyimpan...' : 'Simpan Pengaturan Sekolah'}
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Profil Saya */}
      {tab === 'profile' && (
        <form onSubmit={handleSaveMyProfile} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
            <img
              src={profileForm.photoUrl || ASSET_IMAGES.adminAvatar}
              alt={profileForm.displayName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl object-cover border border-slate-200"
            />
            <div>
              <h2 className="text-base font-bold text-slate-900">{profileForm.displayName}</h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-2">
                Peran: <span className="font-semibold text-blue-700 uppercase">{profileForm.role}</span> &middot;{' '}
                {profileForm.email || 'Akun Terdaftar'}
              </p>
              <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium rounded-lg cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Ganti Foto Profil</span>
                <input type="file" accept="image/*" onChange={handleProfilePhotoUpload} className="sr-only" />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lengkap &amp; Gelar
              </label>
              <input
                id="prof-name"
                type="text"
                value={profileForm.displayName}
                onChange={(e) => setProfileForm((p) => ({ ...p, displayName: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label htmlFor="prof-id" className="block text-xs font-medium text-slate-700 mb-1">
                {profileForm.role === 'siswa' ? 'NIS' : 'NIP / NUPTK'}
              </label>
              <input
                id="prof-id"
                type="text"
                value={profileForm.role === 'siswa' ? profileForm.nis || '' : profileForm.nip || ''}
                onChange={(e) =>
                  setProfileForm((p) =>
                    p.role === 'siswa' ? { ...p, nis: e.target.value } : { ...p, nip: e.target.value }
                  )
                }
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            {profileForm.role !== 'siswa' && (
              <div className="sm:col-span-2">
                <label htmlFor="prof-subj" className="block text-xs font-medium text-slate-700 mb-1">
                  Mata Pelajaran / Jabatan
                </label>
                <input
                  id="prof-subj"
                  type="text"
                  value={profileForm.subject || ''}
                  onChange={(e) => setProfileForm((p) => ({ ...p, subject: e.target.value }))}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {savingProfile ? 'Menyimpan...' : 'Simpan Profil Saya'}
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Manajemen Akun Guru & Siswa (Admin Only) */}
      {tab === 'accounts' && currentUser?.role === 'admin' && (
        <div className="space-y-6">
          <form onSubmit={handleAddAccount} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Tambah / Daftarkan Profil Akun Sekolah</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label htmlFor="acc-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap
                </label>
                <input
                  id="acc-name"
                  type="text"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="Contoh: Drs. Agus Salim"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label htmlFor="acc-role" className="block text-xs font-medium text-slate-700 mb-1">
                  Hak Akses (Role)
                </label>
                <select
                  id="acc-role"
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="guru">Guru</option>
                  <option value="admin">Admin</option>
                  <option value="siswa">Siswa</option>
                </select>
              </div>
              <div>
                <label htmlFor="acc-nip" className="block text-xs font-medium text-slate-700 mb-1">
                  NIP / NIS
                </label>
                <input
                  id="acc-nip"
                  type="text"
                  value={newUserNipOrNis}
                  onChange={(e) => setNewUserNipOrNis(e.target.value)}
                  placeholder="NIP atau NIS"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="acc-subj" className="block text-xs font-medium text-slate-700 mb-1">
                  Mapel / Keterangan
                </label>
                <input
                  id="acc-subj"
                  type="text"
                  value={newUserSubject}
                  onChange={(e) => setNewUserSubject(e.target.value)}
                  placeholder="Contoh: Fisika"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-[#0F172A] text-white text-xs font-medium rounded-lg hover:bg-slate-800"
              >
                Tambahkan ke Direktori Akun
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Daftar Pengguna Terdaftar ({users.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Nama Pengguna</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">NIP / NIS</th>
                    <th className="py-3 px-4">Mapel / Kelas</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Ubah Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {users.map((u) => {
                    const homeroom = classes.find((c) => c.id === u.homeroomClassId)?.name;
                    return (
                      <tr key={u.uid} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-medium text-slate-900">{u.displayName}</td>
                        <td className="py-3 px-4 uppercase text-xs font-semibold text-blue-700">{u.role}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                          {u.nip || u.nis || '-'}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {u.subject || homeroom || '-'}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={u.status} />
                        </td>
                        <td className="py-3 px-4 text-right">
                          <select
                            aria-label={`Ubah role untuk ${u.displayName}`}
                            value={u.role}
                            onChange={(e) => saveUserProfile({ ...u, role: e.target.value as UserRole })}
                            className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
                          >
                            <option value="admin">Admin</option>
                            <option value="guru">Guru</option>
                            <option value="siswa">Siswa</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
