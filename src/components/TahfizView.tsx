import React, { useMemo, useState } from 'react';
import {
  ExternalLink,
  FileSpreadsheet,
  MessageCircle,
  Pencil,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Users,
} from 'lucide-react';
import type { HafazanClass, StaffMember } from '../types';
import { buildHafazanWhatsAppUrl, HAFAZAN_MASTER_SHEET } from '../data/seedData';
import {
  buildGuruQuranRoster,
  getHafazanClassTeacherList,
} from '../utils/hafazanSheetSync';

interface TahfizViewProps {
  canMonitorAllHafazan: boolean;
  isFullSystemAccess: boolean;
  hafazanClasses: HafazanClass[];
  visibleHafazanClasses: HafazanClass[];
  staffList: StaffMember[];
  hafazanSearch: string;
  onHafazanSearchChange: (val: string) => void;
  onToggleHafazanClassStatus: (cls: HafazanClass) => void;
  onUpdateTargetReached: (cls: HafazanClass, newCount: number) => void;
  onOpenDisciplineFromHafazan: (cls: HafazanClass) => void;
  onOpenSyncHafazanTeachers: () => void;
  onEditClassTeachers: (cls: HafazanClass) => void;
  onEditHafazanClass?: (cls: HafazanClass) => void;
  onOpenParentWhatsAppReport: (cls: HafazanClass) => void;
}

