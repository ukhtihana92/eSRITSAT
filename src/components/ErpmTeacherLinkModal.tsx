import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  Link2,
  Loader2,
  RefreshCw,
  UserPlus,
  X,
} from 'lucide-react';
import type { ErpmSheet, StaffMember } from '../types';
import { INITIAL_STAFF_2027, sanitizeString } from '../data/seedData';
import {
  clearDriveAccessToken,
  getDriveAccessToken,
  requestDriveAccessToken,
} from '../firebase';
import {
  computeWeeklySummaryFromCompleted,
  DEFAULT_ERPM_UNITS,
  deriveStaffUnit,
  extractTeacherWeeklyStatusFromSheet,
  makeSafeSheetDocId,
  parseBulkTeacherLinks,
  resolveSheetCompletedWeeks,
  resolveSheetUnit,
  type BulkParsedTeacherLink,
} from '../utils/individualErpmExtractor';
import { extractSpreadsheetId } from '../utils/sheetsErpmLiveFeed';

interface ErpmTeacherLinkModalProps {
  open: boolean;
  editingSheet: ErpmSheet | null;
  staffList: StaffMember[];
  existingSheets: ErpmSheet[];
  activeWeekNumber: number;
  isSubmitting: boolean;
  onClose: () => void;
  onSaveSingle: (sheet: ErpmSheet) => Promise<void>;
  onSaveBulk: (sheets: ErpmSheet[], extractAfterSave: boolean) => Promise<void>;
  onOpenDriveSync: () => void;
}

