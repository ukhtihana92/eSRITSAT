import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Camera,
  Check,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Save,
  Scissors,
  Search,
  Sparkles,
  Undo2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { LeadershipCard, LeadershipFrameStyle, SchoolBranding } from '../types';
import {
  CENTER_LEADER_ID,
  CORE_LEADERSHIP_IDS,
  DEFAULT_SCHOOL_BRANDING,
  sanitizeString,
} from '../data/seedData';
import { compressImageFile, isValidImageUrl } from '../utils/imageUpload';
import { cutoutPortraitFromFile, cutoutPortraitFromUrl } from '../utils/bodyCutout';
import { mergeWithDefaultLineup } from '../utils/localMediaStore';

interface LeadershipEditorModalProps {
  open: boolean;
  onClose: () => void;
  leadershipCards: LeadershipCard[];
  branding: SchoolBranding;
  onSaveAll: (cards: LeadershipCard[], branding: SchoolBranding) => Promise<void>;
  isSubmitting: boolean;
  initialSlotOrder?: number | null;
  isCloudAdmin?: boolean;
}

type GroupFilter = 'all' | 'core' | 'left' | 'right';

function getSlotMeta(card: LeadershipCard): { title: string; badge: string } {
  if (card.id === 'slot_3') {
    return { title: 'Tengah Utama — Guru Besar', badge: 'Teras Tengah' };
  }
  if (card.id === 'slot_2') {
    return { title: 'Kiri Guru Besar — PK HEM & PK KO', badge: 'Teras Kepimpinan' };
  }
  if (card.id === 'slot_4') {
    return { title: 'Kanan Guru Besar — PK Pentadbiran', badge: 'Teras Kepimpinan' };
  }
  if (card.id === 'slot_1') {
    return { title: 'Kiri Teras — Kaunseling & HEM', badge: 'Teras Kepimpinan' };
  }
  if (card.id === 'slot_5') {
    return { title: 'Kanan Teras — PK Tahfiz & Diniah', badge: 'Teras Kepimpinan' };
  }
  if (card.slotOrder <= 9) {
    return { title: `Sayap Kiri · Slot ${card.slotOrder}`, badge: 'Skrol Kiri' };
  }
  return { title: `Sayap Kanan · Slot ${card.slotOrder}`, badge: 'Skrol Kanan' };
}

