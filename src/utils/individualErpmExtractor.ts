import type { ErpmSheet, ErpmWeeklyStatus, StaffMember } from '../types';
import {
  ERPM_2027_DRIVE_FOLDERS,
  INITIAL_STAFF_2027,
  sanitizeString,
} from '../data/seedData';
import { extractSpreadsheetId, fetchSpreadsheetMetadata } from './sheetsErpmLiveFeed';
import { resolveLiveSchoolCalendar2027 } from '../data/schoolCalendar2027';

export const TOTAL_ERPM_WEEKS = 44;

export const ALL_ERPM_WEEKS: string[] = Array.from(
  { length: TOTAL_ERPM_WEEKS },
  (_, idx) => `M${idx + 1}`
);

export const DEFAULT_ERPM_UNITS = [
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
] as const;

const ACTIVE_WEEK_STORAGE_KEY = 'sritsat_erpm_active_week_v1';

export function loadActiveErpmWeek(): number {
  try {
    const raw = window.localStorage.getItem(ACTIVE_WEEK_STORAGE_KEY);
    const num = Number(raw);
    if (Number.isInteger(num) && num >= 1 && num <= TOTAL_ERPM_WEEKS) {
      return num;
    }
  } catch {
    // Ignore storage errors
  }
  const live = resolveLiveSchoolCalendar2027();
  if (live.currentEntry?.kind === 'week' && live.currentEntry.weekNumber) {
    return live.currentEntry.weekNumber;
  }
  if (live.completedWeeks >= 1 && live.completedWeeks <= TOTAL_ERPM_WEEKS) {
    return live.completedWeeks;
  }
  return 1;
}

export function saveActiveErpmWeek(weekNum: number): void {
  const clamped = Math.max(1, Math.min(TOTAL_ERPM_WEEKS, Math.trunc(weekNum)));
  try {
    window.localStorage.setItem(ACTIVE_WEEK_STORAGE_KEY, String(clamped));
  } catch {
    // Ignore storage errors
  }
}

export function normalizeWeekCode(raw: string): string | null {
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned) return null;
  const match = cleaned.match(/^(?:MINGGU|M|W|WEEK)\s*[-_.:#]?\s*(\d{1,2})\b/);
  if (match) {
    const num = Number(match[1]);
    if (num >= 1 && num <= TOTAL_ERPM_WEEKS) return `M${num}`;
  }
  if (/^\d{1,2}$/.test(cleaned)) {
    const num = Number(cleaned);
    if (num >= 1 && num <= TOTAL_ERPM_WEEKS) return `M${num}`;
  }
  return null;
}

export function weekCodeToNumber(code: string): number {
  const match = code.trim().toUpperCase().match(/(\d{1,2})/);
  return match ? Number(match[1]) : 0;
}

export function sortWeekCodes(codes: Iterable<string>): string[] {
  const unique = new Set<string>();
  for (const raw of codes) {
    const norm = normalizeWeekCode(raw);
    if (norm) unique.add(norm);
  }
  return Array.from(unique).sort((a, b) => weekCodeToNumber(a) - weekCodeToNumber(b));
}

export function deriveStaffUnit(staff?: StaffMember | null): string {
  if (!staff) return 'SRITSAT';
  const pos = (staff.position || '').toUpperCase();
  if (
    staff.role === 'ADMIN' ||
    staff.role === 'PK_PENTADBIRAN' ||
    staff.role === 'PK_HEM' ||
    staff.role === 'PENYELARAS_TAHFIZ' ||
    staff.role === 'KAUNSELOR' ||
    pos.includes('GURU BESAR') ||
    pos.includes('PK ') ||
    pos.includes('KAUNSEL')
  ) {
    return 'PENTADBIRAN';
  }
  if (pos.includes('TAHFIZ')) return 'TAHFIZ';
  if (pos.includes('DINIAH')) return 'DINIAH';
  if (pos.includes('AKADEMIK')) return 'AKADEMIK';
  return 'SRITSAT';
}

export function resolveSheetUnit(sheet: ErpmSheet, staffList: StaffMember[]): string {
  if (sheet.unit && sheet.unit.trim().length > 0) {
    return sheet.unit.trim().toUpperCase();
  }
  const matched = staffList.find(
    (s) =>
      s.id === sheet.staffId ||
      s.name.toLowerCase() === sheet.teacherName.toLowerCase()
  );
  return deriveStaffUnit(matched);
}

/**
 * Resolves the normalized set of completed week codes (`M1..M43`) for a sheet,
 * gracefully supporting legacy Firestore records that only stored `missingWeeks`.
 */
export function resolveSheetCompletedWeeks(
  sheet: ErpmSheet,
  activeWeekNumber: number
): string[] {
  if (Array.isArray(sheet.completedWeeks)) {
    return sortWeekCodes(sheet.completedWeeks);
  }

  const missingSet = new Set(
    (sheet.missingWeeks || [])
      .map((w) => normalizeWeekCode(w))
      .filter((w): w is string => Boolean(w))
  );

  const latestNum = weekCodeToNumber(sheet.latestWeek || '');
  const upperBound = Math.max(
    1,
    Math.min(TOTAL_ERPM_WEEKS, activeWeekNumber || latestNum || 1)
  );

  const completed: string[] = [];
  if (
    missingSet.size === 0 &&
    (sheet.weeklyStatus === 'Lengkap Sebelum Minggu Baru' ||
      sheet.weeklyStatus === 'Disemak & Disahkan')
  ) {
    for (let i = 1; i <= upperBound; i++) {
      completed.push(`M${i}`);
    }
    return completed;
  }

  for (let i = 1; i <= upperBound; i++) {
    const code = `M${i}`;
    if (!missingSet.has(code)) {
      completed.push(code);
    }
  }
  return completed;
}

/**
 * Computes consistent missingWeeks (for weeks 1..activeWeekNumber not completed),
 * weeklyStatus, and latestWeek from a teacher's completedWeeks array.
 */
export function computeWeeklySummaryFromCompleted(
  completedWeeks: string[],
  activeWeekNumber: number
): {
  completedWeeks: string[];
  missingWeeks: string[];
  weeklyStatus: ErpmWeeklyStatus;
  latestWeek: string;
} {
  const sortedCompleted = sortWeekCodes(completedWeeks);
  const completedSet = new Set(sortedCompleted);
  const clampedActive = Math.max(1, Math.min(TOTAL_ERPM_WEEKS, Math.trunc(activeWeekNumber)));

  const missing: string[] = [];
  for (let i = 1; i <= clampedActive; i++) {
    const code = `M${i}`;
    if (!completedSet.has(code)) {
      missing.push(code);
    }
  }

  const highestDone =
    sortedCompleted.length > 0
      ? sortedCompleted[sortedCompleted.length - 1]
      : `M${clampedActive}`;

  return {
    completedWeeks: sortedCompleted,
    missingWeeks: missing,
    weeklyStatus: missing.length === 0 ? 'Lengkap Sebelum Minggu Baru' : 'Belum Kemaskini',
    latestWeek: `Minggu ${Math.max(clampedActive, weekCodeToNumber(highestDone))}`,
  };
}

export interface IndividualSheetExtractionResult {
  spreadsheetId: string;
  fileName: string;
  url: string;
  mode: 'weekly_tabs' | 'summary_tab';
  sourceTabName: string;
  detectedTabsCount: number;
  detectedWeeksCount: number;
  completedWeeks: string[];
  missingWeeks: string[];
  weeklyStatus: ErpmWeeklyStatus;
  latestWeek: string;
  checkedAtIso: string;
}

interface BatchGetValuesResponse {
  spreadsheetId?: string;
  valueRanges?: Array<{
    range?: string;
    values?: string[][];
  }>;
  error?: {
    code?: number;
    message?: string;
  };
}

async function googleSheetsJson<T>(url: string, accessToken: string): Promise<T> {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }

  const data = (await res.json().catch(() => ({}))) as T & {
    error?: { code?: number; message?: string };
  };

  if (!res.ok) {
    if (res.status === 403 && data?.error?.message?.toLowerCase().includes('insufficient')) {
      throw new Error('SCOPE_MISSING');
    }
    if (res.status === 403) {
      throw new Error('Tiada akses baca ke fail Google Sheets ini (sila pastikan fail dikongsi dengan akaun Google anda).');
    }
    if (res.status === 404) {
      throw new Error('Fail Google Sheets tidak ditemui (pautan mungkin salah atau telah dipadam).');
    }
    throw new Error(data?.error?.message || `HTTP ${res.status}`);
  }
  return data;
}

