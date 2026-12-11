import type { ErpmSheet, StaffMember } from '../types';
import { INITIAL_STAFF_2027, sanitizeString } from '../data/seedData';

const FOLDER_MIME = 'application/vnd.google-apps.folder';
const SHORTCUT_MIME = 'application/vnd.google-apps.shortcut';
const SPREADSHEET_MIME = 'application/vnd.google-apps.spreadsheet';

interface DriveApiFile {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  modifiedTime?: string;
  shortcutDetails?: {
    targetId?: string;
    targetMimeType?: string;
  };
  owners?: Array<{
    displayName?: string;
    emailAddress?: string;
  }>;
}

interface DriveApiListResponse {
  files?: DriveApiFile[];
  nextPageToken?: string;
  error?: {
    code?: number;
    message?: string;
  };
}

export interface ScannedFolderSummary {
  folderId: string;
  folderUrl: string;
  folderName: string;
  sourceLabel: string;
  itemCount: number;
  error?: string;
}

export interface ExtractedErpmCandidate {
  key: string;
  sheetId: string;
  driveFileId: string;
  sourceFolderId: string;
  sourceFolderLabel: string;
  sourceFolderName: string;
  subfolderContext: string;
  fileName: string;
  url: string;
  mimeType: string;
  modifiedTime: string;
  ownerEmail: string;
  matchedStaffId: string;
  teacherName: string;
  teacherEmail: string;
  matchConfidence: 'exact' | 'partial' | 'unmatched';
  looksLikeSystemFile: boolean;
  selected: boolean;
}

export interface DriveExtractionResult {
  folders: ScannedFolderSummary[];
  candidates: ExtractedErpmCandidate[];
}

export function extractDriveFolderId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';

  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (folderMatch) return folderMatch[1];

  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (idParamMatch) return idParamMatch[1];

  if (/^[a-zA-Z0-9_-]{10,}$/.test(trimmed)) return trimmed;
  return '';
}

function buildDriveItemUrl(file: DriveApiFile): string {
  if (file.webViewLink && file.webViewLink.startsWith('https://')) {
    return file.webViewLink;
  }
  const targetId =
    file.mimeType === SHORTCUT_MIME && file.shortcutDetails?.targetId
      ? file.shortcutDetails.targetId
      : file.id;
  const targetMime =
    file.mimeType === SHORTCUT_MIME && file.shortcutDetails?.targetMimeType
      ? file.shortcutDetails.targetMimeType
      : file.mimeType;

  if (targetMime === SPREADSHEET_MIME) {
    return `https://docs.google.com/spreadsheets/d/${targetId}/edit`;
  }
  if (targetMime === FOLDER_MIME) {
    return `https://drive.google.com/drive/folders/${targetId}`;
  }
  return `https://drive.google.com/file/d/${targetId}/view`;
}

function toSafeFirestoreId(prefix: string, raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').slice(0, 80);
  return `${prefix}${clean || 'ITEM'}`.slice(0, 120);
}

const STOP_TOKENS = new Set([
  'ERPM',
  'RPM',
  'RPH',
  'SRITSAT',
  '2024',
  '2025',
  '2026',
  '2027',
  '2028',
  'TEMPLATE',
  'COPY',
  'OF',
  'SALINAN',
  'FAIL',
  'FILE',
  'SHEET',
  'SHEETS',
  'REKOD',
  'PENGAJARAN',
  'MINGGUAN',
  'HARIAN',
  'GURU',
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
  'XLSX',
  'XLS',
  'PDF',
  'DOCX',
  'DOC',
  'AKADEMIK',
  'DINIAH',
  'TAHFIZ',
  'LELAKI',
  'PEREMPUAN',
  'SESI',
  'TAHUN',
  'FOLDER',
  'BARU',
  'NEW',
  'FINAL',
  'V1',
  'V2',
]);

