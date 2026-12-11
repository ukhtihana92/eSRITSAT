import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Megaphone,
  Pause,
  Play,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import type {
  AnnouncementBanner,
  AnnouncementBannerPriority,
  AnnouncementBannerSpeed,
  AnnouncementBannerTag,
  SchoolMemo,
} from '../types';

interface TickerDisplayItem {
  id: string;
  message: string;
  tag: AnnouncementBannerTag;
  priority: AnnouncementBannerPriority;
  authorName: string;
  expiresAt: string;
  source: 'banner' | 'memo';
  detailContent?: string;
  dateLabel?: string;
}

interface AnnouncementTickerBarProps {
  banners: AnnouncementBanner[];
  memos: SchoolMemo[];
  speed: AnnouncementBannerSpeed;
  canManage: boolean;
  onOpenManage: () => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function inferTagFromMemoCategory(category: string): AnnouncementBannerTag {
  const lower = (category || '').toLowerCase();
  if (lower.includes('segera') || lower.includes('penting')) return 'Segera';
  if (lower.includes('takwim') || lower.includes('jadual')) return 'Takwim';
  if (lower.includes('program') || lower.includes('aktiviti')) return 'Program';
  if (lower.includes('peringatan') || lower.includes('arahan')) return 'Peringatan';
  return 'Pengumuman';
}

function getTagAccentClass(priority: AnnouncementBannerPriority, tag: AnnouncementBannerTag): string {
  if (priority === 'segera' || tag === 'Segera') {
    return 'text-[#FDA4AF] font-bold';
  }
  if (priority === 'penting' || tag === 'Peringatan') {
    return 'text-[#F5D08A] font-semibold';
  }
  return 'text-[#E5C17B] font-semibold';
}

export const AnnouncementTickerBar: React.FC<AnnouncementTickerBarProps> = ({
  banners,
  memos,
  speed,
  canManage,
  onOpenManage,
}) => {
  const [isPaused, setIsPaused] = useState(false);
  const [selectedItem, setSelectedItem] = useState<TickerDisplayItem | null>(null);

  const todayIso = getTodayIso();

  const { items, isFallbackMemoMode } = useMemo(() => {
    const activeConfiguredBanners = banners
      .filter((b) => b.active && (!b.expiresAt || b.expiresAt >= todayIso))
      .sort((a, b) => a.order - b.order || b.updatedAtMs - a.updatedAtMs);

    if (activeConfiguredBanners.length > 0) {
      return {
        isFallbackMemoMode: false,
        items: activeConfiguredBanners.map<TickerDisplayItem>((b) => ({
          id: b.id,
          message: b.message,
          tag: b.tag,
          priority: b.priority,
          authorName: b.authorName,
          expiresAt: b.expiresAt,
          source: 'banner',
        })),
      };
    }

    // If management has explicitly created banner entries but paused/disabled all of them,
    // respect their choice and keep the bar hidden for teachers.
    if (banners.length > 0) {
      return { isFallbackMemoMode: false, items: [] };
    }

    // Before management creates custom banner notices, seamlessly surface published official memos.
    const publishedMemos = memos.filter((m) => m.published).slice(0, 5);
    return {
      isFallbackMemoMode: true,
      items: publishedMemos.map<TickerDisplayItem>((m) => ({
        id: `memo_${m.id}`,
        message: m.content ? `${m.title} — ${m.content}` : m.title,
        tag: inferTagFromMemoCategory(m.category),
        priority: m.category.toLowerCase().includes('segera') ? 'segera' : 'normal',
        authorName: m.author,
        expiresAt: '',
        source: 'memo',
        detailContent: m.content,
        dateLabel: m.date,
      })),
    };
  }, [banners, memos, todayIso]);

  const hasUrgentItem = items.some((i) => i.priority === 'segera');

  // Scale marquee duration cleanly by total text length & speed preset so reading pace stays steady
  const durationSeconds = useMemo(() => {
    const totalChars = items.reduce(
      (sum, item) => sum + item.message.length + item.tag.length + 18,
      0
    );
    const charsPerSecond =
      speed === 'perlahan' ? 8.5 : speed === 'pantas' ? 17.5 : 12.5;
    return Math.max(20, Math.min(110, Math.round(totalChars / charsPerSecond)));
  }, [items, speed]);

  // If there are no active items: hide completely for teachers, show quiet single-line prompt for Pengurusan
  if (items.length === 0) {
    if (!canManage) return null;
    return (
      <div className="w-full bg-[#072420] text-emerald-100/80 border-b border-[#D4A34A]/25 px-4 sm:px-6 lg:px-8 h-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs min-w-0">
          <Megaphone className="w-3.5 h-3.5 text-[#E5C17B] shrink-0" />
          <span className="truncate">
            Tiada pengumuman aktif pada banner bergerak buat masa ini.
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenManage}
          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[#F0CF8E] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-3 h-3" />
          <span>Urus Banner</span>
        </button>
      </div>
    );
  }

  const renderTrackItems = (copyKey: string) => (
    <div className="flex items-center shrink-0" aria-hidden={copyKey === 'b'}>
      {items.map((item) => (
        <React.Fragment key={`${copyKey}_${item.id}`}>
          <button
            type="button"
            onClick={() => setSelectedItem(item)}
            tabIndex={copyKey === 'b' ? -1 : 0}
            className="inline-flex items-center gap-2.5 px-3 py-1 rounded-md text-left hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17B] transition-colors cursor-pointer whitespace-nowrap"
          >
            {item.priority === 'segera' && (
              <AlertTriangle className="w-3.5 h-3.5 text-[#FDA4AF] shrink-0" />
            )}
            <span className={`text-xs tracking-wide ${getTagAccentClass(item.priority, item.tag)}`}>
              {item.tag}
            </span>
            <span aria-hidden="true" className="text-white/30 text-xs">
              ·
            </span>
            <span className="text-[13px] font-medium text-emerald-50 tracking-[0.01em]">
              {item.message}
            </span>
            {item.authorName && (
              <>
                <span aria-hidden="true" className="text-white/25 text-xs">
                  —
                </span>
                <span className="text-xs text-emerald-200/70 font-normal">
                  {item.authorName}
                </span>
              </>
            )}
          </button>
          <span
            aria-hidden="true"
            className="mx-5 text-[10px] text-[#D4A34A]/65 select-none shrink-0"
          >
            ◆
          </span>
        </React.Fragment>
      ))}
    </div>
  );

  return (
    <>
      <section
        aria-label="Banner Pengumuman Rasmi Pengurusan"
        className={`w-full bg-[#072420] text-emerald-50 border-b ${
          hasUrgentItem ? 'border-rose-400/40' : 'border-[#D4A34A]/30'
        } sritsat-marquee-group ${isPaused ? 'sritsat-marquee-paused' : ''}`}
      >
        <div className="h-11 flex items-center min-w-0">
          {/* Left Masthead Label */}
          <div className="h-full pl-4 sm:pl-6 lg:pl-8 pr-3.5 sm:pr-4 flex items-center gap-2 border-r border-white/12 bg-[#051B18] shrink-0">
            <Megaphone
              className={`w-3.5 h-3.5 shrink-0 ${
                hasUrgentItem ? 'text-[#FDA4AF]' : 'text-[#E5C17B]'
              }`}
            />
            <span className="font-display text-xs font-semibold tracking-wide text-white whitespace-nowrap">
              Siaran Pengurusan
            </span>
            <span className="hidden sm:inline text-[11px] font-mono tabular-nums text-emerald-200/60">
              ({items.length})
            </span>
          </div>

          {/* Center Scrolling Marquee Viewport */}
          <div className="relative flex-1 min-w-0 overflow-hidden h-full flex items-center">
            {/* Soft Left & Right Broadcast Edge Masks */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#072420] to-transparent z-10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#072420] to-transparent z-10"
            />

            <div
              className="sritsat-marquee-track items-center"
              style={{ animationDuration: `${durationSeconds}s` }}
            >
              {renderTrackItems('a')}
              {renderTrackItems('b')}
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="h-full pl-2.5 pr-3 sm:pr-6 lg:pr-8 flex items-center gap-1.5 border-l border-white/12 bg-[#051B18] shrink-0">
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              aria-label={isPaused ? 'Sambung gerakan banner' : 'Jeda gerakan banner'}
              title={isPaused ? 'Sambung gerakan' : 'Jeda gerakan'}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald-100/80 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17B] transition-colors cursor-pointer"
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>

            {canManage && (
              <button
                type="button"
                onClick={onOpenManage}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 text-[#F0CF8E] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C17B] transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Urus Banner</span>
                <span className="sm:hidden">Urus</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Readable Detail Modal when clicking any scrolling announcement */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-[#041412]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ticker-detail-title"
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#072420] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Megaphone className="w-4 h-4 text-[#E5C17B] shrink-0" />
                <h3
                  id="ticker-detail-title"
                  className="font-display font-bold text-sm sm:text-base truncate"
                >
                  Siaran Pengurusan · {selectedItem.tag}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Tutup paparan pengumuman"
                className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm sm:text-[15px] text-slate-800 leading-relaxed font-medium">
                {selectedItem.message}
              </p>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                {selectedItem.authorName && (
                  <span className="inline-flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    {selectedItem.authorName}
                  </span>
                )}
                {selectedItem.expiresAt && (
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                    Paparan hingga {selectedItem.expiresAt}
                  </span>
                )}
                {selectedItem.dateLabel && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                    {selectedItem.dateLabel}
                  </span>
                )}
                {isFallbackMemoMode && (
                  <span className="text-slate-400">Sumber: Memo Rasmi Sekolah</span>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                {canManage && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedItem(null);
                      onOpenManage();
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Urus Pengumuman Banner
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