const BOILERPLATE_EXACT = new Set([
  'FALSE',
  'TRUE',
  '0',
  '0%',
  '-',
  '—',
  'N/A',
  'NIL',
  '#N/A',
  '#REF!',
  '#VALUE!',
  '#DIV/0!',
  '#NAME?',
  'ISNIN',
  'SELASA',
  'RABU',
  'KHAMIS',
  'JUMAAT',
  'SABTU',
  'AHAD',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'TARIKH',
  'HARI',
  'MASA',
  'WAKTU',
  'KELAS',
  'SUBJEK',
  'MATA PELAJARAN',
  'TAJUK',
  'TEMA',
  'BIDANG',
  'UNIT',
  'STANDARD KANDUNGAN',
  'STANDARD PEMBELAJARAN',
  'OBJEKTIF',
  'OBJEKTIF PEMBELAJARAN',
  'KRITERIA KEJAYAAN',
  'AKTIVITI',
  'AKTIVITI PDP',
  'AKTIVITI PDPC',
  'BBM',
  'ABM',
  'EMK',
  'KBAT',
  'NILAI',
  'NILAI MURNI',
  'PENTAKSIRAN',
  'PBD',
  'REFLEKSI',
  'IMPAK',
  'CATATAN',
  'PENGESAHAN',
  'DISEMAK OLEH',
  'DISAHKAN OLEH',
  'NAMA GURU',
  'MINGGU',
  'RPH',
  'ERPM',
  'RANCANGAN PENGAJARAN HARIAN',
  'RANCANGAN PENGAJARAN MINGGUAN',
  'PILIH',
  'SILA PILIH',
]);

function isIgnoredCellValue(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (/^[\s\-—–_./:|\\()[\]]+$/.test(trimmed)) return true;
  const upper = trimmed.toUpperCase();
  if (BOILERPLATE_EXACT.has(upper)) return true;
  if (/^(?:MINGGU|WEEK|M)\s*\d{1,2}$/.test(upper)) return true;
  if (/^RPH\s*\d{1,2}$/.test(upper)) return true;
  return false;
}

