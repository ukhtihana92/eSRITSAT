import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  FolderSync,
  Loader2,
  Radio,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { ErpmSheet, StaffMember } from '../types';
import { ERPM_2027_DRIVE_FOLDERS, INITIAL_STAFF_2027 } from '../data/seedData';
import {
  clearDriveAccessToken,
  getDriveAccessToken,
  requestDriveAccessToken,
} from '../firebase';
import {
  buildErpmSheetsFromCandidates,
  extractTeachersFromDriveFolders,
  type ExtractedErpmCandidate,
  type ScannedFolderSummary,
} from '../utils/driveErpmExtractor';
import {
  buildErpmSheetsFromLiveRows,
  discoverErpmDashboardSpreadsheets,
  extractSpreadsheetId,
  fetchLiveErpmFromSpreadsheet,
  type DiscoveredSpreadsheet,
  type LiveErpmParsedRow,
  type LiveErpmSheetConfig,
  type SpreadsheetTabInfo,
} from '../utils/sheetsErpmLiveFeed';

interface ErpmDriveSyncModalProps {
  open: boolean;
  onClose: () => void;
  staffList: StaffMember[];
  existingSheets: ErpmSheet[];
  liveSheetConfig: LiveErpmSheetConfig | null;
  onSaveLiveSheetConfig: (config: LiveErpmSheetConfig) => void;
  onCommitSheets: (sheets: ErpmSheet[], replaceExisting: boolean) => Promise<void>;
  isSubmitting: boolean;
}

type SyncSourceTab = 'sheets_live' | 'drive_folders';

