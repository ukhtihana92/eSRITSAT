import type { ErpmSheet, ErpmWeeklyStatus, StaffMember } from '../types';
import { INITIAL_STAFF_2027, sanitizeString } from '../data/seedData';

const LIVE_SHEET_CONFIG_KEY = 'sritsat_erpm_live_sheet_config_v1';

export interface LiveErpmSheetConfig {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  sheetTabName: string;
  lastSyncedAt: string;
}

export interface DiscoveredSpreadsheet {
  id: string;
  name: string;
  webViewLink: string;
  modifiedTime: string;
}

export interface SpreadsheetTabInfo {
  sheetId: number;
  title: string;
  index: number;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  tabs: SpreadsheetTabInfo[];
}

export interface LiveErpmParsedRow {
  key: string;
  sheetId: string;
  rowIndex: number;
  teacherName: string;
  matchedStaffId: string;
  teacherEmail: string;
  matchConfidence: 'exact' | 'partial' | 'unmatched';
  fileName: string;
  url: string;
  weeklyStatus: ErpmWeeklyStatus;
  latestWeek: string;
  missingWeeks: string[];
  rawStatusText: string;
  selected: boolean;
}

export interface LiveErpmSheetResult {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  tabName: string;
  tabs: SpreadsheetTabInfo[];
  detectedMode: 'weekly_matrix' | 'status_table' | 'generic';
  rows: LiveErpmParsedRow[];
  syncedAtIso: string;
}

interface SheetCellData {
  formattedValue?: string;
  hyperlink?: string;
  textFormatRuns?: Array<{
    format?: {
      link?: {
        uri?: string;
      };
    };
  }>;
  userEnteredValue?: {
    formulaValue?: string;
    stringValue?: string;
    numberValue?: number;
    boolValue?: boolean;
  };
}

interface SheetGridResponse {
  spreadsheetId?: string;
  spreadsheetUrl?: string;
  properties?: {
    title?: string;
  };
  sheets?: Array<{
    properties?: {
      sheetId?: number;
      title?: string;
      index?: number;
    };
    data?: Array<{
      rowData?: Array<{
        values?: SheetCellData[];
      }>;
    }>;
  }>;
  error?: {
    code?: number;
    message?: string;
  };
}

export function loadLiveErpmSheetConfig(): LiveErpmSheetConfig | null {
  try {
    const raw = window.localStorage.getItem(LIVE_SHEET_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LiveErpmSheetConfig>;
    if (!parsed.spreadsheetId) return null;
    return {
      spreadsheetId: String(parsed.spreadsheetId),
      spreadsheetTitle: String(parsed.spreadsheetTitle || 'DASHBOARD ERPM 2027'),
      spreadsheetUrl:
        String(parsed.spreadsheetUrl || '') ||
        `https://docs.google.com/spreadsheets/d/${parsed.spreadsheetId}/edit`,
      sheetTabName: String(parsed.sheetTabName || ''),
      lastSyncedAt: String(parsed.lastSyncedAt || ''),
    };
  } catch {
    return null;
  }
}

export function saveLiveErpmSheetConfig(config: LiveErpmSheetConfig | null): void {
  try {
    if (!config) {
      window.localStorage.removeItem(LIVE_SHEET_CONFIG_KEY);
    } else {
      window.localStorage.setItem(LIVE_SHEET_CONFIG_KEY, JSON.stringify(config));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]{10,})/);
  if (match) return match[1];
  const idMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (idMatch) return idMatch[1];
  if (/^[a-zA-Z0-9_-]{15,}$/.test(trimmed)) return trimmed;
  return '';
}

async function googleApiJson<T>(url: string, accessToken: string): Promise<T> {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }

  const data = (await res.json().catch(() => ({}))) as T & {
    error?: { code?: number; message?: string; status?: string };
  };

  if (!res.ok) {
    if (res.status === 403 && data?.error?.message?.toLowerCase().includes('insufficient')) {
      throw new Error('SCOPE_MISSING');
    }
    throw new Error(data?.error?.message || `HTTP ${res.status}`);
  }
  return data;
}

