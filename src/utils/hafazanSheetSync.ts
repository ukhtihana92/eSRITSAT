import type { HafazanClass, StaffMember } from '../types';
import {
  HAFAZAN_MASTER_SHEET,
  INITIAL_HAFAZAN_CLASSES,
  isObsoleteHafazanClass,
  OBSOLETE_HAFAZAN_SHEET_TABS,
  sanitizeString,
} from '../data/seedData';
import {
  extractSpreadsheetId,
  fetchSpreadsheetMetadata,
  type SpreadsheetTabInfo,
} from './sheetsErpmLiveFeed';

export interface MatchedHafazanTeacher {
  staffId: string;
  name: string;
  email: string;
  rawText: string;
  confidence: 'exact' | 'partial' | 'manual';
}

export interface HafazanClassSyncPreview {
  classId: string;
  sheetTab: string;
  className: string;
  currentTeacherName: string;
  currentTeacherNames: string[];
  detectedRawText: string;
  detectedSource: string;
  teachers: MatchedHafazanTeacher[];
  detectedStudentCount: number | null;
  hasChange: boolean;
  selected: boolean;
}

export interface HafazanSheetSyncResult {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  scannedTabCount: number;
  rows: HafazanClassSyncPreview[];
  syncedAtLabel: string;
}

export interface GuruQuranRosterRow {
  staffId: string;
  name: string;
  email: string;
  phone: string;
  classes: Array<{ id: string; sheetTab: string; className: string }>;
}

const HONORIFIC_REGEX =
  /\b(USTAZAH|USTAZ|USTZH|USTZ|UST|US|CIKGU|CG|PUAN|PN|ENCIK|EN|TUAN|TN|HAJI|HJ|HAJAH|HJH|DR|MUALLIM|MUALLIMAH|MUALIM|MUALIMAH|GURU|TAHFIZ|QURAN|AL-QURAN|ALQURAN|HALAQAH)\b/gi;

const NOISE_TOKENS = new Set([
  'BIN',
  'BINTI',
  'BT',
  'B',
  'MD',
  'MOHD',
  'MOHAMAD',
  'MUHAMMAD',
  'NUR',
  'NOOR',
  'NOR',
  'ABD',
  'ABDUL',
  'AB',
  'WAN',
  'CHE',
  'TUAN',
  'NIK',
  'SYED',
  'SITI',
]);

