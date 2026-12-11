import React from 'react';
import { CheckCircle2, ExternalLink, Info, RotateCcw, ShieldAlert, SlidersHorizontal, X } from 'lucide-react';
import type {
  CustomLeaveType,
  ErpmSheet,
  HafazanClass,
  LeaveRequest,
  ReliefRecord,
  StaffMember,
  TeacherDisciplineStatus,
} from '../types';
import { RELIEF_SYSTEM_URL } from '../data/seedData';
import {
  formatCustomLeaveOptionValue,
  formatTimeRangePeriod,
  getDefaultLeaveQuota,
  getLeaveDaysCount,
  isTimeSlipLeave,
  type StaffLeaveSummary,
} from '../utils/leaveQuotas';

export interface StudentDisciplineFormState {
  date: string;
  time: string;
  className: string;
  studentName: string;
  incident: string;
  teacherAction: string;
}

export interface LeaveFormState {
  leaveType: string;
  date: string;
  daysCount: number;
  period: string;
  timeStart: string;
  timeEnd: string;
  reason: string;
  status?: LeaveRequest['status'];
  reliefAssigned?: string;
}

export interface LeaveQuotaFormState {
  crkQuota: number;
  annualQuota: number;
  mcQuota: number;
  ctrQuota: number;
  ctrReason: string;
  customQuotas: Record<string, number>;
  note: string;
}

export interface TeacherDisciplineFormState {
  date?: string;
  teacherName: string;
  position: string;
  offenseType: string;
  weeksRef: string;
  fileName: string;
  actionTaken: string;
  status: TeacherDisciplineStatus;
}

export interface MemoFormState {
  title: string;
  category: string;
  content: string;
}

export interface CountdownFormState {
  title: string;
  targetDate: string;
  location: string;
}

export interface ReliefEditFormState {
  date: string;
  className: string;
  period: string;
  reliefTeacher: string;
  leaveRef: string;
}

export interface HafazanClassEditFormState {
  juzukTarget: string;
  studentCount: number;
  sampaitarget: number;
  latestMonth: string;
  monthlyStatus: HafazanClass['monthlyStatus'];
}

