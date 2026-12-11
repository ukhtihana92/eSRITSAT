import React, { useMemo, useState } from 'react';
import { CalendarDays, CalendarRange, ChevronRight, Clock, X } from 'lucide-react';
import {
  SCHOOL_CALENDAR_2027,
  type LiveSchoolCalendarStatus,
  type SchoolCalendarEntry2027,
  type SchoolTermLabel,
} from '../data/schoolCalendar2027';

type ModalFilter = 'semua' | SchoolTermLabel;

interface TakwimMingguanCardProps {
  calendarStatus: LiveSchoolCalendarStatus;
}

function getPhaseMeta(phase: LiveSchoolCalendarStatus['phase']): {
  label: string;
  accentClass: string;
  counterBgClass: string;
  counterSubClass: string;
} {
  switch (phase) {
    case 'minggu_aktif':
      return {
        label: 'Minggu Persekolahan Aktif',
        accentClass: 'text-[#0D6B5F]',
        counterBgClass: 'bg-[#072420] text-white',
        counterSubClass: 'text-[#E5C17B]',
      };
    case 'cuti_sekolah':
      return {
        label: 'Cuti Persekolahan',
        accentClass: 'text-amber-700',
        counterBgClass: 'bg-amber-50 border border-amber-200 text-amber-900',
        counterSubClass: 'text-amber-700',
      };
    case 'hujung_minggu':
      return {
        label: 'Hujung Minggu Persekolahan',
        accentClass: 'text-slate-600',
        counterBgClass: 'bg-[#072420] text-white',
        counterSubClass: 'text-[#E5C17B]',
      };
    case 'tamat_sesi':
      return {
        label: 'Sesi 2027 Selesai',
        accentClass: 'text-emerald-700',
        counterBgClass: 'bg-emerald-50 border border-emerald-200 text-emerald-900',
        counterSubClass: 'text-emerald-700',
      };
    case 'pra_sesi':
    default:
      return {
        label: 'Pra-Sesi Persekolahan 2027',
        accentClass: 'text-amber-700',
        counterBgClass: 'bg-[#072420] text-white',
        counterSubClass: 'text-[#E5C17B]',
      };
  }
}

