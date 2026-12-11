import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronRight,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  Grid3X3,
  Link2,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { ErpmSheet, StaffMember } from '../types';
import { buildErpmWhatsAppUrl, ERPM_2027_JAWATAN_BY_SHEET_ID } from '../data/seedData';
import { extractSpreadsheetId } from '../utils/sheetsErpmLiveFeed';
import {
  ALL_ERPM_WEEKS,
  resolveSheetCompletedWeeks,
  resolveSheetUnit,
  TOTAL_ERPM_WEEKS,
  weekCodeToNumber,
} from '../utils/individualErpmExtractor';

type WeekRangeKey = 'M1-M44' | 'M1-M15' | 'M16-M30' | 'M31-M44';

interface ErpmMatrixDashboardProps {
  isFullSystemAccess: boolean;
  staffList: StaffMember[];
  erpmSheetsStatus: ErpmSheet[];
  activeWeekNumber: number;
  onChangeActiveWeek: (weekNum: number) => void;
  lastUpdatedLabel: string;
  isBulkScanning: boolean;
  bulkScanProgress: string;
  scanningSheetId: string | null;
  onToggleWeekCell: (sheet: ErpmSheet, weekCode: string) => void;
  onScanSingleSheet: (sheet: ErpmSheet) => void;
  onScanAllSheets: () => void;
  onOpenAddTeacher: () => void;
  onOpenEditTeacher: (sheet: ErpmSheet) => void;
  onDeleteTeacher: (sheet: ErpmSheet) => void;
  onOpenDisciplineFromErpm: (sheet: ErpmSheet, weeksPending: string[]) => void;
  onOpenDriveSync: () => void;
  missingStaffCount: number;
  onSyncAllSritsatStaff: () => void;
  onResetAllErpmData: () => Promise<void>;
}

const WEEK_RANGES: Array<{ key: WeekRangeKey; label: string; start: number; end: number }> = [
  { key: 'M1-M44', label: 'M1–M44', start: 1, end: 44 },
  { key: 'M1-M15', label: 'M1–M15', start: 1, end: 15 },
  { key: 'M16-M30', label: 'M16–M30', start: 16, end: 30 },
  { key: 'M31-M44', label: 'M31–M44', start: 31, end: 44 },
];

