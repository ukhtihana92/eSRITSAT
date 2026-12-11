import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  BellRing,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Megaphone,
  MessageCircle,
  Pencil,
  Plus,
  ShieldAlert,
  Timer,
  Trash2,
} from 'lucide-react';
import type {
  ActiveTab,
  CustomLeaveType,
  ErpmSheet,
  HafazanClass,
  LeaveRequest,
  PentadbiranSubTab,
  SchoolMemo,
  StaffLeaveQuota,
  StaffMember,
  StudentDisciplineRecord,
  TakwimCountdown,
  TeacherDisciplineRecord,
} from '../types';
import {
  buildErpmWhatsAppUrl,
  daysUntil,
  RELIEF_SYSTEM_URL,
} from '../data/seedData';
import {
  getLeaveDaysCount,
  isTimeSlipLeave,
  resolveStaffLeaveSummary,
} from '../utils/leaveQuotas';
import { resolveLiveSchoolCalendar2027 } from '../data/schoolCalendar2027';
import { TakwimMingguanCard } from './TakwimMingguanCard';
import campusHeroImg from '../assets/images/sritsat_campus_hero_1796880234732.jpg';

interface DashboardViewProps {
  currentUser: StaffMember;
  staffList: StaffMember[];
  erpmSheetsStatus: ErpmSheet[];
  hafazanClasses: HafazanClass[];
  leaveRequests: LeaveRequest[];
  leaveQuotas?: Record<string, StaffLeaveQuota>;
  customLeaveTypes?: CustomLeaveType[];
  studentDisciplineList: StudentDisciplineRecord[];
  teacherDisciplineList: TeacherDisciplineRecord[];
  memos: SchoolMemo[];
  countdowns: TakwimCountdown[];
  isFullSystemAccess: boolean;
  isManagementRole: boolean;
  isQuranTeacher: boolean;
  showGallery?: boolean;
  onToggleGallery?: () => void;
  onNavigateTab: (tab: ActiveTab, pentadbiranSub?: PentadbiranSubTab) => void;
  onOpenLeaveModal: () => void;
  onOpenStudentDisciplineModal: () => void;
  onOpenApproveReliefModal: (leave: LeaveRequest) => void;
  onRejectLeave: (leave: LeaveRequest) => void;
  onOpenEditMissingWeeks: (sheet: ErpmSheet) => void;
  onOpenDisciplineFromErpm: (sheet: ErpmSheet, weeksPending: string[]) => void;
  onOpenMemoModal: () => void;
  onOpenCountdownModal: () => void;
  onEditLeave?: (leave: LeaveRequest) => void;
  onEditCountdown?: (cd: TakwimCountdown) => void;
  onDeleteCountdown?: (cd: TakwimCountdown) => void;
  onEditMemo?: (memo: SchoolMemo) => void;
  onDeleteMemo?: (memo: SchoolMemo) => void;
}

