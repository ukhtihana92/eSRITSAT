import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Flag,
  MessageCircle,
  Minus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  KokurikulumAchievement,
  KokurikulumCategory,
  KokurikulumMeeting,
  KokurikulumSubTab,
  KokurikulumUnit,
  StaffMember,
} from '../types';
import { buildKokurikulumWhatsAppUrl } from '../data/seedData';

interface KokurikulumViewProps {
  subTab: KokurikulumSubTab;
  onSubTabChange: (tab: KokurikulumSubTab) => void;
  canManageKokurikulum: boolean;
  units: KokurikulumUnit[];
  meetings: KokurikulumMeeting[];
  achievements: KokurikulumAchievement[];
  staffList: StaffMember[];
  onOpenAddUnit: () => void;
  onOpenEditUnit: (unit: KokurikulumUnit) => void;
  onDeleteUnit: (unit: KokurikulumUnit) => void;
  onAdjustUnitMeetings: (unit: KokurikulumUnit, delta: number) => void;
  onOpenLogMeeting: (unit?: KokurikulumUnit) => void;
  onToggleVerifyMeeting: (meeting: KokurikulumMeeting) => void;
  onDeleteMeeting: (meeting: KokurikulumMeeting) => void;
  onOpenAddAchievement: () => void;
  onDeleteAchievement: (achievement: KokurikulumAchievement) => void;
  currentUserUid?: string;
  onOpenEditMeeting?: (meeting: KokurikulumMeeting) => void;
  onOpenEditAchievement?: (achievement: KokurikulumAchievement) => void;
}

const CATEGORY_FILTERS: Array<'Semua' | KokurikulumCategory> = [
  'Semua',
  'Badan Beruniform',
  'Kelab & Persatuan',
  'Sukan & Permainan',
];