export const ErpmDriveSyncModal: React.FC<ErpmDriveSyncModalProps> = ({
  open,
  onClose,
  staffList,
  existingSheets,
  liveSheetConfig,
  onSaveLiveSheetConfig,
  onCommitSheets,
  isSubmitting,
}) => {
  const [sourceTab, setSourceTab] = useState<SyncSourceTab>('sheets_live');
  const [needsGoogleAuth, setNeedsGoogleAuth] = useState(() => !getDriveAccessToken());
  const [replaceExisting, setReplaceExisting] = useState(true);

  // Tab 1: Google Sheets Live Feed state
  const [sheetUrlInput, setSheetUrlInput] = useState(liveSheetConfig?.spreadsheetUrl || '');
  const [discoveredSheets, setDiscoveredSheets] = useState<DiscoveredSpreadsheet[]>([]);
  const [activeSheetId, setActiveSheetId] = useState(liveSheetConfig?.spreadsheetId || '');
  const [activeSheetTitle, setActiveSheetTitle] = useState(
    liveSheetConfig?.spreadsheetTitle || ''
  );
  const [activeSheetUrl, setActiveSheetUrl] = useState(liveSheetConfig?.spreadsheetUrl || '');
  const [sheetTabs, setSheetTabs] = useState<SpreadsheetTabInfo[]>([]);
  const [selectedTabName, setSelectedTabName] = useState(liveSheetConfig?.sheetTabName || '');
  const [liveRows, setLiveRows] = useState<LiveErpmParsedRow[]>([]);
  const [detectedMode, setDetectedMode] = useState<'weekly_matrix' | 'status_table' | 'generic'>(
    'generic'
  );
  const [isLoadingSheet, setIsLoadingSheet] = useState(false);
  const [hasLoadedSheet, setHasLoadedSheet] = useState(false);
  const [sheetError, setSheetError] = useState('');

  // Tab 2: 2 Google Drive Folders state
  const [folder1Url, setFolder1Url] = useState(ERPM_2027_DRIVE_FOLDERS[0].url);
  const [folder2Url, setFolder2Url] = useState(ERPM_2027_DRIVE_FOLDERS[1].url);
  const [isScanningFolders, setIsScanningFolders] = useState(false);
  const [hasScannedFolders, setHasScannedFolders] = useState(false);
  const [folderScanError, setFolderScanError] = useState('');
  const [folderSummaries, setFolderSummaries] = useState<ScannedFolderSummary[]>([]);
  const [folderCandidates, setFolderCandidates] = useState<ExtractedErpmCandidate[]>([]);

  const combinedStaff = useMemo(() => {
    const byId = new Map<string, StaffMember>();
    for (const seed of INITIAL_STAFF_2027) byId.set(seed.id, seed);
    for (const live of staffList) {
      const prev = byId.get(live.id);
      byId.set(live.id, {
        ...live,
        email: live.email || prev?.email || '',
        phone: live.phone || prev?.phone || '',
      });
    }
    return Array.from(byId.values()).sort((a, b) => (a.bil || 999) - (b.bil || 999));
  }, [staffList]);

  const ensureGoogleToken = useCallback(async (interactive: boolean): Promise<string | null> => {
    const existing = getDriveAccessToken();
    if (existing) {
      setNeedsGoogleAuth(false);
      return existing;
    }
    if (!interactive) {
      setNeedsGoogleAuth(true);
      return null;
    }
    const fresh = await requestDriveAccessToken();
    setNeedsGoogleAuth(false);
    return fresh;
  }, []);

  const loadSpecificSpreadsheet = useCallback(
    async (
      spreadsheetId: string,
      preferredTab: string | undefined,
      interactive: boolean
    ) => {
      setIsLoadingSheet(true);
      setSheetError('');
      try {
        let token = await ensureGoogleToken(interactive);
        if (!token) {
          setIsLoadingSheet(false);
          return;
        }

        let result;
        try {
          result = await fetchLiveErpmFromSpreadsheet(
            spreadsheetId,
            token,
            combinedStaff,
            preferredTab
          );
        } catch (err) {
          if (
            err instanceof Error &&
            (err.message === 'AUTH_EXPIRED' || err.message === 'SCOPE_MISSING')
          ) {
            clearDriveAccessToken();
            if (!interactive) {
              setNeedsGoogleAuth(true);
              setIsLoadingSheet(false);
              return;
            }
            token = await requestDriveAccessToken();
            setNeedsGoogleAuth(false);
            result = await fetchLiveErpmFromSpreadsheet(
              spreadsheetId,
              token,
              combinedStaff,
              preferredTab
            );
          } else {
            throw err;
          }
        }

        setActiveSheetId(result.spreadsheetId);
        setActiveSheetTitle(result.spreadsheetTitle);
        setActiveSheetUrl(result.spreadsheetUrl);
        setSheetUrlInput(result.spreadsheetUrl);
        setSheetTabs(result.tabs);
        setSelectedTabName(result.tabName);
        setDetectedMode(result.detectedMode);
        setLiveRows(result.rows);
        setHasLoadedSheet(true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('popup-closed-by-user')) {
          setSheetError('Tetingkap pengesahan Google ditutup sebelum selesai.');
        } else if (msg.includes('popup-blocked')) {
          setSheetError('Pelayar menyekat pop-up. Sila benarkan pop-up dan cuba semula.');
        } else {
          setSheetError(msg || 'Gagal membaca data daripada Google Sheets tersebut.');
        }
      } finally {
        setIsLoadingSheet(false);
      }
    },
    [combinedStaff, ensureGoogleToken]
  );

  const discoverAndLoadDashboardSheet = useCallback(
    async (interactive: boolean) => {
      setIsLoadingSheet(true);
      setSheetError('');
      try {
        let token = await ensureGoogleToken(interactive);
        if (!token) {
          setIsLoadingSheet(false);
          return;
        }

        // If user pasted a direct URL/ID, load that directly!
        const pastedId = extractSpreadsheetId(sheetUrlInput);
        if (pastedId) {
          await loadSpecificSpreadsheet(
            pastedId,
            pastedId === activeSheetId ? selectedTabName : undefined,
            interactive
          );
          return;
        }

        let found: DiscoveredSpreadsheet[] = [];
        try {
          found = await discoverErpmDashboardSpreadsheets(token);
        } catch (err) {
          if (
            err instanceof Error &&
            (err.message === 'AUTH_EXPIRED' || err.message === 'SCOPE_MISSING')
          ) {
            clearDriveAccessToken();
            if (!interactive) {
              setNeedsGoogleAuth(true);
              setIsLoadingSheet(false);
              return;
            }
            token = await requestDriveAccessToken();
            setNeedsGoogleAuth(false);
            found = await discoverErpmDashboardSpreadsheets(token);
          } else {
            throw err;
          }
        }

        setDiscoveredSheets(found);

        const targetId = liveSheetConfig?.spreadsheetId || found[0]?.id || '';
        if (!targetId) {
          setSheetError(
            'Tiada fail Google Sheets bernama DASHBOARD ERPM ditemui dalam Drive anda. Sila tampal pautan Google Sheets secara terus di ruangan di atas.'
          );
          setIsLoadingSheet(false);
          return;
        }

        await loadSpecificSpreadsheet(
          targetId,
          targetId === liveSheetConfig?.spreadsheetId
            ? liveSheetConfig?.sheetTabName
            : undefined,
          interactive
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('popup-closed-by-user')) {
          setSheetError('Tetingkap pengesahan Google ditutup sebelum selesai.');
        } else if (msg.includes('popup-blocked')) {
          setSheetError('Pelayar menyekat pop-up. Sila benarkan pop-up dan cuba semula.');
        } else {
          setSheetError(msg || 'Gagal menyambung ke Google Sheets & Google Drive.');
        }
        setIsLoadingSheet(false);
      }
    },
    [
      activeSheetId,
      ensureGoogleToken,
      liveSheetConfig,
      loadSpecificSpreadsheet,
      selectedTabName,
      sheetUrlInput,
    ]
  );

  const runFolderExtraction = useCallback(
    async (interactive: boolean) => {
      setIsScanningFolders(true);
      setFolderScanError('');
      try {
        let token = await ensureGoogleToken(interactive);
        if (!token) {
          setIsScanningFolders(false);
          return;
        }

        const targetFolders = [
          { label: 'Folder e-RPM 2027 (1)', url: folder1Url.trim() },
          { label: 'Folder e-RPM 2027 (2)', url: folder2Url.trim() },
        ].filter((f) => Boolean(f.url));

        if (targetFolders.length === 0) {
          setFolderScanError('Sila masukkan sekurang-kurangnya satu pautan folder Google Drive.');
          setIsScanningFolders(false);
          return;
        }

        let result;
        try {
          result = await extractTeachersFromDriveFolders(targetFolders, token, combinedStaff);
        } catch (err) {
          if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
            clearDriveAccessToken();
            if (!interactive) {
              setNeedsGoogleAuth(true);
              setIsScanningFolders(false);
              return;
            }
            token = await requestDriveAccessToken();
            setNeedsGoogleAuth(false);
            result = await extractTeachersFromDriveFolders(targetFolders, token, combinedStaff);
          } else {
            throw err;
          }
        }

        setFolderSummaries(result.folders);
        setFolderCandidates(result.candidates);
        setHasScannedFolders(true);

        const folderErrors = result.folders.filter((f) => f.error);
        if (folderErrors.length > 0 && result.candidates.length === 0) {
          setFolderScanError(
            `Tidak dapat membaca kandungan folder Drive (${folderErrors
              .map((f) => `${f.sourceLabel}: ${f.error}`)
              .join('; ')}).`
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('popup-closed-by-user')) {
          setFolderScanError('Tetingkap pengesahan Google Drive telah ditutup sebelum selesai.');
        } else if (msg.includes('popup-blocked')) {
          setFolderScanError('Pelayar menyekat pop-up. Sila benarkan pop-up dan cuba semula.');
        } else {
          setFolderScanError(msg || 'Gagal menyambung ke Google Drive. Sila cuba semula.');
        }
      } finally {
        setIsScanningFolders(false);
      }
    },
    [combinedStaff, ensureGoogleToken, folder1Url, folder2Url]
  );

  useEffect(() => {
    if (!open) return;
    const token = getDriveAccessToken();
    setNeedsGoogleAuth(!token);
    if (token && sourceTab === 'sheets_live' && !hasLoadedSheet && !isLoadingSheet) {
      void discoverAndLoadDashboardSheet(false);
    }
  }, [open, sourceTab, hasLoadedSheet, isLoadingSheet, discoverAndLoadDashboardSheet]);

  if (!open) return null;

  const selectedLiveCount = liveRows.filter((r) => r.selected).length;
  const selectedPendingLiveCount = liveRows.filter(
    (r) => r.selected && (r.weeklyStatus === 'Belum Kemaskini' || r.missingWeeks.length > 0)
  ).length;
  const selectedDoneLiveCount = selectedLiveCount - selectedPendingLiveCount;

  const selectedFolderCount = folderCandidates.filter((c) => c.selected).length;
  const activeSelectedCount =
    sourceTab === 'sheets_live' ? selectedLiveCount : selectedFolderCount;

  const updateLiveRowStaff = (key: string, staffId: string) => {
    setLiveRows((prev) =>
      prev.map((row) => {
        if (row.key !== key) return row;
        if (staffId === '__CUSTOM__') {
          return {
            ...row,
            matchedStaffId: `EXT_${row.rowIndex}`,
            matchConfidence: 'unmatched',
          };
        }
        const stf = combinedStaff.find((s) => s.id === staffId);
        if (!stf) return row;
        return {
          ...row,
          sheetId: `ERPM27_${stf.id}`,
          matchedStaffId: stf.id,
          teacherName: stf.name,
          teacherEmail: stf.email || row.teacherEmail,
          matchConfidence: 'exact',
        };
      })
    );
  };

  const updateFolderCandidateStaff = (key: string, staffId: string) => {
    setFolderCandidates((prev) =>
      prev.map((c) => {
        if (c.key !== key) return c;
        if (staffId === '__CUSTOM__') {
          return {
            ...c,
            matchedStaffId: `EXT_${c.driveFileId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24)}`,
            matchConfidence: 'unmatched',
          };
        }
        const stf = combinedStaff.find((s) => s.id === staffId);
        if (!stf) return c;
        return {
          ...c,
          matchedStaffId: stf.id,
          teacherName: stf.name,
          teacherEmail: stf.email || c.teacherEmail,
          matchConfidence: 'exact',
        };
      })
    );
  };

  const handleConfirmSave = async () => {
    if (sourceTab === 'sheets_live') {
      const sheetsToSave = buildErpmSheetsFromLiveRows(liveRows);
      if (sheetsToSave.length === 0) return;
      await onCommitSheets(sheetsToSave, replaceExisting);
      if (activeSheetId) {
        onSaveLiveSheetConfig({
          spreadsheetId: activeSheetId,
          spreadsheetTitle: activeSheetTitle || 'DASHBOARD ERPM 2027',
          spreadsheetUrl:
            activeSheetUrl || `https://docs.google.com/spreadsheets/d/${activeSheetId}/edit`,
          sheetTabName: selectedTabName,
          lastSyncedAt: new Date().toISOString(),
        });
      }
      onClose();
    } else {
      const sheetsToSave = buildErpmSheetsFromCandidates(folderCandidates, existingSheets);
      if (sheetsToSave.length === 0) return;
      await onCommitSheets(sheetsToSave, replaceExisting);
      onClose();
    }
  };

  const googleLogoSvg = (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-slate-50 border border-slate-200 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-slate-200 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
                <Radio className="w-4 h-4" />
                <span>Live Feed Google Sheets &amp; Google Drive · e-RPM 2027</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Sambung Live Feed DASHBOARD ERPM 2027
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal live feed e-RPM"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Source Switcher Tabs */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl self-start">
            <button
              type="button"
              onClick={() => setSourceTab('sheets_live')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                sourceTab === 'sheets_live'
                  ? 'bg-[#0F766E] text-white'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Live Feed Google Sheets (Status Siap/Belum + Link)
            </button>
            <button
              type="button"
              onClick={() => setSourceTab('drive_folders')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                sourceTab === 'drive_folders'
                  ? 'bg-[#0F766E] text-white'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <FolderSync className="w-3.5 h-3.5" />
              Imbas 2 Folder Google Drive 2027
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {sourceTab === 'sheets_live' ? (
            <>
              {/* Google Sheets Live Feed Connector */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
                <div className="flex flex-col md:flex-row md:items-end gap-3">
                  <div className="flex-1 space-y-1">
                    <label className="text-xs font-semibold text-stone-700 block">
                      Pautan Google Sheets DASHBOARD ERPM 2027 (Atau biar kosong untuk cari automatik dalam Google Drive anda)
                    </label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={sheetUrlInput}
                        onChange={(e) => setSheetUrlInput(e.target.value)}
                        placeholder="https://docs.google.com/spreadsheets/d/... (pilihan — auto-cari jika kosong)"
                        className="w-full pl-8 pr-3 py-2.5 rounded-lg border border-slate-200 text-xs font-mono text-stone-800 bg-slate-50/70 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                      />
                    </div>
                  </div>

                  {needsGoogleAuth ? (
                    <button
                      type="button"
                      disabled={isLoadingSheet}
                      onClick={() => void discoverAndLoadDashboardSheet(true)}
                      className="px-4 py-2.5 rounded-xl bg-white hover:bg-stone-50 text-stone-900 border border-stone-300 shadow-2xs text-xs font-semibold inline-flex items-center gap-2.5 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {isLoadingSheet ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" />
                      ) : (
                        googleLogoSvg
                      )}
                      <span>
                        {isLoadingSheet
                          ? 'Menyambung Google Sheets...'
                          : 'Sign in with Google & Cari DASHBOARD ERPM 2027'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isLoadingSheet}
                      onClick={() => void discoverAndLoadDashboardSheet(true)}
                      className="px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {isLoadingSheet ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isLoadingSheet
                          ? 'Menarik Data Live...'
                          : sheetUrlInput.trim()
                          ? 'Baca Live Feed Sheet Ini'
                          : 'Cari Automatik & Tarik Live Feed'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Discovered Spreadsheets Quick Picker */}
                {discoveredSheets.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <div className="text-[11px] font-semibold text-stone-500">
                      Fail DASHBOARD / ERPM ditemui dalam Google Drive anda (klik untuk tukar):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {discoveredSheets.slice(0, 8).map((item) => {
                        const isSelected = item.id === activeSheetId;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => void loadSpecificSpreadsheet(item.id, undefined, true)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#0F766E] text-white border-[#0F766E]'
                                : 'bg-slate-50 hover:bg-teal-50 text-stone-800 border-slate-200'
                            }`}
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate max-w-[260px]">{item.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Active Spreadsheet & Tab Switcher */}
                {activeSheetId && sheetTabs.length > 0 && (
                  <div className="pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-stone-900">{activeSheetTitle}</span>
                      <a
                        href={activeSheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0F766E] hover:underline inline-flex items-center gap-1 font-semibold"
                      >
                        Buka Sheet <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <label htmlFor="erpm-tab-select" className="font-semibold text-stone-600">
                        Tab Lembaran:
                      </label>
                      <select
                        id="erpm-tab-select"
                        value={selectedTabName}
                        onChange={(e) =>
                          void loadSpecificSpreadsheet(activeSheetId, e.target.value, true)
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-stone-800 font-semibold focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                      >
                        {sheetTabs.map((t) => (
                          <option key={t.sheetId} value={t.title}>
                            {t.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {sheetError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  <span>{sheetError}</span>
                </div>
              )}

              {isLoadingSheet && (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-[#0F766E] mx-auto" />
                  <div className="text-sm font-semibold text-stone-800">
                    Sedang membaca data live daripada Google Sheets...
                  </div>
                  <div className="text-xs text-stone-500">
                    Mengekstrak nama guru, pautan e-RPM, status siap/belum siap dan minggu tertunggak.
                  </div>
                </div>
              )}

              {!isLoadingSheet && hasLoadedSheet && liveRows.length === 0 && !sheetError && (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-stone-600">
                  Tiada baris guru ditemui pada tab <strong>{selectedTabName}</strong>. Cuba pilih
                  tab lain daripada menu <strong>Tab Lembaran</strong> di atas.
                </div>
              )}

              {!isLoadingSheet && liveRows.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs">
                      <span className="font-bold text-stone-900">
                        {liveRows.length} guru diekstrak ({selectedLiveCount} dipilih)
                      </span>
                      <span className="text-stone-400">·</span>
                      <span className="text-emerald-800 font-semibold">
                        {selectedDoneLiveCount} Lengkap
                      </span>
                      <span className="text-stone-400">·</span>
                      <span className="text-red-700 font-semibold">
                        {selectedPendingLiveCount} Belum Siap
                      </span>
                      <span className="text-stone-400">·</span>
                      <span className="text-stone-600">
                        Format:{' '}
                        {detectedMode === 'weekly_matrix'
                          ? 'Matriks Mingguan'
                          : detectedMode === 'status_table'
                          ? 'Jadual Status'
                          : 'Senarai Guru'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setLiveRows((prev) => prev.map((r) => ({ ...r, selected: true })))
                        }
                        className="font-semibold text-[#0F766E] hover:underline cursor-pointer"
                      >
                        Pilih Semua
                      </button>
                      <span className="text-stone-300">|</span>
                      <button
                        type="button"
                        onClick={() =>
                          setLiveRows((prev) => prev.map((r) => ({ ...r, selected: false })))
                        }
                        className="font-semibold text-stone-600 hover:underline cursor-pointer"
                      >
                        Nyahpilih Semua
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-stone-50 border-b border-slate-200 text-stone-600 font-semibold">
                        <tr>
                          <th className="py-2.5 px-3 w-10">Pilih</th>
                          <th className="py-2.5 px-3">Nama Guru</th>
                          <th className="py-2.5 px-3">Status e-RPM (Live)</th>
                          <th className="py-2.5 px-3">Padanan Staf SRITSAT</th>
                          <th className="py-2.5 px-3 text-right">Pautan e-RPM</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {liveRows.map((row) => {
                          const isMatchedInRoster = combinedStaff.some(
                            (s) => s.id === row.matchedStaffId
                          );
                          const isPending =
                            row.weeklyStatus === 'Belum Kemaskini' ||
                            row.missingWeeks.length > 0;

                          return (
                            <tr
                              key={row.key}
                              className={
                                row.selected
                                  ? 'bg-white hover:bg-slate-50'
                                  : 'bg-stone-50/70 opacity-60'
                              }
                            >
                              <td className="py-2.5 px-3 align-top">
                                <input
                                  type="checkbox"
                                  checked={row.selected}
                                  onChange={() =>
                                    setLiveRows((prev) =>
                                      prev.map((r) =>
                                        r.key === row.key
                                          ? { ...r, selected: !r.selected }
                                          : r
                                      )
                                    )
                                  }
                                  aria-label={`Pilih ${row.teacherName}`}
                                  className="w-4 h-4 accent-[#0F766E] cursor-pointer mt-1"
                                />
                              </td>
                              <td className="py-2.5 px-3 align-top min-w-[190px]">
                                <input
                                  type="text"
                                  value={row.teacherName}
                                  onChange={(e) =>
                                    setLiveRows((prev) =>
                                      prev.map((r) =>
                                        r.key === row.key
                                          ? { ...r, teacherName: e.target.value }
                                          : r
                                      )
                                    )
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-semibold text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                                />
                                <div className="text-[11px] font-mono text-stone-500 mt-0.5 truncate max-w-[230px]">
                                  {row.fileName}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 align-top min-w-[180px]">
                                {isPending ? (
                                  <div className="space-y-0.5">
                                    <div className="font-semibold text-red-700">
                                      Belum Siap ({row.missingWeeks.length || 1})
                                    </div>
                                    <div className="text-[11px] text-stone-600">
                                      {row.missingWeeks.length > 0
                                        ? row.missingWeeks.join(', ')
                                        : row.rawStatusText}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="space-y-0.5">
                                    <div className="font-semibold text-emerald-700">
                                      Lengkap ({row.latestWeek})
                                    </div>
                                    <div className="text-[11px] text-stone-500">
                                      {row.rawStatusText}
                                    </div>
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 align-top min-w-[200px]">
                                <select
                                  value={isMatchedInRoster ? row.matchedStaffId : '__CUSTOM__'}
                                  onChange={(e) => updateLiveRowStaff(row.key, e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                                >
                                  <option value="__CUSTOM__">
                                    + Rekod Guru Baharu / Nama Sendiri
                                  </option>
                                  {combinedStaff.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.bil}. {s.name}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-2.5 px-3 align-top text-right whitespace-nowrap">
                                <a
                                  href={row.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-stone-700 font-semibold inline-flex items-center gap-1"
                                >
                                  Buka <ExternalLink className="w-3 h-3" />
                                </a>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Tab 2: 2 Google Drive Folders Extractor */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
                      <span className="inline-flex items-center gap-1.5">
                        <FolderOpen className="w-3.5 h-3.5 text-[#0F766E]" />
                        Pautan Folder e-RPM 2027 (1)
                      </span>
                      <a
                        href={folder1Url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0F766E] hover:underline inline-flex items-center gap-1"
                      >
                        Buka <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <input
                      type="url"
                      value={folder1Url}
                      onChange={(e) => setFolder1Url(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono text-stone-800 bg-slate-50/70 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
                      <span className="inline-flex items-center gap-1.5">
                        <FolderOpen className="w-3.5 h-3.5 text-[#0F766E]" />
                        Pautan Folder e-RPM 2027 (2)
                      </span>
                      <a
                        href={folder2Url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0F766E] hover:underline inline-flex items-center gap-1"
                      >
                        Buka <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <input
                      type="url"
                      value={folder2Url}
                      onChange={(e) => setFolder2Url(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono text-stone-800 bg-slate-50/70 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-stone-500">
                    Imbas terus fail &amp; subfolder guru di dalam kedua-dua folder Google Drive 2027.
                  </div>
                  <button
                    type="button"
                    disabled={isScanningFolders}
                    onClick={() => void runFolderExtraction(true)}
                    className="px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isScanningFolders ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isScanningFolders
                        ? 'Sedang Mengimbas Folder...'
                        : 'Imbas & Ekstrak Kedua-dua Folder'}
                    </span>
                  </button>
                </div>
              </div>

              {folderScanError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  <span>{folderScanError}</span>
                </div>
              )}

              {folderSummaries.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {folderSummaries.map((f) => (
                    <div
                      key={f.folderId || f.sourceLabel}
                      className={`p-3.5 rounded-xl border text-xs flex items-start justify-between gap-3 ${
                        f.error
                          ? 'bg-red-50 border-red-200 text-red-900'
                          : 'bg-white border-slate-200 text-stone-800'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-bold text-stone-900 truncate">{f.folderName}</div>
                        <div className="text-[11px] text-stone-500">{f.sourceLabel}</div>
                        {f.error && <div className="text-red-700 font-medium mt-1">{f.error}</div>}
                      </div>
                      <span className="font-mono font-bold text-sm text-[#0F766E] shrink-0">
                        {f.itemCount} fail
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {!isScanningFolders && hasScannedFolders && folderCandidates.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="font-bold text-stone-900">
                      {folderCandidates.length} fail ditemui · {selectedFolderCount} dipilih
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setFolderCandidates((prev) =>
                            prev.map((c) => ({ ...c, selected: true }))
                          )
                        }
                        className="font-semibold text-[#0F766E] hover:underline cursor-pointer"
                      >
                        Pilih Semua
                      </button>
                      <span className="text-stone-300">|</span>
                      <button
                        type="button"
                        onClick={() =>
                          setFolderCandidates((prev) =>
                            prev.map((c) => ({ ...c, selected: false }))
                          )
                        }
                        className="font-semibold text-stone-600 hover:underline cursor-pointer"
                      >
                        Nyahpilih Semua
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto max-h-[320px] overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-stone-50 border-b border-slate-200 text-stone-600 font-semibold">
                        <tr>
                          <th className="py-2.5 px-3 w-10">Pilih</th>
                          <th className="py-2.5 px-3">Nama Guru</th>
                          <th className="py-2.5 px-3">Padanan Staf</th>
                          <th className="py-2.5 px-3">Fail &amp; Folder</th>
                          <th className="py-2.5 px-3 text-right">Pautan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {folderCandidates.map((cand) => {
                          const isMatchedInRoster = combinedStaff.some(
                            (s) => s.id === cand.matchedStaffId
                          );
                          return (
                            <tr
                              key={cand.key}
                              className={cand.selected ? 'bg-white' : 'bg-stone-50/70 opacity-60'}
                            >
                              <td className="py-2.5 px-3 align-top">
                                <input
                                  type="checkbox"
                                  checked={cand.selected}
                                  onChange={() =>
                                    setFolderCandidates((prev) =>
                                      prev.map((c) =>
                                        c.key === cand.key ? { ...c, selected: !c.selected } : c
                                      )
                                    )
                                  }
                                  className="w-4 h-4 accent-[#0F766E] cursor-pointer mt-1"
                                />
                              </td>
                              <td className="py-2.5 px-3 align-top">
                                <input
                                  type="text"
                                  value={cand.teacherName}
                                  onChange={(e) =>
                                    setFolderCandidates((prev) =>
                                      prev.map((c) =>
                                        c.key === cand.key
                                          ? { ...c, teacherName: e.target.value }
                                          : c
                                      )
                                    )
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-semibold text-stone-900 bg-white"
                                />
                              </td>
                              <td className="py-2.5 px-3 align-top">
                                <select
                                  value={isMatchedInRoster ? cand.matchedStaffId : '__CUSTOM__'}
                                  onChange={(e) =>
                                    updateFolderCandidateStaff(cand.key, e.target.value)
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-stone-800"
                                >
                                  <option value="__CUSTOM__">
                                    + Rekod Guru Baharu / Nama Sendiri
                                  </option>
                                  {combinedStaff.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.bil}. {s.name}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-2.5 px-3 align-top">
                                <div className="font-mono text-[11px] font-semibold text-stone-800">
                                  {cand.fileName}
                                </div>
                                <div className="text-[11px] text-[#0F766E]">
                                  {cand.sourceFolderName}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 align-top text-right">
                                <a
                                  href={cand.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-stone-700 font-semibold inline-flex items-center gap-1"
                                >
                                  Buka <ExternalLink className="w-3 h-3" />
                                </a>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={replaceExisting}
              onChange={(e) => setReplaceExisting(e.target.checked)}
              className="w-4 h-4 accent-[#0F766E] cursor-pointer"
            />
            <span>
              Gantikan senarai e-RPM lama ({existingSheets.length} rekod) dengan data 2027 yang
              dipilih
            </span>
          </label>

          <div className="flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-stone-700 hover:bg-stone-50 text-xs font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isSubmitting || activeSelectedCount === 0}
              onClick={() => void handleConfirmSave()}
              className="px-5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>
                {isSubmitting
                  ? 'Menyimpan ke Firestore...'
                  : sourceTab === 'sheets_live'
                  ? `Aktifkan Live Feed & Simpan ${activeSelectedCount} Guru`
                  : `Simpan ${activeSelectedCount} Guru e-RPM 2027`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