function shortDisplayName(fullName: string): string {
  const upper = fullName.toUpperCase();
  if (upper.includes('DANIEL') && upper.includes('ZOOLKEFLE')) return 'Daniel Z.';
  if (upper.includes('DANIEL') && upper.includes('BADRUL')) return 'Daniel B.';
  if (upper.includes('MD NOOR HAZIM')) return 'Md Noor';
  if (upper.includes('TUAN MOHD REZZA')) return 'Rezza';

  const cleaned = fullName
    .replace(/\b(BIN|BINTI|BT\.?|B\.?)\b.*$/i, '')
    .replace(/\b(MUHAMMAD|MUHAMAD|MOHAMMAD|MOHAMAD|MOHD\.?)\b/gi, '')
    .trim();
  if (cleaned.length >= 3) {
    return cleaned
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }
  return fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

export const ErpmMatrixDashboard: React.FC<ErpmMatrixDashboardProps> = ({
  isFullSystemAccess,
  staffList,
  erpmSheetsStatus,
  activeWeekNumber,
  onChangeActiveWeek,
  lastUpdatedLabel,
  isBulkScanning,
  bulkScanProgress,
  scanningSheetId,
  onToggleWeekCell,
  onScanSingleSheet,
  onScanAllSheets,
  onOpenAddTeacher,
  onOpenEditTeacher,
  onDeleteTeacher,
  onOpenDisciplineFromErpm,
  onOpenDriveSync,
  missingStaffCount,
  onSyncAllSritsatStaff,
  onResetAllErpmData,
}) => {
  const [viewMode, setViewMode] = useState<'matrix' | 'summary'>('matrix');
  const [selectedUnit, setSelectedUnit] = useState<string>('ALL');
  const [weekRange, setWeekRange] = useState<WeekRangeKey>('M1-M44');
  const [searchQuery, setSearchQuery] = useState('');
  const [detailSheetId, setDetailSheetId] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Enrich each sheet with resolved unit, completedWeeks set, and pending weeks up to activeWeekNumber
  const enrichedRows = useMemo(() => {
    return erpmSheetsStatus.map((sheet) => {
      const unit = resolveSheetUnit(sheet, staffList);
      const completedArr = resolveSheetCompletedWeeks(sheet, activeWeekNumber);
      const completedSet = new Set(completedArr);
      const pendingUpToActive: string[] = [];
      let completedUpToActive = 0;

      for (let i = 1; i <= activeWeekNumber; i++) {
        const code = `M${i}`;
        if (completedSet.has(code)) {
          completedUpToActive += 1;
        } else {
          pendingUpToActive.push(code);
        }
      }

      const matchedStaff = staffList.find(
        (s) =>
          s.id === sheet.staffId ||
          s.name.toLowerCase() === sheet.teacherName.toLowerCase()
      );

      return {
        sheet,
        unit,
        completedArr,
        completedSet,
        completedUpToActive,
        pendingUpToActive,
        phone: matchedStaff?.phone || '',
        position: ERPM_2027_JAWATAN_BY_SHEET_ID[sheet.id] || matchedStaff?.position || '',
        shortName: shortDisplayName(sheet.teacherName),
      };
    });
  }, [erpmSheetsStatus, staffList, activeWeekNumber]);

  const unlinkedSheetsCount = useMemo(
    () => erpmSheetsStatus.filter((s) => !extractSpreadsheetId(s.url)).length,
    [erpmSheetsStatus]
  );

  // Dynamic unit cards preserving clean institutional order
  const unitCards = useMemo(() => {
    const preferredOrder = [
      'PENTADBIRAN',
      'PENYELARAS',
      'GURU KELAS',
      'PENGURUSAN',
      'SRITSAT',
      'AKADEMIK',
      'DINIAH',
      'TAHFIZ',
      'SMITSAT',
      'PRATSAT',
      'FLOATING',
    ];
    const counts = new Map<
      string,
      { unit: string; teacherCount: number; doneWeeks: number; pendingWeeks: number }
    >();

    for (const row of enrichedRows) {
      const cur = counts.get(row.unit) || {
        unit: row.unit,
        teacherCount: 0,
        doneWeeks: 0,
        pendingWeeks: 0,
      };
      cur.teacherCount += 1;
      cur.doneWeeks += row.completedArr.length;
      cur.pendingWeeks += row.pendingUpToActive.length;
      counts.set(row.unit, cur);
    }

    const sortedUnits = Array.from(counts.values()).sort((a, b) => {
      const idxA = preferredOrder.indexOf(a.unit);
      const idxB = preferredOrder.indexOf(b.unit);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.unit.localeCompare(b.unit);
    });

    const totalTeachers = enrichedRows.length;
    const totalDoneWeeks = enrichedRows.reduce((acc, r) => acc + r.completedArr.length, 0);
    const totalPendingWeeks = enrichedRows.reduce((acc, r) => acc + r.pendingUpToActive.length, 0);

    return {
      units: sortedUnits,
      overall: {
        unit: 'KESELURUHAN',
        teacherCount: totalTeachers,
        doneWeeks: totalDoneWeeks,
        pendingWeeks: totalPendingWeeks,
      },
    };
  }, [enrichedRows]);

  const visibleWeeks = useMemo(() => {
    const rangeObj = WEEK_RANGES.find((r) => r.key === weekRange) || WEEK_RANGES[0];
    return ALL_ERPM_WEEKS.slice(rangeObj.start - 1, rangeObj.end);
  }, [weekRange]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedRows.filter((row) => {
      const matchesUnit = selectedUnit === 'ALL' || row.unit === selectedUnit;
      const matchesSearch =
        !q ||
        row.sheet.teacherName.toLowerCase().includes(q) ||
        row.shortName.toLowerCase().includes(q) ||
        row.position.toLowerCase().includes(q) ||
        row.unit.toLowerCase().includes(q) ||
        row.sheet.fileName.toLowerCase().includes(q);
      return matchesUnit && matchesSearch;
    });
  }, [enrichedRows, selectedUnit, searchQuery]);

  const activeDetailRow = useMemo(() => {
    if (!detailSheetId) return null;
    return enrichedRows.find((r) => r.sheet.id === detailSheetId) || null;
  }, [detailSheetId, enrichedRows]);

  return (
    <div className="space-y-5">
      {/* Top Header matching Screenshot Structure */}
      <div className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#0D6B5F]">
              SEKOLAH RENDAH ISLAM TAHFIZ SAINS &amp; TEKNOLOGI
            </p>
            <h4 className="font-display text-xl sm:text-2xl font-bold text-[#072420] tracking-tight">
              Pemantauan Status Mingguan ERPM Guru
            </h4>
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              Kemaskini Terakhir: {lastUpdatedLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Segmented View Toggle */}
            <div className="inline-flex items-center p-1 bg-slate-200/65 border border-slate-200/80 rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('matrix')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                  viewMode === 'matrix'
                    ? 'bg-[#0D6B5F] text-white shadow-xs'
                    : 'text-slate-700 hover:text-[#072420]'
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5" />
                Matriks Mingguan
              </button>
              <button
                type="button"
                onClick={() => setViewMode('summary')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                  viewMode === 'summary'
                    ? 'bg-[#0D6B5F] text-white shadow-xs'
                    : 'text-slate-700 hover:text-[#072420]'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Ringkasan Unit
              </button>
            </div>

            {isFullSystemAccess && (
              <>
                <button
                  type="button"
                  disabled={isBulkScanning || erpmSheetsStatus.length === 0}
                  onClick={onScanAllSheets}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F7FAF9] border border-emerald-700/25 text-[#072420] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  {isBulkScanning ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0D6B5F]" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5 text-[#0D6B5F]" />
                  )}
                  <span>
                    {isBulkScanning
                      ? bulkScanProgress || 'Menyemak...'
                      : unlinkedSheetsCount > 0
                      ? 'Auto-Paut Drive & Semak Live'
                      : 'Semak Live Semua'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenAddTeacher}
                  className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(13,107,95,0.22)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Guru</span>
                </button>

                {erpmSheetsStatus.length > 0 && (
                  <button
                    type="button"
                    disabled={isBulkScanning || isResetting}
                    onClick={() => setShowResetConfirm(true)}
                    title="Kosongkan semua data e-RPM untuk mula baharu"
                    className="px-3 py-2 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Reset Data</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* KPI Unit Summary Strip (matching screenshot cards) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {unitCards.units.map((u) => {
            const isSelected = selectedUnit === u.unit;
            const totalTarget = Math.max(1, u.teacherCount * activeWeekNumber);
            const pct = Math.min(
              100,
              Math.round(((totalTarget - u.pendingWeeks) / totalTarget) * 100)
            );
            return (
              <button
                key={u.unit}
                type="button"
                onClick={() => setSelectedUnit(isSelected ? 'ALL' : u.unit)}
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#E8F4F2]/70 border-[#0D6B5F] shadow-xs'
                    : 'bg-white hover:bg-[#F7FAF9] border-slate-200/85'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-[#0D6B5F] truncate">
                    {u.unit}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 font-mono tabular-nums">
                    <Users className="w-3 h-3 text-slate-400" />
                    {u.teacherCount}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="h-1.5 w-14 bg-slate-200/80 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0D6B5F] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#072420] font-semibold">
                    {u.doneWeeks}{' '}
                    <span className="text-slate-400 font-normal">/</span>{' '}
                    <span className={u.pendingWeeks > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                      {u.pendingWeeks}
                    </span>
                  </span>
                </div>
              </button>
            );
          })}

          {/* Overall KESELURUHAN card */}
          <button
            type="button"
            onClick={() => setSelectedUnit('ALL')}
            className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
              selectedUnit === 'ALL'
                ? 'bg-[#072420] text-white border-[#072420] shadow-xs'
                : 'bg-[#F6F9F8] hover:bg-[#E8F4F2]/60 border-slate-200/85 text-[#072420]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-[11px] font-bold tracking-wider uppercase ${
                  selectedUnit === 'ALL' ? 'text-[#E5C17B]' : 'text-[#072420]'
                }`}
              >
                KESELURUHAN
              </span>
              <span
                className={`inline-flex items-center gap-1 text-xs font-bold font-mono tabular-nums ${
                  selectedUnit === 'ALL' ? 'text-white' : 'text-slate-700'
                }`}
              >
                <Users
                  className={`w-3 h-3 ${
                    selectedUnit === 'ALL' ? 'text-[#E5C17B]' : 'text-slate-500'
                  }`}
                />
                {unitCards.overall.teacherCount}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span
                className={`text-[11px] font-medium ${
                  selectedUnit === 'ALL' ? 'text-emerald-100/80' : 'text-slate-500'
                }`}
              >
                Siap / Belum (M1–M{activeWeekNumber})
              </span>
              <span
                className={`text-xs font-mono tabular-nums font-bold ${
                  selectedUnit === 'ALL' ? 'text-white' : 'text-[#072420]'
                }`}
              >
                {unitCards.overall.doneWeeks}{' '}
                <span className={selectedUnit === 'ALL' ? 'text-white/40 font-normal' : 'text-slate-400 font-normal'}>
                  /
                </span>{' '}
                <span
                  className={
                    unitCards.overall.pendingWeeks > 0
                      ? selectedUnit === 'ALL'
                        ? 'text-[#F5D99B]'
                        : 'text-amber-700'
                      : selectedUnit === 'ALL'
                      ? 'text-emerald-300'
                      : 'text-emerald-700'
                  }
                >
                  {unitCards.overall.pendingWeeks}
                </span>
              </span>
            </div>
          </button>
        </div>

        {/* Filter Toolbar Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari guru..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200/90 text-xs bg-white w-44 sm:w-52 focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 focus:border-[#0D6B5F]"
              />
            </div>

            {/* Unit Segmented Filter */}
            <div className="inline-flex flex-wrap items-center gap-0.5 p-1 bg-slate-200/65 border border-slate-200/80 rounded-xl">
              <button
                type="button"
                onClick={() => setSelectedUnit('ALL')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all whitespace-nowrap ${
                  selectedUnit === 'ALL'
                    ? 'bg-white text-[#072420] shadow-xs'
                    : 'text-slate-600 hover:text-[#072420]'
                }`}
              >
                Semua Unit
              </button>
              {unitCards.units.map((u) => (
                <button
                  key={u.unit}
                  type="button"
                  onClick={() => setSelectedUnit(u.unit)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all whitespace-nowrap ${
                    selectedUnit === u.unit
                      ? 'bg-white text-[#0D6B5F] shadow-xs'
                      : 'text-slate-600 hover:text-[#072420]'
                  }`}
                >
                  {u.unit}
                </button>
              ))}
            </div>

            {/* Week Range Segmented Control */}
            {viewMode === 'matrix' && (
              <div className="inline-flex items-center gap-0.5 p-1 bg-slate-200/65 border border-slate-200/80 rounded-xl">
                {WEEK_RANGES.map((rng) => (
                  <button
                    key={rng.key}
                    type="button"
                    onClick={() => setWeekRange(rng.key)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold font-mono tabular-nums cursor-pointer transition-all whitespace-nowrap ${
                      weekRange === rng.key
                        ? 'bg-white text-[#072420] shadow-xs'
                        : 'text-slate-600 hover:text-[#072420]'
                    }`}
                  >
                    {rng.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Controls: Active Week Selector + Legend */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
              <span>Minggu Semasa:</span>
              <select
                value={activeWeekNumber}
                onChange={(e) => onChangeActiveWeek(Number(e.target.value))}
                className="px-2.5 py-1 rounded-lg border border-slate-200/90 bg-white font-mono font-bold text-[#072420] text-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 focus:border-[#0D6B5F]"
              >
                {Array.from({ length: TOTAL_ERPM_WEEKS }, (_, idx) => idx + 1).map((n) => (
                  <option key={n} value={n}>
                    M{n}
                  </option>
                ))}
              </select>
            </label>

            <div className="inline-flex items-center gap-3 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                ✓ SIAP
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                X BELUM ISI
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Surface: View 1 (Matriks Mingguan) vs View 2 (Ringkasan Unit) */}
      {viewMode === 'matrix' ? (
        <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          {/* Hint Bar matching Screenshot */}
          <div className="px-4 sm:px-6 py-3 bg-[#F6F9F8] border-b border-slate-200/85 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-slate-600">
              {isFullSystemAccess
                ? 'Klik mana-mana petak minggu untuk tukar status (✓ SIAP ↔ X BELUM ISI), atau klik nama guru untuk paparan terperinci.'
                : 'Klik nama guru untuk melihat ringkasan minggu dan pautan Google Sheet anda.'}
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {isFullSystemAccess && missingStaffCount > 0 && (
                <button
                  type="button"
                  onClick={onSyncAllSritsatStaff}
                  className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Muat Baki {missingStaffCount} Guru SRITSAT
                </button>
              )}
              {isFullSystemAccess && (
                <button
                  type="button"
                  onClick={onOpenDriveSync}
                  className="text-xs font-semibold text-[#0D6B5F] hover:text-[#0A544B] inline-flex items-center gap-1 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Folder Drive / Master
                </button>
              )}
              <span className="font-bold text-[#072420] font-mono tabular-nums">
                {filteredRows.length} Guru
              </span>
            </div>
          </div>

          {filteredRows.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-3 max-w-lg mx-auto">
              <p className="text-sm font-bold text-[#072420]">
                {erpmSheetsStatus.length === 0
                  ? 'Data e-RPM masih kosong — sedia untuk mula baharu.'
                  : 'Tiada rekod guru e-RPM sepadan dengan tapisan anda.'}
              </p>
              <p className="text-xs text-slate-500">
                {erpmSheetsStatus.length === 0
                  ? 'Masukkan pautan Google Sheet peribadi guru (seorang atau tampal banyak sekaligus) untuk menarik status live daripada tab STATUS SUMMARY.'
                  : 'Cuba tukar kata carian atau pilih "Semua Unit".'}
              </p>
              {isFullSystemAccess && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onOpenAddTeacher}
                    className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Guru / Tampal Banyak Link
                  </button>
                  {missingStaffCount > 0 && (
                    <button
                      type="button"
                      onClick={onSyncAllSritsatStaff}
                      className="px-4 py-2 rounded-xl bg-white hover:bg-[#F7FAF9] border border-slate-200/90 text-[#072420] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5 text-[#0D6B5F]" />
                      Muat {missingStaffCount} Guru Rasmi 2027
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="sticky left-0 z-20 bg-[#F6F9F8] py-3 pl-5 pr-2.5 w-[112px] min-w-[112px]">
                      UNIT
                    </th>
                    <th className="sticky left-[112px] z-20 bg-[#F6F9F8] py-3 px-2.5 w-[155px] min-w-[155px]">
                      NAMA GURU
                    </th>
                    <th className="sticky left-[267px] z-20 bg-[#F6F9F8] py-3 px-2.5 w-[156px] min-w-[156px] border-r border-slate-200/85">
                      TINDAKAN
                    </th>
                    {visibleWeeks.map((wk) => {
                      const wkNum = weekCodeToNumber(wk);
                      const isCurrent = wkNum === activeWeekNumber;
                      return (
                        <th
                          key={wk}
                          className={`py-3 px-1 text-center font-mono tabular-nums min-w-[36px] ${
                            isCurrent
                              ? 'text-[#0D6B5F] bg-emerald-50/80 border-b-2 border-[#0D6B5F]'
                              : 'text-slate-600'
                          }`}
                        >
                          {wk}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row) => {
                    const { sheet, unit, completedSet, pendingUpToActive, phone, shortName } = row;
                    const isScanningThis = scanningSheetId === sheet.id;
                    const hasSheetLink = Boolean(extractSpreadsheetId(sheet.url));
                    const waHref = buildErpmWhatsAppUrl({
                      teacherName: sheet.teacherName,
                      phone,
                      missingWeeks:
                        pendingUpToActive.length > 0
                          ? pendingUpToActive
                          : [`M${activeWeekNumber}`],
                      weekLabel: `Minggu ${activeWeekNumber}`,
                      fileName: sheet.fileName,
                    });

                    return (
                      <tr
                        key={sheet.id}
                        className="group hover:bg-[#F7FAF9] transition-colors"
                      >
                        {/* Sticky Column 1: UNIT */}
                        <td className="sticky left-0 z-10 bg-white group-hover:bg-[#F7FAF9] py-2 pl-5 pr-2.5 text-[11px] font-bold tracking-wide text-[#0D6B5F] whitespace-nowrap">
                          {unit}
                        </td>

                        {/* Sticky Column 2: NAMA GURU > */}
                        <td className="sticky left-[112px] z-10 bg-white group-hover:bg-[#F7FAF9] py-2 px-2.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setDetailSheetId(sheet.id)}
                            title={`${sheet.teacherName}${row.position ? ` (${row.position})` : ''} — Klik untuk butiran penuh`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#072420] hover:text-[#0D6B5F] cursor-pointer max-w-[140px]"
                          >
                            <span className="truncate">{shortName}</span>
                            <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                          </button>
                          <div className="text-[10px] text-slate-500 truncate max-w-[140px]">
                            {row.position ? `${row.position} · ` : ''}
                            <span className="font-mono tabular-nums text-slate-400">
                              {row.completedUpToActive}/{activeWeekNumber} siap
                            </span>
                          </div>
                        </td>

                        {/* Sticky Column 3: Compact Action Buttons (WhatsApp, Lihat Sheet, Disiplin, Semak Live / Auto-Paut) */}
                        <td className="sticky left-[267px] z-10 bg-white group-hover:bg-[#F7FAF9] py-2 px-2.5 border-r border-slate-200/85 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {isFullSystemAccess && (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`Hantar WhatsApp kepada ${sheet.teacherName}`}
                                className="w-7 h-7 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 inline-flex items-center justify-center transition-colors"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </a>
                            )}

                            <a
                              href={sheet.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={
                                hasSheetLink
                                  ? `Lihat Google Sheet: ${sheet.fileName}`
                                  : `Buka Folder Drive e-RPM 2027 (${sheet.fileName})`
                              }
                              className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-[#0F766E] text-slate-700 hover:text-white border border-slate-200 inline-flex items-center justify-center transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>

                            {isFullSystemAccess && (
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenDisciplineFromErpm(sheet, pendingUpToActive)
                                }
                                title="Masuk Rekod Disiplin Guru"
                                className="w-7 h-7 rounded-lg bg-red-50 hover:bg-red-700 text-red-700 hover:text-white border border-red-200 inline-flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <ShieldAlert className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {isFullSystemAccess && (
                              <button
                                type="button"
                                disabled={isScanningThis || isBulkScanning}
                                onClick={() => onScanSingleSheet(sheet)}
                                title={
                                  hasSheetLink
                                    ? 'Ekstrak Live M1–M44 daripada Google Sheet guru ini'
                                    : 'Auto-cari di Drive & ekstrak Live M1–M44'
                                }
                                className={`w-7 h-7 rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 ${
                                  hasSheetLink
                                    ? 'bg-stone-50 hover:bg-[#0F766E] text-stone-600 hover:text-white border-stone-200'
                                    : 'bg-teal-50 hover:bg-[#0F766E] text-[#0F766E] hover:text-white border-teal-200'
                                }`}
                              >
                                {isScanningThis ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : hasSheetLink ? (
                                  <RefreshCw className="w-3.5 h-3.5" />
                                ) : (
                                  <Link2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </td>

                        {/* M1 .. M43 Status Cells */}
                        {visibleWeeks.map((wk) => {
                          const isDone = completedSet.has(wk);
                          const wkNum = weekCodeToNumber(wk);
                          const isCurrent = wkNum === activeWeekNumber;
                          return (
                            <td
                              key={wk}
                              className={`py-1.5 px-1 text-center ${
                                isCurrent ? 'bg-emerald-50/40' : ''
                              }`}
                            >
                              <button
                                type="button"
                                disabled={!isFullSystemAccess}
                                onClick={() => onToggleWeekCell(sheet, wk)}
                                title={`${sheet.teacherName} · ${wk}: ${
                                  isDone ? 'SIAP' : 'BELUM ISI'
                                }${isFullSystemAccess ? ' (Klik untuk tukar)' : ''}`}
                                className={`w-7 h-7 rounded-md border text-[11px] font-bold inline-flex items-center justify-center transition-colors ${
                                  isDone
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
                                    : 'bg-amber-50/90 border-amber-300/90 text-amber-800 hover:bg-amber-100'
                                } ${isFullSystemAccess ? 'cursor-pointer' : 'cursor-default'}`}
                              >
                                {isDone ? (
                                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                ) : (
                                  'X'
                                )}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        /* View 2: Ringkasan Unit (with full WhatsApp, Lihat Sheet, Masuk Disiplin & Edit Link actions) */
        <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-6 py-4 bg-[#F6F9F8] border-b border-slate-200/85 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h5 className="font-display text-base font-bold text-[#072420]">
                Ringkasan Pematuhan &amp; Tindakan Pantas (M1 – M{activeWeekNumber})
              </h5>
              <p className="text-xs text-slate-500">
                Tindakan terus WhatsApp, Lihat Sheet, Semak Live dan Masuk Disiplin mengikut unit
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums font-bold text-[#072420]">
              {filteredRows.length} Guru Dipaparkan
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Unit</th>
                  <th className="py-3.5 px-4">Nama Guru</th>
                  <th className="py-3.5 px-4">Kemajuan (M1–M{activeWeekNumber})</th>
                  <th className="py-3.5 px-4">Minggu Belum Isi</th>
                  <th className="py-3.5 px-6 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map((row) => {
                  const { sheet, unit, completedUpToActive, pendingUpToActive, phone } = row;
                  const pct = Math.round((completedUpToActive / activeWeekNumber) * 100);
                  const isAllDone = pendingUpToActive.length === 0;
                  const isScanningThis = scanningSheetId === sheet.id;
                  const waHref = buildErpmWhatsAppUrl({
                    teacherName: sheet.teacherName,
                    phone,
                    missingWeeks:
                      pendingUpToActive.length > 0
                        ? pendingUpToActive
                        : [`M${activeWeekNumber}`],
                    weekLabel: `Minggu ${activeWeekNumber}`,
                    fileName: sheet.fileName,
                  });

                  return (
                    <tr key={sheet.id} className="hover:bg-[#F7FAF9] transition-colors">
                      <td className="py-3.5 px-6 text-xs font-bold text-[#0D6B5F] whitespace-nowrap">
                        {unit}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => setDetailSheetId(sheet.id)}
                          className="font-semibold text-[#072420] hover:text-[#0D6B5F] text-left cursor-pointer"
                        >
                          {sheet.teacherName}
                        </button>
                        <div className="text-[11px] text-slate-500 truncate max-w-[240px]">
                          {row.position ? `${row.position} · ` : ''}
                          <span className="font-mono text-slate-400">{sheet.fileName}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 bg-slate-200/80 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isAllDone ? 'bg-[#0D6B5F]' : 'bg-amber-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono tabular-nums text-xs font-bold text-[#072420]">
                            {completedUpToActive}/{activeWeekNumber} ({pct}%)
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {isAllDone ? (
                          <span className="text-xs font-semibold text-emerald-700">
                            ✓ Lengkap M1–M{activeWeekNumber}
                          </span>
                        ) : (
                          <span className="text-xs font-mono text-amber-800 font-semibold">
                            {pendingUpToActive.slice(0, 8).join(', ')}
                            {pendingUpToActive.length > 8
                              ? ` (+${pendingUpToActive.length - 8} lagi)`
                              : ''}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {isFullSystemAccess && (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp
                            </a>
                          )}

                          <a
                            href={sheet.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                          >
                            Lihat Sheet
                            <ExternalLink className="w-3 h-3" />
                          </a>

                          {isFullSystemAccess && (
                            <button
                              type="button"
                              onClick={() => onOpenDisciplineFromErpm(sheet, pendingUpToActive)}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-700 text-rose-700 hover:text-white border border-rose-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Disiplin
                            </button>
                          )}

                          {isFullSystemAccess && (
                            <>
                              <button
                                type="button"
                                disabled={isScanningThis || isBulkScanning}
                                onClick={() => onScanSingleSheet(sheet)}
                                className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#F7FAF9] text-[#072420] border border-slate-200/90 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 transition-colors"
                              >
                                {isScanningThis ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <RefreshCw className="w-3.5 h-3.5" />
                                )}
                                Semak
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenEditTeacher(sheet)}
                                title="Sunting pautan guru"
                                className="p-1.5 rounded-xl bg-white hover:bg-[#F7FAF9] text-slate-600 border border-slate-200/90 cursor-pointer transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Teacher Detailed View Modal (Opened when clicking Teacher Name) */}
      {activeDetailRow && (
        <div className="fixed inset-0 z-50 bg-[#051B18]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200/85 shadow-2xl w-full max-w-2xl overflow-hidden my-auto">
            <div className="px-6 py-4 bg-[#F6F9F8] border-b border-slate-200/85 flex items-start justify-between gap-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0D6B5F]">
                  {activeDetailRow.unit} · {activeDetailRow.position || 'GURU SRITSAT'}
                </div>
                <h4 className="font-display text-lg font-bold text-[#072420] mt-0.5">
                  {activeDetailRow.sheet.teacherName}
                </h4>
                <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono">
                  <span>{activeDetailRow.sheet.fileName}</span>
                  {activeDetailRow.phone && <span>· {activeDetailRow.phone}</span>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailSheetId(null)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/70 hover:text-stone-900 cursor-pointer"
                aria-label="Tutup paparan terperinci"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Primary Action Row */}
              <div className="flex flex-wrap items-center gap-2">
                {isFullSystemAccess && (
                  <a
                    href={buildErpmWhatsAppUrl({
                      teacherName: activeDetailRow.sheet.teacherName,
                      phone: activeDetailRow.phone,
                      missingWeeks:
                        activeDetailRow.pendingUpToActive.length > 0
                          ? activeDetailRow.pendingUpToActive
                          : [`M${activeWeekNumber}`],
                      weekLabel: `Minggu ${activeWeekNumber}`,
                      fileName: activeDetailRow.sheet.fileName,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp Guru
                  </a>
                )}

                <a
                  href={activeDetailRow.sheet.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Lihat Google Sheet
                  <ExternalLink className="w-3 h-3" />
                </a>

                {isFullSystemAccess && (
                  <>
                    <button
                      type="button"
                      disabled={scanningSheetId === activeDetailRow.sheet.id || isBulkScanning}
                      onClick={() => onScanSingleSheet(activeDetailRow.sheet)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {scanningSheetId === activeDetailRow.sheet.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      Semak Live Sheet Ini
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const target = activeDetailRow.sheet;
                        setDetailSheetId(null);
                        onOpenDisciplineFromErpm(target, activeDetailRow.pendingUpToActive);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-700 text-red-700 hover:text-white border border-red-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Masuk Disiplin Guru
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const target = activeDetailRow.sheet;
                        setDetailSheetId(null);
                        onOpenEditTeacher(target);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Sunting Link
                    </button>
                  </>
                )}
              </div>

              {/* 44-Week Interactive Grid */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-stone-800">
                    Status Mingguan M1 – M44 ({activeDetailRow.completedArr.length} minggu siap)
                  </span>
                  <span className="font-mono tabular-nums text-stone-500">
                    Sehingga M{activeWeekNumber}:{' '}
                    <strong className="text-emerald-700">
                      {activeDetailRow.completedUpToActive} siap
                    </strong>{' '}
                    /{' '}
                    <strong className="text-amber-700">
                      {activeDetailRow.pendingUpToActive.length} belum
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-7 sm:grid-cols-9 gap-1.5">
                  {ALL_ERPM_WEEKS.map((wk) => {
                    const isDone = activeDetailRow.completedSet.has(wk);
                    const wkNum = weekCodeToNumber(wk);
                    const isCurrent = wkNum === activeWeekNumber;
                    return (
                      <button
                        key={wk}
                        type="button"
                        disabled={!isFullSystemAccess}
                        onClick={() => onToggleWeekCell(activeDetailRow.sheet, wk)}
                        className={`py-2 px-1 rounded-lg border text-center transition-colors ${
                          isDone
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                            : 'bg-amber-50/90 border-amber-300/90 text-amber-800 hover:bg-amber-100'
                        } ${isCurrent ? 'ring-2 ring-[#0F766E]/50' : ''} ${
                          isFullSystemAccess ? 'cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        <div className="text-[10px] font-mono font-bold">{wk}</div>
                        <div className="text-xs font-extrabold mt-0.5">
                          {isDone ? '✓' : 'X'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer info + Delete */}
              <div className="pt-3 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                <span className="font-mono truncate max-w-md">
                  {activeDetailRow.sheet.lastCheckedAt
                    ? `Semakan Live: ${new Date(
                        activeDetailRow.sheet.lastCheckedAt
                      ).toLocaleString('ms-MY')}`
                    : 'Belum disemak live daripada Google Sheets'}
                </span>

                {isFullSystemAccess && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeDetailRow.sheet;
                      setDetailSheetId(null);
                      onDeleteTeacher(target);
                    }}
                    className="px-3 py-1.5 rounded-lg text-red-700 hover:bg-red-50 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Padam Rekod
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-red-50 border-b border-red-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-red-900 font-bold text-sm">
                <Trash2 className="w-4 h-4 text-red-700" />
                Reset Semua Data e-RPM?
              </div>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="p-1 rounded-lg text-red-700 hover:bg-red-100 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                Tindakan ini akan memadam semua{' '}
                <strong className="font-mono">{erpmSheetsStatus.length} rekod e-RPM</strong> sedia
                ada dalam Cloud Firestore supaya anda boleh bermula baharu dengan pautan Google
                Sheet 2027 yang tepat.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isResetting}
                  onClick={() => setShowResetConfirm(false)}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-stone-700 text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isResetting}
                  onClick={async () => {
                    setIsResetting(true);
                    try {
                      await onResetAllErpmData();
                      setShowResetConfirm(false);
                    } finally {
                      setIsResetting(false);
                    }
                  }}
                  className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isResetting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  Ya, Reset Kosong Sekarang
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