export async function discoverErpmDashboardSpreadsheets(
  accessToken: string
): Promise<DiscoveredSpreadsheet[]> {
  const query =
    "mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false and (name contains 'ERPM' or name contains 'RPM' or name contains 'PEMANTAUAN' or name contains 'DASHBOARD')";
  const params = new URLSearchParams({
    q: query,
    pageSize: '25',
    orderBy: 'modifiedTime desc',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
    fields: 'files(id,name,webViewLink,modifiedTime)',
  });

  const data = await googleApiJson<{
    files?: Array<{
      id: string;
      name: string;
      webViewLink?: string;
      modifiedTime?: string;
    }>;
  }>(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, accessToken);

  const files = (data.files || []).map((f) => ({
    id: f.id,
    name: f.name,
    webViewLink:
      f.webViewLink || `https://docs.google.com/spreadsheets/d/${f.id}/edit`,
    modifiedTime: f.modifiedTime || '',
  }));

  // Rank DASHBOARD ERPM 2027 (PEMANTAUAN AUTOMATIK) first
  const scoreName = (name: string): number => {
    const u = name.toUpperCase();
    let score = 0;
    if (u.includes('DASHBOARD')) score += 20;
    if (u.includes('ERPM')) score += 20;
    if (u.includes('2027')) score += 25;
    if (u.includes('PEMANTAUAN')) score += 25;
    if (u.includes('AUTOMATIK')) score += 20;
    if (u.includes('SRITSAT')) score += 10;
    if (u.includes('2026')) score -= 10;
    return score;
  };

  return files.sort((a, b) => scoreName(b.name) - scoreName(a.name));
}

export async function fetchSpreadsheetMetadata(
  spreadsheetId: string,
  accessToken: string
): Promise<SpreadsheetMetadata> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties(sheetId,title,index)`;

  const data = await googleApiJson<SheetGridResponse>(url, accessToken);
  const tabs: SpreadsheetTabInfo[] = (data.sheets || [])
    .map((s, idx) => ({
      sheetId: s.properties?.sheetId ?? idx,
      title: s.properties?.title || `Tab ${idx + 1}`,
      index: s.properties?.index ?? idx,
    }))
    .sort((a, b) => a.index - b.index);

  return {
    spreadsheetId: data.spreadsheetId || spreadsheetId,
    title: data.properties?.title || 'DASHBOARD ERPM 2027',
    spreadsheetUrl:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
    tabs,
  };
}

function pickDefaultTab(tabs: SpreadsheetTabInfo[]): string {
  if (tabs.length === 0) return '';
  const ranked = [...tabs].sort((a, b) => {
    const score = (title: string) => {
      const u = title.toUpperCase();
      let s = 0;
      if (u.includes('DASHBOARD')) s += 30;
      if (u.includes('PEMANTAUAN')) s += 25;
      if (u.includes('STATUS')) s += 20;
      if (u.includes('RUMUSAN')) s += 18;
      if (u.includes('UTAMA')) s += 16;
      if (u.includes('ERPM') || u.includes('2027')) s += 15;
      if (u.includes('SENARAI') || u.includes('GURU')) s += 12;
      if (u.includes('SETTING') || u.includes('TETAPAN') || u.includes('LOG')) s -= 20;
      return s;
    };
    return score(b.title) - score(a.title);
  });
  return ranked[0].title;
}

function extractUrlFromCell(cell?: SheetCellData): string {
  if (!cell) return '';
  if (cell.hyperlink && /^https?:\/\//i.test(cell.hyperlink)) {
    return cell.hyperlink.trim();
  }
  if (Array.isArray(cell.textFormatRuns)) {
    for (const run of cell.textFormatRuns) {
      const uri = run?.format?.link?.uri;
      if (uri && /^https?:\/\//i.test(uri)) {
        return uri.trim();
      }
    }
  }
  const formula = cell.userEnteredValue?.formulaValue || '';
  if (formula) {
    const hyperMatch = formula.match(/HYPERLINK\s*\(\s*"(https?:\/\/[^"]+)"/i);
    if (hyperMatch) return hyperMatch[1].trim();
    const anyUrlInFormula = formula.match(/https?:\/\/[^\s"',)]+/i);
    if (anyUrlInFormula) return anyUrlInFormula[0].trim();
  }
  const formatted = cell.formattedValue || '';
  const textUrlMatch = formatted.match(/https?:\/\/[^\s]+/i);
  if (textUrlMatch) return textUrlMatch[0].trim();
  return '';
}

function getCellText(cell?: SheetCellData): string {
  if (!cell) return '';
  if (typeof cell.formattedValue === 'string') return cell.formattedValue.trim();
  if (typeof cell.userEnteredValue?.stringValue === 'string') {
    return cell.userEnteredValue.stringValue.trim();
  }
  if (typeof cell.userEnteredValue?.numberValue === 'number') {
    return String(cell.userEnteredValue.numberValue);
  }
  if (typeof cell.userEnteredValue?.boolValue === 'boolean') {
    return cell.userEnteredValue.boolValue ? 'TRUE' : 'FALSE';
  }
  return '';
}

const STOP_TOKENS = new Set([
  'ERPM',
  'RPM',
  'RPH',
  'SRITSAT',
  '2025',
  '2026',
  '2027',
  'TEMPLATE',
  'COPY',
  'OF',
  'USTAZ',
  'USTAZAH',
  'UST',
  'USTZH',
  'CIKGU',
  'CG',
  'TEACHER',
  'TC',
  'PN',
  'PUAN',
  'EN',
  'ENCIK',
  'HJ',
  'HJH',
  'BIN',
  'BINTI',
  'BT',
  'B',
]);

function normalizeName(text: string): string {
  return text
    .toUpperCase()
    .replace(/['`’]/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