export const LeadershipEditorModal: React.FC<LeadershipEditorModalProps> = ({
  open,
  onClose,
  leadershipCards,
  branding,
  onSaveAll,
  isSubmitting,
  initialSlotOrder = null,
  isCloudAdmin = false,
}) => {
  const [editorTab, setEditorTab] = useState<'leaders' | 'branding'>('leaders');
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('all');
  const [searchText, setSearchText] = useState('');
  const [autoCutoutOnUpload, setAutoCutoutOnUpload] = useState(true);
  const [draftCards, setDraftCards] = useState<LeadershipCard[]>([]);
  const [draftBranding, setDraftBranding] = useState<SchoolBranding>(DEFAULT_SCHOOL_BRANDING);
  const [undoOriginals, setUndoOriginals] = useState<Record<string, { photoUrl: string; frameStyle: LeadershipFrameStyle }>>({});
  const [busySlotId, setBusySlotId] = useState<string | null>(null);
  const [batchProgress, setBatchProgress] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (!open) return;
    setEditorTab('leaders');
    setSearchText('');
    setGroupFilter('all');
    setDraftCards(mergeWithDefaultLineup(leadershipCards));
    setDraftBranding({
      id: branding.id || 'main',
      schoolName: branding.schoolName || DEFAULT_SCHOOL_BRANDING.schoolName,
      crestUrl: branding.crestUrl || '',
      bannerBgUrl: branding.bannerBgUrl || '',
      published: true,
    });
    setUndoOriginals({});
    setBatchProgress(null);
    setErrorMsg('');

    if (initialSlotOrder) {
      window.setTimeout(() => {
        document
          .getElementById(`leader-slot-editor-${initialSlotOrder}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    }
  }, [open, leadershipCards, branding, initialSlotOrder]);

  const coreIdSet = useMemo(() => new Set<string>(CORE_LEADERSHIP_IDS), []);

  const filteredCards = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return draftCards.filter((card) => {
      const matchGroup =
        groupFilter === 'all'
          ? true
          : groupFilter === 'core'
          ? coreIdSet.has(card.id)
          : groupFilter === 'left'
          ? card.slotOrder <= 9
          : card.slotOrder >= 15;

      const matchQuery =
        !q ||
        card.displayName.toLowerCase().includes(q) ||
        card.roleTitle.toLowerCase().includes(q);

      return matchGroup && matchQuery;
    });
  }, [draftCards, groupFilter, searchText, coreIdSet]);

  if (!open) return null;

  const uploadedCount = draftCards.filter((c) => Boolean(c.photoUrl)).length;

  const updateCard = (slotId: string, patch: Partial<LeadershipCard>) => {
    setDraftCards((prev) =>
      prev.map((card) => (card.id === slotId ? { ...card, ...patch } : card))
    );
  };

  const handleLeaderPhotoUpload = async (
    slotId: string,
    file: File | undefined
  ) => {
    if (!file) return;
    setErrorMsg('');
    setBusySlotId(slotId);
    try {
      if (autoCutoutOnUpload) {
        const rawCompressed = await compressImageFile(file, {
          maxWidth: 440,
          maxHeight: 540,
          maxChars: 310000,
          preserveAlpha: true,
        });
        const cutoutUrl = await cutoutPortraitFromFile(file);
        setUndoOriginals((prev) => ({
          ...prev,
          [slotId]: { photoUrl: rawCompressed, frameStyle: 'framed' },
        }));
        updateCard(slotId, {
          photoUrl: cutoutUrl,
          frameStyle: 'cutout',
        });
      } else {
        const hasAlphaName = file.type === 'image/png' || file.type === 'image/webp';
        const dataUrl = await compressImageFile(file, {
          maxWidth: 420,
          maxHeight: 520,
          maxChars: 300000,
          preserveAlpha: true,
        });
        updateCard(slotId, {
          photoUrl: dataUrl,
          frameStyle: hasAlphaName ? 'cutout' : 'framed',
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat naik gambar.');
    } finally {
      setBusySlotId(null);
    }
  };

  const handleCutoutSingleCard = async (card: LeadershipCard) => {
    if (!card.photoUrl) return;
    setErrorMsg('');
    setBusySlotId(card.id);
    try {
      if (!undoOriginals[card.id]) {
        setUndoOriginals((prev) => ({
          ...prev,
          [card.id]: { photoUrl: card.photoUrl, frameStyle: card.frameStyle },
        }));
      }
      const { dataUrl } = await cutoutPortraitFromUrl(card.photoUrl);
      updateCard(card.id, {
        photoUrl: dataUrl,
        frameStyle: 'cutout',
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : `Gagal memotong gambar ${card.displayName}.`
      );
    } finally {
      setBusySlotId(null);
    }
  };

  const handleUndoSingleCutout = (slotId: string) => {
    const prev = undoOriginals[slotId];
    if (!prev) return;
    updateCard(slotId, {
      photoUrl: prev.photoUrl,
      frameStyle: prev.frameStyle,
    });
    setUndoOriginals((curr) => {
      const next = { ...curr };
      delete next[slotId];
      return next;
    });
  };

  const handleCutoutAllDrafts = async () => {
    const targets = draftCards.filter((c) => Boolean(c.photoUrl));
    if (targets.length === 0) return;

    setErrorMsg('');
    let done = 0;
    const originalsToStore: Record<string, { photoUrl: string; frameStyle: LeadershipFrameStyle }> =
      { ...undoOriginals };

    try {
      for (const card of targets) {
        done += 1;
        setBatchProgress(`Memotong bentuk badan ${done}/${targets.length}...`);
        setBusySlotId(card.id);
        if (!originalsToStore[card.id]) {
          originalsToStore[card.id] = {
            photoUrl: card.photoUrl,
            frameStyle: card.frameStyle,
          };
        }
        try {
          const { dataUrl } = await cutoutPortraitFromUrl(card.photoUrl);
          updateCard(card.id, {
            photoUrl: dataUrl,
            frameStyle: 'cutout',
          });
        } catch {
          // Continue remaining portraits even if a single external URL blocks CORS
        }
      }
      setUndoOriginals(originalsToStore);
    } finally {
      setBusySlotId(null);
      setBatchProgress(null);
    }
  };

  const handleCrestUpload = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg('');
    setBusySlotId('crest');
    try {
      const dataUrl = await compressImageFile(file, {
        maxWidth: 240,
        maxHeight: 240,
        maxChars: 185000,
        preserveAlpha: true,
      });
      setDraftBranding((prev) => ({ ...prev, crestUrl: dataUrl }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat naik lencana sekolah.');
    } finally {
      setBusySlotId(null);
    }
  };

  const handleBannerBgUpload = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg('');
    setBusySlotId('bannerBg');
    try {
      const dataUrl = await compressImageFile(file, {
        maxWidth: 1280,
        maxHeight: 520,
        maxChars: 330000,
        preserveAlpha: false,
      });
      setDraftBranding((prev) => ({ ...prev, bannerBgUrl: dataUrl }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat naik foto bangunan sekolah.');
    } finally {
      setBusySlotId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const sanitizedCards: LeadershipCard[] = [];
    for (const card of draftCards) {
      const cleanName = sanitizeString(card.displayName, 100);
      const cleanRole = sanitizeString(card.roleTitle, 80);
      const cleanUrl = card.photoUrl.trim();
      if (cleanName.length < 2 || cleanRole.length < 2) {
        setErrorMsg(`Sila isi Nama dan Jawatan yang sah untuk Slot ${card.slotOrder}.`);
        return;
      }
      if (!isValidImageUrl(cleanUrl, 350000)) {
        setErrorMsg(
          `Pautan gambar ${cleanName} mesti bermula dengan https:// atau dimuat naik daripada peranti.`
        );
        return;
      }
      sanitizedCards.push({
        ...card,
        displayName: cleanName,
        roleTitle: cleanRole,
        photoUrl: cleanUrl,
        frameStyle: card.frameStyle === 'framed' ? 'framed' : 'cutout',
        published: true,
      });
    }

    const cleanSchoolName = sanitizeString(draftBranding.schoolName, 140);
    if (cleanSchoolName.length < 2) {
      setErrorMsg('Sila masukkan nama sekolah sekurang-kurangnya 2 aksara.');
      return;
    }
    const cleanCrest = draftBranding.crestUrl.trim();
    const cleanBannerBg = draftBranding.bannerBgUrl.trim();
    if (!isValidImageUrl(cleanCrest, 200000)) {
      setErrorMsg('Pautan lencana sekolah tidak sah (guna https:// atau muat naik fail).');
      return;
    }
    if (!isValidImageUrl(cleanBannerBg, 350000)) {
      setErrorMsg('Pautan foto bangunan sekolah tidak sah (guna https:// atau muat naik fail).');
      return;
    }

    await onSaveAll(sanitizedCards, {
      id: 'main',
      schoolName: cleanSchoolName,
      crestUrl: cleanCrest,
      bannerBgUrl: cleanBannerBg,
      published: true,
    });
  };

  const isBusy = isSubmitting || busySlotId !== null || batchProgress !== null;

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      {/* SVG Body-Hugging Solid White Sticker Outline Filter for Live Previews */}
      <svg
        width="0"
        height="0"
        className="w-0 h-0 absolute overflow-hidden pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <filter
            id="sritsat-preview-outline"
            x="-18%"
            y="-18%"
            width="136%"
            height="136%"
            colorInterpolationFilters="sRGB"
          >
            <feMorphology in="SourceAlpha" operator="dilate" radius="3.5" result="dilated" />
            <feGaussianBlur in="dilated" stdDeviation="0.7" result="blurred" />
            <feComponentTransfer in="blurred" result="solidMask">
              <feFuncA type="linear" slope="5" intercept="-1.4" />
            </feComponentTransfer>
            <feFlood floodColor="#FFFFFF" floodOpacity="1" result="whiteFill" />
            <feComposite in="whiteFill" in2="solidMask" operator="in" result="whiteBorder" />
            <feDropShadow
              in="whiteBorder"
              dx="0"
              dy="3"
              stdDeviation="2.5"
              floodColor="#0F172A"
              floodOpacity="0.25"
              result="outlinedWithShadow"
            />
            <feMerge>
              <feMergeNode in="outlinedWithShadow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      <div className="bg-slate-50 border border-slate-200 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="bg-white border-b border-slate-200 px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#0F766E]">
              Sepanduk Rasmi SRITSAT · {uploadedCount}/{draftCards.length} Gambar Real Dimuat Naik
            </p>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              Sunting Gambar Real, Nama &amp; Jawatan Semua Guru
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup tetingkap"
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="bg-white border-b border-slate-200 px-5 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEditorTab('leaders')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                editorTab === 'leaders'
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Semua Guru &amp; Kepimpinan ({draftCards.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorTab('branding')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                editorTab === 'branding'
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Lencana &amp; Foto Bangunan</span>
            </button>
          </div>

          {editorTab === 'leaders' && (
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoCutoutOnUpload}
                onChange={(e) => setAutoCutoutOnUpload(e.target.checked)}
                className="rounded accent-[#0F766E] w-3.5 h-3.5 cursor-pointer"
              />
              <span>Auto potong ikut badan bila muat naik</span>
            </label>
          )}
        </div>

        {/* Scrollable Form Body */}
        <form id="leadership-editor-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium">
              {errorMsg}
            </div>
          )}

          {editorTab === 'leaders' ? (
            <>
              {/* One-Click Batch Body Cutout Card */}
              <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-slate-700">
                  <Sparkles className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900 text-sm">
                      Potong Gambar Ikut Bentuk Badan + Bingkai Putih
                    </div>
                    <p className="mt-0.5 leading-relaxed">
                      Buang latar belakang secara automatik supaya gambar &amp; garis luar putih
                      mengikut bentuk tudung, songkok, dan bahu setiap guru — sama seperti gaya
                      stiker rasmi.
                    </p>
                  </div>
                </div>

                {uploadedCount > 0 && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleCutoutAllDrafts()}
                    className="px-4 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-65 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
                  >
                    {batchProgress ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{batchProgress}</span>
                      </>
                    ) : (
                      <>
                        <Scissors className="w-4 h-4" />
                        <span>Potong Semua ({uploadedCount} Foto)</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Search & Filter Controls */}
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="Cari nama guru atau jawatan..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#0F766E]"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {(
                    [
                      { id: 'all', label: `Semua (${draftCards.length})` },
                      { id: 'core', label: 'Kepimpinan (5)' },
                      { id: 'left', label: 'Sayap Kiri (9)' },
                      { id: 'right', label: 'Sayap Kanan (14)' },
                    ] as Array<{ id: GroupFilter; label: string }>
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setGroupFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        groupFilter === tab.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Staff Cards List */}
              <div className="space-y-3.5">
                {filteredCards.map((card) => {
                  const slotMeta = getSlotMeta(card);
                  const isProcessingThis = busySlotId === card.id;
                  const isCenter = card.id === CENTER_LEADER_ID;
                  const hasUndo = Boolean(undoOriginals[card.id]);

                  return (
                    <div
                      key={card.id}
                      id={`leader-slot-editor-${card.slotOrder}`}
                      className={`bg-white rounded-2xl border p-4 sm:p-5 transition-colors ${
                        initialSlotOrder === card.slotOrder
                          ? 'border-[#0F766E] ring-2 ring-[#0F766E]/20 shadow-sm'
                          : isCenter
                          ? 'border-[#0F766E]/40 shadow-xs'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row gap-4 sm:gap-5">
                        {/* Portrait Thumbnail Preview */}
                        <div className="sm:w-36 shrink-0 flex flex-col items-center gap-2">
                          <div className="w-28 h-32 sm:w-32 sm:h-36 rounded-xl bg-gradient-to-b from-[#0F2A3F]/30 via-[#1B4B66]/20 to-[#0F766E]/25 border border-slate-200 flex items-end justify-center overflow-hidden relative p-1.5">
                            {card.photoUrl ? (
                              card.frameStyle === 'cutout' ? (
                                <img
                                  src={card.photoUrl}
                                  alt={card.displayName}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-contain object-bottom [filter:url(#sritsat-preview-outline)]"
                                />
                              ) : (
                                <div className="w-[88%] h-[92%] rounded-t-[999px] rounded-b-xl overflow-hidden border-[3px] border-white shadow-xs bg-stone-100">
                                  <img
                                    src={card.photoUrl}
                                    alt={card.displayName}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover object-top"
                                  />
                                </div>
                              )
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center text-stone-500 text-[11px] text-center px-2 gap-1">
                                <Camera className="w-5 h-5 text-stone-400" />
                                <span>Ilustrasi Lalai</span>
                              </div>
                            )}

                            {isProcessingThis && (
                              <div className="absolute inset-0 bg-stone-900/50 flex flex-col items-center justify-center text-white text-[10px] font-semibold gap-1">
                                <Loader2 className="w-5 h-5 animate-spin" />
                                <span>Memotong...</span>
                              </div>
                            )}
                          </div>

                          <label className="w-full py-1.5 px-2.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold text-center inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                            <Upload className="w-3.5 h-3.5 shrink-0" />
                            <span>{isProcessingThis ? 'Memproses...' : 'Muat Naik Foto'}</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="sr-only"
                              disabled={isBusy}
                              onChange={(e) => {
                                void handleLeaderPhotoUpload(card.id, e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>

                          {card.photoUrl && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleCutoutSingleCard(card)}
                              className="w-full py-1.5 px-2 rounded-lg bg-teal-50 hover:bg-teal-100 text-[#0F766E] border border-teal-200 text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Scissors className="w-3 h-3" />
                              <span>Potong Ikut Badan</span>
                            </button>
                          )}

                          {hasUndo && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleUndoSingleCutout(card.id)}
                              className="w-full py-1 px-2 rounded-lg text-[11px] font-medium text-stone-600 hover:bg-stone-100 inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <Undo2 className="w-3 h-3" />
                              <span>Batal Potongan</span>
                            </button>
                          )}

                          {card.photoUrl && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => updateCard(card.id, { photoUrl: '' })}
                              className="w-full py-1 px-2 rounded-lg text-[11px] font-medium text-stone-500 hover:text-red-700 hover:bg-red-50 inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Reset ke Ilustrasi</span>
                            </button>
                          )}
                        </div>

                        {/* Text & Style Controls */}
                        <div className="flex-1 space-y-3 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-bold text-sm text-stone-900">
                              {slotMeta.title}
                            </div>
                            <span className="text-[11px] font-semibold text-[#0F766E]">
                              {slotMeta.badge}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                                Nama Paparan
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={100}
                                value={card.displayName}
                                onChange={(e) =>
                                  updateCard(card.id, { displayName: e.target.value })
                                }
                                placeholder="Contoh: Ustaz Muhamad Hafiz"
                                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm font-medium text-stone-900 focus:outline-none focus:border-[#0F766E]"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                                Jawatan
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={80}
                                value={card.roleTitle}
                                onChange={(e) =>
                                  updateCard(card.id, { roleTitle: e.target.value })
                                }
                                placeholder="Contoh: Guru Besar"
                                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm font-medium text-stone-900 focus:outline-none focus:border-[#0F766E]"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                            <div>
                              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                                Gaya Bingkai
                              </label>
                              <div className="grid grid-cols-2 gap-1.5">
                                {(
                                  [
                                    { id: 'cutout', label: 'Ikut Bentuk Badan' },
                                    { id: 'framed', label: 'Bingkai Lengkung' },
                                  ] as Array<{ id: LeadershipFrameStyle; label: string }>
                                ).map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => updateCard(card.id, { frameStyle: opt.id })}
                                    className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
                                      card.frameStyle === opt.id
                                        ? 'bg-teal-50 border-[#0F766E] text-[#0F766E]'
                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                    }`}
                                  >
                                    {card.frameStyle === opt.id && <Check className="w-3 h-3" />}
                                    <span>{opt.label}</span>
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                                Atau Tampal Pautan HTTPS (Pilihan)
                              </label>
                              <input
                                type="url"
                                value={card.photoUrl.startsWith('data:') ? '' : card.photoUrl}
                                onChange={(e) =>
                                  updateCard(card.id, { photoUrl: e.target.value.trim() })
                                }
                                placeholder={
                                  card.photoUrl.startsWith('data:')
                                    ? 'Gambar dimuat naik daripada peranti'
                                    : 'https://contoh.com/gambar.png'
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-stone-200 text-xs text-stone-800 focus:outline-none focus:border-[#0F766E]"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {filteredCards.length === 0 && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-stone-500">
                    Tiada guru ditemui untuk carian "{searchText}".
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-5">
              {/* School Name */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <label className="block text-sm font-bold text-stone-900">
                  Nama Rasmi Sekolah (Tajuk Utama Sepanduk)
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={draftBranding.schoolName}
                  onChange={(e) =>
                    setDraftBranding((prev) => ({ ...prev, schoolName: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm font-medium text-stone-900 focus:outline-none focus:border-[#0F766E]"
                />
              </div>

              {/* School Crest Upload */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row items-start gap-5">
                <div className="w-24 h-24 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 p-2">
                  {draftBranding.crestUrl ? (
                    <img
                      src={draftBranding.crestUrl}
                      alt="Lencana sekolah"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-stone-400" />
                  )}
                </div>
                <div className="flex-1 space-y-2.5">
                  <h4 className="text-sm font-bold text-stone-900">
                    Lencana / Logo Rasmi Sekolah
                  </h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Akan dipaparkan pada bar navigasi atas menggantikan lencana vektor lalai.
                    Format PNG tanpa latar belakang amat digalakkan.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="px-3.5 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {busySlotId === 'crest' ? 'Memproses...' : 'Muat Naik Lencana Real'}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        disabled={isBusy}
                        onChange={(e) => {
                          void handleCrestUpload(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {draftBranding.crestUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraftBranding((prev) => ({ ...prev, crestUrl: '' }))
                        }
                        className="px-3 py-2 rounded-lg border border-stone-200 hover:bg-red-50 hover:text-red-700 text-xs font-semibold text-stone-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Guna Lencana Lalai</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* School Building Background Photo */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-stone-900">
                      Foto Bangunan Sekolah Real (Pilihan)
                    </h4>
                    <p className="text-xs text-stone-600">
                      Jika dikosongkan, ilustrasi bangunan 2 tingkat SRITSAT akan dikekalkan.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <label className="px-3.5 py-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {busySlotId === 'bannerBg' ? 'Memproses...' : 'Muat Naik Foto Bangunan'}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        disabled={isBusy}
                        onChange={(e) => {
                          void handleBannerBgUpload(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {draftBranding.bannerBgUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraftBranding((prev) => ({ ...prev, bannerBgUrl: '' }))
                        }
                        className="px-3 py-2 rounded-lg border border-stone-200 hover:bg-red-50 hover:text-red-700 text-xs font-semibold text-stone-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Guna Ilustrasi</span>
                      </button>
                    )}
                  </div>
                </div>

                {draftBranding.bannerBgUrl && (
                  <div className="rounded-xl overflow-hidden border border-slate-200 h-36 sm:h-44 bg-stone-100">
                    <img
                      src={draftBranding.bannerBgUrl}
                      alt="Pratonton foto bangunan sekolah"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </form>

        {/* Modal Footer */}
        <div className="bg-white border-t border-slate-200 px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <p className="text-xs text-stone-500 hidden sm:block">
            {isCloudAdmin
              ? 'Disimpan terus ke peranti & diselaraskan ke Cloud Firestore.'
              : 'Disimpan terus sekarang pada peranti ini (diselaraskan ke awan apabila Pentadbir log masuk).'}
          </p>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs sm:text-sm font-semibold text-stone-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              form="leadership-editor-form"
              disabled={isBusy}
              className="px-5 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? 'Menyimpan...' : 'Simpan Terus'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
