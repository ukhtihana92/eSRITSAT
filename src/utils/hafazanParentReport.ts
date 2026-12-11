import type { HafazanClass } from '../types';
import { HAFAZAN_MASTER_SHEET, sanitizeString } from '../data/seedData';
import {
  extractSpreadsheetId,
  fetchSpreadsheetMetadata,
  type SpreadsheetTabInfo,
} from './sheetsErpmLiveFeed';
import { normalizeClassCode } from './hafazanSheetSync';

export interface DetectedSheetColumn {
  index: number;
  letter: string;
  label: string;
  subLabel: string;
  monthKey: string;
}

export interface DetectedMonthGroup {
  monthKey: string; // e.g. 'Januari', 'Februari', 'Mac'
  label: string; // e.g. 'Mac 2027'
  colIndices: number[];
  achievementCols: number[];
  statusCol: number;
  notesCol: number;
  filledCount: number;
}

export interface HafazanParentColumnMapping {
  nameCol: number;
  phoneCol: number;
  teacherCol: number;
  achievementCols: number[];
  statusCol: number;
  notesCol: number;
}

export interface HafazanStudentRawRow {
  rowNumber: number;
  cells: string[];
}

export interface HafazanClassSheetDataset {
  source: 'google_sheet' | 'manual_paste';
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  tabTitle: string;
  availableTabs: string[];
  columns: DetectedSheetColumn[];
  monthGroups: DetectedMonthGroup[];
  defaultMapping: HafazanParentColumnMapping;
  defaultMonthKey: string;
  detectedYear: string;
  studentRawRows: HafazanStudentRawRow[];
  loadedAtLabel: string;
}

export interface HafazanStudentReportRow {
  key: string;
  bil: number;
  studentName: string;
  rawPhone: string;
  waPhone: string;
  halaqahTeacher: string;
  achievement: string;
  status: string;
  notes: string;
}

export const MALAY_MONTH_NAMES = [
  'Januari',
  'Februari',
  'Mac',
  'April',
  'Mei',
  'Jun',
  'Julai',
  'Ogos',
  'September',
  'Oktober',
  'November',
  'Disember',
] as const;

export const DEFAULT_PARENT_WHATSAPP_TEMPLATE = `Assalamualaikum warahmatullahi wabarakatuh.
Tuan/Puan Waris kepada *{NAMA_MURID}* (Kelas *{KELAS}*),

Berikut merupakan Laporan Pencapaian Hafazan Bulanan *SRITSAT* bagi bulan *{BULAN}*:

• Sasaran Kelas: {TARGET_JUZUK}
• Pencapaian ({BULAN}): {PENCAPAIAN}{STATUS_BARIS}
• Guru Al-Quran: {GURU}{CATATAN_BARIS}

Mohon kerjasama serta doa daripada pihak waris agar anakanda terus istiqamah mengulang hafazan di rumah. Jazakumullahu khairan kathira.`;

const MONTH_PATTERNS: Array<{ regex: RegExp; canonical: string }> = [
  { regex: /\b(JANUARI|JANUARY|JAN)\b/i, canonical: 'Januari' },
  { regex: /\b(FEBRUARI|FEBRUARY|FEB)\b/i, canonical: 'Februari' },
  { regex: /\b(MAC|MARCH|MAR)\b/i, canonical: 'Mac' },
  { regex: /\b(APRIL|APR)\b/i, canonical: 'April' },
  { regex: /\b(MEI|MAY)\b/i, canonical: 'Mei' },
  { regex: /\b(JUN|JUNE)\b/i, canonical: 'Jun' },
  { regex: /\b(JULAI|JULY|JUL)\b/i, canonical: 'Julai' },
  { regex: /\b(OGOS|AUGUST|OGS|AUG)\b/i, canonical: 'Ogos' },
  { regex: /\b(SEPTEMBER|SEPT|SEP)\b/i, canonical: 'September' },
  { regex: /\b(OKTOBER|OCTOBER|OKT|OCT)\b/i, canonical: 'Oktober' },
  { regex: /\b(NOVEMBER|NOV)\b/i, canonical: 'November' },
  { regex: /\b(DISEMBER|DECEMBER|DIS|DEC)\b/i, canonical: 'Disember' },
];