export const ErpmTeacherLinkModal: React.FC<ErpmTeacherLinkModalProps> = ({
  open,
  editingSheet,
  staffList,
  existingSheets,
  activeWeekNumber,
  isSubmitting,
  onClose,
  onSaveSingle,
  onSaveBulk,
  onOpenDriveSync,
}) => {
  const roster = staffList.length > 0 ? staffList : INITIAL_STAFF_2027;
  const [mode, setMode] = useState<'single' | 'bulk'>('single');

  // Single teacher form state
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  const [unit, setUnit] = useState('SRITSAT');
  const [sheetUrl, setSheetUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [extractedCompletedWeeks, setExtractedCompletedWeeks] = useState<string[] | null>(null);
  const [extractedNote, setExtractedNote] = useState('');
  const [isTestingSheet, setIsTestingSheet] = useState(false);
  const [formError, setFormError] = useState('');

  // Bulk paste state
  const [bulkText, setBulkText] = useState('');
  const [bulkDefaultUnit, setBulkDefaultUnit] = useState('SRITSAT');
  const [extractAfterBulkSave, setExtractAfterBulkSave] = useState(true);

  useEffect(() => {
    if (!open) return;
    setFormError('');
    setExtractedNote('');

    if (editingSheet) {
      setMode('single');
      setSelectedStaffId(editingSheet.staffId || '');
      setTeacherName(editingSheet.teacherName || '');
      setTeacherEmail(editingSheet.teacherEmail || '');
      setUnit(resolveSheetUnit(editingSheet, roster));
      setSheetUrl(editingSheet.url || '');
      setFileName(editingSheet.fileName || '');
      setExtractedCompletedWeeks(resolveSheetCompletedWeeks(editingSheet, activeWeekNumber));
    } else {
      setMode('single');
      // Default to first staff member not yet having an e-RPM sheet, else first staff
      const existingStaffIds = new Set(existingSheets.map((s) => s.staffId));
      const nextUnlinked = roster.find((stf) => !existingStaffIds.has(stf.id)) || roster[0];
      if (nextUnlinked) {
        setSelectedStaffId(nextUnlinked.id);
        setTeacherName(nextUnlinked.name);
        setTeacherEmail(nextUnlinked.email || '');
        setUnit(deriveStaffUnit(nextUnlinked));
        setFileName(`ERPM_SRITSAT_2027_${nextUnlinked.name.split(' ')[0]}`);
      } else {
        setSelectedStaffId('');
        setTeacherName('');
        setTeacherEmail('');
        setUnit('SRITSAT');
        setFileName('');
      }
      setSheetUrl('');
      setExtractedCompletedWeeks(null);
      setBulkText('');
    }
  }, [open, editingSheet, activeWeekNumber, existingSheets, roster]);

  const parsedBulkRows: BulkParsedTeacherLink[] = useMemo(() => {
    if (!bulkText.trim()) return [];
    return parseBulkTeacherLinks(bulkText, roster, bulkDefaultUnit);
  }, [bulkText, roster, bulkDefaultUnit]);

  if (!open) return null;

  const handleSelectStaff = (staffId: string) => {
    setSelectedStaffId(staffId);
    if (staffId === '__CUSTOM__') {
      setTeacherName('');
      setTeacherEmail('');
      setUnit('SRITSAT');
      return;
    }
    const found = roster.find((s) => s.id === staffId);
    if (found) {
      setTeacherName(found.name);
      setTeacherEmail(found.email || '');
      setUnit(deriveStaffUnit(found));
      if (!fileName || fileName.startsWith('ERPM_SRITSAT_2027_')) {
        setFileName(`ERPM_SRITSAT_2027_${found.name.split(' ')[0]}`);
      }
    }
  };

  const handleTestExtractSingleSheet = async () => {
    setFormError('');
    setExtractedNote('');
    const trimmedUrl = sheetUrl.trim();
    if (!extractSpreadsheetId(trimmedUrl)) {
      setFormError('Sila masukkan pautan Google Sheets yang sah (docs.google.com/spreadsheets/d/...).');
      return;
    }

    setIsTestingSheet(true);
    try {
      let token = getDriveAccessToken();
      if (!token) {
        token = await requestDriveAccessToken();
      }

      let result;
      try {
        result = await extractTeacherWeeklyStatusFromSheet(trimmedUrl, token, activeWeekNumber);
      } catch (err) {
        if (
          err instanceof Error &&
          (err.message === 'AUTH_EXPIRED' || err.message === 'SCOPE_MISSING')
        ) {
          clearDriveAccessToken();
          token = await requestDriveAccessToken();
          result = await extractTeacherWeeklyStatusFromSheet(trimmedUrl, token, activeWeekNumber);
        } else {
          throw err;
        }
      }

      setFileName(result.fileName);
      setSheetUrl(result.url);
      setExtractedCompletedWeeks(result.completedWeeks);
      setExtractedNote(
        `Dibaca terus daripada tab "${result.sourceTabName}" (${result.detectedWeeksCount} minggu dikesan): ${result.completedWeeks.length} minggu SIAP, ${result.missingWeeks.length} minggu belum isi sehingga M${activeWeekNumber}.`
      );
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Gagal membaca Google Sheets ini. Sila pastikan pautan dikongsi dengan akaun Google anda.'
      );
    } finally {
      setIsTestingSheet(false);
    }
  };

  const handleSubmitSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = sanitizeString(teacherName.toUpperCase(), 120);
    const cleanUrl = sanitizeString(sheetUrl, 500);
    if (cleanName.length < 2) {
      setFormError('Sila masukkan nama guru.');
      return;
    }
    if (!/^https?:\/\//i.test(cleanUrl) || cleanUrl.length < 8) {
      setFormError('Sila masukkan pautan Google Sheets yang sah bermula dengan https://');
      return;
    }

    const safeStaffId =
      editingSheet?.staffId ||
      (selectedStaffId && selectedStaffId !== '__CUSTOM__'
        ? selectedStaffId
        : `EXT_${cleanName.replace(/[^A-Z0-9]/g, '').slice(0, 18) || 'GURU'}`);

    const docId = editingSheet?.id || makeSafeSheetDocId(safeStaffId, cleanName);
    const completed = extractedCompletedWeeks ?? [];
    const summary = computeWeeklySummaryFromCompleted(completed, activeWeekNumber);

    const payload: ErpmSheet = {
      id: docId,
      staffId: safeStaffId,
      teacherName: cleanName,
      teacherEmail: sanitizeString(teacherEmail.toLowerCase(), 160),
      unit: sanitizeString(unit.toUpperCase() || 'SRITSAT', 40),
      fileName: sanitizeString(fileName || `ERPM_2027_${cleanName}`, 160),
      url: cleanUrl,
      weeklyStatus: summary.weeklyStatus,
      latestWeek: summary.latestWeek,
      missingWeeks: summary.missingWeeks,
      completedWeeks: summary.completedWeeks,
      lastCheckedAt: extractedNote ? new Date().toISOString() : editingSheet?.lastCheckedAt || '',
    };

    await onSaveSingle(payload);
    onClose();
  };

  const handleSubmitBulk = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (parsedBulkRows.length === 0) {
      setFormError('Sila tampal sekurang-kurangnya satu pautan Google Sheets yang sah.');
      return;
    }

    const existingById = new Map(existingSheets.map((s) => [s.id, s]));
    const existingByStaff = new Map(existingSheets.map((s) => [s.staffId, s]));

    const sheetsToSave: ErpmSheet[] = parsedBulkRows.map((row) => {
      const prev = existingByStaff.get(row.staffId) || existingById.get(row.sheetId);
      const completed = prev ? resolveSheetCompletedWeeks(prev, activeWeekNumber) : [];
      const summary = computeWeeklySummaryFromCompleted(completed, activeWeekNumber);

      return {
        id: prev?.id || row.sheetId,
        staffId: prev?.staffId || row.staffId,
        teacherName: row.teacherName,
        teacherEmail: row.teacherEmail || prev?.teacherEmail || '',
        unit: row.unit,
        fileName: row.fileName,
        url: row.url,
        weeklyStatus: summary.weeklyStatus,
        latestWeek: summary.latestWeek,
        missingWeeks: summary.missingWeeks,
        completedWeeks: summary.completedWeeks,
        lastCheckedAt: prev?.lastCheckedAt || '',
      };
    });

    await onSaveBulk(sheetsToSave, extractAfterBulkSave);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0F766E] text-white flex items-center justify-center shrink-0">
              {editingSheet ? <Link2 className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900">
                {editingSheet
                  ? `Sunting Pautan e-RPM — ${editingSheet.teacherName}`
                  : 'Tambah Guru & Pautan Google Sheet e-RPM 2027'}
              </h3>
              <p className="text-xs text-stone-500">
                Masukkan pautan Google Sheet setiap guru untuk ekstraksi status M1–M44 secara automatik
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/70 hover:text-stone-900 cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher (only when adding new) */}
        {!editingSheet && (
          <div className="px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-stone-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMode('single');
                  setFormError('');
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  mode === 'single'
                    ? 'bg-[#0F766E] text-white shadow-2xs'
                    : 'text-stone-700 hover:text-stone-900'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                Seorang Guru
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('bulk');
                  setFormError('');
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  mode === 'bulk'
                    ? 'bg-[#0F766E] text-white shadow-2xs'
                    : 'text-stone-700 hover:text-stone-900'
                }`}
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                Tampal Banyak Link Sekaligus
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDriveSync();
              }}
              className="text-xs font-semibold text-[#0F766E] hover:text-[#115E59] inline-flex items-center gap-1 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Import dari 2 Folder Drive
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {mode === 'single' ? (
            <form onSubmit={(e) => void handleSubmitSingle(e)} className="space-y-4">
              {!editingSheet && (
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Pilih Guru dari Senarai SRITSAT ({roster.length} Staf)
                  </label>
                  <select
                    value={selectedStaffId}
                    onChange={(e) => handleSelectStaff(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                  >
                    {roster.map((stf) => (
                      <option key={stf.id} value={stf.id}>
                        {stf.bil}. {stf.name} — {stf.position}
                      </option>
                    ))}
                    <option value="__CUSTOM__">+ Masukkan Nama Guru Lain (Manual)</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Nama Guru
                  </label>
                  <input
                    type="text"
                    required
                    value={teacherName}
                    onChange={(e) => setTeacherName(e.target.value)}
                    placeholder="Contoh: MOHD FAKHRUL HAKIMI BIN HAMIDI"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Unit / Bahagian
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                  >
                    {DEFAULT_ERPM_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Pautan Google Sheet e-RPM Guru (Individu)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    required
                    value={sheetUrl}
                    onChange={(e) => setSheetUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="flex-1 px-3 py-2 rounded-lg border border-stone-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                  />
                  <button
                    type="button"
                    disabled={isTestingSheet || !sheetUrl.trim()}
                    onClick={() => void handleTestExtractSingleSheet()}
                    className="px-3.5 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {isTestingSheet ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    {isTestingSheet ? 'Menyemak...' : 'Ekstrak M1–M44'}
                  </button>
                </div>
              </div>

              {extractedNote && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2">
                  <div className="flex items-start gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>{extractedNote}</span>
                  </div>
                  {extractedCompletedWeeks && extractedCompletedWeeks.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {extractedCompletedWeeks.map((wk) => (
                        <span
                          key={wk}
                          className="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-mono text-[10px] font-bold"
                        >
                          {wk} ✓
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Nama Fail Google Sheets
                  </label>
                  <input
                    type="text"
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    placeholder="ERPM_SRITSAT_2027_NAMA"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    E-mel Guru (Pilihan)
                  </label>
                  <input
                    type="email"
                    value={teacherEmail}
                    onChange={(e) => setTeacherEmail(e.target.value)}
                    placeholder="guru@gmail.com"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-stone-700 text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isTestingSheet}
                  className="px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                  )}
                  {editingSheet ? 'Simpan Kemaskini' : 'Simpan Guru ke Matriks'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={(e) => void handleSubmitBulk(e)} className="space-y-4">
              <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200 text-xs text-slate-700 space-y-1">
                <div className="font-semibold text-slate-900">
                  Tampal semua pautan guru sekaligus (satu baris satu guru):
                </div>
                <div className="font-mono text-[11px] text-stone-600">
                  Fakhrul | https://docs.google.com/spreadsheets/d/abc123.../edit
                  <br />
                  Hazirah | https://docs.google.com/spreadsheets/d/xyz789.../edit
                </div>
                <div className="text-[11px] text-stone-500">
                  Boleh juga salin terus 2 lajur (Nama &amp; Pautan) daripada Excel / Google Sheets atau WhatsApp.
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-stone-700">
                  Senarai Nama &amp; Pautan Google Sheets Guru
                </label>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-stone-500">Unit lalai:</span>
                  <select
                    value={bulkDefaultUnit}
                    onChange={(e) => setBulkDefaultUnit(e.target.value)}
                    className="px-2 py-1 rounded-md border border-stone-300 text-xs bg-white font-semibold"
                  >
                    {DEFAULT_ERPM_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <textarea
                rows={7}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'Fakhrul | https://docs.google.com/spreadsheets/d/...\nYusnimasita | https://docs.google.com/spreadsheets/d/...\nHazirah | https://docs.google.com/spreadsheets/d/...'}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />

              {parsedBulkRows.length > 0 && (
                <div className="border border-stone-200 rounded-xl overflow-hidden">
                  <div className="px-3.5 py-2 bg-stone-50 border-b border-stone-200 flex items-center justify-between text-xs">
                    <span className="font-semibold text-stone-800">
                      Pratonton Pautan Dikesan ({parsedBulkRows.length} guru)
                    </span>
                    <span className="text-emerald-700 font-semibold font-mono tabular-nums">
                      {parsedBulkRows.filter((r) => r.matched).length} dipadankan staf SRITSAT
                    </span>
                  </div>
                  <div className="max-h-44 overflow-y-auto divide-y divide-stone-100 text-xs">
                    {parsedBulkRows.map((row) => (
                      <div
                        key={row.key}
                        className="px-3.5 py-2 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-stone-900 truncate">
                            {row.teacherName}
                          </div>
                          <div className="text-[11px] text-stone-500 truncate font-mono">
                            {row.unit} · {row.url}
                          </div>
                        </div>
                        <a
                          href={row.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#0F766E] hover:underline inline-flex items-center gap-1 shrink-0 font-semibold"
                        >
                          Uji <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-stone-700 font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={extractAfterBulkSave}
                  onChange={(e) => setExtractAfterBulkSave(e.target.checked)}
                  className="w-4 h-4 accent-[#0F766E] cursor-pointer"
                />
                <span>
                  Terus ekstrak status SIAP / BELUM ISI (M1–M44) daripada setiap Google Sheet selepas disimpan
                </span>
              </label>

              <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-stone-700 text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || parsedBulkRows.length === 0}
                  className="px-4 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ClipboardPaste className="w-3.5 h-3.5" />
                  )}
                  Simpan {parsedBulkRows.length > 0 ? `${parsedBulkRows.length} Guru` : 'Senarai Guru'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
