import React from 'react';
import { Award, ClipboardCheck, Shield, X } from 'lucide-react';
import type {
  KokurikulumAchievement,
  KokurikulumCategory,
  KokurikulumLevel,
  KokurikulumMeeting,
  KokurikulumUnit,
  KokurikulumUnitStatus,
  StaffMember,
} from '../types';

export interface KokurikulumUnitFormState {
  category: KokurikulumCategory;
  name: string;
  advisorStaffId: string;
  meetingSchedule: string;
  memberCount: number;
  meetingsDone: number;
  meetingsTarget: number;
  sheetUrl: string;
  status: KokurikulumUnitStatus;
}

export interface KokurikulumMeetingFormState {
  unitId: string;
  meetingNo: number;
  date: string;
  presentCount: number;
  totalMembers: number;
  activitySummary: string;
}

export interface KokurikulumAchievementFormState {
  date: string;
  eventName: string;
  unitName: string;
  category: KokurikulumCategory;
  level: KokurikulumLevel;
  award: string;
  participants: string;
  advisorName: string;
}

const CATEGORIES: KokurikulumCategory[] = [
  'Badan Beruniform',
  'Kelab & Persatuan',
  'Sukan & Permainan',
];

const LEVELS: KokurikulumLevel[] = [
  'Sekolah',
  'Daerah',
  'Negeri',
  'Kebangsaan',
  'Antarabangsa',
];

interface KokurikulumUnitModalProps {
  open: boolean;
  editingUnit: KokurikulumUnit | null;
  form: KokurikulumUnitFormState;
  onChange: (next: KokurikulumUnitFormState) => void;
  staffList: StaffMember[];
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isSubmitting: boolean;
}

