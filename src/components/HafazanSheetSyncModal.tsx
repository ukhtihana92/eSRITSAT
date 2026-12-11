import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { HafazanClass, StaffMember } from '../types';
import { HAFAZAN_MASTER_SHEET } from '../data/seedData';
import {
  clearDriveAccessToken,
  getDriveAccessToken,
  requestDriveAccessToken,
} from '../firebase';
import {
  getHafazanClassTeacherList,
  parsePastedHafazanTeachers,
  syncHafazanTeachersFromGoogleSheet,
  type HafazanClassSyncPreview,
  type MatchedHafazanTeacher,
} from '../utils/hafazanSheetSync';

export interface HafazanClassTeacherUpdatePayload {
  classId: string;
  staffId: string;
  teacherName: string;
  teacherEmail: string;
  teacherNames: string[];
  teacherEmails: string[];
  studentCount?: number;
}

interface HafazanSheetSyncModalProps {
  open: boolean;
  onClose: () => void;
  hafazanClasses: HafazanClass[];
  staffList: StaffMember[];
  initialEditClassId?: string | null;
  onCommitUpdates: (
    updates: HafazanClassTeacherUpdatePayload[],
    syncedAtLabel: string
  ) => Promise<void>;
  isSubmitting: boolean;
}

function buildInitialRows(
  hafazanClasses: HafazanClass[],
  staffList: StaffMember[]
): HafazanClassSyncPreview[] {
  return hafazanClasses.map((cls) => {
    const names = getHafazanClassTeacherList(cls);
    const teachers: MatchedHafazanTeacher[] = names.map((name, idx) => {
      const matched = staffList.find(
        (s) =>
          (idx === 0 && s.id === cls.staffId) ||
          s.name.toLowerCase() === name.toLowerCase()
      );
      return {
        staffId: matched?.id || cls.staffId || 'STF_EXT',
        name: matched?.name || name,
        email: matched?.email?.toLowerCase() || (idx === 0 ? cls.teacherEmail : ''),
        rawText: '',
        confidence: 'exact',
      };
    });

    return {
      classId: cls.id,
      sheetTab: cls.sheetTab,
      className: cls.className,
      currentTeacherName: cls.teacherName,
      currentTeacherNames: names,
      detectedRawText: '',
      detectedSource: 'Rekod semasa portal',
      teachers,
      detectedStudentCount: null,
      hasChange: false,
      selected: false,
    };
  });
}