export const KokurikulumView: React.FC<KokurikulumViewProps> = ({
  subTab,
  onSubTabChange,
  canManageKokurikulum,
  units,
  meetings,
  achievements,
  staffList,
  onOpenAddUnit,
  onOpenEditUnit,
  onDeleteUnit,
  onAdjustUnitMeetings,
  onOpenLogMeeting,
  onToggleVerifyMeeting,
  onDeleteMeeting,
  onOpenAddAchievement,
  onDeleteAchievement,
  currentUserUid,
  onOpenEditMeeting,
  onOpenEditAchievement,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | KokurikulumCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const staffPhoneMap = useMemo(() => {
    const map = new Map<string, string>();
    staffList.forEach((s) => {
      if (s.phone) {
        map.set(s.id, s.phone);
        map.set(s.name.toLowerCase(), s.phone);
      }
    });
    return map;
  }, [staffList]);

  const metrics = useMemo(() => {
    const activeUnits = units.filter((u) => u.status === 'Aktif');
    const beruniformCount = units.filter((u) => u.category === 'Badan Beruniform').length;
    const kelabCount = units.filter((u) => u.category === 'Kelab & Persatuan').length;
    const sukanCount = units.filter((u) => u.category === 'Sukan & Permainan').length;
    const totalMembers = units.reduce((sum, u) => sum + (u.memberCount || 0), 0);
    const totalDone = units.reduce((sum, u) => sum + (u.meetingsDone || 0), 0);
    const totalTarget = units.reduce((sum, u) => sum + (u.meetingsTarget || 12), 0);
    const avgProgressPct =
      totalTarget > 0 ? Math.round((totalDone / totalTarget) * 100) : 0;
    const pendingVerifyCount = meetings.filter(
      (m) => m.verificationStatus === 'Menunggu Semakan'
    ).length;
    const highLevelAwards = achievements.filter((a) =>
      ['Negeri', 'Kebangsaan', 'Antarabangsa'].includes(a.level)
    ).length;

    return {
      activeCount: activeUnits.length,
      totalUnits: units.length,
      beruniformCount,
      kelabCount,
      sukanCount,
      totalMembers,
      avgMembers: units.length > 0 ? Math.round(totalMembers / units.length) : 0,
      totalDone,
      totalTarget,
      avgProgressPct,
      pendingVerifyCount,
      highLevelAwards,
    };
  }, [units, meetings, achievements]);

  const q = searchQuery.trim().toLowerCase();

  const filteredUnits = useMemo(() => {
    return units.filter((u) => {
      const matchCat = categoryFilter === 'Semua' || u.category === categoryFilter;
      const matchQ =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.advisorName.toLowerCase().includes(q) ||
        u.category.toLowerCase().includes(q) ||
        u.meetingSchedule.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [units, categoryFilter, q]);

  const filteredMeetings = useMemo(() => {
    return meetings.filter((m) => {
      const matchCat = categoryFilter === 'Semua' || m.category === categoryFilter;
      const matchQ =
        !q ||
        m.unitName.toLowerCase().includes(q) ||
        m.activitySummary.toLowerCase().includes(q) ||
        m.reportedBy.toLowerCase().includes(q) ||
        m.date.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [meetings, categoryFilter, q]);

  const filteredAchievements = useMemo(() => {
    return achievements.filter((a) => {
      const matchCat = categoryFilter === 'Semua' || a.category === categoryFilter;
      const matchQ =
        !q ||
        a.eventName.toLowerCase().includes(q) ||
        a.unitName.toLowerCase().includes(q) ||
        a.award.toLowerCase().includes(q) ||
        a.participants.toLowerCase().includes(q) ||
        a.level.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [achievements, categoryFilter, q]);

  const levelTextColor = (level: KokurikulumAchievement['level']): string => {
    if (level === 'Antarabangsa' || level === 'Kebangsaan') return 'text-[#0D6B5F] font-bold';
    if (level === 'Negeri') return 'text-amber-700 font-bold';
    return 'text-slate-700 font-semibold';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0D6B5F]">
            {canManageKokurikulum
              ? 'Kokurikulum SRITSAT 2027 · Akses PKKO & Pentadbiran'
              : 'Kokurikulum SRITSAT 2027 · Paparan & Pelaporan Guru'}
          </p>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[#072420] tracking-tight">
            Unit Kokurikulum, Perjumpaan &amp; Pencapaian
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => onOpenLogMeeting()}
            className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#F7FAF9] text-[#072420] border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-[#0D6B5F]" />
            Rekod Perjumpaan
          </button>

          {subTab === 'pencapaian' ? (
            <button
              type="button"
              onClick={onOpenAddAchievement}
              className="px-4 py-2.5 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(13,107,95,0.22)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Award className="w-4 h-4" />
              Rekod Pencapaian
            </button>
          ) : canManageKokurikulum ? (
            <button
              type="button"
              onClick={onOpenAddUnit}
              className="px-4 py-2.5 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(13,107,95,0.22)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Tambah Unit
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAddAchievement}
              className="px-4 py-2.5 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(13,107,95,0.22)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Award className="w-4 h-4" />
              Rekod Pencapaian
            </button>
          )}
        </div>
      </div>

      {/* Elevated 4-Card Executive KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/85 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Unit Berdaftar</span>
            <span className="w-9 h-9 rounded-xl bg-[#E8F4F2] text-[#0D6B5F] flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-[#072420] tabular-nums">
                {metrics.activeCount}
              </span>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                / {metrics.totalUnits} aktif
              </span>
            </div>
            <div className="mt-1.5 text-[11px] text-slate-500 font-mono tabular-nums">
              {metrics.beruniformCount} Beruniform · {metrics.kelabCount} Kelab ·{' '}
              {metrics.sukanCount} Sukan
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/85 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Jumlah Keahlian Murid</span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-[#072420] tabular-nums">
                {metrics.totalMembers}
              </span>
              <span className="text-xs text-slate-400">penyertaan</span>
            </div>
            <div className="mt-1.5 text-[11px] text-slate-500 font-mono tabular-nums">
              Purata {metrics.avgMembers} murid setiap unit
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/85 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Pelaksanaan Perjumpaan</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-[#0D6B5F] tabular-nums">
                {metrics.avgProgressPct}%
              </span>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                ({metrics.totalDone}/{metrics.totalTarget})
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0D6B5F] transition-all"
                style={{ width: `${Math.min(100, metrics.avgProgressPct)}%` }}
              />
            </div>
            <div className="mt-1.5 text-[11px] text-slate-500 font-mono tabular-nums">
              {metrics.pendingVerifyCount > 0
                ? `${metrics.pendingVerifyCount} laporan menunggu semakan PKKO`
                : 'Semua laporan perjumpaan disemak'}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/85 rounded-2xl p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Pencapaian &amp; Anugerah</span>
            <span className="w-9 h-9 rounded-xl bg-[#FDF6E7] text-[#B37E22] flex items-center justify-center shrink-0">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-[#072420] tabular-nums">
                {achievements.length}
              </span>
              <span className="text-xs text-slate-400">rekod 2027</span>
            </div>
            <div className="mt-1.5 text-[11px] text-slate-500 font-mono tabular-nums">
              {metrics.highLevelAwards} peringkat Negeri ke atas
            </div>
          </div>
        </div>
      </section>

      {/* Sub-Tabs & Filter Controls */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/65 border border-slate-200/80 rounded-xl self-start overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => onSubTabChange('unit')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'unit'
                ? 'bg-white text-[#072420] shadow-xs'
                : 'text-slate-600 hover:text-[#072420]'
            }`}
          >
            Unit &amp; Kelab ({units.length})
          </button>

          <button
            type="button"
            onClick={() => onSubTabChange('perjumpaan')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'perjumpaan'
                ? 'bg-white text-[#072420] shadow-xs'
                : 'text-slate-600 hover:text-[#072420]'
            }`}
          >
            Rekod Perjumpaan ({meetings.length})
            {metrics.pendingVerifyCount > 0 && subTab !== 'perjumpaan'
              ? ` · ${metrics.pendingVerifyCount} baharu`
              : ''}
          </button>

          <button
            type="button"
            onClick={() => onSubTabChange('pencapaian')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'pencapaian'
                ? 'bg-white text-[#072420] shadow-xs'
                : 'text-slate-600 hover:text-[#072420]'
            }`}
          >
            Pencapaian ({achievements.length})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <select
            aria-label="Tapis kategori kokurikulum"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'Semua' | KokurikulumCategory)
            }
            className="px-3.5 py-2.5 rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-xs font-semibold bg-white text-[#072420] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 focus:border-[#0D6B5F]"
          >
            {CATEGORY_FILTERS.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'Semua' ? 'Semua Kategori' : cat}
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari unit, guru atau aktiviti..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-xs bg-white w-full focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 focus:border-[#0D6B5F]"
            />
          </div>
        </div>
      </section>

      {/* SUB-TAB 1: UNIT & KELAB */}
      {subTab === 'unit' && (
        <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Unit Kokurikulum &amp; Jadual</th>
                  <th className="py-3.5 px-4">Ketua Guru Penasihat</th>
                  <th className="py-3.5 px-4 text-right">Ahli</th>
                  <th className="py-3.5 px-4">Kemajuan Perjumpaan</th>
                  <th className="py-3.5 px-6 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUnits.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 px-5 text-center text-sm text-slate-500">
                      Tiada unit kokurikulum sepadan dengan tapisan semasa.
                    </td>
                  </tr>
                ) : (
                  filteredUnits.map((unit) => {
                    const pct =
                      unit.meetingsTarget > 0
                        ? Math.min(
                            100,
                            Math.round((unit.meetingsDone / unit.meetingsTarget) * 100)
                          )
                        : 0;
                    const advisorPhone =
                      staffPhoneMap.get(unit.advisorStaffId) ||
                      staffPhoneMap.get(unit.advisorName.toLowerCase());
                    const waUrl = buildKokurikulumWhatsAppUrl({
                      teacherName: unit.advisorName,
                      phone: advisorPhone,
                      unitName: unit.name,
                      meetingsDone: unit.meetingsDone,
                      meetingsTarget: unit.meetingsTarget,
                    });
                    const isConfirmingDelete = confirmDeleteId === `unit_${unit.id}`;

                    return (
                      <tr key={unit.id} className="hover:bg-[#F7FAF9] transition-colors">
                        <td className="py-3.5 px-6">
                          <div className="font-semibold text-[#072420]">{unit.name}</div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            <span className="font-semibold text-[#0D6B5F]">{unit.category}</span>
                            <span className="mx-1.5 text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span>{unit.meetingSchedule}</span>
                            {unit.status === 'Tangguh' && (
                              <>
                                <span className="mx-1.5 text-slate-300" aria-hidden="true">
                                  ·
                                </span>
                                <span className="font-semibold text-rose-700">Tangguh</span>
                              </>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-xs font-medium text-slate-700">
                          {unit.advisorName}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#072420]">
                          {unit.memberCount}
                        </td>

                        <td className="py-3.5 px-4 min-w-[185px]">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-mono tabular-nums font-semibold text-[#072420]">
                              {unit.meetingsDone} / {unit.meetingsTarget}
                              <span className="text-slate-400 font-normal ml-1">({pct}%)</span>
                            </span>

                            {canManageKokurikulum && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onAdjustUnitMeetings(unit, -1)}
                                  disabled={unit.meetingsDone <= 0}
                                  title="Kurang 1 perjumpaan"
                                  className="p-1 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-600 cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onAdjustUnitMeetings(unit, 1)}
                                  disabled={unit.meetingsDone >= 30}
                                  title="Tambah 1 perjumpaan"
                                  className="p-1 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-600 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>
                          <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                pct >= 75 ? 'bg-[#0D6B5F]' : 'bg-amber-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>

                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenLogMeeting(unit)}
                              className="px-2.5 py-1.5 rounded-xl border border-teal-200/80 bg-teal-50/70 hover:bg-teal-100/80 text-[#0D6B5F] text-xs font-semibold cursor-pointer transition-colors"
                            >
                              Lapor Sesi
                            </button>

                            {unit.sheetUrl && (
                              <a
                                href={unit.sheetUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Buka Fail Google Sheet Unit"
                                className="p-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-[#F7FAF9] text-slate-600 inline-flex items-center transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}

                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`WhatsApp ${unit.advisorName}`}
                              className="p-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 inline-flex items-center transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>

                            {canManageKokurikulum && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onOpenEditUnit(unit)}
                                  title="Sunting unit"
                                  className="p-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-[#F7FAF9] text-slate-600 cursor-pointer transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>

                                {isConfirmingDelete ? (
                                  <div className="inline-flex items-center gap-1 pl-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmDeleteId(null);
                                        onDeleteUnit(unit);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-rose-700 text-white text-[11px] font-semibold cursor-pointer"
                                    >
                                      Padam
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 text-[11px] font-semibold cursor-pointer"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(`unit_${unit.id}`)}
                                    title="Padam unit"
                                    className="p-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-rose-50 hover:text-rose-700 text-slate-400 cursor-pointer transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </>
                            )}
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

      {/* SUB-TAB 2: REKOD PERJUMPAAN & KEHADIRAN */}
      {subTab === 'perjumpaan' && (
        <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Tarikh &amp; Siri</th>
                  <th className="py-3.5 px-4">Unit Kokurikulum</th>
                  <th className="py-3.5 px-4 text-right">Kehadiran</th>
                  <th className="py-3.5 px-4">Ringkasan Aktiviti</th>
                  <th className="py-3.5 px-6 text-right">Pengesahan PKKO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMeetings.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 px-6 text-center text-sm text-slate-500">
                      Tiada laporan perjumpaan direkodkan. Klik &ldquo;Rekod Perjumpaan&rdquo; untuk mula melapor sesi mingguan.
                    </td>
                  </tr>
                ) : (
                  filteredMeetings.map((mtg) => {
                    const attendancePct =
                      mtg.totalMembers > 0
                        ? Math.round((mtg.presentCount / mtg.totalMembers) * 100)
                        : 0;
                    const attendanceTone =
                      attendancePct >= 85
                        ? 'text-emerald-700'
                        : attendancePct >= 70
                        ? 'text-amber-700'
                        : 'text-rose-700';
                    const isVerified = mtg.verificationStatus === 'Disahkan PKKO';
                    const isConfirmingDelete = confirmDeleteId === `mtg_${mtg.id}`;

                    return (
                      <tr key={mtg.id} className="hover:bg-[#F7FAF9] transition-colors">
                        <td className="py-3.5 px-6 whitespace-nowrap">
                          <div className="font-mono tabular-nums font-semibold text-[#072420]">
                            {mtg.date}
                          </div>
                          <div className="text-xs text-[#0D6B5F] font-mono tabular-nums font-semibold mt-0.5">
                            Perjumpaan {mtg.meetingNo}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#072420]">{mtg.unitName}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{mtg.category}</div>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="font-mono tabular-nums font-semibold text-[#072420]">
                            {mtg.presentCount} / {mtg.totalMembers}
                          </div>
                          <div
                            className={`text-xs font-mono tabular-nums font-bold mt-0.5 ${attendanceTone}`}
                          >
                            {attendancePct}%
                          </div>
                        </td>

                        <td className="py-3.5 px-4 max-w-md">
                          <div className="text-xs text-slate-700 leading-relaxed">
                            {mtg.activitySummary}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">
                            Dilapor oleh: {mtg.reportedBy}
                          </div>
                        </td>

                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {isVerified ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Disahkan PKKO
                              </span>
                            ) : canManageKokurikulum ? (
                              <button
                                type="button"
                                onClick={() => onToggleVerifyMeeting(mtg)}
                                className="px-3 py-1.5 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold cursor-pointer transition-colors"
                              >
                                Sahkan PKKO
                              </button>
                            ) : (
                              <span className="text-xs font-semibold text-amber-700">
                                Menunggu Semakan
                              </span>
                            )}

                            {onOpenEditMeeting &&
                              (canManageKokurikulum ||
                                (Boolean(currentUserUid) &&
                                  mtg.reportedByUid === currentUserUid &&
                                  mtg.verificationStatus === 'Menunggu Semakan')) && (
                                <button
                                  type="button"
                                  onClick={() => onOpenEditMeeting(mtg)}
                                  title="Edit laporan perjumpaan"
                                  aria-label={`Edit laporan perjumpaan ${mtg.unitName}`}
                                  className="p-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-[#F7FAF9] text-slate-600 hover:text-[#0D6B5F] cursor-pointer transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}

                            {canManageKokurikulum && (
                              isConfirmingDelete ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmDeleteId(null);
                                      onDeleteMeeting(mtg);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-rose-700 text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    Padam
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 text-[11px] font-semibold cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(`mtg_${mtg.id}`)}
                                  title="Padam laporan"
                                  className="p-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-rose-50 hover:text-rose-700 text-slate-400 cursor-pointer transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )
                            )}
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

      {/* SUB-TAB 3: PENCAPAIAN & PERTANDINGAN */}
      {subTab === 'pencapaian' && (
        <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Tarikh</th>
                  <th className="py-3.5 px-4">Pertandingan &amp; Unit</th>
                  <th className="py-3.5 px-4">Peringkat</th>
                  <th className="py-3.5 px-4">Keputusan / Anugerah</th>
                  <th className="py-3.5 px-6">Murid &amp; Guru Pembimbing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAchievements.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 px-6 text-center text-sm text-slate-500">
                      Tiada rekod pencapaian kokurikulum dijumpai. Klik &ldquo;Rekod Pencapaian&rdquo; untuk menambah kejayaan baharu.
                    </td>
                  </tr>
                ) : (
                  filteredAchievements.map((ach) => {
                    const isConfirmingDelete = confirmDeleteId === `ach_${ach.id}`;
                    return (
                      <tr key={ach.id} className="hover:bg-[#F7FAF9] transition-colors">
                        <td className="py-3.5 px-6 whitespace-nowrap font-mono tabular-nums font-semibold text-[#072420]">
                          {ach.date}
                        </td>

                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="font-semibold text-[#072420] leading-snug">
                            {ach.eventName}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            <span className="font-medium text-slate-700">{ach.unitName}</span>
                            <span className="mx-1.5 text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-[#0D6B5F] font-semibold">{ach.category}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                          <span className={levelTextColor(ach.level)}>{ach.level}</span>
                        </td>

                        <td className="py-3.5 px-4 font-semibold text-[#072420] text-xs sm:text-sm">
                          {ach.award}
                        </td>

                        <td className="py-3.5 px-6">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-xs text-slate-700 leading-relaxed">
                                {ach.participants}
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                Pembimbing: {ach.advisorName}
                              </div>
                            </div>

                            {canManageKokurikulum && (
                              <div className="inline-flex items-center gap-1.5 shrink-0">
                                {onOpenEditAchievement && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenEditAchievement(ach)}
                                    title="Edit pencapaian"
                                    aria-label={`Edit pencapaian ${ach.eventName}`}
                                    className="p-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-[#F7FAF9] text-slate-600 hover:text-[#0D6B5F] cursor-pointer transition-colors"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {isConfirmingDelete ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setConfirmDeleteId(null);
                                        onDeleteAchievement(ach);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-rose-700 text-white text-[11px] font-semibold cursor-pointer"
                                    >
                                      Padam
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 text-[11px] font-semibold cursor-pointer"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(`ach_${ach.id}`)}
                                    title="Padam pencapaian"
                                    className="p-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-rose-50 hover:text-rose-700 text-slate-400 cursor-pointer transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            )}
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
    </div>
  );
};
