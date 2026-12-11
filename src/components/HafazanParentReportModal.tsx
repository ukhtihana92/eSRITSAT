import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Copy,
  Eye,
  FileSpreadsheet,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { HafazanClass } from '../types';
import { HAFAZAN_MASTER_SHEET } from '../data/seedData';
import { getDriveAccessToken, requestDriveAccessToken } from '../firebase';
import {
  buildParentWhatsAppHref,
  buildStudentsFromDataset,
  DEFAULT_PARENT_WHATSAPP_TEMPLATE,
  detectCanonicalMonthName,
  fetchHafazanClassSheetDataset,
  formatReadablePhone,
  MALAY_MONTH_NAMES,
  parsePastedStudentHafazanRows,
  renderParentWhatsAppMessage,
  type HafazanClassSheetDataset,
  type HafazanParentColumnMapping,
  type HafazanStudentReportRow,
} from '../utils/hafazanParentReport';

const TEMPLATE_STORAGE_KEY = 'sritsat_hafazan_parent_wa_template_v2';

interface HafazanParentReportModalProps {
  open: boolean;
  initialClass: HafazanClass | null;
  availableClasses: HafazanClass[];
  currentUserName: string;
  onClose: () => void;
  onPersistSentTracking: (
    cls: HafazanClass,
    payload: {
      parentReportMonth: string;
      parentReportSentKeys: string[];
      parentReportSentCount: number;
      parentReportLastSentAt: string;
    }
  ) => Promise<void>;
}

