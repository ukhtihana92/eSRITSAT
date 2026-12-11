import React, { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  CalendarClock,
  ExternalLink,
  Filter,
  Layers,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  CustomLeaveType,
  LeaveRequest,
  ReliefRecord,
  StaffLeaveQuota,
  StaffMember,
} from '../types';
import { RELIEF_SYSTEM_URL } from '../data/seedData';
import {
  formatMinutesLabel,
  getLeaveDaysCount,
  isTimeSlipLeave,
  resolveStaffLeaveSummary,
  type LeaveCategoryGroup,
  type StaffLeaveSummary,
} from '../utils/leaveQuotas';

interface LeaveRecordsPanelProps {
  mode: 'rekod_cuti' | 'cuti_relief';
  currentUser: StaffMember;
  currentUserUid?: string;
  isFullSystemAccess: boolean;
  staffList: StaffMember[];
  leaveRequests: LeaveRequest[];
  leaveQuotas: Record<string, StaffLeaveQuota>;
  customLeaveTypes: CustomLeaveType[];
  reliefs: ReliefRecord[];
  onOpenLeaveModal: () => void;
  onOpenApproveReliefModal: (leave: LeaveRequest) => void;
  onRejectLeave: (leave: LeaveRequest) => void;
  onEditLeave?: (leave: LeaveRequest) => void;
  onEditRelief?: (relief: ReliefRecord) => void;
  onOpenEditLeaveQuota: (summary: StaffLeaveSummary) => void;
  onOpenManageCustomLeaveTypes: () => void;
  onSwitchToRekodCuti?: () => void;
}

const QuotaBucketCard: React.FC<{
  title: string;
  subtitle: string;
  quota: number;
  used: number;
  pending: number;
  remaining: number;
  accent: 'emerald' | 'teal' | 'amber' | 'indigo' | 'purple';
}> = ({ title, subtitle, quota, used, pending, remaining, accent }) => {
  const pct = quota > 0 ? Math.min(100, Math.round((used / quota) * 100)) : 0;
  const isLow = quota > 0 && remaining <= 2 && remaining > 0;
  const isEmpty = quota > 0 && remaining === 0;

  const barColor = isEmpty
    ? 'bg-rose-500'
    : isLow
    ? 'bg-amber-500'
    : accent === 'purple'
    ? 'bg-purple-600'
    : accent === 'indigo'
    ? 'bg-indigo-600'
    : accent === 'amber'
    ? 'bg-[#D4A34A]'
    : accent === 'teal'
    ? 'bg-[#0D6B5F]'
    : 'bg-emerald-600';

  const valueColor = isEmpty
    ? 'text-rose-700'
    : isLow
    ? 'text-amber-700'
    : 'text-[#072420]';

  return (
    <div className="p-4 rounded-xl bg-[#F8FBFA] border border-slate-200/80 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-[#072420]">{title}</div>
          <div className="text-[11px] text-slate-500">{subtitle}</div>
        </div>
        <div className="text-right">
          <div className={`font-display text-xl font-bold tabular-nums leading-none ${valueColor}`}>
            {remaining}
            <span className="text-xs font-sans font-semibold text-slate-400 ml-1">hari</span>
          </div>
          <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-1">
            Baki Semasa
          </div>
        </div>
      </div>

      <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono tabular-nums">
        <span>
          Digunakan: <strong className="text-[#072420]">{used}</strong> / {quota} hari
        </span>
        {pending > 0 ? (
          <span className="text-amber-700 font-semibold">+{pending}h menunggu</span>
        ) : (
          <span className="text-slate-400">{pct}% guna</span>
        )}
      </div>
    </div>
  );
};