function normalizeTextForTokens(text: string): string {
  return text
    .toUpperCase()
    .replace(/\.(XLSX|XLS|PDF|DOCX|DOC|GSHEET|CSV)$/i, '')
    .replace(/['`’]/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

function extractNameTokens(text: string): string[] {
  const normalized = normalizeTextForTokens(text);
  if (!normalized) return [];
  return normalized
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !STOP_TOKENS.has(tok) && !/^\d+$/.test(tok));
}

function deriveTeacherNameFromFile(fileName: string, subfolderContext: string): string {
  const tokens = extractNameTokens(fileName);
  if (tokens.length > 0) {
    return sanitizeString(tokens.join(' '), 120);
  }
  const folderTokens = extractNameTokens(subfolderContext);
  if (folderTokens.length > 0) {
    return sanitizeString(folderTokens.join(' '), 120);
  }
  const fallback = fileName
    .replace(/\.(xlsx|xls|pdf|docx|doc|gsheet|csv)$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toUpperCase();
  return sanitizeString(fallback || 'GURU SRITSAT', 120);
}

function isLikelySystemOrTemplateFile(name: string): boolean {
  const upper = name.toUpperCase();
  if (/\b(DASHBOARD|PANDUAN|MANUAL|CONTOH|MASTER|RUMUSAN|ANALISIS|TAPAK|KOSONG)\b/.test(upper)) {
    return true;
  }
  // A file literally named "TEMPLATE ERPM 2027" with no person name tokens
  if (upper.includes('TEMPLATE') && extractNameTokens(name).length === 0) {
    return true;
  }
  return false;
}

function buildCombinedStaffLookup(staffList: StaffMember[]): StaffMember[] {
  const byId = new Map<string, StaffMember>();
  for (const seed of INITIAL_STAFF_2027) {
    byId.set(seed.id, { ...seed });
  }
  for (const live of staffList) {
    const existing = byId.get(live.id);
    byId.set(live.id, {
      ...live,
      email: live.email || existing?.email || '',
      phone: live.phone || existing?.phone || '',
    });
  }
  return Array.from(byId.values());
}

function matchDriveItemToStaff(
  fileName: string,
  subfolderContext: string,
  ownerEmail: string,
  roster: StaffMember[]
): {
  staff: StaffMember | null;
  confidence: 'exact' | 'partial' | 'unmatched';
} {
  const cleanOwnerEmail = ownerEmail.trim().toLowerCase();
  const combinedSource = `${fileName} ${subfolderContext}`.trim();
  const sourceTokens = extractNameTokens(combinedSource);
  const compactSource = normalizeTextForTokens(combinedSource).replace(/\s+/g, '');

  let bestStaff: StaffMember | null = null;
  let bestScore = 0;

  for (const stf of roster) {
    const staffTokens = extractNameTokens(stf.name);
    const compactStaff = normalizeTextForTokens(stf.name).replace(/\s+/g, '');
    let score = 0;

    // Direct owner email match (helpful when a teacher owns their own sheet)
    if (cleanOwnerEmail && stf.email && stf.email.toLowerCase() === cleanOwnerEmail) {
      // Only add moderate bonus because admin often creates/owns all school templates
      score += 3;
    }

    // Token-level matches
    let matchedTokens = 0;
    for (const stToken of staffTokens) {
      // Ignore super generic first-name tokens as sole match (MUHAMMAD, MOHD, NUR, NOR, ABD)
      const isGenericPrefix = [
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
      ].includes(stToken);

      const exactTokMatch = sourceTokens.some((src) => src === stToken);
      const compactMatch =
        stToken.length >= 4 && compactSource.includes(stToken);
      const reversePrefixMatch =
        stToken.length >= 4 &&
        sourceTokens.some(
          (src) => src.length >= 4 && (stToken.startsWith(src) || src.startsWith(stToken))
        );

      if (exactTokMatch) {
        matchedTokens += 1;
        score += isGenericPrefix ? 2 : 10;
      } else if (compactMatch) {
        matchedTokens += 1;
        score += isGenericPrefix ? 1 : 8;
      } else if (reversePrefixMatch) {
        matchedTokens += 1;
        score += isGenericPrefix ? 1 : 6;
      }
    }

    // Full compact name containment bonus (e.g. MDNOOR -> MDNOORHAZIM)
    if (compactSource.length >= 5) {
      for (const src of sourceTokens) {
        if (src.length >= 5 && compactStaff.includes(src)) {
          score += 5;
        }
      }
    }

    // Penalty if only generic prefix tokens matched (e.g., "MUHAMMAD" alone)
    if (matchedTokens === 1 && score <= 3) {
      score = 0;
    }

    if (score > bestScore) {
      bestScore = score;
      bestStaff = stf;
    }
  }

  if (bestStaff && bestScore >= 12) {
    return { staff: bestStaff, confidence: 'exact' };
  }
  if (bestStaff && bestScore >= 8) {
    return { staff: bestStaff, confidence: 'partial' };
  }
  return { staff: null, confidence: 'unmatched' };
}

async function driveApiFetchJson<T>(url: string, accessToken: string): Promise<T> {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (res.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }

  const data = (await res.json().catch(() => ({}))) as T & {
    error?: { message?: string; code?: number };
  };

  if (!res.ok) {
    const detail = data?.error?.message || `HTTP ${res.status}`;
    throw new Error(detail);
  }
  return data;
}

async function fetchFolderMetadata(
  folderId: string,
  accessToken: string
): Promise<{ id: string; name: string; webViewLink?: string }> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    folderId
  )}?fields=id,name,webViewLink&supportsAllDrives=true`;
  return driveApiFetchJson(url, accessToken);
}

async function listFolderChildren(
  folderId: string,
  accessToken: string
): Promise<DriveApiFile[]> {
  const allFiles: DriveApiFile[] = [];
  let pageToken = '';

  do {
    const q = `'${folderId.replace(/'/g, "\\'")}' in parents and trashed = false`;
    const params = new URLSearchParams({
      q,
      pageSize: '200',
      orderBy: 'name',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
      fields:
        'nextPageToken,files(id,name,mimeType,webViewLink,modifiedTime,shortcutDetails(targetId,targetMimeType),owners(displayName,emailAddress))',
    });
    if (pageToken) {
      params.set('pageToken', pageToken);
    }

    const data = await driveApiFetchJson<DriveApiListResponse>(
      `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
      accessToken
    );

    if (Array.isArray(data.files)) {
      allFiles.push(...data.files);
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken);

  return allFiles;
}

async function collectItemsRecursively(
  folderId: string,
  accessToken: string,
  depth: number,
  subfolderContext: string
): Promise<Array<{ file: DriveApiFile; subfolderContext: string }>> {
  const children = await listFolderChildren(folderId, accessToken);
  const collected: Array<{ file: DriveApiFile; subfolderContext: string }> = [];

  for (const child of children) {
    const effectiveMime =
      child.mimeType === SHORTCUT_MIME
        ? child.shortcutDetails?.targetMimeType || child.mimeType
        : child.mimeType;
    const effectiveId =
      child.mimeType === SHORTCUT_MIME && child.shortcutDetails?.targetId
        ? child.shortcutDetails.targetId
        : child.id;

    if (effectiveMime === FOLDER_MIME && depth < 2) {
      const nextContext = subfolderContext
        ? `${subfolderContext} / ${child.name}`
        : child.name;
      try {
        const nested = await collectItemsRecursively(
          effectiveId,
          accessToken,
          depth + 1,
          nextContext
        );
        if (nested.length > 0) {
          collected.push(...nested);
        } else {
          // Keep empty teacher folder so no teacher is lost
          collected.push({ file: child, subfolderContext });
        }
      } catch {
        // If subfolder cannot be expanded, keep the folder link itself
        collected.push({ file: child, subfolderContext });
      }
    } else {
      collected.push({ file: child, subfolderContext });
    }
  }

  return collected;
}

export async function extractTeachersFromDriveFolders(
  folders: Array<{ label: string; url: string }>,
  accessToken: string,
  staffList: StaffMember[]
): Promise<DriveExtractionResult> {
  const roster = buildCombinedStaffLookup(staffList);
  const summaries: ScannedFolderSummary[] = [];
  const candidates: ExtractedErpmCandidate[] = [];
  const seenFileIds = new Set<string>();

  for (const folder of folders) {
    const folderId = extractDriveFolderId(folder.url);
    if (!folderId) {
      summaries.push({
        folderId: '',
        folderUrl: folder.url,
        folderName: folder.label,
        sourceLabel: folder.label,
        itemCount: 0,
        error: 'Pautan folder Google Drive tidak sah.',
      });
      continue;
    }

    try {
      const meta = await fetchFolderMetadata(folderId, accessToken);
      const items = await collectItemsRecursively(folderId, accessToken, 0, '');

      let addedFromFolder = 0;
      for (const { file, subfolderContext } of items) {
        const dedupId =
          file.mimeType === SHORTCUT_MIME && file.shortcutDetails?.targetId
            ? file.shortcutDetails.targetId
            : file.id;

        if (seenFileIds.has(dedupId)) continue;
        seenFileIds.add(dedupId);

        const ownerEmail = file.owners?.[0]?.emailAddress || '';
        const { staff, confidence } = matchDriveItemToStaff(
          file.name,
          subfolderContext,
          ownerEmail,
          roster
        );

        const looksLikeSystem = isLikelySystemOrTemplateFile(file.name);
        const teacherName = staff
          ? staff.name
          : deriveTeacherNameFromFile(file.name, subfolderContext);
        const matchedStaffId = staff
          ? staff.id
          : toSafeFirestoreId('EXT_', dedupId.slice(0, 24));
        const teacherEmail = staff?.email || ownerEmail || '';
        const displayFileName = subfolderContext
          ? `${file.name} (${subfolderContext})`
          : file.name;

        candidates.push({
          key: `${folderId}_${dedupId}`,
          sheetId: toSafeFirestoreId('ERPM27_', dedupId),
          driveFileId: dedupId,
          sourceFolderId: folderId,
          sourceFolderLabel: folder.label,
          sourceFolderName: meta.name || folder.label,
          subfolderContext,
          fileName: sanitizeString(displayFileName, 160),
          url: sanitizeString(buildDriveItemUrl(file), 500),
          mimeType: file.mimeType,
          modifiedTime: file.modifiedTime || '',
          ownerEmail,
          matchedStaffId,
          teacherName: sanitizeString(teacherName, 120),
          teacherEmail: sanitizeString(teacherEmail.toLowerCase(), 160),
          matchConfidence: confidence,
          looksLikeSystemFile: looksLikeSystem,
          selected: !looksLikeSystem,
        });
        addedFromFolder += 1;
      }

      summaries.push({
        folderId,
        folderUrl: meta.webViewLink || folder.url,
        folderName: meta.name || folder.label,
        sourceLabel: folder.label,
        itemCount: addedFromFolder,
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
        throw err;
      }
      summaries.push({
        folderId,
        folderUrl: folder.url,
        folderName: folder.label,
        sourceLabel: folder.label,
        itemCount: 0,
        error:
          err instanceof Error
            ? err.message
            : 'Tidak dapat membaca folder Google Drive ini.',
      });
    }
  }

  candidates.sort((a, b) => a.teacherName.localeCompare(b.teacherName));
  return { folders: summaries, candidates };
}

export function buildErpmSheetsFromCandidates(
  candidates: ExtractedErpmCandidate[],
  existingSheets: ErpmSheet[]
): ErpmSheet[] {
  const existingByStaffId = new Map<string, ErpmSheet>();
  const existingByName = new Map<string, ErpmSheet>();
  for (const sheet of existingSheets) {
    existingByStaffId.set(sheet.staffId, sheet);
    existingByName.set(sheet.teacherName.trim().toLowerCase(), sheet);
  }

  return candidates
    .filter((c) => c.selected)
    .map((c) => {
      const prev =
        existingByStaffId.get(c.matchedStaffId) ||
        existingByName.get(c.teacherName.trim().toLowerCase());

      const safeStaffId = toSafeFirestoreId('', c.matchedStaffId || c.driveFileId);
      const safeName = sanitizeString(c.teacherName || 'GURU SRITSAT', 120);
      const safeFileName = sanitizeString(c.fileName || safeName, 160);
      const safeUrl = sanitizeString(c.url, 500);

      return {
        id: toSafeFirestoreId('', c.sheetId),
        staffId: safeStaffId.length >= 1 ? safeStaffId : 'EXT_GURU',
        teacherName: safeName.length >= 2 ? safeName : 'GURU SRITSAT',
        teacherEmail: sanitizeString((c.teacherEmail || prev?.teacherEmail || '').toLowerCase(), 160),
        fileName: safeFileName.length >= 2 ? safeFileName : 'ERPM_2027',
        url: safeUrl.length >= 8 ? safeUrl : 'https://drive.google.com',
        weeklyStatus: prev?.weeklyStatus || 'Lengkap Sebelum Minggu Baru',
        latestWeek: sanitizeString(prev?.latestWeek || 'Sesi 2027', 40),
        missingWeeks: Array.isArray(prev?.missingWeeks) ? prev.missingWeeks.slice(0, 20) : [],
      };
    });
}