export function normalizeClassCode(raw: string): string {
  const upper = raw.toUpperCase().replace(/[^A-Z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const compact = upper.replace(/\s+/g, '');

  let code = '';
  const direct = compact.match(/^([1-6])(IS|IK|IR)$/);
  if (direct) {
    code = `${direct[1]}${direct[2]}`;
  } else {
    const embedded = upper.match(/\b([1-6])\s*(IS|IK|IR)\b/);
    if (embedded) {
      code = `${embedded[1]}${embedded[2]}`;
    } else {
      const fullMatch = upper.match(/\b([1-6])\s*IBNU\s*(SINA|KHALDUN|RUSHD|RUSYD)\b/);
      if (fullMatch) {
        const suffix =
          fullMatch[2] === 'SINA' ? 'IS' : fullMatch[2] === 'KHALDUN' ? 'IK' : 'IR';
        code = `${fullMatch[1]}${suffix}`;
      }
    }
  }

  if (!code || OBSOLETE_HAFAZAN_SHEET_TABS.has(code)) return '';
  return code;
}

function cleanPersonText(raw: string): string {
  return raw
    .replace(HONORIFIC_REGEX, ' ')
    .replace(/['‘’`.,:()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

function significantTokens(name: string): string[] {
  return cleanPersonText(name)
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !NOISE_TOKENS.has(tok));
}

export function matchStaffMemberByText(
  rawText: string,
  staffList: StaffMember[]
): { staff: StaffMember; confidence: 'exact' | 'partial' } | null {
  const cleaned = cleanPersonText(rawText);
  if (cleaned.length < 3) return null;

  // 1. Exact full-name or normalized exact match
  for (const stf of staffList) {
    const stfClean = cleanPersonText(stf.name);
    if (!stfClean) continue;
    if (stfClean === cleaned) {
      return { staff: stf, confidence: 'exact' };
    }
  }

  // 2. Email match if rawText contains an email
  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) {
    const foundEmail = emailMatch[0].toLowerCase();
    const byEmail = staffList.find((s) => s.email.toLowerCase() === foundEmail);
    if (byEmail) return { staff: byEmail, confidence: 'exact' };
  }

  // 3. Token overlap scoring (handles nicknames like "EDRUS", "SHUHADA", "AINI", "DANIEL Z", "DANIEL B")
  const inputTokens = significantTokens(cleaned);
  if (inputTokens.length === 0) return null;

  // Special disambiguation for the two Daniels
  if (cleaned.includes('DANIEL')) {
    if (/\bDANIEL\s+Z\b|ZOOLKEFLE|ZULKIFLI/.test(cleaned)) {
      const dz = staffList.find((s) => s.name.toUpperCase().includes('ZOOLKEFLE'));
      if (dz) return { staff: dz, confidence: 'exact' };
    }
    if (/\bDANIEL\s+B\b|BADRUL/.test(cleaned)) {
      const db = staffList.find((s) => s.name.toUpperCase().includes('BADRUL'));
      if (db) return { staff: db, confidence: 'exact' };
    }
  }

  // Special disambiguation for the two Hazims (MUHAMMAD HAZIM vs MD NOOR HAZIM)
  if (cleaned.includes('HAZIM')) {
    if (/MD\s*NOOR|AB\s*HAMID/.test(cleaned)) {
      const mn = staffList.find((s) => s.name.toUpperCase().includes('MD NOOR'));
      if (mn) return { staff: mn, confidence: 'exact' };
    }
    if (/HASSHIM|HASHIM/.test(cleaned)) {
      const mh = staffList.find((s) => s.name.toUpperCase().includes('HASSHIM'));
      if (mh) return { staff: mh, confidence: 'exact' };
    }
  }

  let best: { staff: StaffMember; score: number; matchedCount: number } | null = null;
  let secondBestScore = 0;

  for (const stf of staffList) {
    const stfTokens = significantTokens(stf.name);
    if (stfTokens.length === 0) continue;

    let matchedCount = 0;
    let exactTokenScore = 0;
    for (const tok of inputTokens) {
      if (stfTokens.includes(tok)) {
        matchedCount += 1;
        exactTokenScore += tok.length >= 5 ? 4 : 3;
      } else if (
        tok.length >= 4 &&
        stfTokens.some((st) => st.length >= 4 && (st.startsWith(tok) || tok.startsWith(st)))
      ) {
        matchedCount += 1;
        exactTokenScore += 2.5;
      }
    }

    if (matchedCount === 0) continue;

    // Require either >=2 matching significant tokens, or 1 distinctive token >=4 chars that represents most of input
    const singleDistinctive =
      matchedCount === 1 &&
      inputTokens.length <= 2 &&
      inputTokens.some((t) => t.length >= 4 && stfTokens.some((st) => st === t || st.startsWith(t)));

    if (matchedCount >= 2 || singleDistinctive) {
      const coverage = matchedCount / Math.max(1, inputTokens.length);
      const score = exactTokenScore + coverage * 3;
      if (!best || score > best.score) {
        secondBestScore = best ? best.score : 0;
        best = { staff: stf, score, matchedCount };
      } else if (score > secondBestScore) {
        secondBestScore = score;
      }
    }
  }

  if (!best) return null;
  // Avoid ambiguous tie on single short token
  if (best.matchedCount === 1 && secondBestScore >= best.score - 0.5) {
    return null;
  }

  return {
    staff: best.staff,
    confidence: best.matchedCount >= 2 ? 'exact' : 'partial',
  };
}

export function splitCandidateTeacherChunks(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  return trimmed
    .split(/\s*(?:\/|&|\+|;|\n|,|\bDAN\b)\s*/i)
    .map((part) => part.trim())
    .filter((part) => part.length >= 2);
}

function extractTeachersFromCellString(
  raw: string,
  staffList: StaffMember[]
): MatchedHafazanTeacher[] {
  const chunks = splitCandidateTeacherChunks(raw);
  const results: MatchedHafazanTeacher[] = [];
  const seenKeys = new Set<string>();

  for (const chunk of chunks) {
    const cleaned = chunk.replace(/^[\d.)\-\s]+/, '').trim();
    if (cleaned.length < 2) continue;
    // Skip obvious non-teacher boilerplate
    if (
      /^(JUZUK|SURAH|TARIKH|BULAN|MINGGU|KELAS|TAHUN|BIL|NAMA\s*MURID|NAMA\s*PELAJAR|STATUS|CATATAN|REKOD|HAFAZAN|TARGET|SASARAN|TIADA|BELUM|SELESAI|\d+)$/i.test(
        cleaned
      )
    ) {
      continue;
    }

    const matched = matchStaffMemberByText(cleaned, staffList);
    if (matched) {
      const key = matched.staff.id;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        results.push({
          staffId: matched.staff.id,
          name: matched.staff.name,
          email: matched.staff.email.toLowerCase(),
          rawText: cleaned,
          confidence: matched.confidence,
        });
      }
    } else if (cleaned.length >= 3 && /[A-Z]{3,}/i.test(cleaned)) {
      const normalizedKey = `RAW_${cleaned.toUpperCase()}`;
      if (!seenKeys.has(normalizedKey)) {
        seenKeys.add(normalizedKey);
        results.push({
          staffId: 'STF_EXT',
          name: sanitizeString(cleaned.toUpperCase(), 120),
          email: '',
          rawText: cleaned,
          confidence: 'manual',
        });
      }
    }
  }

  return results;
}

const TEACHER_LABEL_REGEX =
  /(GURU\s*(AL[\s-]*)?QURAN|GURU\s*TAHFIZ|GURU\s*HALAQAH|GURU\s*TASMIK|GURU\s*KELAS|NAMA\s*GURU|USTAZ\s*\/\s*USTAZAH|PEMBIMBING|MUALLIM)/i;

const STUDENT_HEADER_REGEX = /\b(NAMA\s*MURID|NAMA\s*PELAJAR|SENARAI\s*NAMA\s*MURID)\b/i;

function parseClassTabGrid(
  tabTitle: string,
  rows: string[][],
  staffList: StaffMember[]
): {
  teachers: MatchedHafazanTeacher[];
  rawSnippets: string[];
  sourceNote: string;
  studentCount: number | null;
} {
  const foundMap = new Map<string, MatchedHafazanTeacher>();
  const rawSnippets: string[] = [];
  let sourceNote = '';

  const addTeachers = (list: MatchedHafazanTeacher[], raw: string, note: string) => {
    for (const t of list) {
      const key = t.staffId !== 'STF_EXT' ? t.staffId : `RAW_${t.name}`;
      if (!foundMap.has(key)) {
        foundMap.set(key, t);
      }
    }
    if (list.length > 0 && raw && !rawSnippets.includes(raw)) {
      rawSnippets.push(raw);
      if (!sourceNote) sourceNote = note;
    }
  };

  // Detect table header row (e.g. BIL | NAMA MURID | GURU HALAQAH | ...)
  let studentHeaderRowIdx = -1;
  let teacherColIdx = -1;
  let studentNameColIdx = -1;

  for (let r = 0; r < Math.min(rows.length, 20); r++) {
    const row = rows[r] || [];
    for (let c = 0; c < Math.min(row.length, 15); c++) {
      const cell = (row[c] || '').trim();
      if (!cell) continue;
      if (STUDENT_HEADER_REGEX.test(cell)) {
        studentHeaderRowIdx = r;
        studentNameColIdx = c;
      }
      if (
        studentHeaderRowIdx === r &&
        /(GURU|HALAQAH|USTAZ|MUALLIM|TASMIK)/i.test(cell) &&
        !STUDENT_HEADER_REGEX.test(cell)
      ) {
        teacherColIdx = c;
      }
    }
    if (studentHeaderRowIdx === r && teacherColIdx === -1) {
      // Check entire row once student header is found
      for (let c = 0; c < Math.min(row.length, 15); c++) {
        const cell = (row[c] || '').trim();
        if (
          c !== studentNameColIdx &&
          /(GURU|HALAQAH|USTAZ|MUALLIM|TASMIK)/i.test(cell)
        ) {
          teacherColIdx = c;
          break;
        }
      }
    }
  }

  // Pass 1: Explicit "GURU QURAN / GURU TAHFIZ / NAMA GURU" label in header rows
  const headerScanLimit = studentHeaderRowIdx > 0 ? studentHeaderRowIdx : Math.min(rows.length, 15);
  for (let r = 0; r < headerScanLimit; r++) {
    const row = rows[r] || [];
    for (let c = 0; c < Math.min(row.length, 12); c++) {
      const cell = (row[c] || '').trim();
      if (!cell) continue;

      if (TEACHER_LABEL_REGEX.test(cell)) {
        // Inline value after ":" or "-"
        const colonIdx = cell.indexOf(':');
        if (colonIdx !== -1) {
          const afterColon = cell.slice(colonIdx + 1).trim();
          if (afterColon.length >= 2) {
            addTeachers(
              extractTeachersFromCellString(afterColon, staffList),
              afterColon,
              `Tab ${tabTitle} (Baris ${r + 1})`
            );
          }
        }
        // Adjacent cells to the right (c+1, c+2, c+3) in case of merged cells
        for (let offset = 1; offset <= 3; offset++) {
          const rightVal = (row[c + offset] || '').trim();
          if (!rightVal) continue;
          if (/^[:=\-–]$/.test(rightVal)) continue;
          if (TEACHER_LABEL_REGEX.test(rightVal)) break;
          if (/^(KELAS|TAHUN|TARGET|JUZUK|BULAN|BIL)/i.test(rightVal)) break;
          addTeachers(
            extractTeachersFromCellString(rightVal, staffList),
            rightVal,
            `Tab ${tabTitle} (Baris ${r + 1})`
          );
          break;
        }
      }
    }
  }

  // Pass 2: Teacher / Halaqah column inside student table (catches multi-halaqah Guru Quran!)
  if (studentHeaderRowIdx !== -1 && teacherColIdx !== -1) {
    for (let r = studentHeaderRowIdx + 1; r < Math.min(rows.length, 60); r++) {
      const val = (rows[r]?.[teacherColIdx] || '').trim();
      if (!val || val.length < 3) continue;
      if (/^(JUMLAH|TOTAL|PERATUS|CATATAN|RUMUSAN)/i.test(val)) break;
      const matched = extractTeachersFromCellString(val, staffList).filter(
        (t) => t.confidence !== 'manual' || val.length >= 4
      );
      addTeachers(matched, val, `Tab ${tabTitle} (Lajur Guru)`);
    }
  }

  // Pass 3: If still nothing found, fuzzy-scan top header rows for known SRITSAT staff names
  if (foundMap.size === 0) {
    for (let r = 0; r < headerScanLimit; r++) {
      const row = rows[r] || [];
      for (let c = 0; c < Math.min(row.length, 10); c++) {
        const cell = (row[c] || '').trim();
        if (!cell || cell.length < 4 || cell.length > 140) continue;
        if (/^(REKOD|HAFAZAN|SRITSAT|SEKOLAH|TAHUN|KELAS|BULAN|JUZUK)/i.test(cell)) {
          continue;
        }
        const chunks = splitCandidateTeacherChunks(cell);
        for (const chunk of chunks) {
          const matched = matchStaffMemberByText(chunk, staffList);
          if (matched) {
            addTeachers(
              [
                {
                  staffId: matched.staff.id,
                  name: matched.staff.name,
                  email: matched.staff.email.toLowerCase(),
                  rawText: chunk,
                  confidence: matched.confidence,
                },
              ],
              chunk,
              `Tab ${tabTitle} (Auto-Padanan)`
            );
          }
        }
      }
    }
  }

  // Optional student count detection from numbered rows beneath student header
  let studentCount: number | null = null;
  if (studentHeaderRowIdx !== -1 && studentNameColIdx !== -1) {
    let count = 0;
    for (let r = studentHeaderRowIdx + 1; r < Math.min(rows.length, 70); r++) {
      const row = rows[r] || [];
      const nameVal = (row[studentNameColIdx] || '').trim();
      if (!nameVal) continue;
      if (/^(JUMLAH|TOTAL|PERATUS|RUMUSAN|CATATAN|DISEMAK|DISAHKAN)/i.test(nameVal)) {
        break;
      }
      if (nameVal.length >= 3) count += 1;
    }
    if (count >= 5 && count <= 50) {
      studentCount = count;
    }
  }

  return {
    teachers: Array.from(foundMap.values()).slice(0, 6),
    rawSnippets,
    sourceNote,
    studentCount,
  };
}

function parseSummaryTabForClasses(
  tabTitle: string,
  rows: string[][],
  staffList: StaffMember[]
): Map<string, { teachers: MatchedHafazanTeacher[]; rawText: string; sourceNote: string }> {
  const byClassCode = new Map<
    string,
    { teachers: MatchedHafazanTeacher[]; rawText: string; sourceNote: string }
  >();

  for (let r = 0; r < Math.min(rows.length, 60); r++) {
    const row = rows[r] || [];
    let classCode = '';
    let classCol = -1;

    for (let c = 0; c < Math.min(row.length, 6); c++) {
      const code = normalizeClassCode(row[c] || '');
      if (code) {
        classCode = code;
        classCol = c;
        break;
      }
    }
    if (!classCode) continue;

    const collected: MatchedHafazanTeacher[] = [];
    const seen = new Set<string>();
    const rawParts: string[] = [];

    for (let c = classCol + 1; c < Math.min(row.length, 10); c++) {
      const cell = (row[c] || '').trim();
      if (!cell || cell.length < 3) continue;
      if (/^(JUZUK|SURAH|\d+%?$|LENGKAP|BELUM)/i.test(cell)) continue;
      const chunks = splitCandidateTeacherChunks(cell);
      for (const chunk of chunks) {
        const matched = matchStaffMemberByText(chunk, staffList);
        if (matched && !seen.has(matched.staff.id)) {
          seen.add(matched.staff.id);
          collected.push({
            staffId: matched.staff.id,
            name: matched.staff.name,
            email: matched.staff.email.toLowerCase(),
            rawText: chunk,
            confidence: matched.confidence,
          });
          rawParts.push(chunk);
        }
      }
    }

    if (collected.length > 0) {
      byClassCode.set(classCode, {
        teachers: collected.slice(0, 6),
        rawText: rawParts.join(' / '),
        sourceNote: `Tab ${tabTitle} (Baris ${r + 1})`,
      });
    }
  }

  return byClassCode;
}

export function getHafazanClassTeacherList(cls: Pick<HafazanClass, 'teacherName' | 'teacherNames'>): string[] {
  if (Array.isArray(cls.teacherNames) && cls.teacherNames.length > 0) {
    return cls.teacherNames.filter(Boolean);
  }
  return (cls.teacherName || '')
    .split(/\s*\/\s*/)
    .map((n) => n.trim())
    .filter(Boolean);
}

export function buildGuruQuranRoster(
  hafazanClasses: HafazanClass[],
  staffList: StaffMember[]
): GuruQuranRosterRow[] {
  const map = new Map<string, GuruQuranRosterRow>();

  for (const cls of hafazanClasses) {
    const names = getHafazanClassTeacherList(cls);
    names.forEach((name, idx) => {
      const matched =
        staffList.find(
          (s) =>
            (idx === 0 && s.id === cls.staffId) ||
            s.name.toLowerCase() === name.toLowerCase()
        ) || matchStaffMemberByText(name, staffList)?.staff;

      const key = matched ? matched.id : name.toUpperCase();
      const existing = map.get(key);
      const classEntry = { id: cls.id, sheetTab: cls.sheetTab, className: cls.className };

      if (existing) {
        if (!existing.classes.some((c) => c.id === cls.id)) {
          existing.classes.push(classEntry);
        }
      } else {
        map.set(key, {
          staffId: matched?.id || cls.staffId || 'STF_EXT',
          name: matched?.name || name,
          email: matched?.email || (idx === 0 ? cls.teacherEmail : ''),
          phone: matched?.phone || '',
          classes: [classEntry],
        });
      }
    });
  }

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

function areTeacherSetsEqual(aNames: string[], bNames: string[]): boolean {
  const normA = aNames.map((n) => cleanPersonText(n)).filter(Boolean).sort();
  const normB = bNames.map((n) => cleanPersonText(n)).filter(Boolean).sort();
  if (normA.length !== normB.length) return false;
  return normA.every((val, i) => val === normB[i]);
}

function escapeA1SheetName(title: string): string {
  return `'${title.replace(/'/g, "''")}'`;
}

export async function syncHafazanTeachersFromGoogleSheet(params: {
  sheetUrlOrId?: string;
  accessToken: string;
  existingClasses: HafazanClass[];
  staffList: StaffMember[];
}): Promise<HafazanSheetSyncResult> {
  const spreadsheetId = extractSpreadsheetId(
    params.sheetUrlOrId || HAFAZAN_MASTER_SHEET.url
  );
  if (!spreadsheetId) {
    throw new Error('Pautan atau ID Google Sheet Rekod Hafazan tidak sah.');
  }

  const meta = await fetchSpreadsheetMetadata(spreadsheetId, params.accessToken);
  const classTabs: Array<{ tab: SpreadsheetTabInfo; code: string }> = [];
  const summaryTabs: SpreadsheetTabInfo[] = [];

  for (const tab of meta.tabs) {
    const code = normalizeClassCode(tab.title);
    if (code) {
      classTabs.push({ tab, code });
    } else if (
      /(RUMUSAN|DASHBOARD|SENARAI|GURU|AGIHAN|UTAMA|SUMMARY|INDEX|REKOD|2027)/i.test(
        tab.title
      )
    ) {
      summaryTabs.push(tab);
    }
  }

  const tabsToRead = [
    ...classTabs.map((ct) => ct.tab),
    ...summaryTabs.slice(0, 4),
  ];

  // Fallback: if tab titles were unexpected, read up to first 22 tabs
  const finalTabs = tabsToRead.length > 0 ? tabsToRead : meta.tabs.slice(0, 22);

  if (finalTabs.length === 0) {
    throw new Error('Tiada tab lembaran kerja ditemui dalam fail Google Sheet ini.');
  }

  const rangesParams = finalTabs
    .map((t) => `ranges=${encodeURIComponent(`${escapeA1SheetName(t.title)}!A1:M55`)}`)
    .join('&');

  const batchUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values:batchGet?${rangesParams}&valueRenderOption=FORMATTED_VALUE`;

  const res = await fetch(batchUrl, {
    headers: { Authorization: `Bearer ${params.accessToken}` },
  });

  if (res.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }

  const payload = (await res.json().catch(() => ({}))) as {
    valueRanges?: Array<{ range?: string; values?: string[][] }>;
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
      payload?.error?.message || `Gagal membaca Google Sheet Hafazan (HTTP ${res.status}).`
    );
  }

  const valuesByTabTitle = new Map<string, string[][]>();
  (payload.valueRanges || []).forEach((vr, idx) => {
    const tabTitle = finalTabs[idx]?.title || '';
    if (tabTitle) {
      valuesByTabTitle.set(tabTitle, vr.values || []);
    }
  });

  // Parse summary tabs first
  const summaryMap = new Map<
    string,
    { teachers: MatchedHafazanTeacher[]; rawText: string; sourceNote: string }
  >();
  for (const sTab of summaryTabs.slice(0, 4)) {
    const rows = valuesByTabTitle.get(sTab.title) || [];
    const parsed = parseSummaryTabForClasses(sTab.title, rows, params.staffList);
    parsed.forEach((val, code) => {
      if (!summaryMap.has(code)) {
        summaryMap.set(code, val);
      }
    });
  }

  // Parse each individual class tab
  const classTabDetected = new Map<
    string,
    {
      teachers: MatchedHafazanTeacher[];
      rawText: string;
      sourceNote: string;
      studentCount: number | null;
    }
  >();

  for (const { tab, code } of classTabs) {
    const rows = valuesByTabTitle.get(tab.title) || [];
    const parsed = parseClassTabGrid(tab.title, rows, params.staffList);
    classTabDetected.set(code, {
      teachers: parsed.teachers,
      rawText: parsed.rawSnippets.join(' / '),
      sourceNote: parsed.sourceNote || `Tab ${tab.title}`,
      studentCount: parsed.studentCount,
    });
  }

  const baseClasses = (
    params.existingClasses.length > 0 ? params.existingClasses : INITIAL_HAFAZAN_CLASSES
  ).filter((cls) => !isObsoleteHafazanClass(cls));

  const previewRows: HafazanClassSyncPreview[] = baseClasses.map((cls) => {
    const code = normalizeClassCode(cls.sheetTab) || cls.sheetTab.toUpperCase();
    const fromTab = classTabDetected.get(code);
    const fromSummary = summaryMap.get(code);

    const currentNames = getHafazanClassTeacherList(cls);
    let chosenTeachers: MatchedHafazanTeacher[] = [];
    let rawText = '';
    let sourceNote = '';

    if (fromTab && fromTab.teachers.length > 0) {
      chosenTeachers = fromTab.teachers;
      rawText = fromTab.rawText;
      sourceNote = fromTab.sourceNote;
    } else if (fromSummary && fromSummary.teachers.length > 0) {
      chosenTeachers = fromSummary.teachers;
      rawText = fromSummary.rawText;
      sourceNote = fromSummary.sourceNote;
    } else {
      // Keep current portal teacher as fallback so nothing gets accidentally blanked
      chosenTeachers = currentNames.map((n, idx) => {
        const matched =
          params.staffList.find(
            (s) => (idx === 0 && s.id === cls.staffId) || s.name.toLowerCase() === n.toLowerCase()
          ) || matchStaffMemberByText(n, params.staffList)?.staff;
        return {
          staffId: matched?.id || cls.staffId || 'STF_EXT',
          name: matched?.name || n,
          email: matched?.email?.toLowerCase() || (idx === 0 ? cls.teacherEmail : ''),
          rawText: '',
          confidence: 'manual',
        };
      });
      sourceNote = fromTab ? `Tiada nama guru ditemui dalam Tab ${cls.sheetTab}` : 'Tab tidak ditemui';
    }

    const nextNames = chosenTeachers.map((t) => t.name);
    const hasChange = !areTeacherSetsEqual(currentNames, nextNames);

    return {
      classId: cls.id,
      sheetTab: cls.sheetTab,
      className: cls.className,
      currentTeacherName: cls.teacherName,
      currentTeacherNames: currentNames,
      detectedRawText: rawText,
      detectedSource: sourceNote,
      teachers: chosenTeachers,
      detectedStudentCount: fromTab?.studentCount ?? null,
      hasChange,
      selected: hasChange,
    };
  });

  const syncedAtLabel = new Date().toLocaleString('ms-MY', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return {
    spreadsheetId: meta.spreadsheetId,
    spreadsheetTitle: meta.title,
    spreadsheetUrl: meta.spreadsheetUrl,
    scannedTabCount: finalTabs.length,
    rows: previewRows,
    syncedAtLabel,
  };
}

export function parsePastedHafazanTeachers(
  rawText: string,
  existingClasses: HafazanClass[],
  staffList: StaffMember[]
): HafazanClassSyncPreview[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsedMap = new Map<string, { teachers: MatchedHafazanTeacher[]; raw: string }>();

  for (const line of lines) {
    const parts = line.split(/\t|\s{2,}|\s*[:|\-–]\s*/).filter(Boolean);
    if (parts.length < 2) continue;

    let code = '';
    let teacherStr = '';
    for (let i = 0; i < parts.length; i++) {
      const candidate = normalizeClassCode(parts[i]);
      if (candidate) {
        code = candidate;
        teacherStr = parts.slice(i + 1).join(' / ').trim();
        break;
      }
    }
    if (!code || !teacherStr) continue;

    const teachers = extractTeachersFromCellString(teacherStr, staffList);
    if (teachers.length > 0) {
      parsedMap.set(code, { teachers: teachers.slice(0, 6), raw: teacherStr });
    }
  }

  const baseClasses = (
    existingClasses.length > 0 ? existingClasses : INITIAL_HAFAZAN_CLASSES
  ).filter((cls) => !isObsoleteHafazanClass(cls));

  return baseClasses.map((cls) => {
    const code = normalizeClassCode(cls.sheetTab) || cls.sheetTab.toUpperCase();
    const hit = parsedMap.get(code);
    const currentNames = getHafazanClassTeacherList(cls);

    if (hit) {
      const nextNames = hit.teachers.map((t) => t.name);
      const hasChange = !areTeacherSetsEqual(currentNames, nextNames);
      return {
        classId: cls.id,
        sheetTab: cls.sheetTab,
        className: cls.className,
        currentTeacherName: cls.teacherName,
        currentTeacherNames: currentNames,
        detectedRawText: hit.raw,
        detectedSource: 'Tampalan Manual',
        teachers: hit.teachers,
        detectedStudentCount: null,
        hasChange,
        selected: hasChange,
      };
    }

    return {
      classId: cls.id,
      sheetTab: cls.sheetTab,
      className: cls.className,
      currentTeacherName: cls.teacherName,
      currentTeacherNames: currentNames,
      detectedRawText: '',
      detectedSource: 'Tiada perubahan',
      teachers: currentNames.map((n, idx) => {
        const matched = staffList.find(
          (s) => (idx === 0 && s.id === cls.staffId) || s.name.toLowerCase() === n.toLowerCase()
        );
        return {
          staffId: matched?.id || cls.staffId || 'STF_EXT',
          name: matched?.name || n,
          email: matched?.email?.toLowerCase() || (idx === 0 ? cls.teacherEmail : ''),
          rawText: '',
          confidence: 'manual',
        };
      }),
      detectedStudentCount: null,
      hasChange: false,
      selected: false,
    };
  });
}