function normalizeExplicitWeekLabel(raw: string): string | null {
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned) return null;
  // Explicit week labels like "M1", "M01", "MINGGU 1", "MINGGU 12 (TARIKH...)", "W1", "WEEK 1"
  const match = cleaned.match(/^(?:MINGGU|M|W|WEEK)\s*[-_.:#]?\s*(\d{1,2})(?:\b|\s|\(|\/|-)/);
  if (match) {
    const num = Number(match[1]);
    if (num >= 1 && num <= TOTAL_ERPM_WEEKS) return `M${num}`;
  }
  const exactMatch = cleaned.match(/^(?:MINGGU|M|W|WEEK)\s*[-_.:#]?\s*(\d{1,2})$/);
  if (exactMatch) {
    const num = Number(exactMatch[1]);
    if (num >= 1 && num <= TOTAL_ERPM_WEEKS) return `M${num}`;
  }
  return null;
}

function classifySummaryStatusText(rawText: string): 'done' | 'pending' | 'empty' {
  const trimmed = rawText.trim();
  if (!trimmed) return 'empty';
  const upper = trimmed.toUpperCase();

  // 1. Check PENDING / NEGATIVE statuses STRICTLY FIRST
  // (prevents "BELUM LENGKAP", "TIDAK LENGKAP", "BELUM SIAP", "BELUM DISEMAK" from matching positive words)
  if (
    /^(✗|✘|❌|✖|✕|X|⚠|⚠️|BELUM|TIDAK|TIADA|KOSONG|NO|FALSE|LEWAT|TERTUNGGAK|0|0%|—|-|N\/A|NIL)$/.test(
      upper
    ) ||
    /^[❌✗✘✖✕⚠]/.test(trimmed) ||
    upper.includes('BELUM') ||
    upper.includes('TIDAK') ||
    upper.includes('TIADA') ||
    upper.includes('KOSONG') ||
    upper.includes('TERTUNGGAK') ||
    upper.includes('LEWAT') ||
    upper.includes('GAGAL') ||
    upper.includes('MISSING') ||
    upper.includes('PENDING') ||
    upper.includes('INCOMPLETE') ||
    upper.includes('NOT DONE') ||
    upper.includes('SEPARA') ||
    upper.includes('HALF')
  ) {
    return 'pending';
  }

  // 2. Check DONE / COMPLETED statuses
  if (
    /^(✓|✔|✅|☑|SIAP|LENGKAP|SELESAI|HANTAR|DIHANTAR|DISEMAK|DISAHKAN|ADA|OK|DONE|YES|YA|TRUE|LULUS|100%)$/.test(
      upper
    ) ||
    /^[✅✓✔☑]/.test(trimmed) ||
    upper.includes('SIAP') ||
    upper.includes('LENGKAP') ||
    upper.includes('SELESAI') ||
    upper.includes('DISEMAK') ||
    upper.includes('DISAHKAN') ||
    upper.includes('DIHANTAR') ||
    upper.includes('HANTAR') ||
    upper.includes('DONE') ||
    upper.includes('COMPLETE') ||
    upper.includes('SUBMITTED') ||
    upper.includes('VERIFIED') ||
    upper.includes('APPROVED')
  ) {
    return 'done';
  }

  // 3. Ratio formats like "5/5", "4/5", "0/5" (ignore date formats like "12/01/2027")
  const ratioMatch = upper.match(/^(\d{1,2})\s*\/\s*(\d{1,2})$/);
  if (ratioMatch) {
    const numerator = Number(ratioMatch[1]);
    const denominator = Number(ratioMatch[2]);
    if (denominator > 0 && denominator <= 10) {
      return numerator > 0 ? 'done' : 'pending';
    }
  }

  // 4. Percentage formats like "100%", "80%", "0%"
  const pctMatch = upper.match(/^(\d+(?:\.\d+)?)%$/);
  if (pctMatch) {
    return Number.parseFloat(pctMatch[1]) > 0 ? 'done' : 'pending';
  }

  return 'empty';
}

function scoreSummaryTabTitle(title: string): number {
  const upper = title.trim().toUpperCase();
  if (!upper) return -1;
  // Never treat an individual weekly tab (M1..M43 / Minggu 1..43) as the summary tab
  if (normalizeExplicitWeekLabel(upper)) return -1;

  if (/^STATUS[\s_-]*SUMMARY$/.test(upper)) return 120;
  if (upper.includes('STATUS') && upper.includes('SUMMARY')) return 110;
  if (upper.includes('STATUS') && upper.includes('RUMUSAN')) return 100;
  if (upper.includes('SUMMARY')) return 80;
  if (upper.includes('RUMUSAN')) return 75;
  if (upper.includes('STATUS')) return 70;
  if (upper.includes('DASHBOARD')) return 60;
  if (upper.includes('SEMAKAN')) return 55;
  if (upper.includes('REKOD')) return 45;
  if (upper.includes('INDEX') || upper.includes('UTAMA')) return 40;
  return 0;
}

export function parseStatusSummaryGrid(grid: string[][]): {
  completedWeeks: string[];
  detectedWeeksCount: number;
} {
  const weekStatusMap = new Map<string, 'done' | 'pending'>();

  // Pass 1: Header-guided vertical table blocks (supports compact STATUS SUMMARY & full 13+ col ERPM tables)
  interface TableBlock {
    headerRow: number;
    weekCol: number;
    statusCol: number;
  }
  const blocks: TableBlock[] = [];

  for (let r = 0; r < Math.min(grid.length, 30); r++) {
    const row = grid[r] || [];
    for (let c = 0; c < row.length; c++) {
      const h = String(row[c] ?? '').trim().toUpperCase();
      if (!h) continue;
      const isWeekHeaderCol =
        h === 'MINGGU' ||
        h === 'WEEK' ||
        h === 'M' ||
        h === 'BIL MINGGU' ||
        (h.includes('MINGGU') && !h.includes('BELUM') && !h.includes('TERTUNGGAK') && h.length <= 24) ||
        (h.includes('WEEK') && h.length <= 20);

      if (!isWeekHeaderCol) continue;

      // Scan up to 20 columns to the right (stopping at the next side-by-side MINGGU block)
      // Strictly prioritize dedicated STATUS header before falling back to SEMAKAN/KEPUTUSAN
      let strictStatusCol = -1;
      let fallbackStatusCol = -1;
      for (let sc = c + 1; sc < Math.min(row.length, c + 21); sc++) {
        const sh = String(row[sc] ?? '').trim().toUpperCase();
        if (!sh) continue;
        if (sh === 'MINGGU' || sh === 'WEEK') break;

        if (
          sh === 'STATUS' ||
          sh === 'STATUS ERPM' ||
          sh === 'STATUS RPM' ||
          sh === 'STATUS RPH' ||
          sh.includes('STATUS')
        ) {
          strictStatusCol = sc;
          break;
        }

        const isQualityCheckMeta =
          sh.includes('UNIT KUALITI') ||
          sh.includes('TARIKH SEMAKAN') ||
          sh === 'DISEMAK' ||
          sh === 'DISEMAK OLEH';

        if (
          fallbackStatusCol < 0 &&
          !isQualityCheckMeta &&
          (sh.includes('SEMAKAN') ||
            sh.includes('KEADAAN') ||
            sh.includes('KEPUTUSAN') ||
            sh.includes('PENGESAHAN') ||
            sh === 'SIAP' ||
            sh === 'LENGKAP')
        ) {
          fallbackStatusCol = sc;
        }
      }

      const foundStatusCol = strictStatusCol >= 0 ? strictStatusCol : fallbackStatusCol;
      if (foundStatusCol >= 0) {
        blocks.push({ headerRow: r, weekCol: c, statusCol: foundStatusCol });
      }
    }
  }

  for (const blk of blocks) {
    const isWideTable = blk.statusCol - blk.weekCol >= 4;

    for (let r = blk.headerRow + 1; r < grid.length; r++) {
      const row = grid[r] || [];
      const rawWeek = String(row[blk.weekCol] ?? '').trim();
      if (!rawWeek) continue;

      const wk = normalizeWeekCode(rawWeek);
      if (!wk) continue;

      const statusText = String(row[blk.statusCol] ?? '').trim();
      let cls = classifySummaryStatusText(statusText);

      // If dedicated status column is numeric (e.g. count of filled days), treat >0 as done
      if (cls === 'empty' && /^\d+(?:\.\d+)?$/.test(statusText)) {
        cls = Number.parseFloat(statusText) > 0 ? 'done' : 'pending';
      }

      // Only check adjacent cells in compact summary blocks (never scan middle RPH content columns in wide tables)
      if (cls === 'empty' && !isWideTable) {
        for (
          let ac = blk.weekCol + 1;
          ac <= Math.min(row.length - 1, Math.max(blk.statusCol + 2, blk.weekCol + 6));
          ac++
        ) {
          if (ac === blk.statusCol) continue;
          const adjVal = String(row[ac] ?? '').trim();
          const adjCls = classifySummaryStatusText(adjVal);
          if (adjCls !== 'empty') {
            cls = adjCls;
            break;
          }
        }
      }

      if (cls === 'done') {
        weekStatusMap.set(wk, 'done');
      } else if (cls === 'pending' && !weekStatusMap.has(wk)) {
        weekStatusMap.set(wk, 'pending');
      } else if (statusText === '' && !weekStatusMap.has(wk)) {
        // Explicit week row with empty status cell means BELUM ISI
        weekStatusMap.set(wk, 'pending');
      }
    }
  }

  // Pass 2: Horizontal week header row (M1..M43 across columns)
  if (weekStatusMap.size < 2) {
    for (let r = 0; r < Math.min(grid.length, 25); r++) {
      const row = grid[r] || [];
      const weekCols: Array<{ col: number; code: string }> = [];
      row.forEach((cell, cIdx) => {
        const wk = normalizeExplicitWeekLabel(String(cell ?? ''));
        if (wk) weekCols.push({ col: cIdx, code: wk });
      });

      if (weekCols.length >= 3) {
        // Prefer a row below whose first few columns say STATUS / SEMAKAN
        let statusRowIdx = -1;
        for (let dr = r + 1; dr < Math.min(grid.length, r + 12); dr++) {
          const leftLabels = (grid[dr] || [])
            .slice(0, 4)
            .map((v) => String(v ?? '').toUpperCase())
            .join(' ');
          if (leftLabels.includes('STATUS') || leftLabels.includes('SEMAKAN')) {
            statusRowIdx = dr;
            break;
          }
        }

        for (const { col, code } of weekCols) {
          if (statusRowIdx >= 0) {
            const val = String(grid[statusRowIdx]?.[col] ?? '').trim();
            const cls = classifySummaryStatusText(val);
            weekStatusMap.set(code, cls === 'done' ? 'done' : 'pending');
          } else {
            let foundCls: 'done' | 'pending' | 'empty' = 'empty';
            for (let dr = r + 1; dr < Math.min(grid.length, r + 10); dr++) {
              const val = String(grid[dr]?.[col] ?? '').trim();
              const cls = classifySummaryStatusText(val);
              if (cls !== 'empty') {
                foundCls = cls;
                break;
              }
            }
            weekStatusMap.set(code, foundCls === 'done' ? 'done' : 'pending');
          }
        }
        break;
      }
    }
  }

  // Pass 3: General explicit week label scan across entire grid (M1..M43 / Minggu 1..43 anywhere)
  if (weekStatusMap.size < 2) {
    for (let r = 0; r < grid.length; r++) {
      const row = grid[r] || [];
      for (let c = 0; c < row.length; c++) {
        const wk = normalizeExplicitWeekLabel(String(row[c] ?? ''));
        if (!wk) continue;

        let foundCls: 'done' | 'pending' | 'empty' = 'empty';
        for (let k = c + 1; k < Math.min(row.length, c + 8); k++) {
          const nextCell = String(row[k] ?? '').trim();
          // Stop if we reached another week label (side-by-side block boundary)
          if (normalizeExplicitWeekLabel(nextCell)) break;
          const cls = classifySummaryStatusText(nextCell);
          if (cls !== 'empty') {
            foundCls = cls;
            break;
          }
        }

        if (foundCls === 'done') {
          weekStatusMap.set(wk, 'done');
        } else if (foundCls === 'pending' && !weekStatusMap.has(wk)) {
          weekStatusMap.set(wk, 'pending');
        }
      }
    }
  }

  const completedWeeks = sortWeekCodes(
    Array.from(weekStatusMap.entries())
      .filter(([, status]) => status === 'done')
      .map(([wk]) => wk)
  );

  return {
    completedWeeks,
    detectedWeeksCount: weekStatusMap.size,
  };
}

/**
 * Reads an individual teacher's personal e-RPM Google Sheet and extracts SIAP (completedWeeks M1..M44)
 * and BELUM ISI (missingWeeks) directly via Google Sheets API v4.
 *
 * Priority 1: Reads directly from the teacher's `STATUS SUMMARY` (or equivalent summary) tab by week.
 * Priority 2: Reads directly from the first/main tab (`MINGGU`..`STATUS` table across M1..M44, up to 360 rows).
 * Priority 3 (fallback): Inspects individual M1..M44 weekly tabs if neither summary nor main table matched.
 */
export async function extractTeacherWeeklyStatusFromSheet(
  sheetUrl: string,
  accessToken: string,
  activeWeekNumber: number
): Promise<IndividualSheetExtractionResult> {
  const spreadsheetId = extractSpreadsheetId(sheetUrl);
  if (!spreadsheetId) {
    throw new Error('Pautan Google Sheets tidak sah. Sila masukkan pautan docs.google.com/spreadsheets/d/...');
  }

  const meta = await fetchSpreadsheetMetadata(spreadsheetId, accessToken);
  const checkedTabs = new Set<string>();

  const readTabGrid = async (tabTitle: string): Promise<string[][]> => {
    const escaped = `'${tabTitle.replace(/'/g, "''")}'`;
    const params = new URLSearchParams({
      valueRenderOption: 'FORMATTED_VALUE',
      majorDimension: 'ROWS',
    });
    params.append('ranges', `${escaped}!A1:AZ360`);

    const resp = await googleSheetsJson<BatchGetValuesResponse>(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}/values:batchGet?${params.toString()}`,
      accessToken
    );

    return resp.valueRanges?.[0]?.values || [];
  };

  // PRIORITY 1: Locate `STATUS SUMMARY` (or highest-ranked summary/status tab) and read directly!
  const candidateSummaryTabs = [...meta.tabs]
    .map((tab) => ({ tab, score: scoreSummaryTabTitle(tab.title) }))
    .filter((item) => item.score >= 40)
    .sort((a, b) => b.score - a.score);

  for (const { tab: summaryTab } of candidateSummaryTabs.slice(0, 2)) {
    checkedTabs.add(summaryTab.title);
    const grid = await readTabGrid(summaryTab.title);
    const parsed = parseStatusSummaryGrid(grid);

    if (parsed.detectedWeeksCount >= 1) {
      const summary = computeWeeklySummaryFromCompleted(
        parsed.completedWeeks,
        activeWeekNumber
      );

      return {
        spreadsheetId: meta.spreadsheetId,
        fileName: sanitizeString(meta.title || 'ERPM_2027', 160),
        url: meta.spreadsheetUrl,
        mode: 'summary_tab',
        sourceTabName: summaryTab.title,
        detectedTabsCount: meta.tabs.length,
        detectedWeeksCount: parsed.detectedWeeksCount,
        completedWeeks: summary.completedWeeks,
        missingWeeks: summary.missingWeeks,
        weeklyStatus: summary.weeklyStatus,
        latestWeek: summary.latestWeek,
        checkedAtIso: new Date().toISOString(),
      };
    }
  }

  // PRIORITY 2: Inspect the first/main tab (exact SRITSAT 2027 MINGGU..STATUS 44-week layout)
  const firstTab = meta.tabs[0];
  let firstTabParsed: { completedWeeks: string[]; detectedWeeksCount: number } | null = null;
  if (firstTab && !checkedTabs.has(firstTab.title)) {
    checkedTabs.add(firstTab.title);
    const firstGrid = await readTabGrid(firstTab.title);
    firstTabParsed = parseStatusSummaryGrid(firstGrid);

    if (firstTabParsed.detectedWeeksCount >= 2) {
      const summary = computeWeeklySummaryFromCompleted(
        firstTabParsed.completedWeeks,
        activeWeekNumber
      );

      return {
        spreadsheetId: meta.spreadsheetId,
        fileName: sanitizeString(meta.title || 'ERPM_2027', 160),
        url: meta.spreadsheetUrl,
        mode: 'summary_tab',
        sourceTabName: firstTab.title,
        detectedTabsCount: meta.tabs.length,
        detectedWeeksCount: firstTabParsed.detectedWeeksCount,
        completedWeeks: summary.completedWeeks,
        missingWeeks: summary.missingWeeks,
        weeklyStatus: summary.weeklyStatus,
        latestWeek: summary.latestWeek,
        checkedAtIso: new Date().toISOString(),
      };
    }
  }

  // PRIORITY 3 (Fallback): Detect individual weekly tabs (M1..M44, Minggu 1..44, W1..44)
  const weeklyTabs: Array<{ weekCode: string; weekNum: number; title: string }> = [];
  const seenWeeks = new Set<string>();

  for (const tab of meta.tabs) {
    const code = normalizeWeekCode(tab.title);
    if (code && !seenWeeks.has(code)) {
      seenWeeks.add(code);
      weeklyTabs.push({
        weekCode: code,
        weekNum: weekCodeToNumber(code),
        title: tab.title,
      });
    }
  }

  weeklyTabs.sort((a, b) => a.weekNum - b.weekNum);

  if (weeklyTabs.length >= 2) {
    const tabGrids = new Map<string, string[][]>();
    const CHUNK_SIZE = 18;

    for (let i = 0; i < weeklyTabs.length; i += CHUNK_SIZE) {
      const chunk = weeklyTabs.slice(i, i + CHUNK_SIZE);
      const params = new URLSearchParams({
        valueRenderOption: 'FORMATTED_VALUE',
        majorDimension: 'ROWS',
      });
      for (const t of chunk) {
        const escaped = `'${t.title.replace(/'/g, "''")}'`;
        params.append('ranges', `${escaped}!A1:L48`);
      }

      const batchResp = await googleSheetsJson<BatchGetValuesResponse>(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
          spreadsheetId
        )}/values:batchGet?${params.toString()}`,
        accessToken
      );

      const valueRanges = batchResp.valueRanges || [];
      chunk.forEach((tabInfo, idx) => {
        tabGrids.set(tabInfo.weekCode, valueRanges[idx]?.values || []);
      });
    }

    const cellFreq = new Map<string, number>();
    const totalTabs = weeklyTabs.length;
    const baselineThreshold =
      totalTabs >= 5 ? Math.max(3, Math.ceil(totalTabs * 0.35)) : totalTabs + 1;

    for (const tabInfo of weeklyTabs) {
      const rows = tabGrids.get(tabInfo.weekCode) || [];
      const seenInThisTab = new Set<string>();
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r] || [];
        for (let c = 0; c < row.length; c++) {
          const val = String(row[c] ?? '').trim();
          if (!val) continue;
          const sig = `${r}:${c}:${val.toUpperCase()}`;
          if (!seenInThisTab.has(sig)) {
            seenInThisTab.add(sig);
            cellFreq.set(sig, (cellFreq.get(sig) || 0) + 1);
          }
        }
      }
    }

    const completedWeeks: string[] = [];

    for (const tabInfo of weeklyTabs) {
      const rows = tabGrids.get(tabInfo.weekCode) || [];
      let uniqueCells = 0;
      let uniqueChars = 0;
      let longEntries = 0;

      for (let r = 0; r < rows.length; r++) {
        const row = rows[r] || [];
        for (let c = 0; c < row.length; c++) {
          const val = String(row[c] ?? '').trim();
          if (isIgnoredCellValue(val)) continue;

          const sig = `${r}:${c}:${val.toUpperCase()}`;
          if ((cellFreq.get(sig) || 0) >= baselineThreshold) {
            continue;
          }

          uniqueCells += 1;
          uniqueChars += val.length;
          if (val.length >= 16) {
            longEntries += 1;
          }
        }
      }

      const isFilled =
        uniqueCells >= 4 ||
        uniqueChars >= 55 ||
        (longEntries >= 2 && uniqueCells >= 2);

      if (isFilled) {
        completedWeeks.push(tabInfo.weekCode);
      }
    }

    const summary = computeWeeklySummaryFromCompleted(completedWeeks, activeWeekNumber);

    return {
      spreadsheetId: meta.spreadsheetId,
      fileName: sanitizeString(meta.title || 'ERPM_2027', 160),
      url: meta.spreadsheetUrl,
      mode: 'weekly_tabs',
      sourceTabName: `${weeklyTabs.length} Tab Mingguan`,
      detectedTabsCount: weeklyTabs.length,
      detectedWeeksCount: weeklyTabs.length,
      completedWeeks: summary.completedWeeks,
      missingWeeks: summary.missingWeeks,
      weeklyStatus: summary.weeklyStatus,
      latestWeek: summary.latestWeek,
      checkedAtIso: new Date().toISOString(),
    };
  }

  // Last resort: return firstTabParsed result
  if (!firstTab) {
    throw new Error('Tiada tab lembaran ditemui dalam Google Sheets ini.');
  }

  const fallbackParsed = firstTabParsed || parseStatusSummaryGrid(await readTabGrid(firstTab.title));
  const summary = computeWeeklySummaryFromCompleted(
    fallbackParsed.completedWeeks,
    activeWeekNumber
  );

  return {
    spreadsheetId: meta.spreadsheetId,
    fileName: sanitizeString(meta.title || 'ERPM_2027', 160),
    url: meta.spreadsheetUrl,
    mode: 'summary_tab',
    sourceTabName: firstTab.title,
    detectedTabsCount: meta.tabs.length,
    detectedWeeksCount: fallbackParsed.detectedWeeksCount,
    completedWeeks: summary.completedWeeks,
    missingWeeks: summary.missingWeeks,
    weeklyStatus: summary.weeklyStatus,
    latestWeek: summary.latestWeek,
    checkedAtIso: new Date().toISOString(),
  };
}

export interface BulkParsedTeacherLink {
  key: string;
  sheetId: string;
  staffId: string;
  teacherName: string;
  teacherEmail: string;
  unit: string;
  fileName: string;
  url: string;
  matched: boolean;
}

const STOP_WORDS = new Set([
  'ERPM',
  'RPM',
  'RPH',
  'SRITSAT',
  '2025',
  '2026',
  '2027',
  'USTAZ',
  'USTAZAH',
  'UST',
  'USTZH',
  'CIKGU',
  'TEACHER',
  'TC',
  'BIN',
  'BINTI',
  'BT',
  'B',
]);

function normalizeTokens(text: string): string[] {
  return text
    .toUpperCase()
    .replace(/['`’]/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));
}