export const HafazanParentReportModal: React.FC<HafazanParentReportModalProps> = ({
  open,
  initialClass,
  availableClasses,
  currentUserName,
  onClose,
  onPersistSentTracking,
}) => {
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [sourceMode, setSourceMode] = useState<'google_sheet' | 'manual_paste'>('google_sheet');
  const [sheetUrl, setSheetUrl] = useState<string>(HAFAZAN_MASTER_SHEET.url);
  const [pastedText, setPastedText] = useState<string>('');
  const [isLoadingSheet, setIsLoadingSheet] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const [dataset, setDataset] = useState<HafazanClassSheetDataset | null>(null);
  const [selectedTabOverride, setSelectedTabOverride] = useState<string>('');
  const [mapping, setMapping] = useState<HafazanParentColumnMapping>({
    nameCol: 0,
    phoneCol: -1,
    teacherCol: -1,
    achievementCols: [],
    statusCol: -1,
    notesCol: -1,
  });

  // Always-available month selection (Januari..Disember) + year
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('Januari');
  const [selectedYear, setSelectedYear] = useState<string>('2027');
  // Optional manual override for which sheet column to read (-1 = auto sync with selectedMonthKey!)
  const [manualRecordColIndex, setManualRecordColIndex] = useState<number>(-1);

  const [phoneOverrides, setPhoneOverrides] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unsent' | 'sent' | 'no_phone'>('all');
  const [teacherFilter, setTeacherFilter] = useState<string>('ALL');

  const [showColumnSettings, setShowColumnSettings] = useState<boolean>(false);
  const [showTemplateEditor, setShowTemplateEditor] = useState<boolean>(false);
  const [messageTemplate, setMessageTemplate] = useState<string>(() => {
    try {
      return window.localStorage.getItem(TEMPLATE_STORAGE_KEY) || DEFAULT_PARENT_WHATSAPP_TEMPLATE;
    } catch {
      return DEFAULT_PARENT_WHATSAPP_TEMPLATE;
    }
  });

  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [confirmResetMonth, setConfirmResetMonth] = useState<boolean>(false);

  const activeClass = useMemo(() => {
    if (selectedClassId) {
      const hit = availableClasses.find((c) => c.id === selectedClassId);
      if (hit) return hit;
    }
    if (initialClass) {
      return availableClasses.find((c) => c.id === initialClass.id) || initialClass;
    }
    return availableClasses[0] || null;
  }, [availableClasses, initialClass, selectedClassId]);

  const reportMonthLabel = `${selectedMonthKey} ${selectedYear}`.trim();

  // Initialize state whenever modal opens or target class changes
  useEffect(() => {
    if (!open) return;
    const targetCls = initialClass || availableClasses[0] || null;
    if (targetCls) {
      setSelectedClassId(targetCls.id);
      const rawMonth = targetCls.parentReportMonth || targetCls.latestMonth || 'Januari 2027';
      const parsedMonth = detectCanonicalMonthName(rawMonth) || 'Januari';
      const parsedYear = rawMonth.match(/\b(202[5-9]|203\d)\b/)?.[1] || '2027';
      setSelectedMonthKey(parsedMonth);
      setSelectedYear(parsedYear);
    }
    setManualRecordColIndex(-1);
    setErrorMsg('');
    setDataset(null);
    setSelectedTabOverride('');
    setPhoneOverrides({});
    setSearchQuery('');
    setStatusFilter('all');
    setTeacherFilter('ALL');
    setPreviewKey(null);
    setConfirmResetMonth(false);
    setShowColumnSettings(false);
  }, [open, initialClass?.id]);

  // Auto-load from Google Sheet if an active Drive token already exists
  useEffect(() => {
    if (!open || !activeClass || sourceMode !== 'google_sheet') return;
    const token = getDriveAccessToken();
    if (!token) return;
    void loadFromGoogleSheet(activeClass, token, '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeClass?.id]);

  const applyDataset = (nextDataset: HafazanClassSheetDataset) => {
    setDataset(nextDataset);
    setMapping(nextDataset.defaultMapping);
    setManualRecordColIndex(-1);
    setSelectedTabOverride(nextDataset.tabTitle);
    setTeacherFilter('ALL');
    setPreviewKey(null);

    if (nextDataset.defaultMonthKey) {
      setSelectedMonthKey(nextDataset.defaultMonthKey);
    }
    if (nextDataset.detectedYear) {
      setSelectedYear(nextDataset.detectedYear);
    }
  };

  const loadFromGoogleSheet = async (
    cls: HafazanClass,
    existingToken?: string | null,
    preferredTab?: string
  ) => {
    setErrorMsg('');
    setIsLoadingSheet(true);
    try {
      let token = existingToken || getDriveAccessToken();
      if (!token) {
        token = await requestDriveAccessToken();
      }
      const fetched = await fetchHafazanClassSheetDataset({
        sheetUrlOrId: sheetUrl,
        accessToken: token,
        hafazanClass: cls,
        preferredTabTitle: preferredTab || undefined,
      });
      applyDataset(fetched);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'AUTH_EXPIRED' || msg === 'SCOPE_MISSING') {
        try {
          const freshToken = await requestDriveAccessToken();
          const fetched = await fetchHafazanClassSheetDataset({
            sheetUrlOrId: sheetUrl,
            accessToken: freshToken,
            hafazanClass: cls,
            preferredTabTitle: preferredTab || undefined,
          });
          applyDataset(fetched);
        } catch (retryErr) {
          setErrorMsg(
            retryErr instanceof Error
              ? retryErr.message
              : 'Gagal mendapatkan kebenaran akses Google Sheet.'
          );
        }
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setIsLoadingSheet(false);
    }
  };

  const handleProcessPasted = () => {
    if (!activeClass) return;
    setErrorMsg('');
    if (!pastedText.trim()) {
      setErrorMsg('Sila tampal jadual murid daripada Google Sheet terlebih dahulu.');
      return;
    }
    const parsed = parsePastedStudentHafazanRows(pastedText, activeClass);
    if (parsed.studentRawRows.length === 0) {
      setErrorMsg(
        'Tiada baris nama murid dikesan. Pastikan setiap baris mengandungi Nama Murid, No. Waris dan Rekod Hafazan.'
      );
      return;
    }
    applyDataset(parsed);
  };

  const handleTemplateChange = (next: string) => {
    setMessageTemplate(next);
    try {
      window.localStorage.setItem(TEMPLATE_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  };

  // Active month group matched in the loaded Google Sheet (if the sheet has month columns)
  const activeMonthGroup = useMemo(() => {
    if (!dataset) return null;
    return dataset.monthGroups.find((g) => g.monthKey === selectedMonthKey) || null;
  }, [dataset, selectedMonthKey]);

  // Describe which Google Sheet column(s) currently feed {PENCAPAIAN} for total transparency
  const activeSourceColumnDescription = useMemo(() => {
    if (!dataset) return '';
    if (manualRecordColIndex >= 0) {
      const col = dataset.columns.find((c) => c.index === manualRecordColIndex);
      return col ? `Lajur ${col.letter} (${col.label})` : '';
    }
    if (activeMonthGroup) {
      const labels = activeMonthGroup.achievementCols
        .map((idx) => dataset.columns.find((c) => c.index === idx))
        .filter(Boolean)
        .map((c) => `${c!.letter}: ${c!.label}`);
      return labels.join(' + ');
    }
    if (mapping.achievementCols.length > 0) {
      const labels = mapping.achievementCols
        .map((idx) => dataset.columns.find((c) => c.index === idx))
        .filter(Boolean)
        .map((c) => `${c!.letter}: ${c!.label}`);
      return labels.join(' + ');
    }
    return 'Tiada lajur rekod dikesan';
  }, [dataset, manualRecordColIndex, activeMonthGroup, mapping.achievementCols]);

  // Sent keys from Firestore for the currently selected reportMonthLabel
  const sentKeysSet = useMemo(() => {
    if (!activeClass) return new Set<string>();
    const storedMonth = (activeClass.parentReportMonth || '').trim().toLowerCase();
    const currentMonth = reportMonthLabel.trim().toLowerCase();
    if (
      storedMonth &&
      storedMonth === currentMonth &&
      Array.isArray(activeClass.parentReportSentKeys)
    ) {
      return new Set(activeClass.parentReportSentKeys);
    }
    return new Set<string>();
  }, [activeClass, reportMonthLabel]);

  const students = useMemo<HafazanStudentReportRow[]>(() => {
    if (!dataset) return [];
    return buildStudentsFromDataset({
      dataset,
      mapping,
      selectedMonthKey,
      manualRecordColIndex,
      phoneOverrides,
    });
  }, [dataset, mapping, selectedMonthKey, manualRecordColIndex, phoneOverrides]);

  const distinctTeachers = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.halaqahTeacher) set.add(s.halaqahTeacher);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (teacherFilter !== 'ALL' && s.halaqahTeacher !== teacherFilter) return false;
      const isSent = sentKeysSet.has(s.key);
      if (statusFilter === 'sent' && !isSent) return false;
      if (statusFilter === 'unsent' && isSent) return false;
      if (statusFilter === 'no_phone' && Boolean(s.waPhone)) return false;
      if (!q) return true;
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.achievement.toLowerCase().includes(q) ||
        s.rawPhone.toLowerCase().includes(q) ||
        s.halaqahTeacher.toLowerCase().includes(q)
      );
    });
  }, [students, searchQuery, statusFilter, teacherFilter, sentKeysSet]);

  const totalCount = students.length;
  const withPhoneCount = students.filter((s) => Boolean(s.waPhone)).length;
  const sentCount = students.filter((s) => sentKeysSet.has(s.key)).length;
  const unsentCount = Math.max(0, totalCount - sentCount);
  const missingPhoneCount = Math.max(0, totalCount - withPhoneCount);

  const persistSentKeys = async (nextKeys: string[], trackKey: string) => {
    if (!activeClass) return;
    setSavingKey(trackKey);
    try {
      const deduped = Array.from(new Set(nextKeys)).slice(0, 60);
      const nowLabel = new Date().toLocaleString('ms-MY', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      await onPersistSentTracking(activeClass, {
        parentReportMonth: reportMonthLabel.slice(0, 40),
        parentReportSentKeys: deduped,
        parentReportSentCount: deduped.length,
        parentReportLastSentAt: nowLabel.slice(0, 40),
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleMarkSent = (student: HafazanStudentReportRow) => {
    if (sentKeysSet.has(student.key)) return;
    const next = [...Array.from(sentKeysSet), student.key];
    void persistSentKeys(next, student.key);
  };

  const handleToggleSent = (student: HafazanStudentReportRow) => {
    const next = sentKeysSet.has(student.key)
      ? Array.from(sentKeysSet).filter((k) => k !== student.key)
      : [...Array.from(sentKeysSet), student.key];
    void persistSentKeys(next, student.key);
  };

  const handleResetMonthSent = async () => {
    await persistSentKeys([], '__reset__');
    setConfirmResetMonth(false);
  };

  const buildMessageForStudent = (student: HafazanStudentReportRow): string => {
    if (!activeClass) return '';
    return renderParentWhatsAppMessage(messageTemplate, {
      studentName: student.studentName,
      className: `${activeClass.className} (${activeClass.sheetTab})`,
      monthLabel: reportMonthLabel,
      juzukTarget: activeClass.juzukTarget,
      achievement: student.achievement,
      status: student.status,
      teacherName: student.halaqahTeacher || activeClass.teacherName || currentUserName,
      notes: student.notes,
    });
  };

  // Live synced preview message shown inside Template Editor so teacher sees exact live values
  const liveTemplatePreviewText = useMemo(() => {
    if (!activeClass) return '';
    const sample = students[0];
    if (sample) {
      return buildMessageForStudent(sample);
    }
    return renderParentWhatsAppMessage(messageTemplate, {
      studentName: 'AHMAD FAIZ BIN ALI',
      className: `${activeClass.className} (${activeClass.sheetTab})`,
      monthLabel: reportMonthLabel,
      juzukTarget: activeClass.juzukTarget,
      achievement: `${activeClass.juzukTarget} · Muka surat 584`,
      status: 'Capai Target',
      teacherName: activeClass.teacherName || currentUserName,
      notes: 'Bacaan lancar dan tartil',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeClass, students, messageTemplate, reportMonthLabel, currentUserName]);

  const handleCopyMessage = async (student: HafazanStudentReportRow) => {
    const msg = buildMessageForStudent(student);
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedKey(student.key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === student.key ? null : prev));
      }, 2000);
    } catch {
      setErrorMsg('Gagal menyalin teks ke papan keratan pelayar.');
    }
  };

  const handleSwitchClass = (nextClassId: string) => {
    const target = availableClasses.find((c) => c.id === nextClassId);
    if (!target) return;
    setSelectedClassId(target.id);
    setDataset(null);
    setManualRecordColIndex(-1);
    setPhoneOverrides({});
    setPreviewKey(null);
    setErrorMsg('');
    setConfirmResetMonth(false);
    if (sourceMode === 'google_sheet' && getDriveAccessToken()) {
      void loadFromGoogleSheet(target, getDriveAccessToken(), '');
    }
  };

  const handleSelectMonth = (nextMonthKey: string) => {
    setSelectedMonthKey(nextMonthKey);
    // Reset manual column override so the selected month automatically syncs to its Sheet column(s)
    setManualRecordColIndex(-1);
    setConfirmResetMonth(false);
  };

  if (!open || !activeClass) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#051B18]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hafazan-parent-wa-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#072420] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#D4A34A]/20 border border-[#D4A34A]/40 flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4 text-[#F0CF8E]" />
            </div>
            <div className="min-w-0">
              <h3
                id="hafazan-parent-wa-title"
                className="font-display font-bold text-base sm:text-lg truncate"
              >
                Hantar Laporan Hafazan Bulanan ke Waris
              </h3>
              <p className="text-xs text-emerald-200/80 truncate">
                {activeClass.sheetTab} · {activeClass.className} · Sasaran {activeClass.juzukTarget}{' '}
                · Bulan {reportMonthLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {availableClasses.length > 1 && (
              <select
                aria-label="Pilih kelas hafazan"
                value={activeClass.id}
                onChange={(e) => handleSwitchClass(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#E5C17B] cursor-pointer"
              >
                {availableClasses.map((c) => (
                  <option key={c.id} value={c.id} className="text-slate-900">
                    {c.sheetTab} — {c.className}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup tetingkap laporan waris"
              className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Always-Visible Month Selector + Source Controls */}
        <div className="px-6 py-4 bg-[#F6F9F8] border-b border-slate-200/85 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Primary Month & Year Picker — ALWAYS visible & immediately syncs template + Sheet column */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#0D6B5F]/30 shadow-2xs">
                <Calendar className="w-3.5 h-3.5 text-[#0D6B5F] shrink-0" />
                <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                  Bulan Rekod:
                </span>
                <select
                  aria-label="Pilih bulan laporan hafazan"
                  value={selectedMonthKey}
                  onChange={(e) => handleSelectMonth(e.target.value)}
                  className="text-xs font-bold text-[#072420] bg-transparent focus:outline-none cursor-pointer pr-1"
                >
                  {MALAY_MONTH_NAMES.map((mName) => {
                    const grp = dataset?.monthGroups.find((g) => g.monthKey === mName);
                    const suffix = grp
                      ? ` (${grp.filledCount}/${dataset?.studentRawRows.length ?? 0} direkod)`
                      : '';
                    return (
                      <option key={mName} value={mName}>
                        {mName}
                        {suffix}
                      </option>
                    );
                  })}
                </select>
                <select
                  aria-label="Pilih tahun laporan hafazan"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="text-xs font-mono font-bold text-[#0D6B5F] bg-transparent border-l border-slate-200 pl-2 focus:outline-none cursor-pointer"
                >
                  {['2026', '2027', '2028'].map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setSourceMode('google_sheet');
                    setErrorMsg('');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                    sourceMode === 'google_sheet'
                      ? 'bg-white text-[#072420] shadow-xs'
                      : 'text-slate-600 hover:text-[#072420]'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#0D6B5F]" />
                  Google Sheet Live
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSourceMode('manual_paste');
                    setErrorMsg('');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                    sourceMode === 'manual_paste'
                      ? 'bg-white text-[#072420] shadow-xs'
                      : 'text-slate-600 hover:text-[#072420]'
                  }`}
                >
                  <ClipboardPaste className="w-3.5 h-3.5 text-[#0D6B5F]" />
                  Tampal dari Sheet
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTemplateEditor((v) => !v)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  showTemplateEditor
                    ? 'bg-[#072420] text-white border-[#072420]'
                    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                <span>Templat &amp; Pratonton</span>
                {showTemplateEditor ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {dataset && (
                <button
                  type="button"
                  onClick={() => setShowColumnSettings((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    showColumnSettings
                      ? 'bg-[#072420] text-white border-[#072420]'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Lajur Sheet</span>
                </button>
              )}
            </div>
          </div>

          {/* Google Sheet URL + Fetch Row */}
          {sourceMode === 'google_sheet' ? (
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={sheetUrl}
                onChange={(e) => setSheetUrl(e.target.value)}
                placeholder="Pautan Google Sheet Rekod Hafazan SRITSAT 2027"
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 focus:border-[#0D6B5F]"
              />
              {dataset && dataset.availableTabs.length > 1 && (
                <select
                  aria-label="Pilih tab Google Sheet"
                  value={selectedTabOverride}
                  onChange={(e) => {
                    const nextTab = e.target.value;
                    setSelectedTabOverride(nextTab);
                    void loadFromGoogleSheet(activeClass, getDriveAccessToken(), nextTab);
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 cursor-pointer"
                >
                  {dataset.availableTabs.map((t) => (
                    <option key={t} value={t}>
                      Tab: {t}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                disabled={isLoadingSheet}
                onClick={() =>
                  void loadFromGoogleSheet(activeClass, undefined, selectedTabOverride)
                }
                className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {isLoadingSheet ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>
                  {isLoadingSheet
                    ? 'Memuatkan Tab...'
                    : dataset
                    ? `Muat Semula ${activeClass.sheetTab}`
                    : `Muat Murid Tab ${activeClass.sheetTab}`}
                </span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <textarea
                rows={3}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder={`Salin & tampal jadual murid terus dari tab ${activeClass.sheetTab} di Google Sheet (termasuk baris tajuk), contoh:\nNAMA MURID\tNO. WARIS\tJAN\tFEB\tMAC\tCATATAN\nAHMAD FAIZ BIN ALI\t012-3456789\tAn-Naba' ms 582\tAn-Nazi'at ms 584\tAbasa ms 585\tBacaan lancar`}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 focus:border-[#0D6B5F]"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  Menyokong salinan terus dari Google Sheets / Excel (termasuk banyak lajur bulan).
                </span>
                <button
                  type="button"
                  onClick={handleProcessPasted}
                  className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  Proses Senarai Murid
                </button>
              </div>
            </div>
          )}

          {/* Collapsible Template Editor WITH Live Synced Message Preview */}
          {showTemplateEditor && (
            <div className="pt-3 border-t border-slate-200/80 grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#072420]">
                    Edit Templat Mesej WhatsApp
                  </label>
                  <button
                    type="button"
                    onClick={() => handleTemplateChange(DEFAULT_PARENT_WHATSAPP_TEMPLATE)}
                    className="text-[11px] font-semibold text-[#0D6B5F] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Set Semula Asal
                  </button>
                </div>
                <textarea
                  rows={7}
                  value={messageTemplate}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 focus:border-[#0D6B5F]"
                />
                <p className="text-[11px] text-slate-500 font-mono leading-relaxed">
                  Kod automatik: {'{NAMA_MURID}'} · {'{KELAS}'} · {'{BULAN}'} · {'{TARGET_JUZUK}'}{' '}
                  · {'{PENCAPAIAN}'} · {'{STATUS_BARIS}'} · {'{GURU}'} · {'{CATATAN_BARIS}'}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#072420]">
                    Pratonton Sebenar ({reportMonthLabel})
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {students[0] ? `Murid #1: ${students[0].studentName}` : 'Contoh paparan'}
                  </span>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 leading-relaxed bg-white border border-emerald-200/90 rounded-xl p-3.5 max-h-48 overflow-y-auto">
                  {liveTemplatePreviewText}
                </pre>
                {dataset && (
                  <p className="text-[11px] text-slate-500">
                    Sumber rekod bulan ini:{' '}
                    <span className="font-mono font-semibold text-[#0D6B5F]">
                      {activeSourceColumnDescription}
                    </span>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Collapsible Column Mapping Editor */}
          {showColumnSettings && dataset && (
            <div className="pt-3 border-t border-slate-200/80 grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Lajur Nama Murid
                </label>
                <select
                  value={mapping.nameCol}
                  onChange={(e) => setMapping({ ...mapping, nameCol: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  {dataset.columns.map((c) => (
                    <option key={c.index} value={c.index}>
                      {c.letter}: {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Lajur No. Waris
                </label>
                <select
                  value={mapping.phoneCol}
                  onChange={(e) => setMapping({ ...mapping, phoneCol: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  <option value={-1}>— Tiada —</option>
                  {dataset.columns.map((c) => (
                    <option key={c.index} value={c.index}>
                      {c.letter}: {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Lajur Rekod ({selectedMonthKey})
                </label>
                <select
                  value={manualRecordColIndex}
                  onChange={(e) => setManualRecordColIndex(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  <option value={-1}>
                    Auto ikut bulan ({activeMonthGroup ? activeMonthGroup.monthKey : 'Umum'})
                  </option>
                  {dataset.columns.map((c) => (
                    <option key={c.index} value={c.index}>
                      {c.letter}: {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Lajur Status Target
                </label>
                <select
                  value={mapping.statusCol}
                  onChange={(e) => setMapping({ ...mapping, statusCol: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  <option value={-1}>— Auto / Tiada —</option>
                  {dataset.columns.map((c) => (
                    <option key={c.index} value={c.index}>
                      {c.letter}: {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Lajur Catatan Guru
                </label>
                <select
                  value={mapping.notesCol}
                  onChange={(e) => setMapping({ ...mapping, notesCol: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  <option value={-1}>— Auto / Tiada —</option>
                  {dataset.columns.map((c) => (
                    <option key={c.index} value={c.index}>
                      {c.letter}: {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {!dataset ? (
            <div className="py-10 px-6 text-center max-w-lg mx-auto space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-[#0D6B5F] flex items-center justify-center mx-auto">
                <MessageCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h4 className="font-display font-bold text-base text-[#072420]">
                  Sedia Muatkan Rekod {activeClass.className} ({reportMonthLabel})
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Pilih bulan pada <strong>Bulan Rekod</strong> di atas, kemudian klik{' '}
                  <strong>Muat Murid Tab {activeClass.sheetTab}</strong> untuk menarik nama murid,
                  pencapaian hafazan bulan tersebut, dan lajur <strong>NO. WARIS</strong> terus
                  daripada Google Sheet.
                </p>
              </div>
              <div className="text-xs text-slate-500 bg-[#F6F9F8] border border-slate-200/80 rounded-xl p-3.5 text-left space-y-1">
                <div className="font-semibold text-[#072420]">
                  Tip Persediaan Google Sheet (Sekali Sahaja):
                </div>
                <p>
                  Tambah satu lajur bertajuk{' '}
                  <span className="font-mono font-semibold">NO. WARIS</span> dalam tab kelas{' '}
                  <span className="font-mono font-semibold">{activeClass.sheetTab}</span> (contoh:{' '}
                  <span className="font-mono">012-3456789</span>). Bila guru tukar bulan di atas,
                  rekod pencapaian dan templat WhatsApp akan selaras automatik mengikut lajur bulan
                  yang dipilih.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Synced Month Strip + Quick Month Buttons (when Sheet has month columns) */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200/80">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-500">
                      Menghantar rekod <strong className="text-[#072420]">{reportMonthLabel}</strong>
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-mono text-[11px] text-[#0D6B5F]">
                      {activeSourceColumnDescription}
                    </span>
                  </div>

                  {dataset.monthGroups.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      {dataset.monthGroups.map((grp) => {
                        const isActive =
                          manualRecordColIndex === -1 && grp.monthKey === selectedMonthKey;
                        return (
                          <button
                            key={grp.monthKey}
                            type="button"
                            onClick={() => handleSelectMonth(grp.monthKey)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                              isActive
                                ? 'bg-[#072420] text-white'
                                : grp.filledCount > 0
                                ? 'bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-[#0D6B5F]'
                                : 'bg-slate-50 text-slate-400 hover:text-slate-600'
                            }`}
                          >
                            {grp.monthKey.slice(0, 3)}
                            <span className="font-mono tabular-nums ml-1 opacity-75">
                              {grp.filledCount}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Clean Unboxed Quantitative Progress */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-600 shrink-0">
                  <span>
                    <strong className="text-[#072420]">{totalCount}</strong> murid
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>
                    No. Waris:{' '}
                    <strong className="text-[#0D6B5F]">
                      {withPhoneCount}/{totalCount}
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>
                    Dihantar:{' '}
                    <strong className="text-emerald-700">
                      {sentCount}/{totalCount}
                    </strong>
                  </span>
                  {sentCount > 0 && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      {confirmResetMonth ? (
                        <span className="inline-flex items-center gap-1.5 font-sans">
                          <button
                            type="button"
                            onClick={() => void handleResetMonthSent()}
                            className="text-rose-700 font-semibold hover:underline cursor-pointer"
                          >
                            Sahkan Reset
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmResetMonth(false)}
                            className="text-slate-500 hover:underline cursor-pointer"
                          >
                            Batal
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmResetMonth(true)}
                          className="font-sans text-[11px] font-semibold text-slate-500 hover:text-rose-700 cursor-pointer"
                        >
                          Reset Bulan Ini
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Warning if selected month does not have a matching column in the Sheet */}
              {dataset.monthGroups.length > 0 &&
                !activeMonthGroup &&
                manualRecordColIndex === -1 && (
                  <div className="px-4 py-2.5 rounded-xl bg-amber-50/90 border border-amber-200/90 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Tiada lajur khusus bagi bulan <strong>{selectedMonthKey}</strong> dalam tab{' '}
                      <span className="font-mono font-semibold">{dataset.tabTitle}</span>. Pilih
                      bulan yang tersedia di atas atau pilih lajur sumber secara manual di{' '}
                      <strong>Lajur Sheet</strong>.
                    </span>
                  </div>
                )}

              {/* Gentle Missing-Phone Column Tip */}
              {mapping.phoneCol === -1 && (
                <div className="px-4 py-2.5 rounded-xl bg-amber-50/90 border border-amber-200/90 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Lajur <strong>NO. WARIS</strong> belum dikesan dalam tab{' '}
                    <span className="font-mono font-semibold">{dataset.tabTitle}</span>. Anda boleh
                    pilih lajur secara manual di <strong>Lajur Sheet</strong>, isi terus nombor di
                    jadual bawah, atau tambah lajur <span className="font-mono">NO. WARIS</span> di
                    Google Sheet.
                  </span>
                </div>
              )}

              {/* Filter Tabs + Halaqah Teacher Filter + Search */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl self-start">
                    {(
                      [
                        { key: 'all', label: `Semua (${totalCount})` },
                        { key: 'unsent', label: `Belum (${unsentCount})` },
                        { key: 'sent', label: `Dihantar (${sentCount})` },
                        ...(missingPhoneCount > 0
                          ? [{ key: 'no_phone' as const, label: `Tiada No. (${missingPhoneCount})` }]
                          : []),
                      ] as Array<{ key: 'all' | 'unsent' | 'sent' | 'no_phone'; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setStatusFilter(opt.key)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                          statusFilter === opt.key
                            ? 'bg-white text-[#072420] shadow-xs'
                            : 'text-slate-600 hover:text-[#072420]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {distinctTeachers.length > 1 && (
                    <select
                      aria-label="Tapis mengikut Guru Halaqah"
                      value={teacherFilter}
                      onChange={(e) => setTeacherFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <option value="ALL">Semua Guru ({distinctTeachers.length})</option>
                      {distinctTeachers.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama murid atau pencapaian..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 focus:border-[#0D6B5F]"
                  />
                </div>
              </div>

              {/* Student Dispatch Table */}
              <div className="border border-slate-200/90 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                        <th className="py-3 px-3.5 w-10">Bil</th>
                        <th className="py-3 px-3.5">Nama Murid</th>
                        <th className="py-3 px-3.5 w-44">No. Waris (WhatsApp)</th>
                        <th className="py-3 px-3.5">Rekod ({reportMonthLabel})</th>
                        <th className="py-3 px-3.5 w-28">Status</th>
                        <th className="py-3 px-4 text-right">Hantar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 px-4 text-center text-slate-500">
                            Tiada murid sepadan dengan penapis semasa.
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map((student) => {
                          const isSent = sentKeysSet.has(student.key);
                          const messageText = buildMessageForStudent(student);
                          const waHref = buildParentWhatsAppHref(student.waPhone, messageText);
                          const isExpanded = previewKey === student.key;
                          const isCopied = copiedKey === student.key;

                          return (
                            <React.Fragment key={student.key}>
                              <tr
                                className={`transition-colors ${
                                  isSent
                                    ? 'bg-emerald-50/35 hover:bg-emerald-50/55'
                                    : 'hover:bg-[#F7FAF9]'
                                }`}
                              >
                                <td className="py-3 px-3.5 font-mono tabular-nums text-slate-400">
                                  {student.bil}
                                </td>
                                <td className="py-3 px-3.5">
                                  <div className="font-semibold text-[#072420]">
                                    {student.studentName}
                                  </div>
                                  {student.halaqahTeacher && (
                                    <div className="text-[11px] text-slate-500 mt-0.5">
                                      Guru: {student.halaqahTeacher}
                                    </div>
                                  )}
                                </td>
                                <td className="py-3 px-3.5">
                                  {student.waPhone ? (
                                    <div className="flex items-center gap-1.5 font-mono tabular-nums text-slate-700">
                                      <Phone className="w-3 h-3 text-[#0D6B5F] shrink-0" />
                                      <span>{formatReadablePhone(student.rawPhone)}</span>
                                    </div>
                                  ) : (
                                    <input
                                      type="tel"
                                      value={phoneOverrides[student.key] ?? student.rawPhone}
                                      onChange={(e) =>
                                        setPhoneOverrides((prev) => ({
                                          ...prev,
                                          [student.key]: e.target.value,
                                        }))
                                      }
                                      placeholder="Isi 01x-xxxxxxx"
                                      aria-label={`No telefon waris ${student.studentName}`}
                                      className="w-36 px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50/40 text-xs font-mono text-slate-800 placeholder:text-amber-700/60 focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 focus:bg-white"
                                    />
                                  )}
                                </td>
                                <td className="py-3 px-3.5 max-w-xs">
                                  <div className="font-medium text-slate-800 leading-snug">
                                    {student.achievement}
                                  </div>
                                  {(student.status || student.notes) && (
                                    <div className="text-[11px] text-slate-500 mt-0.5">
                                      {[student.status, student.notes].filter(Boolean).join(' · ')}
                                    </div>
                                  )}
                                </td>
                                <td className="py-3 px-3.5 whitespace-nowrap">
                                  <button
                                    type="button"
                                    disabled={savingKey === student.key}
                                    onClick={() => handleToggleSent(student)}
                                    title={
                                      isSent
                                        ? 'Klik untuk tandakan belum dihantar'
                                        : 'Klik untuk tandakan sudah dihantar'
                                    }
                                    className={`inline-flex items-center gap-1 text-xs font-semibold cursor-pointer transition-colors ${
                                      isSent
                                        ? 'text-emerald-700 hover:text-emerald-900'
                                        : 'text-slate-400 hover:text-[#0D6B5F]'
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>{isSent ? 'Dihantar' : 'Belum'}</span>
                                  </button>
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewKey((prev) =>
                                          prev === student.key ? null : student.key
                                        )
                                      }
                                      title="Pratonton mesej WhatsApp"
                                      aria-label={`Pratonton mesej ${student.studentName}`}
                                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                        isExpanded
                                          ? 'bg-[#072420] text-white border-[#072420]'
                                          : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                                      }`}
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => void handleCopyMessage(student)}
                                      title="Salin mesej laporan"
                                      aria-label={`Salin mesej ${student.studentName}`}
                                      className="p-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 transition-colors cursor-pointer"
                                    >
                                      {isCopied ? (
                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                    </button>

                                    {student.waPhone ? (
                                      <a
                                        href={waHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => handleMarkSent(student)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                                          isSent
                                            ? 'bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300'
                                            : 'bg-[#0D6B5F] hover:bg-[#0A544B] text-white shadow-xs'
                                        }`}
                                      >
                                        <MessageCircle className="w-3.5 h-3.5" />
                                        <span>{isSent ? 'Hantar Semula' : 'Hantar WA'}</span>
                                      </a>
                                    ) : (
                                      <span
                                        title="Isi No. Waris dahulu atau klik Salin Mesej"
                                        className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-400 border border-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap select-none"
                                      >
                                        <MessageCircle className="w-3.5 h-3.5" />
                                        <span>Tiada No.</span>
                                      </span>
                                    )}
                                  </div>
                                </td>
                              </tr>

                              {isExpanded && (
                                <tr className="bg-[#F6F9F8]">
                                  <td colSpan={6} className="px-4 py-3 border-t border-slate-200/70">
                                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                      <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 leading-relaxed flex-1 bg-white border border-slate-200/90 rounded-xl p-3.5">
                                        {messageText}
                                      </pre>
                                      <div className="flex sm:flex-col gap-2 shrink-0">
                                        {student.waPhone && (
                                          <a
                                            href={waHref}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={() => handleMarkSent(student)}
                                            className="px-3.5 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                                          >
                                            <MessageCircle className="w-3.5 h-3.5" />
                                            Buka WhatsApp
                                          </a>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => void handleCopyMessage(student)}
                                          className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                                        >
                                          {isCopied ? (
                                            <>
                                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                                              Disalin
                                            </>
                                          ) : (
                                            <>
                                              <Copy className="w-3.5 h-3.5" />
                                              Salin Teks
                                            </>
                                          )}
                                        </button>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#F6F9F8] border-t border-slate-200/85 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500">
            Privasi terjaga: No. telefon waris dibaca terus daripada Google Sheet dan tidak disimpan
            di pangkalan data portal. Hanya status bilangan hantaran disimpan untuk pemantauan.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