function getNameTokens(text: string): string[] {
  return normalizeName(text)
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_TOKENS.has(t) && !/^\d+$/.test(t));
}

function buildStaffRoster(staffList: StaffMember[]): StaffMember[] {
  const byId = new Map<string, StaffMember>();
  for (const seed of INITIAL_STAFF_2027) byId.set(seed.id, { ...seed });
  for (const live of staffList) {
    const prev = byId.get(live.id);
    byId.set(live.id, {
      ...live,
      email: live.email || prev?.email || '',
      phone: live.phone || prev?.phone || '',
    });
  }
  return Array.from(byId.values());
}

function matchTeacherToStaff(
  rawName: string,
  roster: StaffMember[]
): { staff: StaffMember | null; confidence: 'exact' | 'partial' | 'unmatched' } {
  const srcTokens = getNameTokens(rawName);
  const compactSrc = normalizeName(rawName).replace(/\s+/g, '');
  if (!compactSrc || srcTokens.length === 0) {
    return { staff: null, confidence: 'unmatched' };
  }

  const GENERIC = new Set([
    'MUHAMMAD',
    'MUHAMAD',
    'MOHD',
    'MOHAMAD',
    'NUR',
    'NOR',
    'NOOR',
    'NURUL',
    'WAN',
    'ABD',
    'AB',
    'MD',
    'CHE',
    'AHMAD',
  ]);

  let best: StaffMember | null = null;
  let bestScore = 0;

  for (const stf of roster) {
    const staffTokens = getNameTokens(stf.name);
    const compactStaff = normalizeName(stf.name).replace(/\s+/g, '');
    if (compactStaff === compactSrc) {
      return { staff: stf, confidence: 'exact' };
    }

    let score = 0;
    let hits = 0;
    for (const tok of staffTokens) {
      const isGen = GENERIC.has(tok);
      if (srcTokens.includes(tok)) {
        hits += 1;
        score += isGen ? 2 : 10;
      } else if (tok.length >= 4 && compactSrc.includes(tok)) {
        hits += 1;
        score += isGen ? 1 : 8;
      } else if (
        tok.length >= 4 &&
        srcTokens.some((s) => s.length >= 4 && (tok.startsWith(s) || s.startsWith(tok)))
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

  if (best && bestScore >= 12) return { staff: best, confidence: 'exact' };
  if (best && bestScore >= 8) return { staff: best, confidence: 'partial' };
  return { staff: null, confidence: 'unmatched' };
}

function toSafeId(prefix: string, raw: string): string {
  const clean = raw
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 72);
  return `${prefix}${clean || 'GURU'}`.slice(0, 120);
}

function isWeekHeader(headerText: string): string | null {
  const trimmed = headerText.trim().toUpperCase();
  if (!trimmed) return null;

  const mMatch = trimmed.match(/^(?:MINGGU|M|W|WEEK)\s*[-_.:#]?\s*(\d{1,2})\b/);
  if (mMatch) {
    return `Minggu ${Number(mMatch[1])}`;
  }
  return null;
}

function classifyCellCompletion(rawText: string): 'done' | 'pending' | 'empty' {
  const trimmed = rawText.trim();
  if (!trimmed) return 'empty';
  const upper = trimmed.toUpperCase();

  if (
    /^(✓|✔|✅|☑|SIAP|LENGKAP|SELESAI|HANTAR|DIHANTAR|DISEMAK|DISAHKAN|ADA|OK|DONE|YES|YA|TRUE|LULUS|TERKINI|UPDATED|100%)$/.test(
      upper
    ) ||
    upper.includes('LENGKAP') ||
    upper.includes('DISEMAK') ||
    upper.includes('DISAHKAN') ||
    upper.includes('TELAH SIAP') ||
    upper.includes('DAH SIAP') ||
    upper.includes('SUDAH SIAP') ||
    upper.includes('SELESAI') ||
    (upper.includes('SIAP') && !upper.includes('BELUM') && !upper.includes('TIDAK')) ||
    (upper.includes('HANTAR') && !upper.includes('BELUM') && !upper.includes('TIDAK'))
  ) {
    return 'done';
  }

  if (
    /^(✗|✘|❌|✖|✕|X|BELUM|TIDAK|TIADA|KOSONG|NO|FALSE|LEWAT|TERTUNGGAK|0|0%|—|-)$/.test(
      upper
    ) ||
    upper.includes('BELUM') ||
    upper.includes('TIDAK') ||
    upper.includes('TERTUNGGAK') ||
    upper.includes('LEWAT') ||
    upper.includes('TIADA') ||
    upper.includes('MISSING') ||
    upper.includes('PENDING') ||
    upper.includes('GAGAL')
  ) {
    return 'pending';
  }

  // Numeric score/count: > 0 means done (e.g. number of RPH entries), 0 means pending
  if (/^\d+(?:\.\d+)?%?$/.test(upper)) {
    const num = Number.parseFloat(upper);
    return num > 0 ? 'done' : 'pending';
  }

  return 'done';
}

function isNonTeacherRowText(name: string): boolean {
  const upper = name.trim().toUpperCase();
  if (!upper || upper.length < 2) return true;
  if (/^\d+$/.test(upper)) return true;
  if (
    /^(JUMLAH|TOTAL|PERATUS|PURATA|RINGKASAN|RUMUSAN|CATATAN|PETUNJUK|NOTA|NAMA GURU|NAMA|BIL|STATUS|MINGGU|PAUTAN|LINK|DASHBOARD|PEMANTAUAN|SRITSAT|SEKOLAH)/.test(
      upper
    )
  ) {
    return true;
  }
  return false;
}

function parseMissingWeeksText(text: string): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  const upper = cleaned.toUpperCase();
  if (
    /^(TIADA|NONE|0|-|—|LENGKAP|SIAP|SELESAI|NIL|N\/A)$/.test(upper)
  ) {
    return [];
  }

  return cleaned
    .split(/[,;\n/|]+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && part !== '-' && part !== '—')
    .map((part) => {
      const mShort = part.match(/^(?:M|W)\s*(\d{1,2})$/i);
      if (mShort) return `Minggu ${Number(mShort[1])}`;
      if (/^\d{1,2}$/.test(part)) return `Minggu ${Number(part)}`;
      return sanitizeString(part, 40);
    })
    .slice(0, 20);
}

export async function fetchLiveErpmFromSpreadsheet(
  spreadsheetId: string,
  accessToken: string,
  staffList: StaffMember[],
  preferredTabName?: string
): Promise<LiveErpmSheetResult> {
  const meta = await fetchSpreadsheetMetadata(spreadsheetId, accessToken);
  const tabName =
    (preferredTabName && meta.tabs.some((t) => t.title === preferredTabName)
      ? preferredTabName
      : pickDefaultTab(meta.tabs)) || meta.tabs[0]?.title;

  if (!tabName) {
    throw new Error('Tiada tab lembaran ditemui dalam Google Sheets ini.');
  }

  const escapedTab = `'${tabName.replace(/'/g, "''")}'`;
  const range = `${escapedTab}!A1:AZ150`;
  const params = new URLSearchParams({
    ranges: range,
    includeGridData: 'true',
    fields:
      'spreadsheetId,spreadsheetUrl,properties.title,sheets(properties(sheetId,title),data(rowData(values(formattedValue,hyperlink,textFormatRuns(format(link(uri))),userEnteredValue(formulaValue,stringValue,numberValue,boolValue)))))',
  });

  const gridResp = await googleApiJson<SheetGridResponse>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?${params.toString()}`,
    accessToken
  );

  const rawRows = gridResp.sheets?.[0]?.data?.[0]?.rowData || [];
  const roster = buildStaffRoster(staffList);

  // Step 1: Detect header row within first 18 rows
  let headerRowIdx = -1;
  let bestHeaderScore = 0;

  for (let r = 0; r < Math.min(rawRows.length, 18); r++) {
    const cells = rawRows[r]?.values || [];
    let score = 0;
    for (const c of cells) {
      const t = getCellText(c).toUpperCase();
      if (!t) continue;
      if (t.includes('NAMA') && (t.includes('GURU') || t === 'NAMA')) score += 10;
      else if (t === 'GURU' || t.includes('STAF')) score += 6;
      if (t.includes('STATUS') || t.includes('SEMAKAN') || t.includes('KEADAAN')) score += 6;
      if (t.includes('LINK') || t.includes('PAUTAN') || t.includes('FAIL') || t.includes('ERPM') || t.includes('URL')) score += 5;
      if (t === 'BIL' || t === 'BIL.' || t === 'NO' || t === 'NO.') score += 4;
      if (t.includes('MINGGU') || t.includes('TERTUNGGAK') || t.includes('BELUM')) score += 5;
      if (isWeekHeader(t)) score += 3;
    }
    if (score > bestHeaderScore) {
      bestHeaderScore = score;
      headerRowIdx = r;
    }
  }

  // Fallback if no header row was clearly detected
  const headerCells = headerRowIdx >= 0 ? rawRows[headerRowIdx]?.values || [] : [];
  const headerTexts = headerCells.map((c) => getCellText(c));

  let nameCol = -1;
  let linkCol = -1;
  let fileNameCol = -1;
  let statusCol = -1;
  let missingWeeksCol = -1;
  let latestWeekCol = -1;
  const weekCols: Array<{ colIdx: number; label: string }> = [];

  headerTexts.forEach((rawHeader, idx) => {
    const u = rawHeader.trim().toUpperCase();
    if (!u) return;

    const weekLabel = isWeekHeader(u);
    if (weekLabel) {
      weekCols.push({ colIdx: idx, label: weekLabel });
      return;
    }

    if (nameCol === -1 && (u.includes('NAMA') || u === 'GURU' || u.includes('PEGAWAI'))) {
      nameCol = idx;
    }
    if (
      linkCol === -1 &&
      (u.includes('LINK') || u.includes('PAUTAN') || u.includes('URL') || u.includes('SHEET'))
    ) {
      linkCol = idx;
    }
    if (fileNameCol === -1 && (u.includes('FAIL') || u.includes('FILE') || u.includes('DOKUMEN'))) {
      fileNameCol = idx;
    }
    if (
      missingWeeksCol === -1 &&
      ((u.includes('MINGGU') && (u.includes('BELUM') || u.includes('TERTUNGGAK') || u.includes('TIDAK') || u.includes('MISSING'))) ||
        u.includes('TERTUNGGAK'))
    ) {
      missingWeeksCol = idx;
    }
    if (
      latestWeekCol === -1 &&
      u.includes('MINGGU') &&
      (u.includes('SEMASA') || u.includes('TERKINI') || u.includes('AKHIR'))
    ) {
      latestWeekCol = idx;
    }
    if (
      statusCol === -1 &&
      (u.includes('STATUS') || u.includes('SEMAKAN') || u.includes('KEPUTUSAN') || u.includes('SIAP'))
    ) {
      statusCol = idx;
    }
  });

  // Also check sub-header row immediately below headerRowIdx (merged headers often put M1..M42 on row+1)
  let dataStartRow = headerRowIdx >= 0 ? headerRowIdx + 1 : 0;
  if (headerRowIdx >= 0 && headerRowIdx + 1 < rawRows.length && weekCols.length === 0) {
    const subCells = rawRows[headerRowIdx + 1]?.values || [];
    const subWeekCols: Array<{ colIdx: number; label: string }> = [];
    subCells.forEach((c, idx) => {
      const wl = isWeekHeader(getCellText(c));
      if (wl) subWeekCols.push({ colIdx: idx, label: wl });
    });
    if (subWeekCols.length >= 2) {
      weekCols.push(...subWeekCols);
      dataStartRow = headerRowIdx + 2;
    }
  }

  // If nameCol wasn't found via header, infer from rows by looking for staff roster matches
  if (nameCol === -1) {
    const colMatchCounts = new Map<number, number>();
    for (let r = dataStartRow; r < Math.min(rawRows.length, dataStartRow + 40); r++) {
      const cells = rawRows[r]?.values || [];
      cells.forEach((c, idx) => {
        const txt = getCellText(c);
        if (txt.length >= 4 && !/^https?:\/\//i.test(txt)) {
          const m = matchTeacherToStaff(txt, roster);
          if (m.staff) {
            colMatchCounts.set(idx, (colMatchCounts.get(idx) || 0) + 1);
          }
        }
      });
    }
    let topCol = -1;
    let topCount = 0;
    for (const [col, count] of colMatchCounts.entries()) {
      if (count > topCount) {
        topCount = count;
        topCol = col;
      }
    }
    nameCol = topCol >= 0 ? topCol : 1;
  }

  // Determine which week columns are actually active (have at least 1 non-empty value across rows)
  const activeWeekCols = weekCols.filter(({ colIdx }) => {
    for (let r = dataStartRow; r < rawRows.length; r++) {
      const cellVal = getCellText(rawRows[r]?.values?.[colIdx]);
      if (cellVal) return true;
    }
    return false;
  });

  const detectedMode: LiveErpmSheetResult['detectedMode'] =
    activeWeekCols.length > 0
      ? 'weekly_matrix'
      : statusCol >= 0 || missingWeeksCol >= 0
      ? 'status_table'
      : 'generic';

  const parsedRows: LiveErpmParsedRow[] = [];
  const seenKeys = new Set<string>();

  for (let r = dataStartRow; r < rawRows.length; r++) {
    const cells = rawRows[r]?.values || [];
    if (cells.length === 0) continue;

    const rawName = getCellText(cells[nameCol]);
    if (isNonTeacherRowText(rawName)) continue;

    // Collect URLs anywhere in this row (preferring linkCol, then Google Sheets/Drive links)
    let bestUrl = linkCol >= 0 ? extractUrlFromCell(cells[linkCol]) : '';
    let linkLabel = linkCol >= 0 ? getCellText(cells[linkCol]) : '';
    if (!bestUrl) {
      const rowUrls: Array<{ url: string; label: string }> = [];
      for (const cell of cells) {
        const u = extractUrlFromCell(cell);
        if (u) {
          rowUrls.push({ url: u, label: getCellText(cell) });
        }
      }
      const preferred =
        rowUrls.find((item) => item.url.includes('docs.google.com/spreadsheets')) ||
        rowUrls.find((item) => item.url.includes('drive.google.com')) ||
        rowUrls[0];
      if (preferred) {
        bestUrl = preferred.url;
        if (!linkLabel) linkLabel = preferred.label;
      }
    }

    const { staff, confidence } = matchTeacherToStaff(rawName, roster);
    const teacherName = sanitizeString(staff ? staff.name : rawName.toUpperCase(), 120);
    const matchedStaffId = staff
      ? staff.id
      : toSafeId('EXT_', rawName.slice(0, 32));
    const teacherEmail = sanitizeString((staff?.email || '').toLowerCase(), 160);

    // Must either match a known staff OR have a Drive/Sheets link OR have status data (avoids random footer notes)
    const rawStatusCell = statusCol >= 0 ? getCellText(cells[statusCol]) : '';
    const rawMissingCell = missingWeeksCol >= 0 ? getCellText(cells[missingWeeksCol]) : '';
    const hasAnyWeekData = activeWeekCols.some(({ colIdx }) =>
      Boolean(getCellText(cells[colIdx]))
    );
    if (!staff && !bestUrl && !rawStatusCell && !hasAnyWeekData) {
      continue;
    }

    // Derive status & missing weeks
    let missingWeeks: string[] = [];
    let weeklyStatus: ErpmWeeklyStatus = 'Lengkap Sebelum Minggu Baru';
    let latestWeek =
      (latestWeekCol >= 0 ? getCellText(cells[latestWeekCol]) : '') ||
      (activeWeekCols.length > 0
        ? activeWeekCols[activeWeekCols.length - 1].label
        : 'Sesi 2027');

    if (rawMissingCell) {
      missingWeeks = parseMissingWeeksText(rawMissingCell);
    }

    if (activeWeekCols.length > 0) {
      const matrixMissing: string[] = [];
      for (const wk of activeWeekCols) {
        const val = getCellText(cells[wk.colIdx]);
        const cls = classifyCellCompletion(val);
        if (cls === 'pending' || cls === 'empty') {
          matrixMissing.push(wk.label);
        }
      }
      if (missingWeeks.length === 0) {
        missingWeeks = matrixMissing.slice(0, 20);
      }
    }

    if (rawStatusCell) {
      const statusCls = classifyCellCompletion(rawStatusCell);
      if (statusCls === 'pending') {
        weeklyStatus = 'Belum Kemaskini';
        if (missingWeeks.length === 0) {
          missingWeeks = [sanitizeString(latestWeek || 'Minggu Semasa', 40)];
        }
      } else if (rawStatusCell.toUpperCase().includes('SAH') || rawStatusCell.toUpperCase().includes('SEMAK')) {
        weeklyStatus = missingWeeks.length > 0 ? 'Belum Kemaskini' : 'Disemak & Disahkan';
      } else {
        weeklyStatus = missingWeeks.length > 0 ? 'Belum Kemaskini' : 'Lengkap Sebelum Minggu Baru';
      }
    } else if (missingWeeks.length > 0) {
      weeklyStatus = 'Belum Kemaskini';
    } else {
      weeklyStatus = 'Lengkap Sebelum Minggu Baru';
    }

    // Determine fileName
    const explicitFileName = fileNameCol >= 0 ? getCellText(cells[fileNameCol]) : '';
    const cleanLinkLabel =
      linkLabel && !/^https?:\/\//i.test(linkLabel) && !/^(BUKA|LINK|CLICK|KLIK|OPEN|VIEW)$/i.test(linkLabel)
        ? linkLabel
        : '';
    const derivedFileName = sanitizeString(
      explicitFileName || cleanLinkLabel || `ERPM_2027_${teacherName}`,
      160
    );

    const sheetDocId = toSafeId(
      'ERPM27_',
      staff ? staff.id : `${r + 1}_${teacherName.slice(0, 28)}`
    );
    if (seenKeys.has(sheetDocId)) continue;
    seenKeys.add(sheetDocId);

    parsedRows.push({
      key: `${tabName}_${r}_${sheetDocId}`,
      sheetId: sheetDocId,
      rowIndex: r + 1,
      teacherName,
      matchedStaffId,
      teacherEmail,
      matchConfidence: confidence,
      fileName: derivedFileName.length >= 2 ? derivedFileName : 'ERPM_2027',
      url: sanitizeString(bestUrl || meta.spreadsheetUrl, 500),
      weeklyStatus,
      latestWeek: sanitizeString(latestWeek || 'Sesi 2027', 40),
      missingWeeks,
      rawStatusText: rawStatusCell || (missingWeeks.length === 0 ? 'Lengkap' : `${missingWeeks.length} minggu belum siap`),
      selected: true,
    });
  }

  return {
    spreadsheetId: meta.spreadsheetId,
    spreadsheetTitle: meta.title,
    spreadsheetUrl: meta.spreadsheetUrl,
    tabName,
    tabs: meta.tabs,
    detectedMode,
    rows: parsedRows,
    syncedAtIso: new Date().toISOString(),
  };
}

export function buildErpmSheetsFromLiveRows(rows: LiveErpmParsedRow[]): ErpmSheet[] {
  return rows
    .filter((r) => r.selected)
    .map((r) => ({
      id: toSafeId('', r.sheetId),
      staffId: toSafeId('', r.matchedStaffId || 'EXT_GURU'),
      teacherName: sanitizeString(r.teacherName || 'GURU SRITSAT', 120),
      teacherEmail: sanitizeString((r.teacherEmail || '').toLowerCase(), 160),
      fileName: sanitizeString(r.fileName || 'ERPM_2027', 160),
      url: sanitizeString(r.url.length >= 8 ? r.url : 'https://docs.google.com/spreadsheets', 500),
      weeklyStatus: r.weeklyStatus,
      latestWeek: sanitizeString(r.latestWeek || 'Sesi 2027', 40),
      missingWeeks: (r.missingWeeks || []).map((w) => sanitizeString(w, 40)).filter(Boolean).slice(0, 20),
    }));
}

export function areErpmListsEquivalent(a: ErpmSheet[], b: ErpmSheet[]): boolean {
  if (a.length !== b.length) return false;
  const mapA = new Map(a.map((item) => [item.id, item]));
  for (const itemB of b) {
    const itemA = mapA.get(itemB.id);
    if (!itemA) return false;
    if (
      itemA.staffId !== itemB.staffId ||
      itemA.teacherName !== itemB.teacherName ||
      itemA.teacherEmail !== itemB.teacherEmail ||
      itemA.fileName !== itemB.fileName ||
      itemA.url !== itemB.url ||
      itemA.weeklyStatus !== itemB.weeklyStatus ||
      itemA.latestWeek !== itemB.latestWeek ||
      itemA.missingWeeks.join('|') !== itemB.missingWeeks.join('|')
    ) {
      return false;
    }
  }
  return true;
}
