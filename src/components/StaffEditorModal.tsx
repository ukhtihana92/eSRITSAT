import React, { useState } from 'react';
import { Plus, UserCog, X } from 'lucide-react';
import type { StaffMember, StaffRole } from '../types';
import { ROLE_META, SUGGESTED_SCHOOL_ROLES } from '../data/seedData';

export interface StaffEditorFormState {
  bil: number;
  name: string;
  position: string;
  role: StaffRole;
  extraRoles: string[];
  subject: string;
  email: string;
  phone: string;
  isGuruTahfiz: boolean;
  isGuruRelief: boolean;
  status: 'Aktif' | 'Cuti Panjang' | 'Tidak Aktif';
}

interface StaffEditorModalProps {
  open: boolean;
  editingStaff: StaffMember | null;
  form: StaffEditorFormState;
  onChange: (next: StaffEditorFormState) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isSubmitting: boolean;
}

const SYSTEM_ROLE_OPTIONS: StaffRole[] = [
  'ADMIN',
  'PK_PENTADBIRAN',
  'PK_HEM',
  'PK_KOKURIKULUM',
  'PENYELARAS_TAHFIZ',
  'KAUNSELOR',
  'GURU',
];

export const StaffEditorModal: React.FC<StaffEditorModalProps> = ({
  open,
  editingStaff,
  form,
  onChange,
  onClose,
  onSubmit,
  isSubmitting,
}) => {
  const [customRoleInput, setCustomRoleInput] = useState('');

  if (!open) return null;

  const addExtraRole = (rawRole: string) => {
    const clean = rawRole.trim().slice(0, 60);
    if (clean.length < 2) return;
    if (form.extraRoles.length >= 10) return;
    const exists = form.extraRoles.some((r) => r.toLowerCase() === clean.toLowerCase());
    if (exists) {
      setCustomRoleInput('');
      return;
    }
    onChange({
      ...form,
      extraRoles: [...form.extraRoles, clean],
    });
    setCustomRoleInput('');
  };

  const removeExtraRole = (roleToRemove: string) => {
    onChange({
      ...form,
      extraRoles: form.extraRoles.filter((r) => r !== roleToRemove),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <UserCog className="w-4 h-4 text-[#0F766E] shrink-0" />
            <h3 className="text-base font-bold text-slate-900">
              {editingStaff
                ? `Sunting Guru & Peranan · ${editingStaff.name}`
                : 'Tambah Guru / Staf Baharu'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4 overflow-y-auto text-xs sm:text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bil</label>
              <input
                type="number"
                min={1}
                max={1000}
                required
                value={form.bil}
                onChange={(e) =>
                  onChange({
                    ...form,
                    bil: Math.max(1, Math.min(1000, Number(e.target.value) || 1)),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Penuh Guru / Staf
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                placeholder="Contoh: AHMAD FAIZ BIN ABDULLAH"
                value={form.name}
                onChange={(e) => onChange({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs uppercase focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jawatan Utama
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                placeholder="Contoh: GK 4IS / PKPA / GURU AKADEMIK"
                value={form.position}
                onChange={(e) => onChange({ ...form, position: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs uppercase focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bidang / Subjek Utama
              </label>
              <input
                type="text"
                maxLength={120}
                placeholder="Contoh: Akademik & Tahfiz"
                value={form.subject}
                onChange={(e) => onChange({ ...form, subject: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Peranan Sistem (Akses Portal)
              </label>
              <select
                value={form.role}
                onChange={(e) => onChange({ ...form, role: e.target.value as StaffRole })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              >
                {SYSTEM_ROLE_OPTIONS.map((roleKey) => (
                  <option key={roleKey} value={roleKey}>
                    {ROLE_META[roleKey].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status Perkhidmatan
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  onChange({
                    ...form,
                    status: e.target.value as StaffEditorFormState['status'],
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              >
                <option value="Aktif">Aktif</option>
                <option value="Cuti Panjang">Cuti Panjang</option>
                <option value="Tidak Aktif">Tidak Aktif</option>
              </select>
            </div>
          </div>

          {/* Peranan Tambahan / Portfolio Sekolah */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-900">
                Peranan Tambahan / Portfolio Tugas ({form.extraRoles.length}/10)
              </label>
              <span className="text-[11px] text-slate-500">
                Taip peranan baharu atau pilih cadangan di bawah
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={60}
                placeholder="Tambah peranan (cth: Setiausaha Sukan, Guru Disiplin, AJK ICT)..."
                value={customRoleInput}
                onChange={(e) => setCustomRoleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addExtraRole(customRoleInput);
                  }
                }}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
              <button
                type="button"
                onClick={() => addExtraRole(customRoleInput)}
                disabled={customRoleInput.trim().length < 2 || form.extraRoles.length >= 10}
                className="px-3.5 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Peranan
              </button>
            </div>

            {form.extraRoles.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {form.extraRoles.map((roleLabel) => (
                  <button
                    key={roleLabel}
                    type="button"
                    onClick={() => removeExtraRole(roleLabel)}
                    title="Klik untuk buang peranan ini"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 hover:border-rose-300 hover:text-rose-700 cursor-pointer"
                  >
                    <span>{roleLabel}</span>
                    <X className="w-3 h-3 text-slate-400" />
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {SUGGESTED_SCHOOL_ROLES.filter(
                (r) => !form.extraRoles.some((x) => x.toLowerCase() === r.toLowerCase())
              )
                .slice(0, 8)
                .map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={form.extraRoles.length >= 10}
                    onClick={() => addExtraRole(preset)}
                    className="px-2.5 py-1 rounded-lg border border-dashed border-slate-300 bg-white hover:bg-teal-50 hover:border-[#0F766E]/40 hover:text-[#0F766E] disabled:opacity-40 text-[11px] font-medium text-slate-600 cursor-pointer transition-colors"
                  >
                    + {preset}
                  </button>
                ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isGuruTahfiz}
                onChange={(e) => onChange({ ...form, isGuruTahfiz: e.target.checked })}
                className="rounded border-slate-300 accent-[#0F766E] focus:ring-[#0F766E]"
              />
              Guru Tahfiz / Halaqah Al-Quran
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isGuruRelief}
                onChange={(e) => onChange({ ...form, isGuruRelief: e.target.checked })}
                className="rounded border-slate-300 accent-[#0F766E] focus:ring-[#0F766E]"
              />
              Guru Relief / Ganti Aktif
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Rasmi Google (Untuk Log Masuk)
              </label>
              <input
                type="email"
                maxLength={160}
                placeholder="nama@gmail.com"
                value={form.email}
                onChange={(e) => onChange({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                No. Telefon / WhatsApp
              </label>
              <input
                type="text"
                maxLength={32}
                placeholder="011-1234 5678"
                value={form.phone}
                onChange={(e) => onChange({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              {isSubmitting
                ? 'Menyimpan...'
                : editingStaff
                ? 'Simpan Perubahan Guru'
                : 'Simpan Guru Baharu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