export const TakwimMingguanCard: React.FC<TakwimMingguanCardProps> = ({
  calendarStatus,
}) => {
  const [showFullModal, setShowFullModal] = useState(false);
  const [filter, setFilter] = useState<ModalFilter>('semua');

  const phaseMeta = getPhaseMeta(calendarStatus.phase);

  const filteredEntries = useMemo(() => {
    if (filter === 'semua') return SCHOOL_CALENDAR_2027;
    return SCHOOL_CALENDAR_2027.filter((entry) => entry.term === filter);
  }, [filter]);

  const getRowStatus = (
    entry: SchoolCalendarEntry2027
  ): 'semasa' | 'seterusnya' | 'selesai' | 'akan_datang' => {
    if (calendarStatus.currentEntry?.id === entry.id) return 'semasa';
    if (calendarStatus.nextEntry?.id === entry.id) return 'seterusnya';
    if (entry.endDate < calendarStatus.todayIso) return 'selesai';
    return 'akan_datang';
  };

  return (
    <>
      <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        {/* Card Header */}
        <div className="px-6 py-4 bg-[#F6F9F8] border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-[#0D6B5F] flex items-center justify-center shrink-0">
              <CalendarRange className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-[#072420] truncate">
                Takwim Mingguan Sesi 2027
              </h2>
              <p className="text-xs text-slate-500">
                Kiraan minggu &amp; cuti penggal dikemaskini automatik mengikut tarikh semasa
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowFullModal(true)}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-[#072420] hover:text-[#0D6B5F] border border-slate-200 hover:border-[#0D6B5F]/35 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto transition-colors cursor-pointer"
          >
            <CalendarDays className="w-3.5 h-3.5 text-[#0D6B5F]" />
            <span>Jadual Penuh (M1–M44)</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>

        {/* 2-Column Balanced Live Status + Upcoming Weeks */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
          {/* Left: Auto-Resolved Current Week / Pre-Session Status */}
          <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <span className={`font-semibold ${phaseMeta.accentClass}`}>
                    {phaseMeta.label}
                  </span>
                  {calendarStatus.currentEntry && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-500">{calendarStatus.currentEntry.term}</span>
                    </>
                  )}
                </div>

                <div className="font-display text-xl sm:text-2xl font-bold text-[#072420] tracking-tight leading-snug">
                  {calendarStatus.headline}
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {calendarStatus.subline}
                </p>
              </div>

              {calendarStatus.daysUntilNext !== null && calendarStatus.nextEntry && (
                <div
                  className={`px-4 py-3 rounded-xl text-center shrink-0 min-w-[116px] ${phaseMeta.counterBgClass}`}
                >
                  <div className="font-display text-2xl font-bold font-mono tabular-nums leading-none">
                    {calendarStatus.daysUntilNext}
                  </div>
                  <div className={`text-[11px] font-semibold mt-1.5 ${phaseMeta.counterSubClass}`}>
                    hari ke {calendarStatus.nextEntry.shortLabel}
                  </div>
                </div>
              )}
            </div>

            {/* Session 2027 Automatic Progress Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">
                  Kemajuan Takwim Sesi 2027
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#072420]">
                  {calendarStatus.completedWeeks} / {calendarStatus.totalWeeks} minggu (
                  {calendarStatus.progressPct}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0D6B5F] to-[#D4A34A] transition-all duration-300"
                  style={{ width: `${calendarStatus.progressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: Next Upcoming Weeks / Breaks */}
          <div className="lg:col-span-5 p-6 space-y-3 bg-[#FAFDFC]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#0D6B5F]" />
                {calendarStatus.phase === 'tamat_sesi'
                  ? 'Minggu Terakhir Sesi 2027'
                  : 'Jadual Minggu Seterusnya'}
              </span>
              <span className="text-[11px] text-slate-400">44 minggu · 4 cuti</span>
            </div>

            <div className="divide-y divide-slate-200/70 border-t border-b border-slate-200/70">
              {calendarStatus.upcomingEntries.map((entry, idx) => {
                const isBreak = entry.kind === 'break';
                return (
                  <div
                    key={entry.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-semibold truncate ${
                            isBreak ? 'text-amber-800' : 'text-[#072420]'
                          }`}
                        >
                          {entry.label}
                        </span>
                        {idx === 0 && calendarStatus.phase !== 'tamat_sesi' && (
                          <span className="text-[11px] font-semibold text-[#0D6B5F]">
                            · Seterusnya
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{entry.term}</div>
                    </div>

                    <div className="font-mono tabular-nums text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0">
                      {entry.dateRangeLabel}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Full Official 2027 Weekly Calendar Modal */}
      {showFullModal && (
        <div
          className="fixed inset-0 z-50 bg-[#041412]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowFullModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="takwim-2027-modal-title"
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#072420] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <CalendarRange className="w-4 h-4 text-[#E5C17B] shrink-0" />
                <div className="min-w-0">
                  <h3
                    id="takwim-2027-modal-title"
                    className="font-display font-bold text-base truncate"
                  >
                    Jadual Penuh Takwim Mingguan Sesi 2027
                  </h3>
                  <p className="text-xs text-emerald-200/75 truncate">
                    {calendarStatus.headline}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFullModal(false)}
                aria-label="Tutup jadual takwim 2027"
                className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Term Filter Segmented Control */}
            <div className="px-6 py-3 bg-[#F6F9F8] border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/65 rounded-xl">
                {(
                  [
                    { key: 'semua', label: 'Semua (48)' },
                    { key: 'Penggal 1', label: 'Penggal 1 (M1–M19)' },
                    { key: 'Penggal 2', label: 'Penggal 2 (M20–M44)' },
                    { key: 'Cuti Sekolah', label: 'Cuti Sekolah (4)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      filter === tab.key
                        ? 'bg-white text-[#072420] shadow-xs'
                        : 'text-slate-600 hover:text-[#072420]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable Official Table */}
            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead className="sticky top-0 bg-white border-b border-slate-200 z-10">
                  <tr className="text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-3 px-6">Minggu / Cuti</th>
                    <th className="py-3 px-4">Tarikh (2027)</th>
                    <th className="py-3 px-4">Penggal</th>
                    <th className="py-3 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEntries.map((entry) => {
                    const status = getRowStatus(entry);
                    const isBreak = entry.kind === 'break';
                    return (
                      <tr
                        key={entry.id}
                        className={
                          status === 'semasa'
                            ? 'bg-emerald-50/85'
                            : isBreak
                            ? 'bg-amber-50/55'
                            : 'hover:bg-[#F7FAF9]'
                        }
                      >
                        <td className="py-2.5 px-6 font-semibold text-[#072420]">
                          <span className={isBreak ? 'text-amber-900' : 'text-[#072420]'}>
                            {entry.label}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {entry.dateRangeLabel}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {entry.term}
                        </td>
                        <td className="py-2.5 px-6 text-right text-xs font-semibold whitespace-nowrap">
                          {status === 'semasa' ? (
                            <span className="text-[#0D6B5F]">Minggu Semasa</span>
                          ) : status === 'seterusnya' ? (
                            <span className="text-amber-700">Seterusnya</span>
                          ) : status === 'selesai' ? (
                            <span className="text-slate-400 font-normal">Selesai</span>
                          ) : (
                            <span className="text-slate-500 font-normal">Akan Datang</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-3.5 bg-[#F6F9F8] border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500 shrink-0">
              <span>Status dikemaskini automatik mengikut tarikh sistem.</span>
              <button
                type="button"
                onClick={() => setShowFullModal(false)}
                className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