function matchStaffByName(rawName: string, staffList: StaffMember[]): StaffMember | null {
  const roster = staffList.length > 0 ? staffList : INITIAL_STAFF_2027;
  const tokens = normalizeTokens(rawName);
  const compact = rawName.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!compact || tokens.length === 0) return null;

  const generic = new Set(['MUHAMMAD', 'MUHAMAD', 'MOHD', 'NUR', 'NOR', 'NOOR', 'NURUL', 'WAN', 'MD', 'AHMAD']);

  let best: StaffMember | null = null;
  let bestScore = 0;

  for (const stf of roster) {
    const stfCompact = stf.name.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (stfCompact === compact) return stf;
    const stfTokens = normalizeTokens(stf.name);
    let score = 0;
    let hits = 0;

    for (const tok of stfTokens) {
      const isGen = generic.has(tok);
      if (tokens.includes(tok)) {
        hits += 1;
        score += isGen ? 2 : 10;
      } else if (tok.length >= 4 && compact.includes(tok)) {
        hits += 1;
        score += isGen ? 1 : 8;
      } else if (
        tok.length >= 4 &&
        tokens.some((t) => t.length >= 4 && (tok.startsWith(t) || t.startsWith(tok)))
      ) {
        hits += 1;
        score += isGen ? 1 : 6;
      }
    }

    if (hits === 1 && score <= 3) score = 0;
    if (score > bestScore) {
      bestScore = score;
      best = stf;
    }
  }

  return bestScore >= 8 ? best : null;
}