export const HafazanSheetSyncModal: React.FC<HafazanSheetSyncModalProps> = ({
  open,
  onClose,
  hafazanClasses,
  staffList,
  initialEditClassId = null,
  onCommitUpdates,
  isSubmitting,
}) => {
  const [mode, setMode] = useState<'google_sheet' | 'paste'>('google_sheet');
  const [sheetUrl, setSheetUrl] = useState(HAFAZAN_MASTER_SHEET.url);
  const [pasteText, setPasteText] = useState('');
  const [rows, setRows] = useState<HafazanClassSyncPreview[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [scanSummary, setScanSummary] = useState('');
  const [syncedAtLabel, setSyncedAtLabel] = useState('');
  const [updateStudentCounts, setUpdateStudentCounts] = useState(false);

  useEffect(() => {
    if (open) {
      setRows(buildInitialRows(hafazanClasses, staffList));
      setErrorMsg('');
      setScanSummary('');
      setSyncedAtLabel('');
      setPasteText('');
      setMode('google_sheet');
    }
  }, [open, hafazanClasses, staffList]);

  const sortedStaff = useMemo(
    () => [...staffList].sort((a, b) => a.name.localeCompare(b.name)),
    [staffList]
  );

  if (!open) return null;

  const displayedRows = initialEditClassId
    ? rows.filter((r) => r.classId === initialEditClassId)
    : rows;

  const selectedCount = rows.filter((r) => r.selected).length;
  const changedCount = rows.filter((r) => r.hasChange).length;

  const handleScanGoogleSheet = async () => {
    setErrorMsg('');
    setIsScanning(true);
    try {
      let token = getDriveAccessToken();
      if (!token) {
        token = await requestDriveAccessToken();
      }

      try {
        const result = await syncHafazanTeachersFromGoogleSheet({
          sheetUrlOrId: sheetUrl,
          accessToken: token,
          existingClasses: hafazanClasses,
          staffList,
        });
        setRows(result.rows);
        setSyncedAtLabel(result.syncedAtLabel);
        const diffCount = result.rows.filter((r) => r.hasChange).length;
        setScanSummary(
          `Berjaya imbas ${result.scannedTabCount} tab dari "${result.spreadsheetTitle}" · ${diffCount} kelas mempunyai perubahan guru.`
        );
      } catch (innerErr) {
        const msg = innerErr instanceof Error ? innerErr.message : String(innerErr);
        if (msg === 'AUTH_EXPIRED' || msg === 'SCOPE_MISSING') {
          clearDriveAccessToken();
          const freshToken = await requestDriveAccessToken();
          const retryResult = await syncHafazanTeachersFromGoogleSheet({
            sheetUrlOrId: sheetUrl,
            accessToken: freshToken,
            existingClasses: hafazanClasses,
            staffList,
          });
          setRows(retryResult.rows);
          setSyncedAtLabel(retryResult.syncedAtLabel);
          const diffCount = retryResult.rows.filter((r) => r.hasChange).length;
          setScanSummary(
            `Berjaya imbas ${retryResult.scannedTabCount} tab dari "${retryResult.spreadsheetTitle}" · ${diffCount} kelas mempunyai perubahan guru.`
          );
        } else {
          throw innerErr;
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(
        msg.includes('popup')
          ? 'Tetingkap kebenaran Google ditutup. Sila klik sekali lagi atau gunakan tab "Tampal Pantas".'
          : `Gagal mengimbas Google Sheet: ${msg}`
      );
    } finally {
      setIsScanning(false);
    }
  };

  const handleParsePaste = () => {
    setErrorMsg('');
    if (!pasteText.trim()) {
      setErrorMsg('Sila tampal senarai kelas dan nama guru dari Google Sheet dahulu.');
      return;
    }
    const parsed = parsePastedHafazanTeachers(pasteText, hafazanClasses, staffList);
    setRows(parsed);
    const nowLabel = new Date().toLocaleString('ms-MY', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    setSyncedAtLabel(nowLabel);
    const diffCount = parsed.filter((r) => r.hasChange).length;
    setScanSummary(`Senarai ditampal berjaya diproses · ${diffCount} kelas dikesan berubah.`);
  };

  const updateRowTeachers = (classId: string, nextTeachers: MatchedHafazanTeacher[]) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.classId !== classId) return row;
        const cleanNext = nextTeachers.slice(0, 6);
        const currentJoined = row.currentTeacherNames.join(' / ').toUpperCase();
        const nextJoined = cleanNext.map((t) => t.name).join(' / ').toUpperCase();
        const hasChange = currentJoined !== nextJoined;
        return {
          ...row,
          teachers: cleanNext,
          hasChange,
          selected: true,
        };
      })
    );
  };

  const handleChangeTeacherAtIndex = (
    classId: string,
    teacherIdx: number,
    selectedStaffId: string
  ) => {
    const row = rows.find((r) => r.classId === classId);
    const stf = staffList.find((s) => s.id === selectedStaffId);
    if (!row || !stf) return;

    const updated = [...row.teachers];
    updated[teacherIdx] = {
      staffId: stf.id,
      name: stf.name,
      email: stf.email.toLowerCase(),
      rawText: stf.name,
      confidence: 'exact',
    };
    updateRowTeachers(classId, updated);
  };

  const handleAddExtraTeacher = (classId: string) => {
    const row = rows.find((r) => r.classId === classId);
    if (!row || row.teachers.length >= 6) return;
    const assignedIds = new Set(row.teachers.map((t) => t.staffId));
    const fallbackStaff =
      sortedStaff.find((s) => !assignedIds.has(s.id)) || sortedStaff[0];
    if (!fallbackStaff) return;

    updateRowTeachers(classId, [
      ...row.teachers,
      {
        staffId: fallbackStaff.id,
        name: fallbackStaff.name,
        email: fallbackStaff.email.toLowerCase(),
        rawText: fallbackStaff.name,
        confidence: 'exact',
      },
    ]);
  };

  const handleRemoveTeacherAtIndex = (classId: string, teacherIdx: number) => {
    const row = rows.find((r) => r.classId === classId);
    if (!row || row.teachers.length <= 1) return;
    const updated = row.teachers.filter((_, idx) => idx !== teacherIdx);
    updateRowTeachers(classId, updated);
  };

  const handleCommit = async () => {
    const targetRows = initialEditClassId
      ? rows.filter((r) => r.classId === initialEditClassId)
      : rows.filter((r) => r.selected);

    if (targetRows.length === 0) {
      setErrorMsg('Sila pilih sekurang-kurangnya satu kelas untuk disync ke portal.');
      return;
    }

    const updates: HafazanClassTeacherUpdatePayload[] = targetRows
      .filter((r) => r.teachers.length > 0)
      .map((row) => {
        const uniqueNames: string[] = [];
        const uniqueEmails: string[] = [];
        row.teachers.forEach((t) => {
          if (t.name && !uniqueNames.includes(t.name)) uniqueNames.push(t.name);
          if (t.email && !uniqueEmails.includes(t.email)) uniqueEmails.push(t.email);
        });

        const primary = row.teachers[0];
        return {
          classId: row.classId,
          staffId: primary.staffId || 'STF_EXT',
          teacherName: uniqueNames.join(' / '),
          teacherEmail: primary.email || uniqueEmails[0] || '',
          teacherNames: uniqueNames,
          teacherEmails: uniqueEmails,
          studentCount:
            updateStudentCounts && row.detectedStudentCount !== null
              ? row.detectedStudentCount
              : undefined,
        };
      });

    const stamp =
      syncedAtLabel ||
      new Date().toLocaleString('ms-MY', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

    await onCommitUpdates(updates, stamp);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#041412]/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hafazan-sync-modal-title"
        className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#072420] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-[#E5C17B] shrink-0" />
            <div className="min-w-0">
              <h3
                id="hafazan-sync-modal-title"
                className="font-display font-bold text-base truncate"
              >
                {initialEditClassId
                  ? 'Kemaskini Guru Quran Kelas'
                  : 'Sync Guru Quran dari Google Sheet Hafazan 2027'}
              </h3>
              <p className="text-xs text-emerald-200/75 truncate">
                Imbas tab 1IS–6IK terus daripada Google Sheet rasmi atau kemaskini agihan guru halaqah
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup tetingkap sync hafazan"
            className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Source Selector (only in full sync mode) */}
        {!initialEditClassId && (
          <div className="px-6 py-4 bg-[#F6F9F8] border-b border-slate-200/80 space-y-3 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-200/65 rounded-xl">
                <button
                  type="button"
                  onClick={() => setMode('google_sheet')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    mode === 'google_sheet'
                      ? 'bg-white text-[#072420] shadow-xs'
                      : 'text-slate-600 hover:text-[#072420]'
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#0D6B5F]" />
                  Imbas Google Sheet Rasmi
                </button>
                <button
                  type="button"
                  onClick={() => setMode('paste')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    mode === 'paste'
                      ? 'bg-white text-[#072420] shadow-xs'
                      : 'text-slate-600 hover:text-[#072420]'
                  }`}
                >
                  <ClipboardPaste className="w-3.5 h-3.5 text-[#0D6B5F]" />
                  Tampal Pantas dari Sheet
                </button>
              </div>

              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {changedCount} perubahan dikesan · {selectedCount} kelas dipilih
              </span>
            </div>

            {mode === 'google_sheet' ? (
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="url"
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="Pautan Google Sheet Rekod Hafazan 2027..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                />
                <button
                  type="button"
                  disabled={isScanning}
                  onClick={() => void handleScanGoogleSheet()}
                  className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                  <span>{isScanning ? 'Mengimbas Sheet...' : 'Imbas Sheet Hafazan'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <textarea
                  rows={3}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder={`Salin & tampal lajur Kelas dan Guru dari Google Sheet, contoh:\n1IS\tMOHD EDRUS BIN ABU BAKAR / ZAID BIN ANUAR\n1IK\tNUR INSYIRAH IZZATI BINTI INSA`}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleParsePaste}
                    className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    Proses Senarai Tampalan
                  </button>
                </div>
              </div>
            )}

            {scanSummary && (
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200/80 rounded-xl px-3.5 py-2">
                <CheckCircle2 className="w-4 h-4 text-[#0D6B5F] shrink-0" />
                <span>{scanSummary}</span>
              </div>
            )}

            {errorMsg && (
              <div className="flex items-center gap-2 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200/80 rounded-xl px-3.5 py-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        )}

        {/* Review & Teacher Assignment Table */}
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead className="sticky top-0 bg-white border-b border-slate-200 z-10">
              <tr className="text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                {!initialEditClassId && <th className="py-3 pl-6 pr-2 w-10">Sync</th>}
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4">Guru Semasa (Portal)</th>
                <th className="py-3 px-4">Guru Quran Terlibat (Akan Disimpan)</th>
                <th className="py-3 px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedRows.map((row) => (
                <tr
                  key={row.classId}
                  className={row.hasChange ? 'bg-amber-50/40' : 'hover:bg-[#F7FAF9]'}
                >
                  {!initialEditClassId && (
                    <td className="py-3 pl-6 pr-2 align-top">
                      <input
                        type="checkbox"
                        checked={row.selected}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r) =>
                              r.classId === row.classId
                                ? { ...r, selected: e.target.checked }
                                : r
                            )
                          )
                        }
                        aria-label={`Pilih ${row.sheetTab} untuk sync`}
                        className="w-4 h-4 mt-1 rounded border-slate-300 accent-[#0D6B5F] cursor-pointer"
                      />
                    </td>
                  )}
                  <td className="py-3 px-4 align-top whitespace-nowrap">
                    <div className="font-mono font-bold text-xs text-[#0D6B5F]">
                      {row.sheetTab}
                    </div>
                    <div className="text-xs font-semibold text-slate-700">
                      {row.className}
                    </div>
                  </td>
                  <td className="py-3 px-4 align-top text-xs text-slate-600 max-w-[200px]">
                    <div className="leading-snug">{row.currentTeacherName}</div>
                    {row.detectedRawText && (
                      <div className="text-[11px] text-slate-400 mt-1">
                        Sheet: &ldquo;{row.detectedRawText}&rdquo;
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 align-top space-y-2 min-w-[270px]">
                    {row.teachers.map((t, tIdx) => (
                      <div key={`${row.classId}_${tIdx}`} className="flex items-center gap-1.5">
                        <select
                          aria-label={`Guru Quran ${tIdx + 1} untuk ${row.sheetTab}`}
                          value={
                            sortedStaff.some((s) => s.id === t.staffId) ? t.staffId : ''
                          }
                          onChange={(e) =>
                            handleChangeTeacherAtIndex(row.classId, tIdx, e.target.value)
                          }
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                        >
                          {!sortedStaff.some((s) => s.id === t.staffId) && (
                            <option value="">{t.name} (Dikesan dari Sheet)</option>
                          )}
                          {sortedStaff.map((stf) => (
                            <option key={stf.id} value={stf.id}>
                              {stf.name}
                            </option>
                          ))}
                        </select>
                        {row.teachers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveTeacherAtIndex(row.classId, tIdx)}
                            title="Buang guru ini"
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    {row.teachers.length < 6 && (
                      <button
                        type="button"
                        onClick={() => handleAddExtraTeacher(row.classId)}
                        className="text-[11px] font-semibold text-[#0D6B5F] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Tambah Guru Halaqah ({row.sheetTab})
                      </button>
                    )}
                  </td>
                  <td className="py-3 px-6 align-top text-right whitespace-nowrap">
                    <div
                      className={`text-xs font-semibold ${
                        row.hasChange ? 'text-amber-700' : 'text-slate-400'
                      }`}
                    >
                      {row.hasChange ? 'Berubah' : 'Sama'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {row.detectedSource}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F6F9F8] border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            {!initialEditClassId && rows.some((r) => r.detectedStudentCount !== null) && (
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={updateStudentCounts}
                  onChange={(e) => setUpdateStudentCounts(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 accent-[#0D6B5F]"
                />
                <span>Kemaskini bilangan murid yang dikesan juga</span>
              </label>
            )}
            {!initialEditClassId && (
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <Users className="w-3.5 h-3.5 text-[#0D6B5F]" />
                Menyokong 1 atau lebih Guru Quran bagi setiap kelas
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isSubmitting || (!initialEditClassId && selectedCount === 0)}
              onClick={() => void handleCommit()}
              className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {isSubmitting
                  ? 'Menyimpan...'
                  : initialEditClassId
                  ? 'Simpan Guru Kelas'
                  : `Simpan & Sync (${selectedCount} Kelas)`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