export const TahfizView: React.FC<TahfizViewProps> = ({
  canMonitorAllHafazan,
  isFullSystemAccess,
  hafazanClasses,
  visibleHafazanClasses,
  staffList,
  hafazanSearch,
  onHafazanSearchChange,
  onToggleHafazanClassStatus,
  onUpdateTargetReached,
  onOpenDisciplineFromHafazan,
  onOpenSyncHafazanTeachers,
  onEditClassTeachers,
  onEditHafazanClass,
  onOpenParentWhatsAppReport,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [viewMode, setViewMode] = useState<'classes' | 'teachers'>('classes');

  const incompleteCount = hafazanClasses.filter(
    (c) => c.monthlyStatus !== 'Lengkap Kemaskini'
  ).length;
  const totalStudents = hafazanClasses.reduce((sum, c) => sum + c.studentCount, 0);
  const totalReached = hafazanClasses.reduce((sum, c) => sum + c.sampaitarget, 0);
  const overallPct = totalStudents > 0 ? Math.round((totalReached / totalStudents) * 100) : 0;

  const latestSyncedAt = useMemo(
    () => hafazanClasses.find((c) => c.lastSyncedAt)?.lastSyncedAt || '',
    [hafazanClasses]
  );

  const guruQuranRoster = useMemo(
    () => buildGuruQuranRoster(hafazanClasses, staffList),
    [hafazanClasses, staffList]
  );

  const filteredRoster = useMemo(() => {
    const q = hafazanSearch.trim().toLowerCase();
    if (!q) return guruQuranRoster;
    return guruQuranRoster.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.classes.some(
          (c) =>
            c.sheetTab.toLowerCase().includes(q) ||
            c.className.toLowerCase().includes(q)
        )
    );
  }, [guruQuranRoster, hafazanSearch]);

  const displayedClasses = visibleHafazanClasses.filter((cls) => {
    const isCompleted = cls.monthlyStatus === 'Lengkap Kemaskini';
    if (statusFilter === 'pending') return !isCompleted;
    if (statusFilter === 'done') return isCompleted;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0D6B5F]">
            Unit Tahfiz &amp; Diniah · {hafazanClasses.length} Tab Kelas (1IS – 6IK) ·{' '}
            {guruQuranRoster.length} Guru Quran Terlibat
          </p>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[#072420] tracking-tight">
            Rekod Hafazan Bulanan 2027
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-mono tabular-nums">
            {hafazanClasses.length - incompleteCount}/{hafazanClasses.length} kelas lengkap ·{' '}
            {incompleteCount} belum kemaskini · Pencapaian {totalReached}/{totalStudents} murid (
            {overallPct}%)
            {latestSyncedAt ? ` · Sync terakhir: ${latestSyncedAt}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          {visibleHafazanClasses.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenParentWhatsAppReport(visibleHafazanClasses[0])}
              className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-[0_2px_6px_rgba(4,120,87,0.24)] transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Hantar Laporan Waris</span>
            </button>
          )}

          {canMonitorAllHafazan && (
            <button
              type="button"
              onClick={onOpenSyncHafazanTeachers}
              className="px-4 py-2.5 rounded-xl bg-[#D4A34A] hover:bg-[#C29038] text-[#072420] text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-xs transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync Guru dari Sheet</span>
            </button>
          )}

          <a
            href={HAFAZAN_MASTER_SHEET.url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(13,107,95,0.22)] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Buka Google Sheets Hafazan 2027
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Filter & View Switcher Row */}
      {canMonitorAllHafazan && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/65 border border-slate-200/80 rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('classes')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  viewMode === 'classes'
                    ? 'bg-white text-[#072420] shadow-xs'
                    : 'text-slate-600 hover:text-[#072420]'
                }`}
              >
                Mengikut Kelas ({hafazanClasses.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('teachers')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                  viewMode === 'teachers'
                    ? 'bg-white text-[#072420] shadow-xs'
                    : 'text-slate-600 hover:text-[#072420]'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-[#0D6B5F]" />
                Guru Quran Terlibat ({guruQuranRoster.length})
              </button>
            </div>

            {viewMode === 'classes' && (
              <div className="inline-flex items-center gap-1 p-1 bg-slate-200/65 border border-slate-200/80 rounded-xl">
                {(
                  [
                    { key: 'all', label: 'Semua' },
                    { key: 'pending', label: `Belum (${incompleteCount})` },
                    { key: 'done', label: 'Lengkap' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setStatusFilter(opt.key)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      statusFilter === opt.key
                        ? 'bg-white text-[#072420] shadow-xs'
                        : 'text-slate-600 hover:text-[#072420]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari kelas (1IS, 2IS) atau nama guru..."
              value={hafazanSearch}
              onChange={(e) => onHafazanSearchChange(e.target.value)}
              className="pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-xs bg-white w-full focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 focus:border-[#0D6B5F]"
            />
          </div>
        </div>
      )}

      {/* View Mode 1: Class Table */}
      {viewMode === 'classes' ? (
        <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Tab &amp; Kelas</th>
                  <th className="py-3.5 px-4">Guru Quran / Halaqah Terlibat</th>
                  <th className="py-3.5 px-4">Target Juzuk</th>
                  <th className="py-3.5 px-4">Pencapaian Target</th>
                  <th className="py-3.5 px-4">
                    Status ({hafazanClasses[0]?.latestMonth || 'Semasa'})
                  </th>
                  <th className="py-3.5 px-6 text-right">Tindakan &amp; Pautan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedClasses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 px-6 text-center text-sm text-slate-500">
                      Tiada kelas hafazan dipaparkan untuk carian atau peranan semasa.
                    </td>
                  </tr>
                ) : (
                  displayedClasses.map((cls) => {
                    const isCompleted = cls.monthlyStatus === 'Lengkap Kemaskini';
                    const teacherList = getHafazanClassTeacherList(cls);
                    const matchedStaff = staffList.find(
                      (stf) =>
                        stf.id === cls.staffId ||
                        stf.name.toLowerCase() === (teacherList[0] || cls.teacherName).toLowerCase()
                    );
                    const teacherPhone = matchedStaff?.phone || '';
                    const waHref = buildHafazanWhatsAppUrl({
                      teacherName: teacherList[0] || cls.teacherName,
                      phone: teacherPhone,
                      className: `${cls.className} (${cls.sheetTab})`,
                      monthLabel: cls.latestMonth,
                    });
                    const pct =
                      cls.studentCount > 0
                        ? Math.round((cls.sampaitarget / cls.studentCount) * 100)
                        : 0;

                    return (
                      <tr key={cls.id} className="hover:bg-[#F7FAF9] transition-colors">
                        <td className="py-3.5 px-6 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs text-[#0D6B5F]">
                              {cls.sheetTab}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              /
                            </span>
                            <span className="font-semibold text-[#072420]">{cls.className}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              {teacherList.length <= 1 ? (
                                <div className="font-semibold text-[#072420]">
                                  {cls.teacherName}
                                </div>
                              ) : (
                                teacherList.map((tName, idx) => (
                                  <div
                                    key={`${cls.id}_t_${idx}`}
                                    className="font-semibold text-[#072420] text-xs sm:text-sm leading-snug"
                                  >
                                    <span className="font-mono text-[11px] text-slate-400 mr-1.5">
                                      {idx + 1}.
                                    </span>
                                    {tName}
                                  </div>
                                ))
                              )}
                              {teacherPhone && (
                                <div className="text-[11px] font-mono tabular-nums text-slate-400">
                                  {teacherPhone}
                                </div>
                              )}
                            </div>

                            {canMonitorAllHafazan && (
                              <button
                                type="button"
                                onClick={() => onEditClassTeachers(cls)}
                                title={`Tukar Guru Quran ${cls.sheetTab}`}
                                aria-label={`Tukar Guru Quran ${cls.sheetTab}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-[#0D6B5F] hover:bg-emerald-50 transition-colors cursor-pointer shrink-0"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-slate-700 whitespace-nowrap">
                          {cls.juzukTarget}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono tabular-nums text-xs font-semibold text-[#072420]">
                              {cls.sampaitarget}/{cls.studentCount}
                            </span>
                            <span className="font-mono tabular-nums text-[11px] text-slate-400">
                              ({pct}%)
                            </span>
                            <div className="inline-flex items-center border border-slate-200/90 rounded-lg overflow-hidden ml-1 bg-white">
                              <button
                                type="button"
                                aria-label={`Kurangkan pencapaian ${cls.className}`}
                                disabled={cls.sampaitarget <= 0}
                                onClick={() =>
                                  onUpdateTargetReached(cls, Math.max(0, cls.sampaitarget - 1))
                                }
                                className="px-1.5 py-0.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              >
                                −
                              </button>
                              <button
                                type="button"
                                aria-label={`Tambah pencapaian ${cls.className}`}
                                disabled={cls.sampaitarget >= cls.studentCount}
                                onClick={() =>
                                  onUpdateTargetReached(
                                    cls,
                                    Math.min(cls.studentCount, cls.sampaitarget + 1)
                                  )
                                }
                                className="px-1.5 py-0.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 border-l border-slate-200 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <div className="w-28 h-1.5 bg-slate-200/80 rounded-full overflow-hidden mt-1.5">
                            <div
                              className="h-full bg-[#0D6B5F] rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div
                            className={`text-xs font-semibold ${
                              isCompleted ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {isCompleted ? 'Lengkap Kemaskini' : 'Belum Kemaskini'}
                          </div>
                          {typeof cls.parentReportSentCount === 'number' &&
                            cls.parentReportSentCount > 0 && (
                              <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                                Waris: {cls.parentReportSentCount}/{cls.studentCount}
                                {cls.parentReportMonth ? ` · ${cls.parentReportMonth}` : ''}
                              </div>
                            )}
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenParentWhatsAppReport(cls)}
                              title={`Hantar laporan hafazan murid ${cls.className} ke WhatsApp waris`}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                            >
                              <Send className="w-3 h-3" />
                              Laporan Waris
                            </button>

                            {canMonitorAllHafazan && !isCompleted && (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`Peringatan WhatsApp kepada guru ${teacherList[0] || cls.teacherName}`}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                Peringat Guru
                              </a>
                            )}

                            <button
                              type="button"
                              onClick={() => onToggleHafazanClassStatus(cls)}
                              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#F7FAF9] text-[#072420] border border-slate-200/90 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                            >
                              {isCompleted ? 'Tanda Belum Siap' : 'Sahkan Lengkap'}
                            </button>

                            <a
                              href={HAFAZAN_MASTER_SHEET.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded-xl bg-teal-50/70 hover:bg-teal-100/80 text-[#0D6B5F] border border-teal-200/80 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                            >
                              Tab {cls.sheetTab} <ExternalLink className="w-3 h-3" />
                            </a>

                            {canMonitorAllHafazan && onEditHafazanClass && (
                              <button
                                type="button"
                                onClick={() => onEditHafazanClass(cls)}
                                title={`Edit butiran kelas ${cls.className}`}
                                className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-[#0D6B5F] border border-slate-200/90 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                Edit
                              </button>
                            )}

                            {isFullSystemAccess && !isCompleted && (
                              <button
                                type="button"
                                onClick={() => onOpenDisciplineFromHafazan(cls)}
                                title="Masuk rekod disiplin guru"
                                className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer transition-colors"
                              >
                                <ShieldAlert className="w-3.5 h-3.5" />
                              </button>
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
      ) : (
        /* View Mode 2: Guru Quran Terlibat Roster */
        <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-6 py-4 bg-[#F6F9F8] border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#072420]">
                Senarai Guru Al-Quran / Hafazan Terlibat ({filteredRoster.length})
              </h2>
              <p className="text-xs text-slate-500">
                Ringkasan setiap guru yang terlibat mengendalikan kelas hafazan 1IS – 6IK
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSyncHafazanTeachers}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-[#0D6B5F] border border-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync Semula dari Sheet
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6 w-12">Bil</th>
                  <th className="py-3.5 px-4">Nama Guru Al-Quran</th>
                  <th className="py-3.5 px-4">Kelas Terlibat</th>
                  <th className="py-3.5 px-6 text-right">Bil. Kelas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRoster.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 px-6 text-center text-sm text-slate-500">
                      Tiada rekod guru sepadan dengan carian anda.
                    </td>
                  </tr>
                ) : (
                  filteredRoster.map((guru, idx) => (
                    <tr key={`${guru.staffId}_${guru.name}`} className="hover:bg-[#F7FAF9]">
                      <td className="py-3.5 px-6 font-mono tabular-nums text-xs text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#072420]">{guru.name}</div>
                        {(guru.email || guru.phone) && (
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            {[guru.email, guru.phone].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">
                        {guru.classes.map((c, cIdx) => (
                          <React.Fragment key={c.id}>
                            {cIdx > 0 && (
                              <span aria-hidden="true" className="text-slate-300 mx-1.5">
                                ·
                              </span>
                            )}
                            <span className="font-mono font-semibold text-[#0D6B5F]">
                              {c.sheetTab}
                            </span>{' '}
                            <span className="text-slate-500">({c.className})</span>
                          </React.Fragment>
                        ))}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono tabular-nums font-bold text-[#072420]">
                        {guru.classes.length}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