export function makeSafeSheetDocId(staffId: string, fallbackSeed: string): string {
  const base = (staffId || fallbackSeed)
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 64);
  return `ERPM27_${base || 'GURU'}`.slice(0, 120);
}

/**
 * Parses multi-line pasted teacher links in flexible formats:
 * - "Fakhrul | https://docs.google.com/spreadsheets/d/..."
 * - "Fakhrul\thttps://docs.google.com/spreadsheets/d/..."
 * - "1. Ustaz Fakhrul - https://docs.google.com/spreadsheets/d/..."
 * - Name on line 1, URL on line 2
 */
export function parseBulkTeacherLinks(
  rawText: string,
  staffList: StaffMember[],
  defaultUnit: string
): BulkParsedTeacherLink[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const results: BulkParsedTeacherLink[] = [];
  const seenIds = new Set<string>();
  let pendingNameLine = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const urlMatch = line.match(/https?:\/\/[^\s,;"<>]+/i);

    if (!urlMatch) {
      // Remember this line as potential teacher name for the next line's URL
      if (line.length >= 2 && line.length <= 120) {
        pendingNameLine = line.replace(/^\d+\s*[.)\-:]\s*/, '').trim();
      }
      continue;
    }

    const url = urlMatch[0].trim();
    const withoutUrl = line
      .replace(url, '')
      .replace(/^\d+\s*[.)\-:]\s*/, '')
      .replace(/[|\t,;:-]+$/g, '')
      .replace(/^[|\t,;:-]+/g, '')
      .trim();

    let rawName = withoutUrl;
    let explicitUnit = '';

    // Support "UNIT | NAMA | URL" or "UNIT\tNAMA\tURL"
    if (rawName.includes('\t') || rawName.includes('|')) {
      const parts = rawName
        .split(/[\t|]+/)
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.length >= 2) {
        const firstUpper = parts[0].toUpperCase();
        if (
          ['SRITSAT', 'SMITSAT', 'PRATSAT', 'FLOATING', 'PENTADBIRAN', 'AKADEMIK', 'DINIAH', 'TAHFIZ'].includes(
            firstUpper
          )
        ) {
          explicitUnit = firstUpper;
          rawName = parts.slice(1).join(' ');
        } else {
          rawName = parts[0];
        }
      }
    }

    if (!rawName && pendingNameLine) {
      rawName = pendingNameLine;
    }
    pendingNameLine = '';

    const matchedStaff = rawName ? matchStaffByName(rawName, staffList) : null;
    const spreadsheetId = extractSpreadsheetId(url);
    const fallbackExtId = `EXT_${(spreadsheetId || `${i + 1}_${rawName}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || String(i + 1)}`;

    let staffId = matchedStaff ? matchedStaff.id : fallbackExtId;
    let sheetId = makeSafeSheetDocId(staffId, `${teacherNameFromRaw(rawName, spreadsheetId, i)}`);
    let isStaffMatch = Boolean(matchedStaff);

    if (seenIds.has(sheetId)) {
      staffId = `${fallbackExtId}_${i + 1}`.slice(0, 60);
      sheetId = makeSafeSheetDocId(staffId, `${i + 1}_${rawName || spreadsheetId}`);
      isStaffMatch = false;
    }
    seenIds.add(sheetId);

    const teacherName = sanitizeString(
      isStaffMatch && matchedStaff
        ? matchedStaff.name
        : rawName
        ? rawName.toUpperCase()
        : `GURU_${spreadsheetId.slice(0, 8) || i + 1}`,
      120
    );

    const unit = sanitizeString(
      explicitUnit ||
        (isStaffMatch && matchedStaff ? deriveStaffUnit(matchedStaff) : defaultUnit || 'SRITSAT'),
      40
    ).toUpperCase();

    results.push({
      key: `${sheetId}_${i}`,
      sheetId,
      staffId,
      teacherName,
      teacherEmail: sanitizeString(
        (isStaffMatch && matchedStaff ? matchedStaff.email : '').toLowerCase(),
        160
      ),
      unit,
      fileName: sanitizeString(`ERPM_2027_${teacherName}`, 160),
      url: sanitizeString(url, 500),
      matched: isStaffMatch,
    });
  }

  return results;
}

function teacherNameFromRaw(rawName: string, spreadsheetId: string, idx: number): string {
  return rawName || spreadsheetId.slice(0, 8) || `GURU_${idx + 1}`;
}

interface DriveSpreadsheetCandidate {
  id: string;
  name: string;
  webViewLink: string;
}

export interface AutoLinkDriveResult {
  totalDriveFilesFound: number;
  matchedUpdates: Array<{
    sheetId: string;
    spreadsheetId: string;
    fileName: string;
    url: string;
  }>;
}

function normalizeDriveKey(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/['`’]/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