function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter((w) => w.length > 0 && !['BIN', 'BINTI', 'BT', 'MD'].includes(w.toUpperCase()))
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join('') || 'GR'
  );
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentUser,
  staffList,
  erpmSheetsStatus,
  hafazanClasses,
  leaveRequests,
  leaveQuotas = {},
  customLeaveTypes = [],
  studentDisciplineList,
  teacherDisciplineList,
  memos,
  countdowns,
  isFullSystemAccess,
  isManagementRole,
  isQuranTeacher,
  showGallery = false,
  onToggleGallery,
  onNavigateTab,
  onOpenLeaveModal,
  onOpenStudentDisciplineModal,
  onOpenApproveReliefModal,
  onRejectLeave,
  onOpenEditMissingWeeks,
  onOpenDisciplineFromErpm,
  onOpenMemoModal,
  onOpenCountdownModal,
  onEditLeave,
  onEditCountdown,
  onDeleteCountdown,
  onEditMemo,
  onDeleteMemo,
}) => {
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const myLeaveSummary = resolveStaffLeaveSummary(
    currentUser,
    leaveQuotas[currentUser.id],
    leaveRequests,
    customLeaveTypes
  );
  const incompleteErpmList = erpmSheetsStatus.filter((e) => {
    const hasMissingWeeks = Array.isArray(e.missingWeeks) && e.missingWeeks.length > 0;
    return (
      hasMissingWeeks ||
      (e.weeklyStatus !== 'Lengkap Sebelum Minggu Baru' &&
        e.weeklyStatus !== 'Disemak & Disahkan')
    );
  });

  const completeErpmCount = Math.max(0, erpmSheetsStatus.length - incompleteErpmList.length);
  const erpmCompliancePct =
    erpmSheetsStatus.length > 0
      ? Math.round((completeErpmCount / erpmSheetsStatus.length) * 100)
      : 0;

  const pendingLeavesCount = leaveRequests.filter(
    (l) => l.status === 'Menunggu Kelulusan'
  ).length;

  const incompleteHafazanCount = hafazanClasses.filter(
    (c) => c.monthlyStatus !== 'Lengkap Kemaskini'
  ).length;
  const completeHafazanCount = Math.max(0, hafazanClasses.length - incompleteHafazanCount);
  const hafazanCompliancePct =
    hafazanClasses.length > 0
      ? Math.round((completeHafazanCount / hafazanClasses.length) * 100)
      : 0;

  const [liveNow, setLiveNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveNow(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const liveCalendar2027 = resolveLiveSchoolCalendar2027(liveNow);

  const todayFormatted = liveNow.toLocaleDateString('ms-MY', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const mySheet = erpmSheetsStatus.find(
    (s) =>
      s.staffId === currentUser.id ||
      s.teacherName.toLowerCase() === currentUser.name.toLowerCase() ||
      (currentUser.email && s.teacherEmail.toLowerCase() === currentUser.email.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Executive Welcome Focal Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#072420] text-white shadow-[0_14px_34px_-16px_rgba(7,36,32,0.55)]">
        <img
          src={campusHeroImg}
          alt="Kampus SRITSAT"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-28"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#061F1C]/96 via-[#082B26]/90 to-[#0B3C35]/78"
        />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="text-xs font-medium text-[#E5C17B] tracking-wide">
              {isManagementRole ? 'Ringkasan Eksekutif SRITSAT' : 'Portal Individu Guru'} ·{' '}
              <span>{todayFormatted}</span> ·{' '}
              <span className="text-emerald-100">{liveCalendar2027.heroSummaryText}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[32px] font-bold text-white tracking-tight leading-tight text-balance">
              Assalamualaikum, {currentUser.name}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed">
              {isFullSystemAccess
                ? 'Pantau pematuhan e-RPM mingguan, kelulusan cuti & relief, rekod disiplin, kokurikulum, dan kemajuan hafazan bulanan sekolah.'
                : isManagementRole
                ? 'Pantau rekod disiplin pelajar, kekerapan nama naik, dan operasi unit SRITSAT secara langsung.'
                : `${currentUser.subject || 'Guru SRITSAT'} · Semak status e-RPM, mohon cuti, dan rekod disiplin pelajar terus ke HEM.`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
            {isManagementRole && (
              <div className="bg-white/[0.08] backdrop-blur-xs border border-white/15 rounded-xl px-4 py-3 min-w-[220px] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-emerald-100/80 font-medium">Pematuhan e-RPM</span>
                  <span className="font-mono font-bold text-[#F0CF8E] tabular-nums">
                    {erpmCompliancePct}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#E5C17B] to-[#34D399] transition-all duration-300"
                    style={{ width: `${erpmCompliancePct}%` }}
                  />
                </div>
                <div className="text-[11px] text-emerald-200/75 font-mono tabular-nums">
                  {completeErpmCount}/{erpmSheetsStatus.length} guru lengkap · {completeHafazanCount}/
                  {hafazanClasses.length} hafazan
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              {onToggleGallery && (
                <button
                  type="button"
                  onClick={onToggleGallery}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/16 text-white border border-white/15 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#E5C17B]" />
                  <span>{showGallery ? 'Sembunyi Galeri' : 'Galeri Kepimpinan'}</span>
                </button>
              )}

              {isManagementRole ? (
                <button
                  type="button"
                  onClick={() => onNavigateTab('pentadbiran', 'erpm')}
                  className="px-4 py-2.5 rounded-xl bg-[#D4A34A] hover:bg-[#C29038] text-[#072420] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                >
                  <span>Urus e-RPM</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenLeaveModal}
                  className="px-4 py-2.5 rounded-xl bg-[#D4A34A] hover:bg-[#C29038] text-[#072420] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                >
                  Mohon Cuti
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Auto-Updating Weekly School Calendar 2027 (All Users) */}
      <TakwimMingguanCard calendarStatus={liveCalendar2027} />

      {/* Elevated 4-Metric KPI Grid (Management) */}
      {isManagementRole && (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* KPI 1: e-RPM */}
          <button
            type="button"
            onClick={() => onNavigateTab('pentadbiran', 'erpm')}
            className="group bg-white border border-slate-200/85 hover:border-[#0D6B5F]/40 rounded-2xl p-5 text-left transition-all duration-150 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md cursor-pointer space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">e-RPM Belum Kemaskini</span>
              <span className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span
                className={`font-display text-3xl font-bold tabular-nums ${
                  incompleteErpmList.length > 0 ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {incompleteErpmList.length}
              </span>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                daripada {erpmSheetsStatus.length} guru
              </span>
            </div>
            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0D6B5F] transition-all"
                  style={{ width: `${erpmCompliancePct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>{completeErpmCount} lengkap</span>
                <span className="font-semibold text-[#0D6B5F] group-hover:translate-x-0.5 transition-transform">
                  Semak →
                </span>
              </div>
            </div>
          </button>

          {/* KPI 2: Cuti */}
          <button
            type="button"
            onClick={() => onNavigateTab('pentadbiran', 'cuti_relief')}
            className="group bg-white border border-slate-200/85 hover:border-[#0D6B5F]/40 rounded-2xl p-5 text-left transition-all duration-150 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md cursor-pointer space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">Cuti Menunggu Kelulusan</span>
              <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <ArrowRightLeft className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span
                className={`font-display text-3xl font-bold tabular-nums ${
                  pendingLeavesCount > 0 ? 'text-amber-700' : 'text-slate-900'
                }`}
              >
                {pendingLeavesCount}
              </span>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {leaveRequests.length} permohonan
              </span>
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Pautan terus Sistem Relief</span>
              <span className="font-semibold text-[#0D6B5F] group-hover:translate-x-0.5 transition-transform">
                Buka →
              </span>
            </div>
          </button>

          {/* KPI 3: Hafazan */}
          <button
            type="button"
            onClick={() => onNavigateTab('tahfiz')}
            className="group bg-white border border-slate-200/85 hover:border-[#0D6B5F]/40 rounded-2xl p-5 text-left transition-all duration-150 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md cursor-pointer space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">Hafazan Belum Kemaskini</span>
              <span className="w-9 h-9 rounded-xl bg-emerald-50 text-[#0D6B5F] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-3xl font-bold tabular-nums text-[#0D6B5F]">
                {incompleteHafazanCount}
              </span>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                / {hafazanClasses.length} kelas
              </span>
            </div>
            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all"
                  style={{ width: `${hafazanCompliancePct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>1IS – 6IK ({hafazanCompliancePct}%)</span>
                <span className="font-semibold text-[#0D6B5F] group-hover:translate-x-0.5 transition-transform">
                  Lihat →
                </span>
              </div>
            </div>
          </button>

          {/* KPI 4: HEM */}
          <button
            type="button"
            onClick={() => onNavigateTab('hem')}
            className="group bg-white border border-slate-200/85 hover:border-[#0D6B5F]/40 rounded-2xl p-5 text-left transition-all duration-150 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md cursor-pointer space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500">Rekod Disiplin HEM</span>
              <span className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <ClipboardList className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-3xl font-bold tabular-nums text-slate-900">
                {studentDisciplineList.length}
              </span>
              {isFullSystemAccess && (
                <span className="text-xs text-slate-400 font-mono tabular-nums">
                  {teacherDisciplineList.length} rekod guru
                </span>
              )}
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Rujukan PK HEM &amp; Kaunselor</span>
              <span className="font-semibold text-[#0D6B5F] group-hover:translate-x-0.5 transition-transform">
                Buka →
              </span>
            </div>
          </button>
        </section>
      )}

      {/* Asymmetric Bento Content Grid */}
      {isManagementRole ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Primary Operations Column */}
          <div className="xl:col-span-7 space-y-6">
            {/* Leave Request Notifications — Admin Only */}
            {isFullSystemAccess && (
              <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                      <BellRing className="w-4 h-4" />
                    </span>
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900">
                        Permohonan Cuti Guru
                      </h2>
                      <p className="text-xs text-slate-500">
                        {pendingLeavesCount} menunggu kelulusan · diselaraskan ke Sistem Relief
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('pentadbiran', 'cuti_relief')}
                    className="text-xs font-semibold text-[#0D6B5F] hover:text-[#072420] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Semua Cuti →
                  </button>
                </div>

                {leaveRequests.length === 0 ? (
                  <div className="p-8 text-sm text-slate-500 text-center">
                    Tiada permohonan cuti buat masa ini.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {leaveRequests.slice(0, 5).map((lv) => (
                      <div
                        key={lv.id}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F7FAF9] transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 font-display font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                            {getInitials(lv.staffName)}
                          </div>
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-semibold text-slate-900">{lv.staffName}</span>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-xs text-slate-600">{lv.leaveType}</span>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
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
                              <span className="font-mono tabular-nums text-slate-700">
                                {lv.date}
                              </span>{' '}
                              {!isTimeSlipLeave(lv.leaveType) && (
                                <>
                                  ·{' '}
                                  <span className="font-mono tabular-nums">
                                    {getLeaveDaysCount(lv)}h
                                  </span>{' '}
                                </>
                              )}
                              · {lv.period}
                              {lv.className ? ` · ${lv.className}` : ''} · {lv.reason}
                            </div>
                            {lv.reliefAssigned && (
                              <div className="text-xs font-medium text-emerald-700">
                                Guru Ganti: {lv.reliefAssigned}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0 pl-12 sm:pl-0">
                          {lv.status === 'Menunggu Kelulusan' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenApproveReliefModal(lv)}
                                className="px-3.5 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                                Lulus &amp; Relief
                              </button>
                              <button
                                type="button"
                                onClick={() => onRejectLeave(lv)}
                                className="px-3 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Tolak
                              </button>
                            </>
                          ) : (
                            <a
                              href={RELIEF_SYSTEM_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            >
                              Sistem Relief <ExternalLink className="w-3 h-3 text-slate-400" />
                            </a>
                          )}
                          {onEditLeave && (
                            <button
                              type="button"
                              onClick={() => onEditLeave(lv)}
                              title="Edit permohonan cuti"
                              aria-label={`Edit permohonan cuti ${lv.staffName}`}
                              className="p-2 rounded-xl bg-white hover:bg-slate-50 text-slate-600 hover:text-[#0D6B5F] border border-slate-200/90 transition-colors shrink-0 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* e-RPM Monitoring Before New Week */}
            <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Pemantauan e-RPM Tertunggak
                    </h2>
                    <p className="text-xs text-slate-500">
                      {incompleteErpmList.length} guru masih mempunyai minggu belum dikemaskini
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('pentadbiran', 'erpm')}
                  className="text-xs font-semibold text-[#0D6B5F] hover:text-[#072420] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Matriks e-RPM →
                </button>
              </div>

              {incompleteErpmList.length === 0 ? (
                <div className="p-8 text-sm text-emerald-700 font-medium text-center flex flex-col items-center gap-2">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  <span>Alhamdulillah, semua fail e-RPM guru telah dikemaskini bagi minggu semasa.</span>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {incompleteErpmList.slice(0, 7).map((item) => {
                    const matchedStaff = staffList.find(
                      (stf) =>
                        stf.id === item.staffId ||
                        stf.name.toLowerCase() === item.teacherName.toLowerCase()
                    );
                    const teacherPhone = matchedStaff?.phone || '';
                    const weeksPending =
                      Array.isArray(item.missingWeeks) && item.missingWeeks.length > 0
                        ? item.missingWeeks
                        : [item.latestWeek || 'Minggu Semasa'];

                    const waHref = buildErpmWhatsAppUrl({
                      teacherName: item.teacherName,
                      phone: teacherPhone,
                      missingWeeks: weeksPending,
                      fileName: item.fileName,
                    });

                    return (
                      <div
                        key={item.id}
                        className="px-6 py-4 flex flex-col gap-3 hover:bg-[#F7FAF9] transition-colors"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-semibold text-sm text-slate-900 truncate">
                              {item.teacherName}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                              <CalendarClock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                              <span className="font-medium text-slate-700">
                                {weeksPending.slice(0, 5).join(', ')}
                                {weeksPending.length > 5 ? ` (+${weeksPending.length - 5})` : ''}
                              </span>
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-rose-700 font-mono tabular-nums shrink-0">
                            {weeksPending.length} minggu
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200/80 text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </a>

                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                          >
                            Lihat Sheet <ExternalLink className="w-3 h-3 text-slate-400" />
                          </a>

                          {isFullSystemAccess && (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenEditMissingWeeks(item)}
                                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Edit Minggu
                              </button>

                              <button
                                type="button"
                                onClick={() => onOpenDisciplineFromErpm(item, weeksPending)}
                                className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-700 text-rose-700 hover:text-white border border-rose-200/80 text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <ShieldAlert className="w-3.5 h-3.5" />
                                Disiplin
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {incompleteErpmList.length > 7 && (
                    <div className="px-6 py-3.5 bg-[#F6F9F8] text-center">
                      <button
                        type="button"
                        onClick={() => onNavigateTab('pentadbiran', 'erpm')}
                        className="text-xs font-semibold text-[#0D6B5F] hover:underline cursor-pointer"
                      >
                        Lihat semua {incompleteErpmList.length} guru di Matriks e-RPM →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Secondary Editorial Column: Takwim & Memos */}
          <div className="xl:col-span-5 space-y-6">
            {/* Countdown Takwim */}
            <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-emerald-50 text-[#0D6B5F] flex items-center justify-center shrink-0">
                    <Timer className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Countdown Takwim
                    </h2>
                    <p className="text-xs text-slate-500">Program &amp; tarikh penting sekolah</p>
                  </div>
                </div>
                {isFullSystemAccess && (
                  <button
                    type="button"
                    onClick={onOpenCountdownModal}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#0D6B5F] inline-flex items-center gap-1 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-100">
                {countdowns.length === 0 ? (
                  <div className="p-6 text-xs text-slate-500">Tiada takwim aktif direkodkan.</div>
                ) : (
                  countdowns.map((cd) => {
                    const remaining = daysUntil(cd.targetDate);
                    const isUrgent = remaining >= 0 && remaining <= 7;
                    const isConfirmingDel = confirmDeleteKey === `cd_${cd.id}`;
                    return (
                      <div
                        key={cd.id}
                        className="px-6 py-4 flex items-center justify-between gap-3 hover:bg-[#F7FAF9] transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-sm text-slate-900 truncate">
                            {cd.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {cd.location} ·{' '}
                            <span className="font-mono tabular-nums">
                              {new Date(cd.targetDate).toLocaleDateString('ms-MY', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {isFullSystemAccess && (
                            <div className="inline-flex items-center gap-1">
                              {onEditCountdown && (
                                <button
                                  type="button"
                                  onClick={() => onEditCountdown(cd)}
                                  title="Edit countdown"
                                  aria-label={`Edit countdown ${cd.title}`}
                                  className="p-1.5 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-500 hover:text-[#0D6B5F] transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {onDeleteCountdown &&
                                (isConfirmingDel ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmDeleteKey(null);
                                        onDeleteCountdown(cd);
                                      }}
                                      className="px-2 py-1 rounded-lg bg-rose-700 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                    >
                                      Padam
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteKey(null)}
                                      className="px-2 py-1 rounded-lg border border-slate-200 text-slate-600 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteKey(`cd_${cd.id}`)}
                                    title="Padam countdown"
                                    aria-label={`Padam countdown ${cd.title}`}
                                    className="p-1.5 rounded-lg border border-slate-200/90 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-700 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                ))}
                            </div>
                          )}

                          <div
                            className={`px-3 py-2 rounded-xl text-center shrink-0 min-w-[74px] ${
                              isUrgent
                                ? 'bg-amber-50 border border-amber-200/80 text-amber-800'
                                : 'bg-[#072420] text-white'
                            }`}
                          >
                            <div className="font-display text-sm font-bold tabular-nums leading-none">
                              {remaining > 0 ? remaining : remaining === 0 ? '0' : '–'}
                            </div>
                            <div
                              className={`text-[10px] mt-1 font-medium ${
                                isUrgent ? 'text-amber-700' : 'text-[#E5C17B]'
                              }`}
                            >
                              {remaining > 0 ? 'hari lagi' : remaining === 0 ? 'Hari ini' : 'Tamat'}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* Memo Rasmi Sekolah */}
            <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                    <Megaphone className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Memo Rasmi Sekolah
                    </h2>
                    <p className="text-xs text-slate-500">Hebahan pentadbiran kepada warga guru</p>
                  </div>
                </div>
                {isFullSystemAccess && (
                  <button
                    type="button"
                    onClick={onOpenMemoModal}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#0D6B5F] inline-flex items-center gap-1 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Siar Memo
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-100">
                {memos.length === 0 ? (
                  <div className="p-6 text-xs text-slate-500">Tiada memo rasmi direkodkan.</div>
                ) : (
                  memos.map((m) => {
                    const isConfirmingDel = confirmDeleteKey === `memo_${m.id}`;
                    return (
                      <article
                        key={m.id}
                        className="px-6 py-4 space-y-1.5 hover:bg-[#F7FAF9] transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-semibold text-[#0D6B5F]">{m.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{m.date}</span>
                          </div>
                          {isFullSystemAccess && (
                            <div className="inline-flex items-center gap-1 shrink-0">
                              {onEditMemo && (
                                <button
                                  type="button"
                                  onClick={() => onEditMemo(m)}
                                  title="Edit memo"
                                  aria-label={`Edit memo ${m.title}`}
                                  className="p-1.5 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-500 hover:text-[#0D6B5F] transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {onDeleteMemo &&
                                (isConfirmingDel ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmDeleteKey(null);
                                        onDeleteMemo(m);
                                      }}
                                      className="px-2 py-1 rounded-lg bg-rose-700 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                    >
                                      Padam
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteKey(null)}
                                      className="px-2 py-1 rounded-lg border border-slate-200 text-slate-600 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteKey(`memo_${m.id}`)}
                                    title="Padam memo"
                                    aria-label={`Padam memo ${m.title}`}
                                    className="p-1.5 rounded-lg border border-slate-200/90 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-700 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                ))}
                            </div>
                          )}
                        </div>
                        <h3 className="font-display font-semibold text-sm text-slate-900">
                          {m.title}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{m.content}</p>
                        <div className="text-[11px] text-slate-400">Oleh: {m.author}</div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          </div>
        </div>
      ) : (
        /* Individual Teacher Portal */
        <div className="space-y-6">
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={onOpenLeaveModal}
              className="group p-5 rounded-2xl bg-white hover:border-[#0D6B5F]/40 border border-slate-200/85 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md text-left transition-all cursor-pointer space-y-3"
            >
              <span className="w-10 h-10 rounded-xl bg-emerald-50 text-[#0D6B5F] flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </span>
              <div>
                <div className="font-display font-bold text-sm text-slate-900">Mohon Cuti</div>
                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                  Hantar permohonan cuti terus kepada Guru Besar &amp; PK Pentadbiran.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('pentadbiran', 'erpm')}
              className="group p-5 rounded-2xl bg-white hover:border-[#0D6B5F]/40 border border-slate-200/85 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md text-left transition-all cursor-pointer space-y-3"
            >
              <span className="w-10 h-10 rounded-xl bg-teal-50 text-[#0D6B5F] flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5" />
              </span>
              <div>
                <div className="font-display font-bold text-sm text-slate-900">e-RPM Mingguan</div>
                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                  Semak status kemaskini &amp; buka fail Google Sheets e-RPM anda.
                </p>
              </div>
            </button>

            {isQuranTeacher && (
              <button
                type="button"
                onClick={() => onNavigateTab('tahfiz')}
                className="group p-5 rounded-2xl bg-white hover:border-[#0D6B5F]/40 border border-slate-200/85 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md text-left transition-all cursor-pointer space-y-3"
              >
                <span className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </span>
                <div>
                  <div className="font-display font-bold text-sm text-slate-900">Rekod Hafazan</div>
                  <p className="text-xs text-slate-500 leading-relaxed mt-1">
                    Kemaskini pencapaian target juzuk bulanan kelas halaqah anda.
                  </p>
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenStudentDisciplineModal}
              className="group p-5 rounded-2xl bg-white hover:border-rose-300 border border-slate-200/85 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md text-left transition-all cursor-pointer space-y-3"
            >
              <span className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </span>
              <div>
                <div className="font-display font-bold text-sm text-slate-900">
                  Rekod Disiplin Pelajar
                </div>
                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                  Key-in tarikh, masa, kelas, pelajar, peristiwa &amp; tindakan awal guru.
                </p>
              </div>
            </button>
          </section>

          {/* Personal Leave Quota & History Preview */}
          <div className="bg-white border border-slate-200/85 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Rekod &amp; Baki Cuti Peribadi ({myLeaveSummary.group})
                </span>
                {myLeaveSummary.totalPendingRequests > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                    {myLeaveSummary.totalPendingRequests} menunggu kelulusan
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <div>
                  <span className="text-xs text-slate-500">CRK:</span>{' '}
                  <strong className="font-mono tabular-nums text-[#072420]">
                    Baki {myLeaveSummary.crkRemaining} / {myLeaveSummary.crkQuota}h
                  </strong>
                </div>
                {(myLeaveSummary.group === 'Pengurusan' || myLeaveSummary.annualQuota > 0) && (
                  <div>
                    <span className="text-xs text-slate-500">Cuti Tahunan:</span>{' '}
                    <strong className="font-mono tabular-nums text-[#0D6B5F]">
                      Baki {myLeaveSummary.annualRemaining} / {myLeaveSummary.annualQuota}h
                    </strong>
                  </div>
                )}
                {(myLeaveSummary.group === 'Guru' || myLeaveSummary.mcQuota > 0) && (
                  <div>
                    <span className="text-xs text-slate-500">Cuti Sakit (MC):</span>{' '}
                    <strong className="font-mono tabular-nums text-amber-700">
                      Baki {myLeaveSummary.mcRemaining} / {myLeaveSummary.mcQuota}h
                    </strong>
                  </div>
                )}
                {(myLeaveSummary.ctrQuota > 0 || myLeaveSummary.ctrUsed > 0) && (
                  <div>
                    <span className="text-xs text-slate-500">CTR:</span>{' '}
                    <strong className="font-mono tabular-nums text-indigo-700">
                      Baki {myLeaveSummary.ctrRemaining} / {myLeaveSummary.ctrQuota}h
                    </strong>
                  </div>
                )}
                {myLeaveSummary.ctgUsed > 0 && (
                  <div>
                    <span className="text-xs text-slate-500">CTG:</span>{' '}
                    <strong className="font-mono tabular-nums text-rose-700">
                      {myLeaveSummary.ctgUsed}h
                    </strong>
                  </div>
                )}
                {myLeaveSummary.timeSlipCount > 0 && (
                  <div>
                    <span className="text-xs text-slate-500">Time Slip:</span>{' '}
                    <strong className="font-mono tabular-nums text-sky-700">
                      {myLeaveSummary.timeSlipCount}x
                    </strong>
                  </div>
                )}
                {Object.values(myLeaveSummary.customUsage)
                  .filter((cu) => cu.quota > 0 || cu.used > 0)
                  .map((cu) => (
                    <div key={cu.type.id}>
                      <span className="text-xs text-slate-500">{cu.type.code}:</span>{' '}
                      <strong className="font-mono tabular-nums text-purple-700">
                        {cu.type.trackingMode === 'quota'
                          ? `Baki ${cu.remaining} / ${cu.quota}h`
                          : `${cu.used}h`}
                      </strong>
                    </div>
                  ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateTab('pentadbiran', 'rekod_cuti')}
                className="px-4 py-2 rounded-xl bg-white hover:bg-[#F7FAF9] text-[#072420] border border-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
              >
                Lihat Rekod Cuti <ArrowRight className="w-3.5 h-3.5 text-[#0D6B5F]" />
              </button>
              <button
                type="button"
                onClick={onOpenLeaveModal}
                className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Mohon Cuti
              </button>
            </div>
          </div>

          {mySheet && (
            <div className="bg-white border border-slate-200/85 rounded-2xl p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-medium text-slate-500">Status e-RPM Individu</div>
                <div className="font-display text-base font-bold text-slate-900">
                  {mySheet.missingWeeks.length === 0 &&
                  mySheet.weeklyStatus === 'Lengkap Sebelum Minggu Baru' ? (
                    <span className="text-emerald-700">
                      Lengkap Semua Minggu ({mySheet.latestWeek})
                    </span>
                  ) : (
                    <span className="text-rose-700">
                      {mySheet.missingWeeks.length} Minggu Belum Update (
                      {mySheet.missingWeeks.join(', ')})
                    </span>
                  )}
                </div>
                <div className="text-xs font-mono text-slate-400">{mySheet.fileName}</div>
              </div>
              <a
                href={mySheet.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs"
              >
                Buka e-RPM Saya <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Teacher view also gets Memos & Takwim */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2.5">
                <Megaphone className="w-4 h-4 text-[#0D6B5F]" />
                <h2 className="font-display font-bold text-base text-slate-900">
                  Memo Rasmi Sekolah
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {memos.length === 0 ? (
                  <div className="p-6 text-xs text-slate-500">Tiada memo rasmi direkodkan.</div>
                ) : (
                  memos.map((m) => (
                    <article key={m.id} className="px-6 py-4 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#0D6B5F]">{m.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{m.date}</span>
                      </div>
                      <h3 className="font-display font-semibold text-sm text-slate-900">
                        {m.title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{m.content}</p>
                    </article>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2.5">
                <Timer className="w-4 h-4 text-[#0D6B5F]" />
                <h2 className="font-display font-bold text-base text-slate-900">
                  Countdown Takwim
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {countdowns.length === 0 ? (
                  <div className="p-6 text-xs text-slate-500">Tiada takwim aktif direkodkan.</div>
                ) : (
                  countdowns.map((cd) => {
                    const remaining = daysUntil(cd.targetDate);
                    return (
                      <div
                        key={cd.id}
                        className="px-6 py-4 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-slate-900 truncate">
                            {cd.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {cd.location} ·{' '}
                            <span className="font-mono tabular-nums">
                              {new Date(cd.targetDate).toLocaleDateString('ms-MY', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                        </div>
                        <div className="px-3 py-1.5 rounded-xl bg-[#072420] text-white text-center shrink-0">
                          <div className="font-display text-sm font-bold tabular-nums">
                            {remaining > 0 ? `${remaining} hari` : remaining === 0 ? 'Hari ini' : 'Tamat'}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
