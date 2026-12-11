export type SchoolCalendarEntryKind = 'week' | 'break';

export type SchoolTermLabel = 'Penggal 1' | 'Penggal 2' | 'Cuti Sekolah';

export interface SchoolCalendarEntry2027 {
  id: string;
  kind: SchoolCalendarEntryKind;
  weekNumber?: number; // 1..44 when kind === 'week'
  label: string; // e.g. "Minggu 1" or "Cuti Penggal 1"
  shortLabel: string; // e.g. "M1" or "Cuti Penggal 1"
  dateRangeLabel: string; // Exact display string e.g. "4 Jan – 8 Jan"
  startDate: string; // YYYY-MM-DD (inclusive)
  endDate: string; // YYYY-MM-DD (inclusive)
  term: SchoolTermLabel;
}

export const SCHOOL_CALENDAR_2027: SchoolCalendarEntry2027[] = [
  { id: 'M1', kind: 'week', weekNumber: 1, label: 'Minggu 1', shortLabel: 'M1', dateRangeLabel: '4 Jan – 8 Jan', startDate: '2027-01-04', endDate: '2027-01-08', term: 'Penggal 1' },
  { id: 'M2', kind: 'week', weekNumber: 2, label: 'Minggu 2', shortLabel: 'M2', dateRangeLabel: '11 Jan – 15 Jan', startDate: '2027-01-11', endDate: '2027-01-15', term: 'Penggal 1' },
  { id: 'M3', kind: 'week', weekNumber: 3, label: 'Minggu 3', shortLabel: 'M3', dateRangeLabel: '18 Jan – 22 Jan', startDate: '2027-01-18', endDate: '2027-01-22', term: 'Penggal 1' },
  { id: 'M4', kind: 'week', weekNumber: 4, label: 'Minggu 4', shortLabel: 'M4', dateRangeLabel: '25 Jan – 29 Jan', startDate: '2027-01-25', endDate: '2027-01-29', term: 'Penggal 1' },
  { id: 'M5', kind: 'week', weekNumber: 5, label: 'Minggu 5', shortLabel: 'M5', dateRangeLabel: '1 Feb – 5 Feb', startDate: '2027-02-01', endDate: '2027-02-05', term: 'Penggal 1' },
  { id: 'M6', kind: 'week', weekNumber: 6, label: 'Minggu 6', shortLabel: 'M6', dateRangeLabel: '8 Feb – 12 Feb', startDate: '2027-02-08', endDate: '2027-02-12', term: 'Penggal 1' },
  { id: 'M7', kind: 'week', weekNumber: 7, label: 'Minggu 7', shortLabel: 'M7', dateRangeLabel: '15 Feb – 19 Feb', startDate: '2027-02-15', endDate: '2027-02-19', term: 'Penggal 1' },
  { id: 'M8', kind: 'week', weekNumber: 8, label: 'Minggu 8', shortLabel: 'M8', dateRangeLabel: '22 Feb – 26 Feb', startDate: '2027-02-22', endDate: '2027-02-26', term: 'Penggal 1' },
  { id: 'M9', kind: 'week', weekNumber: 9, label: 'Minggu 9', shortLabel: 'M9', dateRangeLabel: '1 Mac – 5 Mac', startDate: '2027-03-01', endDate: '2027-03-05', term: 'Penggal 1' },
  { id: 'CUTI_P1', kind: 'break', label: 'Cuti Penggal 1', shortLabel: 'Cuti Penggal 1', dateRangeLabel: '6 – 14 Mac', startDate: '2027-03-06', endDate: '2027-03-14', term: 'Cuti Sekolah' },
  { id: 'M10', kind: 'week', weekNumber: 10, label: 'Minggu 10', shortLabel: 'M10', dateRangeLabel: '15 Mac – 19 Mac', startDate: '2027-03-15', endDate: '2027-03-19', term: 'Penggal 1' },
  { id: 'M11', kind: 'week', weekNumber: 11, label: 'Minggu 11', shortLabel: 'M11', dateRangeLabel: '22 Mac – 26 Mac', startDate: '2027-03-22', endDate: '2027-03-26', term: 'Penggal 1' },
  { id: 'M12', kind: 'week', weekNumber: 12, label: 'Minggu 12', shortLabel: 'M12', dateRangeLabel: '29 Mac – 2 Apr', startDate: '2027-03-29', endDate: '2027-04-02', term: 'Penggal 1' },
  { id: 'M13', kind: 'week', weekNumber: 13, label: 'Minggu 13', shortLabel: 'M13', dateRangeLabel: '5 Apr – 9 Apr', startDate: '2027-04-05', endDate: '2027-04-09', term: 'Penggal 1' },
  { id: 'M14', kind: 'week', weekNumber: 14, label: 'Minggu 14', shortLabel: 'M14', dateRangeLabel: '12 Apr – 16 Apr', startDate: '2027-04-12', endDate: '2027-04-16', term: 'Penggal 1' },
  { id: 'M15', kind: 'week', weekNumber: 15, label: 'Minggu 15', shortLabel: 'M15', dateRangeLabel: '19 Apr – 23 Apr', startDate: '2027-04-19', endDate: '2027-04-23', term: 'Penggal 1' },
  { id: 'M16', kind: 'week', weekNumber: 16, label: 'Minggu 16', shortLabel: 'M16', dateRangeLabel: '26 Apr – 30 Apr', startDate: '2027-04-26', endDate: '2027-04-30', term: 'Penggal 1' },
  { id: 'M17', kind: 'week', weekNumber: 17, label: 'Minggu 17', shortLabel: 'M17', dateRangeLabel: '3 Mei – 7 Mei', startDate: '2027-05-03', endDate: '2027-05-07', term: 'Penggal 1' },
  { id: 'M18', kind: 'week', weekNumber: 18, label: 'Minggu 18', shortLabel: 'M18', dateRangeLabel: '10 Mei – 14 Mei', startDate: '2027-05-10', endDate: '2027-05-14', term: 'Penggal 1' },
  { id: 'M19', kind: 'week', weekNumber: 19, label: 'Minggu 19', shortLabel: 'M19', dateRangeLabel: '17 Mei – 21 Mei', startDate: '2027-05-17', endDate: '2027-05-21', term: 'Penggal 1' },
  { id: 'CUTI_PT', kind: 'break', label: 'Cuti Pertengahan Tahun', shortLabel: 'Cuti Pertengahan', dateRangeLabel: '22 Mei – 6 Jun', startDate: '2027-05-22', endDate: '2027-06-06', term: 'Cuti Sekolah' },
  { id: 'M20', kind: 'week', weekNumber: 20, label: 'Minggu 20', shortLabel: 'M20', dateRangeLabel: '7 Jun – 11 Jun', startDate: '2027-06-07', endDate: '2027-06-11', term: 'Penggal 2' },
  { id: 'M21', kind: 'week', weekNumber: 21, label: 'Minggu 21', shortLabel: 'M21', dateRangeLabel: '14 Jun – 18 Jun', startDate: '2027-06-14', endDate: '2027-06-18', term: 'Penggal 2' },
  { id: 'M22', kind: 'week', weekNumber: 22, label: 'Minggu 22', shortLabel: 'M22', dateRangeLabel: '21 Jun – 25 Jun', startDate: '2027-06-21', endDate: '2027-06-25', term: 'Penggal 2' },
  { id: 'M23', kind: 'week', weekNumber: 23, label: 'Minggu 23', shortLabel: 'M23', dateRangeLabel: '28 Jun – 2 Jul', startDate: '2027-06-28', endDate: '2027-07-02', term: 'Penggal 2' },
  { id: 'M24', kind: 'week', weekNumber: 24, label: 'Minggu 24', shortLabel: 'M24', dateRangeLabel: '5 Jul – 9 Jul', startDate: '2027-07-05', endDate: '2027-07-09', term: 'Penggal 2' },
  { id: 'M25', kind: 'week', weekNumber: 25, label: 'Minggu 25', shortLabel: 'M25', dateRangeLabel: '12 Jul – 16 Jul', startDate: '2027-07-12', endDate: '2027-07-16', term: 'Penggal 2' },
  { id: 'M26', kind: 'week', weekNumber: 26, label: 'Minggu 26', shortLabel: 'M26', dateRangeLabel: '19 Jul – 23 Jul', startDate: '2027-07-19', endDate: '2027-07-23', term: 'Penggal 2' },
  { id: 'M27', kind: 'week', weekNumber: 27, label: 'Minggu 27', shortLabel: 'M27', dateRangeLabel: '26 Jul – 30 Jul', startDate: '2027-07-26', endDate: '2027-07-30', term: 'Penggal 2' },
  { id: 'M28', kind: 'week', weekNumber: 28, label: 'Minggu 28', shortLabel: 'M28', dateRangeLabel: '2 Ogos – 6 Ogos', startDate: '2027-08-02', endDate: '2027-08-06', term: 'Penggal 2' },
  { id: 'M29', kind: 'week', weekNumber: 29, label: 'Minggu 29', shortLabel: 'M29', dateRangeLabel: '9 Ogos – 13 Ogos', startDate: '2027-08-09', endDate: '2027-08-13', term: 'Penggal 2' },
  { id: 'M30', kind: 'week', weekNumber: 30, label: 'Minggu 30', shortLabel: 'M30', dateRangeLabel: '16 Ogos – 20 Ogos', startDate: '2027-08-16', endDate: '2027-08-20', term: 'Penggal 2' },
  { id: 'M31', kind: 'week', weekNumber: 31, label: 'Minggu 31', shortLabel: 'M31', dateRangeLabel: '23 Ogos – 27 Ogos', startDate: '2027-08-23', endDate: '2027-08-27', term: 'Penggal 2' },
  { id: 'CUTI_P2', kind: 'break', label: 'Cuti Penggal 2', shortLabel: 'Cuti Penggal 2', dateRangeLabel: '28 Ogos – 5 Sep', startDate: '2027-08-28', endDate: '2027-09-05', term: 'Cuti Sekolah' },
  { id: 'M32', kind: 'week', weekNumber: 32, label: 'Minggu 32', shortLabel: 'M32', dateRangeLabel: '6 Sep – 10 Sep', startDate: '2027-09-06', endDate: '2027-09-10', term: 'Penggal 2' },
  { id: 'M33', kind: 'week', weekNumber: 33, label: 'Minggu 33', shortLabel: 'M33', dateRangeLabel: '13 Sep – 17 Sep', startDate: '2027-09-13', endDate: '2027-09-17', term: 'Penggal 2' },
  { id: 'M34', kind: 'week', weekNumber: 34, label: 'Minggu 34', shortLabel: 'M34', dateRangeLabel: '20 Sep – 24 Sep', startDate: '2027-09-20', endDate: '2027-09-24', term: 'Penggal 2' },
  { id: 'M35', kind: 'week', weekNumber: 35, label: 'Minggu 35', shortLabel: 'M35', dateRangeLabel: '27 Sep – 1 Okt', startDate: '2027-09-27', endDate: '2027-10-01', term: 'Penggal 2' },
  { id: 'M36', kind: 'week', weekNumber: 36, label: 'Minggu 36', shortLabel: 'M36', dateRangeLabel: '4 Okt – 8 Okt', startDate: '2027-10-04', endDate: '2027-10-08', term: 'Penggal 2' },
  { id: 'M37', kind: 'week', weekNumber: 37, label: 'Minggu 37', shortLabel: 'M37', dateRangeLabel: '11 Okt – 15 Okt', startDate: '2027-10-11', endDate: '2027-10-15', term: 'Penggal 2' },
  { id: 'M38', kind: 'week', weekNumber: 38, label: 'Minggu 38', shortLabel: 'M38', dateRangeLabel: '18 Okt – 22 Okt', startDate: '2027-10-18', endDate: '2027-10-22', term: 'Penggal 2' },
  { id: 'M39', kind: 'week', weekNumber: 39, label: 'Minggu 39', shortLabel: 'M39', dateRangeLabel: '25 Okt – 29 Okt', startDate: '2027-10-25', endDate: '2027-10-29', term: 'Penggal 2' },
  { id: 'M40', kind: 'week', weekNumber: 40, label: 'Minggu 40', shortLabel: 'M40', dateRangeLabel: '1 Nov – 5 Nov', startDate: '2027-11-01', endDate: '2027-11-05', term: 'Penggal 2' },
  { id: 'M41', kind: 'week', weekNumber: 41, label: 'Minggu 41', shortLabel: 'M41', dateRangeLabel: '8 Nov – 12 Nov', startDate: '2027-11-08', endDate: '2027-11-12', term: 'Penggal 2' },
  { id: 'M42', kind: 'week', weekNumber: 42, label: 'Minggu 42', shortLabel: 'M42', dateRangeLabel: '15 Nov – 19 Nov', startDate: '2027-11-15', endDate: '2027-11-19', term: 'Penggal 2' },
  { id: 'M43', kind: 'week', weekNumber: 43, label: 'Minggu 43', shortLabel: 'M43', dateRangeLabel: '22 Nov – 26 Nov', startDate: '2027-11-22', endDate: '2027-11-26', term: 'Penggal 2' },
  { id: 'M44', kind: 'week', weekNumber: 44, label: 'Minggu 44', shortLabel: 'M44', dateRangeLabel: '29 Nov – 3 Dis', startDate: '2027-11-29', endDate: '2027-12-03', term: 'Penggal 2' },
  { id: 'CUTI_AKHIR', kind: 'break', label: 'Cuti Akhir Persekolahan', shortLabel: 'Cuti Akhir', dateRangeLabel: '4 – 31 Dis', startDate: '2027-12-04', endDate: '2027-12-31', term: 'Cuti Sekolah' },
];