function extractErpmPrefixKey(rawName: string): string {
  const norm = normalizeDriveKey(rawName);
  const beforeErpm = norm.split(/\bE?RPM\b/)[0]?.trim() || '';
  return beforeErpm.replace(/\b202[5-9]\b/g, '').trim();
}

async function queryDriveSpreadsheets(
  q: string,
  accessToken: string
): Promise<DriveSpreadsheetCandidate[]> {
  const params = new URLSearchParams({
    q,
    fields: 'files(id,name,webViewLink)',
    pageSize: '200',
    includeItemsFromAllDrives: 'true',
    supportsAllDrives: 'true',
  });

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }

  const data = (await res.json().catch(() => ({}))) as {
    files?: Array<{ id?: string; name?: string; webViewLink?: string }>;
    error?: { message?: string };
  };

  if (!res.ok) {
    if (res.status === 403 && data?.error?.message?.toLowerCase().includes('insufficient')) {
      throw new Error('SCOPE_MISSING');
    }
    return [];
  }

  return (data.files || [])
    .filter((f): f is { id: string; name: string; webViewLink?: string } =>
      Boolean(f.id && f.name)
    )
    .map((f) => ({
      id: f.id,
      name: f.name,
      webViewLink:
        f.webViewLink || `https://docs.google.com/spreadsheets/d/${f.id}/edit`,
    }));
}