const STUDENT_NAME_HEADER_REGEX =
  /\b(NAMA\s*MURID|NAMA\s*PELAJAR|SENARAI\s*NAMA|NAMA\s*PENUH|NAMA)\b/i;

const PHONE_HEADER_REGEX =
  /\b(NO\.?\s*WARIS|NO\.?\s*TEL(\.|EFON)?|TELEFON|WHATSAPP|WASAP|WA\b|NO\.?\s*HP|H\/P|IBU\s*BAPA|PENJAGA|WARIS|CONTACT|PHONE)\b/i;

const TEACHER_HEADER_REGEX =
  /\b(GURU\s*(AL[\s-]*)?QURAN|GURU\s*TAHFIZ|GURU\s*HALAQAH|GURU\s*TASMIK|HALAQAH|USTAZ|MUALLIM|GURU)\b/i;

const STATUS_HEADER_REGEX =
  /\b(STATUS|CAPAI|TARGET|SASARAN|TAHAP|PENCAPAIAN\s*TARGET|KEPUTUSAN|GRED)\b/i;

const NOTES_HEADER_REGEX = /\b(CATATAN|ULASAN|NOTA|KOMEN|TINDAKAN|REMARK|NOTE)\b/i;

const ACHIEVEMENT_HEADER_REGEX =
  /\b(JUZUK|JUZ|SURAH|AYAT|MUKA\s*SURAT|M\/S|MS\b|HALAMAN|PENCAPAIAN|REKOD|HAFAZAN|TASMIK|MURAJAAH|TERKINI|BACAAN)\b/i;

const FOOTER_ROW_REGEX =
  /^(JUMLAH|TOTAL|PERATUS|RUMUSAN|CATATAN|DISEMAK|DISAHKAN|DILULUSKAN|TANDATANGAN|RINGKASAN|BILANGAN|CAPAI\s*TARGET)/i;

function colIndexToLetter(index: number): string {
  let n = index;
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

function escapeA1SheetName(title: string): string {
  return `'${title.replace(/'/g, "''")}'`;
}

/**
 * Formats Malaysian phone strings into international wa.me digits (60...).
 * Also handles numbers where Google Sheets stripped the leading "0" (e.g. "123456789" -> "60123456789").
 */
export function formatMalaysianWhatsAppPhone(raw?: string): string {
  if (!raw) return '';
  const candidates = raw.split(/\s*(?:\/|,|;|\n|\batau\b)\s*/i);
  for (const part of candidates) {
    const digits = part.replace(/\D/g, '');
    if (!digits) continue;
    let normalized = digits;
    if (normalized.startsWith('00')) {
      normalized = normalized.slice(2);
    }
    if (normalized.startsWith('60') && normalized.length >= 10 && normalized.length <= 13) {
      return normalized;
    }
    if (normalized.startsWith('0') && normalized.length >= 9 && normalized.length <= 12) {
      return `60${normalized.slice(1)}`;
    }
    // Google Sheets numeric cell often drops the leading 0 for Malaysian mobile numbers (10-19)
    if (normalized.startsWith('1') && normalized.length >= 9 && normalized.length <= 11) {
      return `60${normalized}`;
    }
    if (normalized.length >= 10 && normalized.length <= 15) {
      return normalized;
    }
  }
  return '';
}

export function formatReadablePhone(raw?: string): string {
  const wa = formatMalaysianWhatsAppPhone(raw);
  if (!wa) return (raw || '').trim();
  if (wa.startsWith('60') && wa.length >= 11) {
    const local = `0${wa.slice(2)}`;
    if (local.length === 10) {
      return `${local.slice(0, 3)}-${local.slice(3, 6)} ${local.slice(6)}`;
    }
    if (local.length === 11) {
      return `${local.slice(0, 3)}-${local.slice(3, 7)} ${local.slice(7)}`;
    }
    return local;
  }
  return `+${wa}`;
}

export function normalizeStudentReportKey(studentName: string, fallbackIndex = 0): string {
  const slug = studentName
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return slug || `murid_${fallbackIndex + 1}`;
}

export function detectCanonicalMonthName(headerText: string): string {
  for (const { regex, canonical } of MONTH_PATTERNS) {
    if (regex.test(headerText)) {
      return canonical;
    }
  }
  return '';
}

function detectSheetYear(rows: string[][], spreadsheetTitle: string, fallbackMonth?: string): string {
  const titleYear = spreadsheetTitle.match(/\b(202[5-9]|203\d)\b/)?.[1];
  if (titleYear) return titleYear;
  for (let r = 0; r < Math.min(rows.length, 6); r++) {
    const joined = (rows[r] || []).join(' ');
    const m = joined.match(/\b(202[5-9]|203\d)\b/);
    if (m) return m[1];
  }
  const fallbackYear = (fallbackMonth || '').match(/\b(202[5-9]|203\d)\b/)?.[1];
  return fallbackYear || '2027';
}

function looksLikePhoneCell(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > 35) return false;
  if (/[a-zA-Z]{4,}/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 13) return false;
  return /^(01|601|1[0-9])/.test(digits);
}