export const StudentDisciplineModal: React.FC<{
  open: boolean;
  isEditing?: boolean;
  onClose: () => void;
  form: StudentDisciplineFormState;
  onChange: (next: StudentDisciplineFormState) => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  hafazanClasses: HafazanClass[];
  isSubmitting: boolean;
}> = ({ open, isEditing = false, onClose, form, onChange, onSubmit, hafazanClasses, isSubmitting }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-700" />
            {isEditing
              ? 'Sunting Rekod Salah Laku Pelajar'
              : 'Key-In Rekod Salah Laku Pelajar (Rujukan PK HEM)'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tarikh</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => onChange({ ...form, date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Masa</label>
              <input
                type="text"
                required
                maxLength={24}
                placeholder="09:30 PG"
                value={form.time}
                onChange={(e) => onChange({ ...form, time: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
              <select
                value={form.className}
                onChange={(e) => onChange({ ...form, className: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white font-medium focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              >
                {hafazanClasses.map((hc) => (
                  <option key={hc.id} value={hc.className}>
                    {hc.className} ({hc.sheetTab})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pelajar Terlibat
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                placeholder="Nama penuh pelajar"
                value={form.studentName}
                onChange={(e) => onChange({ ...form, studentName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Peristiwa / Salah Laku
            </label>
            <textarea
              rows={2}
              required
              minLength={3}
              maxLength={600}
              placeholder="Nyatakan kejadian secara ringkas dan jelas..."
              value={form.incident}
              onChange={(e) => onChange({ ...form, incident: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tindakan Awal Guru
            </label>
            <textarea
              rows={2}
              required
              minLength={2}
              maxLength={600}
              placeholder="Teguran lisan, nasihat, asingkan seketika..."
              value={form.teacherAction}
              onChange={(e) => onChange({ ...form, teacherAction: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white cursor-pointer transition-colors"
            >
              {isSubmitting
                ? 'Menyimpan...'
                : isEditing
                ? 'Simpan Perubahan'
                : 'Hantar Ke Rekod HEM'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const LeaveRequestModal: React.FC<{
  open: boolean;
  isEditing?: boolean;
  editingStaffName?: string;
  canEditAdminFields?: boolean;
  staffList?: StaffMember[];
  onClose: () => void;
  form: LeaveFormState;
  onChange: (next: LeaveFormState) => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  isSubmitting: boolean;
  leaveSummary?: StaffLeaveSummary | null;
  customLeaveTypes?: CustomLeaveType[];
}> = ({
  open,
  isEditing = false,
  editingStaffName,
  canEditAdminFields = false,
  staffList = [],
  onClose,
  form,
  onChange,
  onSubmit,
  isSubmitting,
  leaveSummary,
  customLeaveTypes = [],
}) => {
  if (!open) return null;

  const isTimeSlip = isTimeSlipLeave(form.leaveType);
  const timeRangeInfo = isTimeSlip
    ? formatTimeRangePeriod(form.timeStart, form.timeEnd)
    : null;
  const activeCustomTypes = customLeaveTypes.filter((ct) => ct.active);

  return (
    <div className="fixed inset-0 z-50 bg-[#072420]/55 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white border border-slate-200/90 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-display font-bold text-base text-[#072420]">
              {isEditing
                ? 'Sunting Permohonan Cuti / Time Slip'
                : 'Borang Permohonan Cuti / Time Slip'}
            </h3>
            {editingStaffName ? (
              <p className="text-[11px] text-slate-500 mt-0.5">Pemohon: {editingStaffName}</p>
            ) : (
              leaveSummary && (
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {leaveSummary.staff.name} · Kategori {leaveSummary.group}
                </p>
              )
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {leaveSummary && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <div className="px-3 py-2 rounded-xl bg-[#F6F9F8] border border-slate-200/80">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Baki CRK
              </div>
              <div className="font-mono tabular-nums text-sm font-bold text-[#072420] mt-0.5">
                {leaveSummary.crkRemaining}{' '}
                <span className="text-[11px] font-normal text-slate-500">
                  / {leaveSummary.crkQuota} hari
                </span>
              </div>
            </div>
            {(leaveSummary.annualQuota > 0 || leaveSummary.group === 'Pengurusan') && (
              <div className="px-3 py-2 rounded-xl bg-[#F6F9F8] border border-slate-200/80">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Cuti Tahunan
                </div>
                <div className="font-mono tabular-nums text-sm font-bold text-[#0D6B5F] mt-0.5">
                  {leaveSummary.annualRemaining}{' '}
                  <span className="text-[11px] font-normal text-slate-500">
                    / {leaveSummary.annualQuota} hari
                  </span>
                </div>
              </div>
            )}
            {(leaveSummary.mcQuota > 0 || leaveSummary.group === 'Guru') && (
              <div className="px-3 py-2 rounded-xl bg-[#F6F9F8] border border-slate-200/80">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Baki MC
                </div>
                <div className="font-mono tabular-nums text-sm font-bold text-amber-700 mt-0.5">
                  {leaveSummary.mcRemaining}{' '}
                  <span className="text-[11px] font-normal text-slate-500">
                    / {leaveSummary.mcQuota} hari
                  </span>
                </div>
              </div>
            )}
            {(leaveSummary.ctrQuota > 0 || leaveSummary.ctrUsed > 0) && (
              <div className="px-3 py-2 rounded-xl bg-indigo-50/60 border border-indigo-200/70">
                <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                  Baki CTR
                </div>
                <div className="font-mono tabular-nums text-sm font-bold text-indigo-900 mt-0.5">
                  {leaveSummary.ctrRemaining}{' '}
                  <span className="text-[11px] font-normal text-indigo-600/80">
                    / {leaveSummary.ctrQuota} hari
                  </span>
                </div>
              </div>
            )}
            {activeCustomTypes.map((ct) => {
              const entry = leaveSummary.customUsage[ct.id];
              if (!entry || ct.trackingMode !== 'quota' || (entry.quota === 0 && entry.used === 0)) {
                return null;
              }
              return (
                <div
                  key={ct.id}
                  className="px-3 py-2 rounded-xl bg-purple-50/60 border border-purple-200/70"
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-purple-700 truncate">
                    Baki {ct.code}
                  </div>
                  <div className="font-mono tabular-nums text-sm font-bold text-purple-900 mt-0.5">
                    {entry.remaining}{' '}
                    <span className="text-[11px] font-normal text-purple-600/80">
                      / {entry.quota} hari
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Jenis Cuti / Kebenaran
            </label>
            <select
              value={form.leaveType}
              onChange={(e) => onChange({ ...form, leaveType: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
            >
              <option value="Cuti Rehat Khas (CRK)">Cuti Rehat Khas (CRK)</option>
              <option value="Cuti Tahunan">Cuti Tahunan</option>
              <option value="Cuti Sakit (MC)">Cuti Sakit (MC)</option>
              <option value="Cuti Tanpa Rekod (CTR)">Cuti Tanpa Rekod (CTR)</option>
              <option value="Cuti Tanpa Gaji (CTG)">Cuti Tanpa Gaji (CTG)</option>
              <option value="Time Slip">Time Slip (Kebenaran Keluar Waktu Bertugas)</option>
              {activeCustomTypes.map((ct) => {
                const optionValue = formatCustomLeaveOptionValue(ct);
                return (
                  <option key={ct.id} value={optionValue}>
                    {optionValue}
                  </option>
                );
              })}
              <option value="Kursus / Tugas Rasmi">Kursus / Tugas Rasmi</option>
              <option value="Cuti Kecemasan (EL)">Cuti Kecemasan (EL)</option>
            </select>
          </div>

          {isTimeSlip ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tarikh Time Slip
                </label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => onChange({ ...form, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Dari Jam
                  </label>
                  <input
                    type="time"
                    required
                    value={form.timeStart}
                    onChange={(e) => onChange({ ...form, timeStart: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hingga Jam
                  </label>
                  <input
                    type="time"
                    required
                    value={form.timeEnd}
                    onChange={(e) => onChange({ ...form, timeEnd: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                  />
                </div>
              </div>

              {timeRangeInfo && (
                <div
                  className={`px-3 py-2 rounded-xl border text-xs font-medium ${
                    timeRangeInfo.valid
                      ? 'bg-sky-50/70 border-sky-200/80 text-sky-900'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {timeRangeInfo.valid ? (
                    <>
                      Tempoh Time Slip:{' '}
                      <strong className="font-mono tabular-nums">
                        {timeRangeInfo.periodText}
                      </strong>
                    </>
                  ) : (
                    'Masa "Hingga Jam" mesti selepas masa "Dari Jam".'
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tarikh Mula Cuti
                  </label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => onChange({ ...form, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bilangan Hari
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={365}
                    value={form.daysCount}
                    onChange={(e) =>
                      onChange({
                        ...form,
                        daysCount: Math.max(1, Math.min(365, Number(e.target.value) || 1)),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tempoh / Slot Masa
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Cth: Sepenuh Hari / Waktu 1 - 4 (08:00 - 10:30 PG)"
                  value={form.period}
                  onChange={(e) => onChange({ ...form, period: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                />
              </div>
            </>
          )}

          <div className="px-3 py-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-[11px] text-emerald-900 flex items-start gap-2">
            <Info className="w-4 h-4 text-[#0D6B5F] shrink-0 mt-0.5" />
            <span>
              Senarai kelas terjejas akan dijana secara automatik oleh{' '}
              <strong>Sistem Jadual Relief</strong> berasingan.
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isTimeSlip ? 'Sebab / Urusan Time Slip' : 'Sebab Cuti'}
            </label>
            <textarea
              rows={2}
              required
              minLength={2}
              maxLength={400}
              placeholder={
                isTimeSlip
                  ? 'Cth: Temujanji klinik / urusan rasmi bank / urusan sekolah anak...'
                  : 'Nyatakan sebab permohonan cuti...'
              }
              value={form.reason}
              onChange={(e) => onChange({ ...form, reason: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
            />
          </div>

          {isEditing && canEditAdminFields && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Permohonan
                </label>
                <select
                  value={form.status || 'Menunggu Kelulusan'}
                  onChange={(e) =>
                    onChange({
                      ...form,
                      status: e.target.value as LeaveRequest['status'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                >
                  <option value="Menunggu Kelulusan">Menunggu Kelulusan</option>
                  <option value="Diluluskan">Diluluskan</option>
                  <option value="Ditolak">Ditolak</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Guru Ganti (Pilihan)
                </label>
                <select
                  value={form.reliefAssigned || ''}
                  onChange={(e) =>
                    onChange({ ...form, reliefAssigned: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                >
                  <option value="">Tiada / Belum Ditetapkan</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (isTimeSlip && Boolean(timeRangeInfo && !timeRangeInfo.valid))}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0D6B5F] hover:bg-[#0A544B] disabled:opacity-60 text-white cursor-pointer transition-colors"
            >
              {isSubmitting
                ? 'Menyimpan...'
                : isEditing
                ? 'Simpan Perubahan'
                : 'Hantar Permohonan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ApproveReliefModal: React.FC<{
  leaveItem: LeaveRequest | null;
  approvedJustNow: boolean;
  onClose: () => void;
  staffList: StaffMember[];
  selectedReliefTeacher: string;
  onSelectReliefTeacher: (name: string) => void;
  onApprove: (leave: LeaveRequest, reliefTeacher: string) => Promise<void>;
  isSubmitting: boolean;
}> = ({
  leaveItem,
  approvedJustNow,
  onClose,
  staffList,
  selectedReliefTeacher,
  onSelectReliefTeacher,
  onApprove,
  isSubmitting,
}) => {
  if (!leaveItem) return null;

  const daysCount = getLeaveDaysCount(leaveItem);
  const isTimeSlip = isTimeSlipLeave(leaveItem.leaveType);

  return (
    <div className="fixed inset-0 z-50 bg-[#072420]/55 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white border border-slate-200/90 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-display font-bold text-base text-[#072420]">
            Lulus Cuti &amp; Pautkan Ke Sistem Relief
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F6F9F8] border border-slate-200/80 text-xs space-y-1">
          <div>
            Guru: <strong className="text-[#072420]">{leaveItem.staffName}</strong>
          </div>
          <div>
            Tarikh: <strong className="font-mono tabular-nums">{leaveItem.date}</strong> ·{' '}
            {!isTimeSlip && (
              <>
                <strong className="font-mono tabular-nums">{daysCount} hari</strong> ·{' '}
              </>
            )}
            <strong>{leaveItem.leaveType}</strong>
          </div>
          <div>
            {isTimeSlip ? 'Masa' : 'Tempoh'}: <strong>{leaveItem.period}</strong>
            {leaveItem.className ? (
              <>
                {' '}· Kelas: <strong>{leaveItem.className}</strong>
              </>
            ) : (
              <>
                {' '}· <span className="text-[#0D6B5F] font-semibold">Kelas dijana Sistem Relief</span>
              </>
            )}
          </div>
        </div>

        {approvedJustNow ? (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Cuti diluluskan &amp; rekod relief disimpan!</div>
                <div className="mt-0.5 text-emerald-800">
                  Ringkasan relief telah disalin ke papan keratan untuk ditampal dalam Sistem Jadual Relief Guru.
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Tutup
              </button>
              <a
                href={RELIEF_SYSTEM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] text-white inline-flex items-center gap-1.5 transition-colors"
              >
                Buka Sistem Relief <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pilih Guru Ganti (Relief)
              </label>
              <select
                value={selectedReliefTeacher}
                onChange={(e) => onSelectReliefTeacher(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white font-medium focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              >
                {staffList
                  .filter((s) => s.name !== leaveItem.staffName)
                  .map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name} ({s.position})
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onApprove(leaveItem, selectedReliefTeacher)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white cursor-pointer transition-colors"
              >
                {isSubmitting ? 'Menyimpan...' : 'Lulus & Simpan Relief'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export const EditMissingWeeksModal: React.FC<{
  sheet: ErpmSheet | null;
  weeksText: string;
  onChangeWeeksText: (val: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  isSubmitting: boolean;
}> = ({ sheet, weeksText, onChangeWeeksText, onClose, onSubmit, isSubmitting }) => {
  if (!sheet) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-bold text-base text-slate-900">
            Kemaskini Minggu Belum Update e-RPM
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="text-xs text-slate-600">
          Guru: <strong className="text-slate-900">{sheet.teacherName}</strong>
        </div>

        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Senarai Minggu Belum Siap (pisahkan dengan koma; kosongkan jika lengkap)
            </label>
            <input
              type="text"
              maxLength={400}
              placeholder="Contoh: Minggu 37, Minggu 38, Minggu 39"
              value={weeksText}
              onChange={(e) => onChangeWeeksText(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white cursor-pointer transition-colors"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Rekod Minggu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const TeacherDisciplineModal: React.FC<{
  open: boolean;
  isEditing?: boolean;
  onClose: () => void;
  staffList: StaffMember[];
  form: TeacherDisciplineFormState;
  onChange: (next: TeacherDisciplineFormState) => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  isSubmitting: boolean;
}> = ({ open, isEditing = false, onClose, staffList, form, onChange, onSubmit, isSubmitting }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-700" />
            {isEditing ? 'Sunting Rekod Disiplin Guru' : 'Masuk Ke Rekod Disiplin Guru'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5 text-sm">
          {isEditing && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tarikh</label>
                <input
                  type="date"
                  required
                  value={form.date || new Date().toISOString().slice(0, 10)}
                  onChange={(e) => onChange({ ...form, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    onChange({
                      ...form,
                      status: e.target.value as TeacherDisciplineStatus,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                >
                  <option value="Dalam Tindakan">Dalam Tindakan</option>
                  <option value="Selesai">Selesai</option>
                </select>
              </div>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Guru</label>
            <select
              value={form.teacherName}
              onChange={(e) => {
                const picked = staffList.find((s) => s.name === e.target.value);
                onChange({
                  ...form,
                  teacherName: e.target.value,
                  position: picked?.position || form.position,
                });
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white font-medium focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            >
              {staffList.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name} ({s.position})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis Salah Laku / Isu
              </label>
              <select
                value={form.offenseType}
                onChange={(e) => onChange({ ...form, offenseType: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              >
                <option value="Gagal / Lewat Menyiapkan e-RPM">
                  Gagal / Lewat Menyiapkan e-RPM
                </option>
                <option value="Gagal / Lewat Kemaskini Rekod Hafazan Bulanan">
                  Gagal / Lewat Kemaskini Rekod Hafazan Bulanan
                </option>
                <option value="Kelewatan Penghantaran e-RPM">
                  Kelewatan Penghantaran e-RPM
                </option>
                <option value="Tidak Mematuhi Jadual / Tugasan">
                  Tidak Mematuhi Jadual / Tugasan
                </option>
                <option value="Salah Laku / Isu Pentadbiran">
                  Salah Laku / Isu Pentadbiran
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Minggu / Bulan Berkaitan
              </label>
              <input
                type="text"
                maxLength={160}
                placeholder="Contoh: Minggu 38 / November 2026"
                value={form.weeksRef}
                onChange={(e) => onChange({ ...form, weeksRef: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tindakan / Catatan Salah Laku
            </label>
            <textarea
              rows={3}
              required
              minLength={2}
              maxLength={600}
              value={form.actionTaken}
              onChange={(e) => onChange({ ...form, actionTaken: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white cursor-pointer transition-colors"
            >
              {isSubmitting
                ? 'Menyimpan...'
                : isEditing
                ? 'Simpan Perubahan'
                : 'Simpan Ke Disiplin Guru'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const MemoModal: React.FC<{
  open: boolean;
  isEditing?: boolean;
  onClose: () => void;
  form: MemoFormState;
  onChange: (next: MemoFormState) => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  isSubmitting: boolean;
}> = ({ open, isEditing = false, onClose, form, onChange, onSubmit, isSubmitting }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-bold text-base text-slate-900">
            {isEditing ? 'Sunting Memo Rasmi Sekolah' : 'Tambah Memo Rasmi Sekolah'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
            <select
              value={form.category}
              onChange={(e) => onChange({ ...form, category: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="Pengumuman Rasmi">Pengumuman Rasmi</option>
              <option value="Pentadbiran">Pentadbiran</option>
              <option value="Tahfiz & Diniah">Tahfiz &amp; Diniah</option>
              <option value="HEM & Disiplin">HEM &amp; Disiplin</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tajuk Memo</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={160}
              value={form.title}
              onChange={(e) => onChange({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kandungan</label>
            <textarea
              rows={3}
              required
              minLength={2}
              maxLength={800}
              value={form.content}
              onChange={(e) => onChange({ ...form, content: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white cursor-pointer transition-colors"
            >
              {isSubmitting ? 'Menyimpan...' : isEditing ? 'Simpan Perubahan' : 'Siarkan Memo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const CountdownModal: React.FC<{
  open: boolean;
  isEditing?: boolean;
  onClose: () => void;
  form: CountdownFormState;
  onChange: (next: CountdownFormState) => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  isSubmitting: boolean;
}> = ({ open, isEditing = false, onClose, form, onChange, onSubmit, isSubmitting }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-bold text-base text-slate-900">
            {isEditing ? 'Sunting Countdown Takwim' : 'Tambah Countdown Takwim'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Program / Tarikh Akhir
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={160}
              value={form.title}
              onChange={(e) => onChange({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tarikh Sasaran
            </label>
            <input
              type="date"
              required
              value={form.targetDate}
              onChange={(e) => onChange({ ...form, targetDate: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Lokasi / Rujukan
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={form.location}
              onChange={(e) => onChange({ ...form, location: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white cursor-pointer transition-colors"
            >
              {isSubmitting ? 'Menyimpan...' : isEditing ? 'Simpan Perubahan' : 'Simpan Takwim'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const EditLeaveQuotaModal: React.FC<{
  targetSummary: StaffLeaveSummary | null;
  form: LeaveQuotaFormState;
  onChange: (next: LeaveQuotaFormState) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  isSubmitting: boolean;
  customLeaveTypes?: CustomLeaveType[];
}> = ({
  targetSummary,
  form,
  onChange,
  onClose,
  onSubmit,
  isSubmitting,
  customLeaveTypes = [],
}) => {
  if (!targetSummary) return null;

  const defaults = getDefaultLeaveQuota(targetSummary.staff);
  const quotaCustomTypes = customLeaveTypes.filter(
    (ct) => ct.active && ct.trackingMode === 'quota'
  );

  const buildDefaultCustomQuotas = () => {
    const map: Record<string, number> = {};
    for (const ct of quotaCustomTypes) {
      map[ct.id] =
        defaults.group === 'Pengurusan' ? ct.defaultPengurusanQuota : ct.defaultGuruQuota;
    }
    return map;
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#072420]/55 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white border border-slate-200/90 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0D6B5F]/10 text-[#0D6B5F] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base text-[#072420] truncate">
                Ubah Kuota Cuti Staf
              </h3>
              <p className="text-[11px] text-slate-500 truncate">
                {targetSummary.staff.name} · {targetSummary.staff.position}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F6F9F8] border border-slate-200/80 text-xs flex items-center justify-between gap-2">
          <div>
            <div className="font-semibold text-[#072420]">
              Kategori Default: {defaults.group}
            </div>
            <div className="text-slate-500 mt-0.5 font-mono tabular-nums text-[11px]">
              CRK {defaults.crkQuota}h · Tahunan {defaults.annualQuota}h · MC {defaults.mcQuota}h · CTR 0h
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange({
                crkQuota: defaults.crkQuota,
                annualQuota: defaults.annualQuota,
                mcQuota: defaults.mcQuota,
                ctrQuota: 0,
                ctrReason: '',
                customQuotas: buildDefaultCustomQuotas(),
                note: '',
              })
            }
            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
          >
            <RotateCcw className="w-3 h-3 text-[#0D6B5F]" />
            Reset Default
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                CRK (Hari)
              </label>
              <input
                type="number"
                required
                min={0}
                max={60}
                value={form.crkQuota}
                onChange={(e) =>
                  onChange({
                    ...form,
                    crkQuota: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
              />
              <div className="text-[10px] text-slate-500 mt-1 font-mono tabular-nums">
                Guna: {targetSummary.crkUsed}h
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cuti Tahunan (Hari)
              </label>
              <input
                type="number"
                required
                min={0}
                max={60}
                value={form.annualQuota}
                onChange={(e) =>
                  onChange({
                    ...form,
                    annualQuota: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
              />
              <div className="text-[10px] text-slate-500 mt-1 font-mono tabular-nums">
                Guna: {targetSummary.annualUsed}h
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cuti Sakit / MC (Hari)
              </label>
              <input
                type="number"
                required
                min={0}
                max={60}
                value={form.mcQuota}
                onChange={(e) =>
                  onChange({
                    ...form,
                    mcQuota: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
              />
              <div className="text-[10px] text-slate-500 mt-1 font-mono tabular-nums">
                Guna: {targetSummary.mcUsed}h
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-indigo-800 mb-1">
                Cuti Tanpa Rekod / CTR (Hari)
              </label>
              <input
                type="number"
                required
                min={0}
                max={60}
                value={form.ctrQuota}
                onChange={(e) =>
                  onChange({
                    ...form,
                    ctrQuota: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/30 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="text-[10px] text-indigo-700/80 mt-1 font-mono tabular-nums">
                Guna: {targetSummary.ctrUsed}h · Pemberian Pengurusan
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-indigo-900 mb-1">
              Sempena / Sebab Pemberian CTR (Pilihan)
            </label>
            <input
              type="text"
              maxLength={200}
              placeholder="Cth: Sempena Kelahiran Anak / Perkahwinan / Kematian Waris / Penghargaan Khas"
              value={form.ctrReason}
              onChange={(e) => onChange({ ...form, ctrReason: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-indigo-200/90 bg-indigo-50/20 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {quotaCustomTypes.length > 0 && (
            <div className="p-3.5 rounded-xl bg-purple-50/40 border border-purple-200/70 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-purple-800">
                Kuota Field Cuti Tambahan (Admin)
              </div>
              <div className="grid grid-cols-2 gap-3">
                {quotaCustomTypes.map((ct) => {
                  const usedVal = targetSummary.customUsage[ct.id]?.used ?? 0;
                  const currentVal = form.customQuotas[ct.id] ?? 0;
                  return (
                    <div key={ct.id}>
                      <label className="block text-xs font-semibold text-purple-900 mb-1 truncate">
                        {ct.label} ({ct.code})
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={365}
                        value={currentVal}
                        onChange={(e) =>
                          onChange({
                            ...form,
                            customQuotas: {
                              ...form.customQuotas,
                              [ct.id]: Math.max(0, Math.min(365, Number(e.target.value) || 0)),
                            },
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                      <div className="text-[10px] text-purple-700/80 mt-1 font-mono tabular-nums">
                        Guna: {usedVal}h
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan Pelarasan Pentadbir (Pilihan)
            </label>
            <input
              type="text"
              maxLength={200}
              placeholder="Cth: Tambahan kelayakan khas / bawa ke hadapan sesi 2027"
              value={form.note}
              onChange={(e) => onChange({ ...form, note: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0D6B5F] hover:bg-[#0A544B] disabled:opacity-60 text-white cursor-pointer transition-colors"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Kuota Cuti'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const EditReliefModal: React.FC<{
  reliefItem: ReliefRecord | null;
  form: ReliefEditFormState;
  onChange: (next: ReliefEditFormState) => void;
  staffList: StaffMember[];
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  isSubmitting: boolean;
}> = ({ reliefItem, form, onChange, staffList, onClose, onSubmit, isSubmitting }) => {
  if (!reliefItem) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#072420]/55 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white border border-slate-200/90 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-display font-bold text-base text-[#072420]">
              Sunting Rekod Relief Guru
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Guru Tiada: {reliefItem.absentTeacher}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tarikh</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => onChange({ ...form, date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rujukan Kelas
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={form.className}
                onChange={(e) => onChange({ ...form, className: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tempoh / Slot Masa
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={form.period}
              onChange={(e) => onChange({ ...form, period: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Guru Ganti (Relief)
            </label>
            <select
              value={form.reliefTeacher}
              onChange={(e) => onChange({ ...form, reliefTeacher: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
            >
              {!staffList.some((s) => s.name === form.reliefTeacher) && form.reliefTeacher && (
                <option value={form.reliefTeacher}>{form.reliefTeacher}</option>
              )}
              {staffList.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name} ({s.position})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Cuti</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={form.leaveRef}
              onChange={(e) => onChange({ ...form, leaveRef: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0D6B5F] hover:bg-[#0A544B] disabled:opacity-60 text-white cursor-pointer transition-colors"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const EditHafazanClassModal: React.FC<{
  targetClass: HafazanClass | null;
  form: HafazanClassEditFormState;
  onChange: (next: HafazanClassEditFormState) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  onJumpToTeachers?: (cls: HafazanClass) => void;
  isSubmitting: boolean;
}> = ({
  targetClass,
  form,
  onChange,
  onClose,
  onSubmit,
  onJumpToTeachers,
  isSubmitting,
}) => {
  if (!targetClass) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#072420]/55 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white border border-slate-200/90 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-display font-bold text-base text-[#072420]">
              Sunting Kelas Hafazan ({targetClass.sheetTab})
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {targetClass.className} · Guru: {targetClass.teacherName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Juzuk
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                placeholder="Cth: Juzuk 30 (An-Naba - An-Nas)"
                value={form.juzukTarget}
                onChange={(e) => onChange({ ...form, juzukTarget: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bulan Semakan
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={40}
                placeholder="Cth: Januari 2027"
                value={form.latestMonth}
                onChange={(e) => onChange({ ...form, latestMonth: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jumlah Murid Kelas
              </label>
              <input
                type="number"
                required
                min={0}
                max={100}
                value={form.studentCount}
                onChange={(e) => {
                  const nextTotal = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                  onChange({
                    ...form,
                    studentCount: nextTotal,
                    sampaitarget: Math.min(form.sampaitarget, nextTotal),
                  });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Murid Capai Target
              </label>
              <input
                type="number"
                required
                min={0}
                max={form.studentCount}
                value={form.sampaitarget}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(form.studentCount, Number(e.target.value) || 0));
                  onChange({ ...form, sampaitarget: val });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Status Kemaskini Bulanan
            </label>
            <select
              value={form.monthlyStatus}
              onChange={(e) =>
                onChange({
                  ...form,
                  monthlyStatus: e.target.value as HafazanClass['monthlyStatus'],
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
            >
              <option value="Lengkap Kemaskini">Lengkap Kemaskini</option>
              <option value="Belum Kemaskini">Belum Kemaskini</option>
            </select>
          </div>

          {onJumpToTeachers && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onJumpToTeachers(targetClass);
                }}
                className="text-xs font-semibold text-[#0D6B5F] hover:underline cursor-pointer"
              >
                Tukar senarai Guru Quran / Halaqah untuk kelas ini →
              </button>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0D6B5F] hover:bg-[#0A544B] disabled:opacity-60 text-white cursor-pointer transition-colors"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