export const KokurikulumUnitModal: React.FC<KokurikulumUnitModalProps> = ({
  open,
  editingUnit,
  form,
  onChange,
  staffList,
  onClose,
  onSubmit,
  isSubmitting,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-[#0F766E] shrink-0" />
            <h3 className="text-base font-extrabold text-slate-900">
              {editingUnit ? 'Sunting Unit Kokurikulum' : 'Tambah Unit Kokurikulum Baharu'}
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

        <form onSubmit={onSubmit} className="p-6 space-y-4 text-xs sm:text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori Kokurikulum
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  onChange({ ...form, category: e.target.value as KokurikulumCategory })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status Unit
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  onChange({ ...form, status: e.target.value as KokurikulumUnitStatus })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              >
                <option value="Aktif">Aktif</option>
                <option value="Tangguh">Tangguh</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Unit / Kelab / Persatuan
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              placeholder="Contoh: Kelab Memanah Sunnah SRITSAT"
              value={form.name}
              onChange={(e) => onChange({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ketua Guru Penasihat
              </label>
              <select
                required
                value={form.advisorStaffId}
                onChange={(e) => onChange({ ...form, advisorStaffId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              >
                {staffList.map((stf) => (
                  <option key={stf.id} value={stf.id}>
                    {stf.name} ({stf.position})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jadual Perjumpaan
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                placeholder="Rabu · 2:30 – 4:00 PTG"
                value={form.meetingSchedule}
                onChange={(e) => onChange({ ...form, meetingSchedule: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jumlah Ahli
              </label>
              <input
                type="number"
                min={0}
                max={250}
                required
                value={form.memberCount}
                onChange={(e) =>
                  onChange({ ...form, memberCount: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Selesai
              </label>
              <input
                type="number"
                min={0}
                max={30}
                required
                value={form.meetingsDone}
                onChange={(e) =>
                  onChange({ ...form, meetingsDone: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sasaran
              </label>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={form.meetingsTarget}
                onChange={(e) =>
                  onChange({
                    ...form,
                    meetingsTarget: Math.max(1, Number(e.target.value) || 12),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pautan Google Sheet / Fail Unit (Pilihan)
            </label>
            <input
              type="url"
              maxLength={500}
              placeholder="https://docs.google.com/spreadsheets/..."
              value={form.sheetUrl}
              onChange={(e) => onChange({ ...form, sheetUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-200">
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
              className="px-5 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {isSubmitting
                ? 'Menyimpan...'
                : editingUnit
                ? 'Simpan Perubahan'
                : 'Simpan Unit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface KokurikulumMeetingModalProps {
  open: boolean;
  editingMeeting?: KokurikulumMeeting | null;
  units: KokurikulumUnit[];
  form: KokurikulumMeetingFormState;
  onChange: (next: KokurikulumMeetingFormState) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isSubmitting: boolean;
  canAutoVerify: boolean;
}

export const KokurikulumMeetingModal: React.FC<KokurikulumMeetingModalProps> = ({
  open,
  editingMeeting = null,
  units,
  form,
  onChange,
  onClose,
  onSubmit,
  isSubmitting,
  canAutoVerify,
}) => {
  if (!open) return null;

  const handleSelectUnit = (unitId: string) => {
    const selected = units.find((u) => u.id === unitId);
    if (!selected) {
      onChange({ ...form, unitId });
      return;
    }
    const nextNo = Math.min(30, Math.max(1, selected.meetingsDone + 1));
    const total = Math.max(1, selected.memberCount || 20);
    onChange({
      ...form,
      unitId,
      meetingNo: nextNo,
      totalMembers: total,
      presentCount: Math.min(form.presentCount || total, total),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ClipboardCheck className="w-4 h-4 text-[#0F766E] shrink-0" />
            <h3 className="text-base font-extrabold text-slate-900">
              {editingMeeting
                ? 'Sunting Rekod Perjumpaan Kokurikulum'
                : 'Rekod Perjumpaan & Kehadiran Kokurikulum'}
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

        <form onSubmit={onSubmit} className="p-6 space-y-4 text-xs sm:text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Unit Kokurikulum
            </label>
            <select
              required
              disabled={Boolean(editingMeeting)}
              value={form.unitId}
              onChange={(e) => handleSelectUnit(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white disabled:bg-slate-50 disabled:text-slate-600 text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.category})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tarikh Perjumpaan
              </label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => onChange({ ...form, date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Perjumpaan Ke-
              </label>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={form.meetingNo}
                onChange={(e) =>
                  onChange({
                    ...form,
                    meetingNo: Math.max(1, Math.min(30, Number(e.target.value) || 1)),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bilangan Hadir
              </label>
              <input
                type="number"
                min={0}
                max={Math.max(1, form.totalMembers)}
                required
                value={form.presentCount}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  onChange({
                    ...form,
                    presentCount: Math.min(val, Math.max(1, form.totalMembers)),
                  });
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jumlah Ahli Berdaftar
              </label>
              <input
                type="number"
                min={1}
                max={250}
                required
                value={form.totalMembers}
                onChange={(e) => {
                  const nextTotal = Math.max(1, Math.min(250, Number(e.target.value) || 1));
                  onChange({
                    ...form,
                    totalMembers: nextTotal,
                    presentCount: Math.min(form.presentCount, nextTotal),
                  });
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ringkasan Aktiviti &amp; Catatan Guru Penasihat
            </label>
            <textarea
              rows={3}
              required
              minLength={3}
              maxLength={600}
              placeholder="Nyatakan aktiviti utama, latihan kemahiran, atau perkembangan murid pada sesi ini..."
              value={form.activitySummary}
              onChange={(e) => onChange({ ...form, activitySummary: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <p className="text-[11px] text-slate-500">
            {canAutoVerify
              ? 'Laporan yang direkodkan oleh PKKO / Pentadbir akan disahkan serta-merta dan mengemaskini bilangan perjumpaan unit.'
              : 'Laporan akan dihantar dengan status "Menunggu Semakan" untuk pengesahan PKKO.'}
          </p>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || units.length === 0}
              className="px-5 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {isSubmitting
                ? 'Menyimpan...'
                : editingMeeting
                ? 'Simpan Perubahan'
                : 'Hantar Rekod Perjumpaan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface KokurikulumAchievementModalProps {
  open: boolean;
  editingAchievement?: KokurikulumAchievement | null;
  units: KokurikulumUnit[];
  form: KokurikulumAchievementFormState;
  onChange: (next: KokurikulumAchievementFormState) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isSubmitting: boolean;
}

export const KokurikulumAchievementModal: React.FC<KokurikulumAchievementModalProps> = ({
  open,
  editingAchievement = null,
  units,
  form,
  onChange,
  onClose,
  onSubmit,
  isSubmitting,
}) => {
  if (!open) return null;

  const handleSelectUnitName = (unitName: string) => {
    const matched = units.find((u) => u.name === unitName);
    if (matched) {
      onChange({
        ...form,
        unitName: matched.name,
        category: matched.category,
        advisorName: matched.advisorName,
      });
    } else {
      onChange({ ...form, unitName });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Award className="w-4 h-4 text-[#0F766E] shrink-0" />
            <h3 className="text-base font-extrabold text-slate-900">
              {editingAchievement
                ? 'Sunting Rekod Pencapaian Kokurikulum'
                : 'Rekod Pencapaian & Pertandingan Kokurikulum'}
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

        <form onSubmit={onSubmit} className="p-6 space-y-4 text-xs sm:text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Pertandingan / Kejohanan
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={160}
              placeholder="Contoh: Kejohanan Memanah Sekolah Islam Peringkat Negeri"
              value={form.eventName}
              onChange={(e) => onChange({ ...form, eventName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tarikh Pertandingan
              </label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => onChange({ ...form, date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Peringkat
              </label>
              <select
                value={form.level}
                onChange={(e) =>
                  onChange({ ...form, level: e.target.value as KokurikulumLevel })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Unit Terlibat
              </label>
              <select
                value={form.unitName}
                onChange={(e) => handleSelectUnitName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.name}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Keputusan / Anugerah
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                placeholder="Contoh: Johan / Naib Johan / Tempat Ketiga"
                value={form.award}
                onChange={(e) => onChange({ ...form, award: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Senarai Nama Murid / Pasukan
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={300}
              placeholder="Contoh: Ahmad Faiz (6IS), Nur Iman (6IK)"
              value={form.participants}
              onChange={(e) => onChange({ ...form, participants: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Guru Pembimbing
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={form.advisorName}
              onChange={(e) => onChange({ ...form, advisorName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-200">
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
              className="px-5 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {isSubmitting
                ? 'Menyimpan...'
                : editingAchievement
                ? 'Simpan Perubahan'
                : 'Simpan Pencapaian'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