export const TOTAL_SCHOOL_WEEKS_2027 = 44;

export type LiveSchoolCalendarPhase =
  | 'pra_sesi'
  | 'minggu_aktif'
  | 'hujung_minggu'
  | 'cuti_sekolah'
  | 'tamat_sesi';

export interface LiveSchoolCalendarStatus {
  phase: LiveSchoolCalendarPhase;
  todayIso: string;
  headline: string;
  subline: string;
  heroSummaryText: string;
  currentEntry: SchoolCalendarEntry2027 | null;
  nextEntry: SchoolCalendarEntry2027 | null;
  upcomingEntries: SchoolCalendarEntry2027[];
  daysUntilNext: number | null;
  completedWeeks: number;
  totalWeeks: number;
  progressPct: number;
}

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function diffCalendarDays(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function resolveLiveSchoolCalendar2027(now: Date = new Date()): LiveSchoolCalendarStatus {
  const todayIso = toLocalIsoDate(now);
  const firstEntry = SCHOOL_CALENDAR_2027[0];
  const lastEntry = SCHOOL_CALENDAR_2027[SCHOOL_CALENDAR_2027.length - 1];

  const completedWeeks = SCHOOL_CALENDAR_2027.filter(
    (entry) => entry.kind === 'week' && entry.endDate < todayIso
  ).length;

  // 1. Before Session 2027 begins (e.g. December 2026)
  if (todayIso < firstEntry.startDate) {
    const daysUntilStart = diffCalendarDays(todayIso, firstEntry.startDate);
    return {
      phase: 'pra_sesi',
      todayIso,
      headline: 'Belum Masuk Takwim Minggu Sesi 2027',
      subline: `Sesi persekolahan 2027 bermula pada ${firstEntry.dateRangeLabel} 2027 (${firstEntry.label})`,
      heroSummaryText: `Pra-Sesi 2027 · ${daysUntilStart} hari lagi ke Minggu 1`,
      currentEntry: null,
      nextEntry: firstEntry,
      upcomingEntries: SCHOOL_CALENDAR_2027.slice(0, 3),
      daysUntilNext: daysUntilStart,
      completedWeeks: 0,
      totalWeeks: TOTAL_SCHOOL_WEEKS_2027,
      progressPct: 0,
    };
  }

  // 2. After Session 2027 ends
  if (todayIso > lastEntry.endDate) {
    return {
      phase: 'tamat_sesi',
      todayIso,
      headline: 'Sesi Persekolahan 2027 Telah Tamat',
      subline: 'Semua 44 minggu persekolahan dan cuti akhir tahun 2027 telah selesai.',
      heroSummaryText: 'Sesi 2027 Tamat (44/44 Minggu)',
      currentEntry: null,
      nextEntry: null,
      upcomingEntries: SCHOOL_CALENDAR_2027.slice(-3),
      daysUntilNext: null,
      completedWeeks: TOTAL_SCHOOL_WEEKS_2027,
      totalWeeks: TOTAL_SCHOOL_WEEKS_2027,
      progressPct: 100,
    };
  }

  // 3. Exact match inside an active school week or holiday break
  const activeIndex = SCHOOL_CALENDAR_2027.findIndex(
    (entry) => todayIso >= entry.startDate && todayIso <= entry.endDate
  );

  if (activeIndex !== -1) {
    const active = SCHOOL_CALENDAR_2027[activeIndex];
    const nextEntry = SCHOOL_CALENDAR_2027[activeIndex + 1] ?? null;
    const upcomingEntries = SCHOOL_CALENDAR_2027.slice(activeIndex + 1, activeIndex + 4);
    const daysUntilNext = nextEntry ? diffCalendarDays(todayIso, nextEntry.startDate) : null;

    if (active.kind === 'week') {
      const currentWeekNum = active.weekNumber || completedWeeks;
      const pct = Math.min(100, Math.round((currentWeekNum / TOTAL_SCHOOL_WEEKS_2027) * 100));
      return {
        phase: 'minggu_aktif',
        todayIso,
        headline: `${active.label} · ${active.dateRangeLabel} 2027`,
        subline: `${active.term} · Sesi Persekolahan 2027 sedang berlangsung`,
        heroSummaryText: `${active.label} (${active.dateRangeLabel})`,
        currentEntry: active,
        nextEntry,
        upcomingEntries,
        daysUntilNext,
        completedWeeks: currentWeekNum,
        totalWeeks: TOTAL_SCHOOL_WEEKS_2027,
        progressPct: pct,
      };
    }

    // Active school break
    const pct = Math.min(100, Math.round((completedWeeks / TOTAL_SCHOOL_WEEKS_2027) * 100));
    return {
      phase: 'cuti_sekolah',
      todayIso,
      headline: `${active.label} · ${active.dateRangeLabel} 2027`,
      subline: nextEntry
        ? `Persekolahan disambung semula pada ${nextEntry.label} (${nextEntry.dateRangeLabel} 2027)`
        : 'Cuti penghujung sesi persekolahan 2027',
      heroSummaryText: `${active.label} (${active.dateRangeLabel})`,
      currentEntry: active,
      nextEntry,
      upcomingEntries,
      daysUntilNext,
      completedWeeks,
      totalWeeks: TOTAL_SCHOOL_WEEKS_2027,
      progressPct: pct,
    };
  }

  // 4. Weekend gap (Saturday / Sunday) between two consecutive weeks
  const nextIndex = SCHOOL_CALENDAR_2027.findIndex((entry) => entry.startDate > todayIso);
  const nextEntry = nextIndex !== -1 ? SCHOOL_CALENDAR_2027[nextIndex] : null;
  const prevEntry = nextIndex > 0 ? SCHOOL_CALENDAR_2027[nextIndex - 1] : null;
  const upcomingEntries =
    nextIndex !== -1 ? SCHOOL_CALENDAR_2027.slice(nextIndex, nextIndex + 3) : [];
  const daysUntilNext = nextEntry ? diffCalendarDays(todayIso, nextEntry.startDate) : null;
  const pct = Math.min(100, Math.round((completedWeeks / TOTAL_SCHOOL_WEEKS_2027) * 100));

  return {
    phase: 'hujung_minggu',
    todayIso,
    headline: nextEntry
      ? `Hujung Minggu · Menjelang ${nextEntry.label}`
      : 'Hujung Minggu Persekolahan',
    subline: nextEntry
      ? `${nextEntry.label} bermula ${nextEntry.dateRangeLabel} 2027${
          prevEntry ? ` (Selesai ${prevEntry.label})` : ''
        }`
      : 'Sesi Persekolahan 2027',
    heroSummaryText: nextEntry
      ? `Menjelang ${nextEntry.label} (${nextEntry.dateRangeLabel})`
      : 'Sesi 2027',
    currentEntry: null,
    nextEntry,
    upcomingEntries,
    daysUntilNext,
    completedWeeks,
    totalWeeks: TOTAL_SCHOOL_WEEKS_2027,
    progressPct: pct,
  };
}