function analyzeGridToDataset(params: {
  source: 'google_sheet' | 'manual_paste';
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  tabTitle: string;
  availableTabs: string[];
  rows: string[][];
  fallbackMonthLabel?: string;
}): HafazanClassSheetDataset {
  const { rows } = params;
  const maxCols = Math.min(
    rows.reduce((m, r) => Math.max(m, r.length), 0),
    52
  );
  const detectedYear = detectSheetYear(rows, params.spreadsheetTitle, params.fallbackMonthLabel);

  // 1. Find the student table header row within first 22 rows
  let headerRowIdx = -1;
  let bestHeaderScore = 0;

  for (let r = 0; r < Math.min(rows.length, 22); r++) {
    const row = rows[r] || [];
    let score = 0;
    let hasNameHeader = false;
    for (let c = 0; c < Math.min(row.length, 52); c++) {
      const cell = (row[c] || '').trim();
      if (!cell) continue;
      if (STUDENT_NAME_HEADER_REGEX.test(cell)) {
        score += 6;
        hasNameHeader = true;
      }
      if (/^BIL\.?$/i.test(cell)) score += 3;
      if (PHONE_HEADER_REGEX.test(cell)) score += 3;
      if (ACHIEVEMENT_HEADER_REGEX.test(cell)) score += 2;
      if (STATUS_HEADER_REGEX.test(cell)) score += 2;
      if (detectCanonicalMonthName(cell)) score += 2;
    }
    if (hasNameHeader && score > bestHeaderScore) {
      bestHeaderScore = score;
      headerRowIdx = r;
    }
  }

  // Check if row ABOVE headerRowIdx is a merged month banner row (e.g. Row 4: JAN | FEB | MAC, Row 5: BIL | NAMA | SURAH | MS | SURAH | MS)
  let hasAboveMonthRow = false;
  if (headerRowIdx > 0) {
    const aboveRow = rows[headerRowIdx - 1] || [];
    let aboveMonthHits = 0;
    for (let c = 0; c < Math.min(aboveRow.length, maxCols); c++) {
      if (detectCanonicalMonthName(aboveRow[c] || '')) {
        aboveMonthHits += 1;
      }
    }
    if (aboveMonthHits >= 2) {
      hasAboveMonthRow = true;
    }
  }

  // Check if row BELOW headerRowIdx is a sub-header row (e.g. Row 5: BIL | NAMA | JAN | | FEB |, Row 6: | | SURAH | MS | SURAH | MS)
  let dataStartRowIdx = headerRowIdx >= 0 ? headerRowIdx + 1 : 0;
  let hasSubHeaderRow = false;

  if (headerRowIdx >= 0 && headerRowIdx + 1 < rows.length) {
    const nextRow = rows[headerRowIdx + 1] || [];
    let subHeaderSignals = 0;
    for (let c = 0; c < Math.min(nextRow.length, maxCols); c++) {
      const cell = (nextRow[c] || '').trim();
      if (!cell) continue;
      if (
        ACHIEVEMENT_HEADER_REGEX.test(cell) ||
        STATUS_HEADER_REGEX.test(cell) ||
        NOTES_HEADER_REGEX.test(cell) ||
        PHONE_HEADER_REGEX.test(cell) ||
        detectCanonicalMonthName(cell)
      ) {
        subHeaderSignals += 1;
      }
    }
    const firstNonEmpty = nextRow.find((v) => (v || '').trim().length > 0)?.trim() || '';
    const looksLikeFirstStudent = /^\d+$/.test(firstNonEmpty);
    if (subHeaderSignals >= 2 && !looksLikeFirstStudent) {
      hasSubHeaderRow = true;
      dataStartRowIdx = headerRowIdx + 2;
    }
  }

  // Build column descriptors & carry forward merged month headers across sub-columns
  const columns: DetectedSheetColumn[] = [];
  let carriedMonthKey = '';
  let carriedSpanCount = 0;

  for (let c = 0; c < maxCols; c++) {
    const aboveVal = hasAboveMonthRow ? (rows[headerRowIdx - 1]?.[c] || '').trim() : '';
    const mainVal = headerRowIdx >= 0 ? (rows[headerRowIdx]?.[c] || '').trim() : '';
    const subVal = hasSubHeaderRow ? (rows[headerRowIdx + 1]?.[c] || '').trim() : '';

    const explicitMonth =
      detectCanonicalMonthName(aboveVal) ||
      detectCanonicalMonthName(mainVal) ||
      detectCanonicalMonthName(subVal);

    const isIdentityCol =
      STUDENT_NAME_HEADER_REGEX.test(mainVal) ||
      PHONE_HEADER_REGEX.test(mainVal) ||
      TEACHER_HEADER_REGEX.test(mainVal) ||
      /^BIL\.?$/i.test(mainVal) ||
      /^NO\.?\s*KP$/i.test(mainVal) ||
      /^MYKID$/i.test(mainVal);

    let monthKey = '';
    if (explicitMonth) {
      monthKey = explicitMonth;
      carriedMonthKey = explicitMonth;
      carriedSpanCount = 0;
    } else if (isIdentityCol) {
      carriedMonthKey = '';
      carriedSpanCount = 0;
    } else if (carriedMonthKey) {
      // Carry merged month header across contiguous sub-columns (up to 4 sub-cols per month)
      const isMergedContinuation =
        (hasAboveMonthRow && !aboveVal && Boolean(mainVal)) ||
        (hasSubHeaderRow && !mainVal && Boolean(subVal));
      if (isMergedContinuation && carriedSpanCount < 4) {
        monthKey = carriedMonthKey;
        carriedSpanCount += 1;
      } else {
        carriedMonthKey = '';
        carriedSpanCount = 0;
      }
    }

    const subLabel = hasAboveMonthRow
      ? mainVal
      : hasSubHeaderRow
      ? subVal
      : '';

    const labelParts: string[] = [];
    if (aboveVal) labelParts.push(aboveVal);
    if (mainVal && !labelParts.some((p) => p.toLowerCase() === mainVal.toLowerCase())) {
      labelParts.push(mainVal);
    }
    if (subVal && !labelParts.some((p) => p.toLowerCase() === subVal.toLowerCase())) {
      labelParts.push(subVal);
    }

    let combinedLabel = labelParts.join(' · ');
    if (monthKey && combinedLabel && !detectCanonicalMonthName(combinedLabel)) {
      combinedLabel = `${monthKey} · ${combinedLabel}`;
    } else if (monthKey && !combinedLabel) {
      combinedLabel = monthKey;
    }

    const letter = colIndexToLetter(c);
    columns.push({
      index: c,
      letter,
      label: combinedLabel ? sanitizeString(combinedLabel, 60) : `Lajur ${letter}`,
      subLabel: sanitizeString(subLabel, 40),
      monthKey,
    });
  }

  // 2. Detect nameCol
  let nameCol = -1;
  if (headerRowIdx >= 0) {
    for (const col of columns) {
      if (
        !col.monthKey &&
        STUDENT_NAME_HEADER_REGEX.test(col.label) &&
        !TEACHER_HEADER_REGEX.test(col.label)
      ) {
        nameCol = col.index;
        break;
      }
    }
  }

  if (nameCol === -1) {
    let bestCol = 0;
    let bestTextHits = -1;
    for (let c = 0; c < Math.min(maxCols, 6); c++) {
      let hits = 0;
      for (let r = dataStartRowIdx; r < Math.min(rows.length, dataStartRowIdx + 20); r++) {
        const val = (rows[r]?.[c] || '').trim();
        if (val.length >= 4 && /[A-Za-z]{3,}/.test(val) && !looksLikePhoneCell(val)) {
          hits += 1;
        }
      }
      if (hits > bestTextHits) {
        bestTextHits = hits;
        bestCol = c;
      }
    }
    nameCol = bestCol;
  }

  // 3. Extract raw student rows cleanly
  const studentRawRows: HafazanStudentRawRow[] = [];
  for (let r = dataStartRowIdx; r < Math.min(rows.length, dataStartRowIdx + 70); r++) {
    const row = rows[r] || [];
    const nameVal = (row[nameCol] || '').trim();
    if (!nameVal || nameVal.length < 2) continue;
    if (/^\d+$/.test(nameVal)) continue;
    if (FOOTER_ROW_REGEX.test(nameVal)) break;
    if (STUDENT_NAME_HEADER_REGEX.test(nameVal)) continue;

    studentRawRows.push({
      rowNumber: r + 1,
      cells: row.map((v) => (v || '').trim()),
    });
  }

  // 4. Auto-detect phoneCol (header match first, then Malaysian mobile value scan)
  let phoneCol = -1;
  if (headerRowIdx >= 0) {
    for (const col of columns) {
      if (col.index === nameCol || col.monthKey) continue;
      if (PHONE_HEADER_REGEX.test(col.label)) {
        phoneCol = col.index;
        break;
      }
    }
  }
  if (phoneCol === -1 && studentRawRows.length > 0) {
    let bestPhoneCol = -1;
    let bestPhoneHits = 0;
    for (let c = 0; c < maxCols; c++) {
      if (c === nameCol) continue;
      let hits = 0;
      for (const sRow of studentRawRows.slice(0, 25)) {
        if (looksLikePhoneCell(sRow.cells[c] || '')) hits += 1;
      }
      if (hits >= 1 && hits > bestPhoneHits) {
        bestPhoneHits = hits;
        bestPhoneCol = c;
      }
    }
    phoneCol = bestPhoneCol;
  }

  // 5. Group month columns into DetectedMonthGroup[] AND detect global teacher/status/notes/achievement cols
  let teacherCol = -1;
  let globalStatusCol = -1;
  let globalNotesCol = -1;
  const globalAchievementCols: number[] = [];
  const monthGroupMap = new Map<string, DetectedMonthGroup>();

  for (const col of columns) {
    if (col.index === nameCol || col.index === phoneCol) continue;
    const lbl = col.label;
    if (
      /^BIL\.?$/i.test(lbl) ||
      /^NO\.?$/i.test(lbl) ||
      /^NO\.?\s*KP$/i.test(lbl) ||
      /^MYKID$/i.test(lbl) ||
      /^JANTINA$/i.test(lbl)
    ) {
      continue;
    }

    if (col.monthKey) {
      let grp = monthGroupMap.get(col.monthKey);
      if (!grp) {
        grp = {
          monthKey: col.monthKey,
          label: `${col.monthKey} ${detectedYear}`,
          colIndices: [],
          achievementCols: [],
          statusCol: -1,
          notesCol: -1,
          filledCount: 0,
        };
        monthGroupMap.set(col.monthKey, grp);
      }
      grp.colIndices.push(col.index);

      const detailLabel = col.subLabel || col.label;
      if (grp.notesCol === -1 && NOTES_HEADER_REGEX.test(detailLabel)) {
        grp.notesCol = col.index;
      } else if (grp.statusCol === -1 && STATUS_HEADER_REGEX.test(detailLabel)) {
        grp.statusCol = col.index;
      } else {
        grp.achievementCols.push(col.index);
      }
      continue;
    }

    if (teacherCol === -1 && TEACHER_HEADER_REGEX.test(lbl)) {
      teacherCol = col.index;
      continue;
    }
    if (globalNotesCol === -1 && NOTES_HEADER_REGEX.test(lbl)) {
      globalNotesCol = col.index;
      continue;
    }
    if (globalStatusCol === -1 && STATUS_HEADER_REGEX.test(lbl)) {
      globalStatusCol = col.index;
      continue;
    }
    if (ACHIEVEMENT_HEADER_REGEX.test(lbl)) {
      globalAchievementCols.push(col.index);
    }
  }

  // Compute filledCount for each month group & guarantee achievementCols has at least one column
  const monthGroups: DetectedMonthGroup[] = Array.from(monthGroupMap.values()).map((grp) => {
    const achCols = grp.achievementCols.length > 0 ? grp.achievementCols : grp.colIndices;
    const filledCount = studentRawRows.filter((sr) =>
      grp.colIndices.some((ci) => (sr.cells[ci] || '').trim().length > 0)
    ).length;
    return {
      ...grp,
      achievementCols: achCols,
      filledCount,
    };
  });

  // Sort monthGroups in chronological Malay calendar order (Januari -> Disember)
  monthGroups.sort((a, b) => {
    const idxA = MALAY_MONTH_NAMES.indexOf(a.monthKey as (typeof MALAY_MONTH_NAMES)[number]);
    const idxB = MALAY_MONTH_NAMES.indexOf(b.monthKey as (typeof MALAY_MONTH_NAMES)[number]);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });

  // Fallback for headerless pasted lists: remaining populated columns after name & phone
  if (globalAchievementCols.length === 0 && monthGroups.length === 0) {
    for (const col of columns) {
      if (
        col.index === nameCol ||
        col.index === phoneCol ||
        col.index === teacherCol ||
        col.index === globalStatusCol ||
        col.index === globalNotesCol ||
        col.index < nameCol
      ) {
        continue;
      }
      const hasAnyData = studentRawRows.some((sr) => (sr.cells[col.index] || '').length > 0);
      if (hasAnyData) {
        globalAchievementCols.push(col.index);
      }
    }
  }

  // Pick the smartest default monthKey:
  // 1. Prefer the last month group that actually has student data filled in
  // 2. Or match fallbackMonthLabel if filled
  // 3. Otherwise fallback to first monthGroup or fallbackMonthLabel's month
  let defaultMonthKey = '';
  if (monthGroups.length > 0) {
    const fallbackCanonical = detectCanonicalMonthName(params.fallbackMonthLabel || '');
    const preferredMatch = monthGroups.find((g) => g.monthKey === fallbackCanonical);
    const populatedGroups = monthGroups.filter((g) => g.filledCount > 0);

    if (preferredMatch && preferredMatch.filledCount > 0) {
      defaultMonthKey = preferredMatch.monthKey;
    } else if (populatedGroups.length > 0) {
      defaultMonthKey = populatedGroups[populatedGroups.length - 1].monthKey;
    } else {
      defaultMonthKey = preferredMatch ? preferredMatch.monthKey : monthGroups[0].monthKey;
    }
  } else {
    defaultMonthKey =
      detectCanonicalMonthName(params.fallbackMonthLabel || '') || MALAY_MONTH_NAMES[0];
  }

  const loadedAtLabel = new Date().toLocaleString('ms-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return {
    source: params.source,
    spreadsheetTitle: params.spreadsheetTitle,
    spreadsheetUrl: params.spreadsheetUrl,
    tabTitle: params.tabTitle,
    availableTabs: params.availableTabs,
    columns,
    monthGroups,
    defaultMapping: {
      nameCol,
      phoneCol,
      teacherCol,
      achievementCols: globalAchievementCols.slice(0, 4),
      statusCol: globalStatusCol,
      notesCol: globalNotesCol,
    },
    defaultMonthKey,
    detectedYear,
    studentRawRows,
    loadedAtLabel,
  };
}