export const LeaveRecordsPanel: React.FC<LeaveRecordsPanelProps> = ({
  mode,
  currentUser,
  currentUserUid,
  isFullSystemAccess,
  staffList,
  leaveRequests,
  leaveQuotas,
  customLeaveTypes,
  reliefs,
  onOpenLeaveModal,
  onOpenApproveReliefModal,
  onRejectLeave,
  onEditLeave,
  onEditRelief,
  onOpenEditLeaveQuota,
  onOpenManageCustomLeaveTypes,
  onSwitchToRekodCuti,
}) => {
  const [staffSearch, setStaffSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<'Semua' | LeaveCategoryGroup>('Semua');
  const [selectedStaffIdFilter, setSelectedStaffIdFilter] = useState<string>('');

  const activeCustomTypes = useMemo(
    () => customLeaveTypes.filter((ct) => ct.active),
    [customLeaveTypes]
  );

  const personalSummary = useMemo(
    () =>
      resolveStaffLeaveSummary(
        currentUser,
        leaveQuotas[currentUser.id],
        leaveRequests,
        activeCustomTypes
      ),
    [currentUser, leaveQuotas, leaveRequests, activeCustomTypes]
  );

  const allStaffSummaries = useMemo(
    () =>
      staffList.map((stf) =>
        resolveStaffLeaveSummary(stf, leaveQuotas[stf.id], leaveRequests, activeCustomTypes)
      ),
    [staffList, leaveQuotas, leaveRequests, activeCustomTypes]
  );

  const pengurusanCount = useMemo(
    () => allStaffSummaries.filter((s) => s.group === 'Pengurusan').length,
    [allStaffSummaries]
  );
  const guruCount = allStaffSummaries.length - pengurusanCount;

  const filteredStaffSummaries = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    return allStaffSummaries.filter((item) => {
      const matchGroup = groupFilter === 'Semua' || item.group === groupFilter;
      const matchSearch =
        !q ||
        item.staff.name.toLowerCase().includes(q) ||
        item.staff.position.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q);
      return matchGroup && matchSearch;
    });
  }, [allStaffSummaries, groupFilter, staffSearch]);

  const selectedFilterStaff = useMemo(
    () => staffList.find((s) => s.id === selectedStaffIdFilter) || null,
    [staffList, selectedStaffIdFilter]
  );

  const displayedLeaveRequests = useMemo(() => {
    if (!isFullSystemAccess) return personalSummary.requests;
    if (!selectedStaffIdFilter) return leaveRequests;
    const target = staffList.find((s) => s.id === selectedStaffIdFilter);
    if (!target) return leaveRequests;
    return leaveRequests.filter(
      (lv) =>
        lv.staffId === target.id ||
        lv.staffName.trim().toLowerCase() === target.name.trim().toLowerCase()
    );
  }, [isFullSystemAccess, personalSummary.requests, selectedStaffIdFilter, leaveRequests, staffList]);

  const showAnnualCard =
    personalSummary.group === 'Pengurusan' ||
    personalSummary.annualQuota > 0 ||
    personalSummary.annualUsed > 0;
  const showMcCard =
    personalSummary.group === 'Guru' ||
    personalSummary.mcQuota > 0 ||
    personalSummary.mcUsed > 0;
  const showCtrCard = personalSummary.ctrQuota > 0 || personalSummary.ctrUsed > 0;
  const visibleCustomQuotaCards = activeCustomTypes.filter((ct) => {
    const entry = personalSummary.customUsage[ct.id];
    return Boolean(entry && ct.trackingMode === 'quota' && (entry.quota > 0 || entry.used > 0));
  });
  const visibleCustomCountOnlyEntries = activeCustomTypes
    .map((ct) => personalSummary.customUsage[ct.id])
    .filter(
      (entry): entry is NonNullable<typeof entry> =>
        Boolean(entry && entry.type.trackingMode === 'count_only' && (entry.used > 0 || entry.pending > 0))
    );
  const visibleCardCount =
    1 +
    (showAnnualCard ? 1 : 0) +
    (showMcCard ? 1 : 0) +
    (showCtrCard ? 1 : 0) +
    visibleCustomQuotaCards.length;

  return (
    <div className="space-y-6">
      {/* 1. Personal Leave Entitlement & Record Card (Rekod Cuti Guru tab) */}
      {mode === 'rekod_cuti' && (
      <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-6 py-4 bg-[#F6F9F8] border-b border-slate-200/85 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#072420] text-[#E5C17B] flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-bold text-[#072420]">
                  Rekod &amp; Baki Cuti Peribadi
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/80 text-[11px] font-semibold text-[#0D6B5F]">
                  Kategori {personalSummary.group}
                </span>
                {personalSummary.isCustomQuota && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                    Kuota Dilaras Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {currentUser.name} · {currentUser.position}
                {personalSummary.note ? ` · Nota: ${personalSummary.note}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={RELIEF_SYSTEM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F7FAF9] text-[#072420] border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              Sistem Relief <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>
            <button
              type="button"
              onClick={onOpenLeaveModal}
              className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(13,107,95,0.22)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Mohon Cuti
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div
            className={`grid grid-cols-1 gap-4 ${
              visibleCardCount >= 4
                ? 'md:grid-cols-2 xl:grid-cols-4'
                : visibleCardCount === 3
                ? 'md:grid-cols-3'
                : 'md:grid-cols-2'
            }`}
          >
            <QuotaBucketCard
              title="Cuti Rehat Khas (CRK)"
              subtitle="Kelayakan tahunan CRK"
              quota={personalSummary.crkQuota}
              used={personalSummary.crkUsed}
              pending={personalSummary.crkPending}
              remaining={personalSummary.crkRemaining}
              accent="emerald"
            />

            {showAnnualCard && (
              <QuotaBucketCard
                title="Cuti Tahunan"
                subtitle="Kelayakan Pengurusan / lantikan"
                quota={personalSummary.annualQuota}
                used={personalSummary.annualUsed}
                pending={personalSummary.annualPending}
                remaining={personalSummary.annualRemaining}
                accent="teal"
              />
            )}

            {showMcCard && (
              <QuotaBucketCard
                title="Cuti Sakit (MC)"
                subtitle="Kelayakan tahunan cuti sakit"
                quota={personalSummary.mcQuota}
                used={personalSummary.mcUsed}
                pending={personalSummary.mcPending}
                remaining={personalSummary.mcRemaining}
                accent="amber"
              />
            )}

            {showCtrCard && (
              <QuotaBucketCard
                title="Cuti Tanpa Rekod (CTR)"
                subtitle={
                  personalSummary.ctrReason
                    ? `Sempena: ${personalSummary.ctrReason}`
                    : 'Pemberian khas pihak pengurusan'
                }
                quota={personalSummary.ctrQuota}
                used={personalSummary.ctrUsed}
                pending={personalSummary.ctrPending}
                remaining={personalSummary.ctrRemaining}
                accent="indigo"
              />
            )}

            {visibleCustomQuotaCards.map((ct) => {
              const entry = personalSummary.customUsage[ct.id];
              if (!entry) return null;
              return (
                <QuotaBucketCard
                  key={ct.id}
                  title={ct.label}
                  subtitle={`Field Cuti Khas (${ct.code})`}
                  quota={entry.quota}
                  used={entry.used}
                  pending={entry.pending}
                  remaining={entry.remaining}
                  accent="purple"
                />
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-600 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                Jumlah cuti diluluskan:{' '}
                <strong className="font-mono tabular-nums text-[#072420]">
                  {personalSummary.totalApprovedDays} hari
                </strong>
              </span>
              <span>
                CTG (Tanpa Gaji):{' '}
                <strong
                  className={`font-mono tabular-nums ${
                    personalSummary.ctgUsed > 0 ? 'text-rose-700' : 'text-[#072420]'
                  }`}
                >
                  {personalSummary.ctgUsed} hari
                </strong>
              </span>
              <span>
                Time Slip:{' '}
                <strong className="font-mono tabular-nums text-sky-700">
                  {personalSummary.timeSlipCount} kali
                  {personalSummary.timeSlipMinutes > 0
                    ? ` (${formatMinutesLabel(personalSummary.timeSlipMinutes)})`
                    : ''}
                </strong>
              </span>
              {visibleCustomCountOnlyEntries.map((entry) => (
                <span key={entry.type.id}>
                  {entry.type.code}:{' '}
                  <strong className="font-mono tabular-nums text-purple-700">
                    {entry.used} hari
                  </strong>
                </span>
              ))}
              {personalSummary.otherUsed > 0 && (
                <span>
                  Kursus / EL:{' '}
                  <strong className="font-mono tabular-nums text-[#072420]">
                    {personalSummary.otherUsed} hari
                  </strong>
                </span>
              )}
              <span>
                Menunggu:{' '}
                <strong className="font-mono tabular-nums text-amber-700">
                  {personalSummary.totalPendingRequests}
                </strong>
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              {personalSummary.group === 'Pengurusan'
                ? 'Default Pengurusan: CRK 10 hari · Cuti Tahunan 20 hari'
                : 'Default Guru: CRK 10 hari · Cuti Sakit (MC) 10 hari'}
            </span>
          </div>
        </div>
      </section>
      )}

      {/* 2. Admin Master Leave Quota & Records Table (Rekod Cuti Guru tab - All Teachers) */}
      {mode === 'rekod_cuti' && isFullSystemAccess && (
        <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-6 py-4 bg-[#F6F9F8] border-b border-slate-200/85 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#072420] flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#0D6B5F]" />
                Rekod Cuti &amp; Pengurusan Kuota Semua Guru ({allStaffSummaries.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pengurusan (CRK 10h, Tahunan 20h) · Guru (CRK 10h, MC 10h) · CTR khas boleh diberi oleh pihak pengurusan
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={staffSearch}
                  onChange={(e) => setStaffSearch(e.target.value)}
                  placeholder="Cari nama guru..."
                  className="pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D6B5F] w-48 sm:w-56"
                />
              </div>

              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/65 border border-slate-200/80">
                {(
                  [
                    { key: 'Semua', label: `Semua (${allStaffSummaries.length})` },
                    { key: 'Pengurusan', label: `Pengurusan (${pengurusanCount})` },
                    { key: 'Guru', label: `Guru (${guruCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setGroupFilter(tab.key)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      groupFilter === tab.key
                        ? 'bg-white text-[#072420] shadow-xs'
                        : 'text-slate-600 hover:text-[#072420]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onOpenManageCustomLeaveTypes}
                className="px-3 py-2 rounded-xl bg-[#072420] hover:bg-[#0D6B5F] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors shadow-xs"
              >
                <Layers className="w-3.5 h-3.5 text-[#E5C17B]" />
                Urus Field Cuti ({activeCustomTypes.length})
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Nama Guru &amp; Kategori</th>
                  <th className="py-3.5 px-3">CRK</th>
                  <th className="py-3.5 px-3">Tahunan</th>
                  <th className="py-3.5 px-3">MC</th>
                  <th className="py-3.5 px-3">CTR (Khas)</th>
                  <th className="py-3.5 px-3">CTG</th>
                  <th className="py-3.5 px-3">Time Slip</th>
                  {activeCustomTypes.map((ct) => (
                    <th key={ct.id} className="py-3.5 px-3 text-purple-800 whitespace-nowrap" title={ct.label}>
                      {ct.code}
                    </th>
                  ))}
                  <th className="py-3.5 px-6 text-right">Tindakan Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStaffSummaries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8 + activeCustomTypes.length}
                      className="py-10 px-6 text-center text-sm text-slate-500"
                    >
                      Tiada guru sepadan dengan carian anda.
                    </td>
                  </tr>
                ) : (
                  filteredStaffSummaries.map((row) => {
                    const isSelected = selectedStaffIdFilter === row.staff.id;
                    return (
                      <tr
                        key={row.staff.id}
                        className={`transition-colors ${
                          isSelected ? 'bg-emerald-50/60' : 'hover:bg-[#F7FAF9]'
                        }`}
                      >
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-slate-400 tabular-nums w-5 shrink-0">
                              {row.staff.bil}.
                            </span>
                            <div>
                              <div className="font-semibold text-[#072420] flex flex-wrap items-center gap-1.5">
                                <span>{row.staff.name}</span>
                                {row.isCustomQuota && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-semibold text-amber-800">
                                    Dilaras
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                                <span>{row.staff.position}</span>
                                <span className="text-slate-300">·</span>
                                <span
                                  className={`font-semibold ${
                                    row.group === 'Pengurusan'
                                      ? 'text-[#0D6B5F]'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  {row.group}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-mono tabular-nums">
                          <div className="font-semibold text-[#072420]">
                            {row.crkUsed} / {row.crkQuota}h
                          </div>
                          <div
                            className={`text-[11px] ${
                              row.crkRemaining === 0 && row.crkQuota > 0
                                ? 'text-rose-600 font-semibold'
                                : 'text-emerald-700'
                            }`}
                          >
                            Baki {row.crkRemaining}h
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-mono tabular-nums">
                          {row.annualQuota > 0 || row.annualUsed > 0 ? (
                            <>
                              <div className="font-semibold text-[#072420]">
                                {row.annualUsed} / {row.annualQuota}h
                              </div>
                              <div
                                className={`text-[11px] ${
                                  row.annualRemaining === 0 && row.annualQuota > 0
                                    ? 'text-rose-600 font-semibold'
                                    : 'text-[#0D6B5F]'
                                }`}
                              >
                                Baki {row.annualRemaining}h
                              </div>
                            </>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 font-mono tabular-nums">
                          {row.mcQuota > 0 || row.mcUsed > 0 ? (
                            <>
                              <div className="font-semibold text-[#072420]">
                                {row.mcUsed} / {row.mcQuota}h
                              </div>
                              <div
                                className={`text-[11px] ${
                                  row.mcRemaining === 0 && row.mcQuota > 0
                                    ? 'text-rose-600 font-semibold'
                                    : 'text-amber-700'
                                }`}
                              >
                                Baki {row.mcRemaining}h
                              </div>
                            </>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          {row.ctrQuota > 0 || row.ctrUsed > 0 ? (
                            <div className="space-y-0.5 max-w-[165px]">
                              <div className="font-mono tabular-nums font-semibold text-indigo-900">
                                {row.ctrUsed} / {row.ctrQuota}h
                              </div>
                              <div
                                className={`font-mono tabular-nums text-[11px] ${
                                  row.ctrRemaining === 0 && row.ctrQuota > 0
                                    ? 'text-rose-600 font-semibold'
                                    : 'text-indigo-700'
                                }`}
                              >
                                Baki {row.ctrRemaining}h
                              </div>
                              {row.ctrReason && (
                                <div
                                  className="text-[10px] text-slate-500 truncate"
                                  title={row.ctrReason}
                                >
                                  {row.ctrReason}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-300 font-mono">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 font-mono tabular-nums">
                          {row.ctgUsed > 0 || row.ctgPending > 0 ? (
                            <div>
                              <div className="font-semibold text-rose-700">{row.ctgUsed}h</div>
                              {row.ctgPending > 0 && (
                                <div className="text-[10px] text-amber-700 font-sans font-semibold">
                                  +{row.ctgPending}h tunggu
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 font-mono tabular-nums">
                          {row.timeSlipCount > 0 || row.timeSlipPendingCount > 0 ? (
                            <div>
                              <div className="font-semibold text-sky-800">
                                {row.timeSlipCount}x
                              </div>
                              {row.timeSlipMinutes > 0 && (
                                <div className="text-[10px] text-slate-500 font-sans">
                                  {formatMinutesLabel(row.timeSlipMinutes)}
                                </div>
                              )}
                              {row.timeSlipPendingCount > 0 && (
                                <div className="text-[10px] text-amber-700 font-sans font-semibold">
                                  +{row.timeSlipPendingCount} tunggu
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>

                        {activeCustomTypes.map((ct) => {
                          const entry = row.customUsage[ct.id];
                          if (!entry) {
                            return (
                              <td key={ct.id} className="py-3.5 px-3 font-mono text-slate-300">
                                —
                              </td>
                            );
                          }
                          if (ct.trackingMode === 'quota') {
                            return (
                              <td key={ct.id} className="py-3.5 px-3 font-mono tabular-nums">
                                {entry.quota > 0 || entry.used > 0 ? (
                                  <>
                                    <div className="font-semibold text-purple-900">
                                      {entry.used} / {entry.quota}h
                                    </div>
                                    <div
                                      className={`text-[11px] ${
                                        entry.remaining === 0 && entry.quota > 0
                                          ? 'text-rose-600 font-semibold'
                                          : 'text-purple-700'
                                      }`}
                                    >
                                      Baki {entry.remaining}h
                                    </div>
                                  </>
                                ) : (
                                  <span className="text-slate-300">—</span>
                                )}
                              </td>
                            );
                          }
                          return (
                            <td key={ct.id} className="py-3.5 px-3 font-mono tabular-nums">
                              {entry.used > 0 || entry.pending > 0 ? (
                                <div>
                                  <div className="font-semibold text-purple-800">
                                    {entry.used}h
                                  </div>
                                  {entry.pending > 0 && (
                                    <div className="text-[10px] text-amber-700 font-sans font-semibold">
                                      +{entry.pending}h tunggu
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                          );
                        })}

                        <td className="py-3.5 px-6 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedStaffIdFilter(isSelected ? '' : row.staff.id)
                              }
                              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                                isSelected
                                  ? 'bg-[#072420] border-[#072420] text-white'
                                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                              }`}
                            >
                              <Filter className="w-3 h-3" />
                              {isSelected ? 'Ditapis' : 'Rekod'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenEditLeaveQuota(row)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#0D6B5F]/10 hover:bg-[#0D6B5F] text-[#0D6B5F] hover:text-white border border-[#0D6B5F]/20 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                            >
                              <SlidersHorizontal className="w-3 h-3" />
                              Ubah Kuota
                            </button>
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
      )}

      {/* 3. Leave Applications History & Approval Queue */}
      <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-6 py-4 bg-[#F6F9F8] border-b border-slate-200/85 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#072420] flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#0D6B5F]" />
              {isFullSystemAccess
                ? selectedFilterStaff
                  ? `Sejarah Cuti: ${selectedFilterStaff.name}`
                  : `Senarai Permohonan Cuti Guru (${displayedLeaveRequests.length})`
                : `Sejarah Permohonan Cuti Saya (${displayedLeaveRequests.length})`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Kelulusan cuti akan ditolak daripada baki kuota dan diselaraskan ke Sistem Relief
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode === 'cuti_relief' && (
              <>
                {onSwitchToRekodCuti && (
                  <button
                    type="button"
                    onClick={onSwitchToRekodCuti}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F7FAF9] text-[#072420] border border-slate-200/90 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <CalendarCheck2 className="w-3.5 h-3.5 text-[#0D6B5F]" />
                    Baki &amp; Kuota Cuti
                  </button>
                )}
                <a
                  href={RELIEF_SYSTEM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F7FAF9] text-[#072420] border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  Sistem Relief <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                </a>
                <button
                  type="button"
                  onClick={onOpenLeaveModal}
                  className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(13,107,95,0.22)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Mohon Cuti
                </button>
              </>
            )}

            {selectedFilterStaff && (
              <button
                type="button"
                onClick={() => setSelectedStaffIdFilter('')}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Papar Semua Guru
              </button>
            )}
          </div>
        </div>

        {displayedLeaveRequests.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tiada rekod permohonan cuti buat masa ini.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {displayedLeaveRequests.map((lv) => {
              const daysCount = getLeaveDaysCount(lv);
              const isTimeSlip = isTimeSlipLeave(lv.leaveType);
              return (
                <div
                  key={lv.id}
                  className="px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F7FAF9] transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold text-[#072420]">{lv.staffName}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span
                        className={`text-xs font-medium ${
                          isTimeSlip ? 'text-sky-700 font-semibold' : 'text-slate-700'
                        }`}
                      >
                        {lv.leaveType}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span
                        className={`font-mono tabular-nums text-xs font-semibold ${
                          isTimeSlip ? 'text-sky-700' : 'text-[#0D6B5F]'
                        }`}
                      >
                        {isTimeSlip ? lv.period : `${daysCount} hari`}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span
                        className={`text-xs font-semibold ${
                          lv.status === 'Diluluskan'
                            ? 'text-emerald-700'
                            : lv.status === 'Ditolak'
                            ? 'text-rose-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {lv.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      <span className="font-mono tabular-nums text-slate-700">{lv.date}</span>
                      {!isTimeSlip && ` · ${lv.period}`}
                      {lv.className ? ` · Kelas: ${lv.className}` : ''} · Sebab: {lv.reason}
                    </div>
                    {lv.reliefAssigned && (
                      <div className="text-xs font-semibold text-emerald-700">
                        Guru Relief Ditetapkan: {lv.reliefAssigned}
                      </div>
                    )}
                  </div>

                  {(() => {
                    const canEditThisLeave =
                      Boolean(onEditLeave) &&
                      (isFullSystemAccess ||
                        (Boolean(currentUserUid) &&
                          lv.requesterUid === currentUserUid &&
                          lv.status === 'Menunggu Kelulusan'));
                    const showApprovalActions =
                      isFullSystemAccess && lv.status === 'Menunggu Kelulusan';
                    if (!showApprovalActions && !canEditThisLeave) return null;
                    return (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {showApprovalActions && (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenApproveReliefModal(lv)}
                              className="px-3.5 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold shadow-[0_1px_4px_rgba(13,107,95,0.2)] cursor-pointer whitespace-nowrap transition-colors"
                            >
                              Lulus &amp; Link Relief
                            </button>
                            <button
                              type="button"
                              onClick={() => onRejectLeave(lv)}
                              className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                            >
                              Tolak
                            </button>
                          </>
                        )}
                        {canEditThisLeave && onEditLeave && (
                          <button
                            type="button"
                            onClick={() => onEditLeave(lv)}
                            className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0D6B5F] border border-slate-200/90 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Synchronized Relief Records (Cuti & Relief tab) */}
      {mode === 'cuti_relief' && (
      <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-6 py-4 bg-[#F6F9F8] border-b border-slate-200/85">
          <h2 className="font-display text-base font-bold text-[#072420]">
            Rekod Relief Terselaras ({reliefs.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3.5 px-6">Tarikh</th>
                <th className="py-3.5 px-4">Tempoh &amp; Rujukan Kelas</th>
                <th className="py-3.5 px-4">Guru Tiada</th>
                <th className="py-3.5 px-4">Guru Ganti (Relief)</th>
                <th className="py-3.5 px-6">Jenis Cuti</th>
                {isFullSystemAccess && onEditRelief && (
                  <th className="py-3.5 px-6 text-right">Tindakan</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reliefs.map((r) => (
                <tr key={r.id} className="hover:bg-[#F7FAF9] transition-colors">
                  <td className="py-3.5 px-6 font-mono tabular-nums text-xs font-semibold text-[#072420] whitespace-nowrap">
                    {r.date}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">
                    <div className="font-semibold text-[#072420]">
                      {r.className || 'Dijana Sistem Relief'}
                    </div>
                    <div className="text-slate-500">{r.period}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-rose-700">
                    {r.absentTeacher}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-emerald-700">
                    {r.reliefTeacher}
                  </td>
                  <td className="py-3.5 px-6 text-xs text-slate-600">{r.leaveRef}</td>
                  {isFullSystemAccess && onEditRelief && (
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onEditRelief(r)}
                        className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0D6B5F] border border-slate-200/90 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      )}
    </div>
  );
};