/**
 * Automatically searches Google Drive (including SRITSAT e-RPM 2027 folders and user's Drive)
 * for all personal teacher ERPM Google Sheets (e.g., "HAFIZ_ERPM_2027", "DANIEL Z_ERPM_2027")
 * and matches them cleanly to any unlinked ErpmSheet records.
 */
export async function autoLinkTeacherSheetsFromGoogleDrive(
  sheets: ErpmSheet[],
  accessToken: string
): Promise<AutoLinkDriveResult> {
  const unlinkedSheets = sheets.filter((s) => !extractSpreadsheetId(s.url));
  if (unlinkedSheets.length === 0) {
    return { totalDriveFilesFound: 0, matchedUpdates: [] };
  }

  const queries = [
    `mimeType='application/vnd.google-apps.spreadsheet' and trashed=false and (name contains 'ERPM' or name contains 'RPM')`,
    ...ERPM_2027_DRIVE_FOLDERS.map(
      (f) =>
        `'${f.id}' in parents and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`
    ),
  ];

  const fileMap = new Map<string, DriveSpreadsheetCandidate>();
  for (const q of queries) {
    const found = await queryDriveSpreadsheets(q, accessToken);
    for (const file of found) {
      if (!fileMap.has(file.id)) {
        fileMap.set(file.id, file);
      }
    }
  }

  // Ignore master/dashboard files so we only link personal teacher spreadsheets
  const candidates = Array.from(fileMap.values()).filter((f) => {
    const upper = f.name.toUpperCase();
    return !upper.includes('DASHBOARD') && !upper.includes('PEMANTAUAN AUTOMATIK');
  });

  const usedFileIds = new Set<string>(
    sheets
      .map((s) => extractSpreadsheetId(s.url))
      .filter((id): id is string => Boolean(id))
  );

  const matchedUpdates: AutoLinkDriveResult['matchedUpdates'] = [];

  for (const sheet of unlinkedSheets) {
    const expectedNorm = normalizeDriveKey(sheet.fileName || '');
    const expectedCompact = expectedNorm.replace(/\s+/g, '');
    const expectedPrefix = extractErpmPrefixKey(sheet.fileName || '');
    const teacherTokens = normalizeTokens(sheet.teacherName);

    let bestCandidate: DriveSpreadsheetCandidate | null = null;
    let bestScore = 0;

    for (const cand of candidates) {
      if (usedFileIds.has(cand.id)) continue;

      const candNorm = normalizeDriveKey(cand.name);
      const candCompact = candNorm.replace(/\s+/g, '');
      const candPrefix = extractErpmPrefixKey(cand.name);

      let score = 0;

      // 1. Exact full filename match (e.g. "HAFIZ ERPM 2027" === "HAFIZ_ERPM_2027")
      if (expectedCompact && candCompact === expectedCompact) {
        score = 100;
      } else if (expectedPrefix && candPrefix && candPrefix === expectedPrefix) {
        // 2. Exact prefix before ERPM/RPM (handles "DANIEL Z" vs "DANIEL B", "HAFIZ" vs "HAFIZAH", "MDNOOR")
        score = candNorm.includes('2027') ? 95 : 85;
      } else if (
        expectedPrefix &&
        candPrefix &&
        candPrefix.replace(/\s+/g, '') === expectedPrefix.replace(/\s+/g, '')
      ) {
        score = candNorm.includes('2027') ? 92 : 82;
      } else if (candPrefix) {
        // 3. Distinctive teacher token match (only when prefix isn't ambiguous)
        const candTokens = normalizeTokens(candPrefix);
        const generic = new Set([
          'MUHAMMAD',
          'MUHAMAD',
          'MOHD',
          'NUR',
          'NOR',
          'NOOR',
          'NURUL',
          'WAN',
          'MD',
          'AHMAD',
          'DANIEL',
        ]);
        let tokenScore = 0;
        for (const ct of candTokens) {
          if (ct.length < 3) continue;
          if (teacherTokens.includes(ct)) {
            tokenScore += generic.has(ct) ? 3 : 20;
          }
        }
        if (tokenScore >= 20) {
          score = Math.min(75, tokenScore + (candNorm.includes('2027') ? 10 : 0));
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestCandidate = cand;
      }
    }

    if (bestCandidate && bestScore >= 40) {
      usedFileIds.add(bestCandidate.id);
      matchedUpdates.push({
        sheetId: sheet.id,
        spreadsheetId: bestCandidate.id,
        fileName: sanitizeString(bestCandidate.name, 160),
        url: sanitizeString(
          `https://docs.google.com/spreadsheets/d/${bestCandidate.id}/edit`,
          500
        ),
      });
    }
  }

  return {
    totalDriveFilesFound: candidates.length,
    matchedUpdates,
  };
}