export async function fetchHafazanClassSheetDataset(params: {
  sheetUrlOrId?: string;
  accessToken: string;
  hafazanClass: HafazanClass;
  preferredTabTitle?: string;
}): Promise<HafazanClassSheetDataset> {
  const spreadsheetId = extractSpreadsheetId(
    params.sheetUrlOrId || HAFAZAN_MASTER_SHEET.url
  );
  if (!spreadsheetId) {
    throw new Error('Pautan atau ID Google Sheet Rekod Hafazan tidak sah.');
  }

  const meta = await fetchSpreadsheetMetadata(spreadsheetId, params.accessToken);
  if (meta.tabs.length === 0) {
    throw new Error('Tiada tab lembaran kerja ditemui dalam Google Sheet ini.');
  }

  const targetCode =
    normalizeClassCode(params.hafazanClass.sheetTab) ||
    params.hafazanClass.sheetTab.trim().toUpperCase();

  let matchedTab: SpreadsheetTabInfo | undefined;
  if (params.preferredTabTitle) {
    matchedTab = meta.tabs.find((t) => t.title === params.preferredTabTitle);
  }
  if (!matchedTab) {
    matchedTab = meta.tabs.find((t) => normalizeClassCode(t.title) === targetCode);
  }
  if (!matchedTab) {
    matchedTab = meta.tabs.find((t) =>
      t.title.toUpperCase().replace(/\s+/g, '').includes(targetCode)
    );
  }
  if (!matchedTab) {
    throw new Error(
      `Tab kelas "${params.hafazanClass.sheetTab}" tidak ditemui dalam "${meta.title}". Sila pilih tab secara manual daripada senarai.`
    );
  }

  const range = `${escapeA1SheetName(matchedTab.title)}!A1:AZ85`;
  const valuesUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(range)}?valueRenderOption=FORMATTED_VALUE`;

  const res = await fetch(valuesUrl, {
    headers: { Authorization: `Bearer ${params.accessToken}` },
  });

  if (res.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }

  const payload = (await res.json().catch(() => ({}))) as {
    values?: string[][];
    error?: { message?: string };
  };

  if (!res.ok) {
    if (
      res.status === 403 &&
      payload?.error?.message?.toLowerCase().includes('insufficient')
    ) {
      throw new Error('SCOPE_MISSING');
    }
    throw new Error(
      payload?.error?.message ||
        `Gagal membaca tab ${matchedTab.title} (HTTP ${res.status}).`
    );
  }

  return analyzeGridToDataset({
    source: 'google_sheet',
    spreadsheetTitle: meta.title,
    spreadsheetUrl: meta.spreadsheetUrl,
    tabTitle: matchedTab.title,
    availableTabs: meta.tabs.map((t) => t.title),
    rows: payload.values || [],
    fallbackMonthLabel: params.hafazanClass.latestMonth,
  });
}

export function parsePastedStudentHafazanRows(
  rawText: string,
  hafazanClass: HafazanClass
): HafazanClassSheetDataset {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  const rows = lines.map((line) => {
    if (line.includes('\t')) {
      return line.split('\t').map((c) => c.trim());
    }
    if (line.includes('|')) {
      return line.split('|').map((c) => c.trim());
    }
    if (line.includes(';')) {
      return line.split(';').map((c) => c.trim());
    }
    return line.split(',').map((c) => c.trim());
  });

  return analyzeGridToDataset({
    source: 'manual_paste',
    spreadsheetTitle: 'Tampalan Manual Google Sheet',
    spreadsheetUrl: HAFAZAN_MASTER_SHEET.url,
    tabTitle: hafazanClass.sheetTab,
    availableTabs: [hafazanClass.sheetTab],
    rows,
    fallbackMonthLabel: hafazanClass.latestMonth,
  });
}

export function buildStudentsFromDataset(params: {
  dataset: HafazanClassSheetDataset;
  mapping: HafazanParentColumnMapping;
  selectedMonthKey: string;
  manualRecordColIndex: number; // -1 means auto-use selectedMonthKey group or global achievementCols
  phoneOverrides?: Record<string, string>;
}): HafazanStudentReportRow[] {
  const {
    dataset,
    mapping,
    selectedMonthKey,
    manualRecordColIndex,
    phoneOverrides = {},
  } = params;
  const usedKeys = new Map<string, number>();

  const activeMonthGroup = dataset.monthGroups.find((g) => g.monthKey === selectedMonthKey) || null;

  return dataset.studentRawRows.map((rawRow, idx) => {
    const studentName = sanitizeString(rawRow.cells[mapping.nameCol] || '', 120);
    const baseKey = normalizeStudentReportKey(studentName, idx);
    const seen = usedKeys.get(baseKey) || 0;
    usedKeys.set(baseKey, seen + 1);
    const key = seen === 0 ? baseKey : `${baseKey}_${seen + 1}`;

    const rawPhoneFromSheet =
      mapping.phoneCol >= 0 ? (rawRow.cells[mapping.phoneCol] || '').trim() : '';
    const effectiveRawPhone =
      phoneOverrides[key] !== undefined ? phoneOverrides[key] : rawPhoneFromSheet;
    const waPhone = formatMalaysianWhatsAppPhone(effectiveRawPhone);

    const halaqahTeacher =
      mapping.teacherCol >= 0
        ? sanitizeString(rawRow.cells[mapping.teacherCol] || '', 120)
        : '';

    // Resolve strictly month-synced achievement, status, and notes columns
    const activeAchCols: number[] =
      manualRecordColIndex >= 0
        ? [manualRecordColIndex]
        : activeMonthGroup
        ? activeMonthGroup.achievementCols
        : mapping.achievementCols;

    const effectiveStatusCol =
      manualRecordColIndex >= 0
        ? mapping.statusCol
        : activeMonthGroup && activeMonthGroup.statusCol >= 0
        ? activeMonthGroup.statusCol
        : mapping.statusCol;

    const effectiveNotesCol =
      manualRecordColIndex >= 0
        ? mapping.notesCol
        : activeMonthGroup && activeMonthGroup.notesCol >= 0
        ? activeMonthGroup.notesCol
        : mapping.notesCol;

    const achievementParts: string[] = [];
    for (const colIdx of activeAchCols) {
      const val = (rawRow.cells[colIdx] || '').trim();
      if (!val) continue;
      const colMeta = dataset.columns.find((c) => c.index === colIdx);
      const cleanSub = (colMeta?.subLabel || '').trim();
      const fallbackLabel = (colMeta?.label || '').trim();
      const prefixLabel =
        cleanSub ||
        (!activeMonthGroup && !/^Lajur\s+[A-Z]+$/i.test(fallbackLabel) ? fallbackLabel : '');

      const shouldPrefix =
        activeAchCols.length > 1 &&
        Boolean(prefixLabel) &&
        !val.toLowerCase().includes(prefixLabel.toLowerCase());
      achievementParts.push(shouldPrefix ? `${prefixLabel}: ${val}` : val);
    }

    const achievement =
      achievementParts.length > 0
        ? sanitizeString(achievementParts.join(' · '), 240)
        : 'Belum direkodkan';

    const status =
      effectiveStatusCol >= 0
        ? sanitizeString(rawRow.cells[effectiveStatusCol] || '', 80)
        : '';
    const notes =
      effectiveNotesCol >= 0
        ? sanitizeString(rawRow.cells[effectiveNotesCol] || '', 260)
        : '';

    return {
      key,
      bil: idx + 1,
      studentName,
      rawPhone: effectiveRawPhone,
      waPhone,
      halaqahTeacher,
      achievement,
      status,
      notes,
    };
  });
}

export function renderParentWhatsAppMessage(
  template: string,
  vars: {
    studentName: string;
    className: string;
    monthLabel: string;
    juzukTarget: string;
    achievement: string;
    status: string;
    teacherName: string;
    notes: string;
  }
): string {
  const statusLine = vars.status ? `\n• Status Sasaran: ${vars.status}` : '';
  const catatanLine = vars.notes ? `\n• Catatan Guru: ${vars.notes}` : '';
  return template
    .replace(/\{NAMA_MURID\}/g, vars.studentName)
    .replace(/\{KELAS\}/g, vars.className)
    .replace(/\{BULAN\}/g, vars.monthLabel)
    .replace(/\{TARGET_JUZUK\}/g, vars.juzukTarget)
    .replace(/\{PENCAPAIAN\}/g, vars.achievement)
    .replace(/\{STATUS_BARIS\}/g, statusLine)
    .replace(/\{STATUS\}/g, vars.status || '-')
    .replace(/\{GURU\}/g, vars.teacherName)
    .replace(/\{CATATAN_BARIS\}/g, catatanLine)
    .replace(/\{CATATAN\}/g, vars.notes || '-');
}

export function buildParentWhatsAppHref(waPhone: string, message: string): string {
  const encoded = encodeURIComponent(message);
  return waPhone ? `https://wa.me/${waPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
