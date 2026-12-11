import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Loader2, RotateCcw, Scissors } from 'lucide-react';
import type { ActiveTab, LeadershipCard, SchoolBranding } from '../types';
import {
  CENTER_LEADER_ID,
  DEFAULT_SCHOOL_BRANDING,
  INITIAL_LEADERSHIP_CARDS,
} from '../data/seedData';
import { mergeWithDefaultLineup } from '../utils/localMediaStore';

export const SritsatCrest: React.FC<{ className?: string; crestUrl?: string }> = ({
  className = 'w-9 h-9',
  crestUrl,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [crestUrl]);

  if (crestUrl && !imgFailed) {
    return (
      <img
        src={crestUrl}
        alt="Lencana rasmi SRITSAT"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} object-contain`}
      />
    );
  }

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path
        d="M32 4L56 12V30C56 46 45 55.5 32 60C19 55.5 8 46 8 30V12L32 4Z"
        fill="#0F766E"
        stroke="#115E59"
        strokeWidth="2.5"
      />
      <path
        d="M32 8.5L51.5 15V29.5C51.5 42.5 42.5 50.5 32 54.5C21.5 50.5 12.5 42.5 12.5 29.5V15L32 8.5Z"
        fill="#F8FAFC"
      />
      <path
        d="M17 21H47V29C47 39 40 45.5 32 48.5C24 45.5 17 39 17 29V21Z"
        fill="#0F172A"
      />
      <path
        d="M21 30C24.5 28.5 28.5 29 32 31.5C35.5 29 39.5 28.5 43 30V40C39.5 38.5 35.5 39 32 41.5C28.5 39 24.5 38.5 21 40V30Z"
        fill="#F8FAFC"
      />
      <line x1="32" y1="31.5" x2="32" y2="41.5" stroke="#0F766E" strokeWidth="1.5" />
      <circle cx="32" cy="15.5" r="3" fill="#0F766E" />
    </svg>
  );
};

interface FallbackVectorStyle {
  gender: 'male' | 'female';
  hijabColor?: string;
  tieColor?: string;
  skinTone: string;
  tier: 'gb' | 'pk' | 'core' | 'staff';
  glasses?: boolean;
}

const MALE_TIES = ['#991B1B', '#B45309', '#1D4ED8', '#065F46', '#7C2D12'];
const FEMALE_HIJABS = ['#BE123C', '#0F766E', '#1E3A8A', '#9A3412', '#6D28D9', '#047857'];
const SKIN_TONES = ['#DFB18B', '#E5B996', '#D6A47B', '#E8BE9E', '#DCAA82'];

function getVisualStyleForCard(card: LeadershipCard): FallbackVectorStyle {
  if (card.id === 'slot_3') {
    return {
      gender: 'male',
      tieColor: '#B45309',
      skinTone: '#DCAA82',
      tier: 'gb',
    };
  }
  if (card.id === 'slot_2') {
    return {
      gender: 'male',
      tieColor: '#B91C1C',
      skinTone: '#DFB18B',
      tier: 'pk',
      glasses: true,
    };
  }
  if (card.id === 'slot_4') {
    return {
      gender: 'female',
      hijabColor: '#BE123C',
      skinTone: '#E8BE9E',
      tier: 'pk',
    };
  }
  if (card.id === 'slot_1') {
    return {
      gender: 'male',
      tieColor: '#991B1B',
      skinTone: '#D6A47B',
      tier: 'core',
    };
  }
  if (card.id === 'slot_5') {
    return {
      gender: 'female',
      hijabColor: '#0F766E',
      skinTone: '#E5B996',
      tier: 'core',
    };
  }

  // Remaining staff: left wing (slotOrder <= 9) are male teachers, right wing (slotOrder >= 15) are female teachers
  const isFemale =
    card.slotOrder >= 15 ||
    /\b(ustazah|cikgu\s+farihan|cikgu\s+nor|cikgu\s+nur|cikgu\s+hazirah|cikgu\s+yusnimasita|cikgu\s+azrina|teacher|puan)\b/i.test(
      card.displayName
    );
  const idx = Math.max(0, card.slotOrder);
  return {
    gender: isFemale ? 'female' : 'male',
    tieColor: MALE_TIES[idx % MALE_TIES.length],
    hijabColor: FEMALE_HIJABS[idx % FEMALE_HIJABS.length],
    skinTone: SKIN_TONES[idx % SKIN_TONES.length],
    tier: 'staff',
    glasses: !isFemale && idx % 3 === 0,
  };
}

const LeaderPortraitSvg: React.FC<{ styleMeta: FallbackVectorStyle }> = ({ styleMeta }) => {
  const isFemale = styleMeta.gender === 'female';
  const blazerColor = styleMeta.tier === 'gb' ? '#1E293B' : '#1F2937';

  return (
    <svg
      viewBox="0 0 180 210"
      fill="none"
      className="w-full h-full drop-shadow-[0_6px_12px_rgba(15,23,42,0.22)]"
      aria-hidden="true"
    >
      <g stroke="#FFFFFF" strokeWidth="11" strokeLinejoin="round" strokeLinecap="round">
        {isFemale ? (
          <>
            <path d="M52 72C52 44 69 26 90 26C111 26 128 44 128 72L134 120H46L52 72Z" fill="#FFFFFF" />
            <path d="M22 204C24 152 46 126 90 126C134 126 156 152 158 204H22Z" fill="#FFFFFF" />
          </>
        ) : (
          <>
            <rect x="61" y="18" width="58" height="30" rx="5" fill="#FFFFFF" />
            <ellipse cx="90" cy="72" rx="28" ry="33" fill="#FFFFFF" />
            <path d="M20 204C22 150 46 124 90 124C134 124 158 150 160 204H20Z" fill="#FFFFFF" />
          </>
        )}
      </g>

      <path d="M20 204C22 150 46 124 90 124C134 124 158 150 160 204H20Z" fill={blazerColor} />
      <path d="M64 127L90 176L116 127L108 124L90 158L72 124L64 127Z" fill="#334155" />

      {!isFemale ? (
        <>
          <path d="M74 124H106L90 172L74 124Z" fill="#F8FAFC" />
          <path
            d="M86 130H94L96 164L90 174L84 164L86 130Z"
            fill={styleMeta.tieColor || '#B45309'}
          />
          <rect x="114" y="158" width="22" height="7" rx="1.5" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="79" y="100" width="22" height="28" rx="8" fill={styleMeta.skinTone} />
          <ellipse cx="62" cy="74" rx="5" ry="9" fill={styleMeta.skinTone} />
          <ellipse cx="118" cy="74" rx="5" ry="9" fill={styleMeta.skinTone} />
          <ellipse cx="90" cy="73" rx="27" ry="32" fill={styleMeta.skinTone} />
          <path d="M61 52V24C61 20 65 18 70 18H110C115 18 119 20 119 24V52H61Z" fill="#111827" />
          <path d="M61 48H119" stroke="#374151" strokeWidth="2" />
          <path d="M73 65C76 63 80 63 83 65" stroke="#292524" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M97 65C100 63 104 63 107 65" stroke="#292524" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="78" cy="73" r="2.7" fill="#1C1917" />
          <circle cx="102" cy="73" r="2.7" fill="#1C1917" />
          {styleMeta.glasses && (
            <g stroke="#1E293B" strokeWidth="2" fill="rgba(255,255,255,0.18)">
              <rect x="69" y="67" width="18" height="12" rx="3" />
              <rect x="93" y="67" width="18" height="12" rx="3" />
              <line x1="87" y1="73" x2="93" y2="73" />
            </g>
          )}
          <path d="M81 89C85 93 95 93 99 89" stroke="#7C2D12" strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path
            d="M52 72C52 44 69 26 90 26C111 26 128 44 128 72L135 138C121 152 106 164 90 168C74 164 59 152 45 138L52 72Z"
            fill={styleMeta.hijabColor || '#BE123C'}
          />
          <ellipse cx="90" cy="74" rx="26" ry="31" fill="#881337" opacity="0.25" />
          <ellipse cx="90" cy="74" rx="23" ry="27" fill={styleMeta.skinTone} />
          <path d="M75 67C78 65 81 65 84 67" stroke="#292524" strokeWidth="2" strokeLinecap="round" />
          <path d="M96 67C99 65 102 65 105 67" stroke="#292524" strokeWidth="2" strokeLinecap="round" />
          <circle cx="79" cy="74" r="2.5" fill="#1C1917" />
          <circle cx="101" cy="74" r="2.5" fill="#1C1917" />
          <path d="M82 88C86 91.5 94 91.5 98 88" stroke="#9F1239" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="90" cy="112" r="3" fill="#FDE68A" />
          <rect x="115" y="160" width="21" height="6.5" rx="1.5" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1" />
        </>
      )}
    </svg>
  );
};

export interface HeroTabOption {
  key: ActiveTab;
  label: string;
}

export const HERO_TABS: HeroTabOption[] = [
  { key: 'tahfiz', label: 'Tahfiz' },
  { key: 'kokurikulum', label: 'Kokurikulum' },
  { key: 'hem', label: 'HEM' },
  { key: 'dashboard', label: 'Utama' },
  { key: 'pentadbiran', label: 'Pentadbiran' },
  { key: 'direktori', label: 'Direktori' },
];

interface SchoolHeroBannerProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  compact?: boolean;
  hideSwitcher?: boolean;
  leadershipCards?: LeadershipCard[];
  branding?: SchoolBranding;
  canEdit?: boolean;
  onOpenEditor?: (slotOrder?: number) => void;
  onAutoCutoutAll?: () => void;
  cutoutProgressText?: string | null;
}

export const SchoolHeroBanner: React.FC<SchoolHeroBannerProps> = ({
  activeTab,
  onSelectTab,
  compact = false,
  hideSwitcher = false,
  leadershipCards,
  branding,
  canEdit = false,
  onOpenEditor,
  onAutoCutoutAll,
  cutoutProgressText = null,
}) => {
  const [failedPhotoIds, setFailedPhotoIds] = useState<Record<string, boolean>>({});
  const [bannerBgFailed, setBannerBgFailed] = useState(false);

  const lineupScrollRef = useRef<HTMLDivElement | null>(null);
  const centerLeaderRef = useRef<HTMLDivElement | null>(null);
  const didInitialCenterRef = useRef(false);
  const dragStateRef = useRef({
    isDown: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });

  const [canScrollLeft, setCanScrollLeft] = useState(true);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [isOffCenter, setIsOffCenter] = useState(false);

  const cards = useMemo(() => {
    return leadershipCards && leadershipCards.length > 0
      ? mergeWithDefaultLineup(leadershipCards)
      : INITIAL_LEADERSHIP_CARDS;
  }, [leadershipCards]);

  const photoSignature = cards.map((c) => `${c.id}:${c.photoUrl.slice(0, 32)}`).join('|');
  useEffect(() => {
    setFailedPhotoIds({});
  }, [photoSignature]);

  const activeBranding = branding || DEFAULT_SCHOOL_BRANDING;
  useEffect(() => {
    setBannerBgFailed(false);
  }, [activeBranding.bannerBgUrl]);

  const updateScrollIndicators = useCallback(() => {
    const el = lineupScrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 16);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 16);

    const centerEl = centerLeaderRef.current;
    if (centerEl) {
      const targetScroll =
        centerEl.offsetLeft + centerEl.offsetWidth / 2 - el.clientWidth / 2;
      setIsOffCenter(Math.abs(el.scrollLeft - targetScroll) > 140);
    }
  }, []);

  const centerOnGuruBesar = useCallback(
    (smooth: boolean) => {
      const container = lineupScrollRef.current;
      const centerEl = centerLeaderRef.current;
      if (!container || !centerEl) return;
      const targetLeft = Math.max(
        0,
        centerEl.offsetLeft + centerEl.offsetWidth / 2 - container.clientWidth / 2
      );
      container.scrollTo({
        left: targetLeft,
        behavior: smooth ? 'smooth' : 'auto',
      });
      window.requestAnimationFrame(updateScrollIndicators);
    },
    [updateScrollIndicators]
  );

  useEffect(() => {
    if (!didInitialCenterRef.current) {
      didInitialCenterRef.current = true;
      // Double rAF guarantees layout measurements are finalized before centering on Guru Besar
      window.requestAnimationFrame(() => {
        centerOnGuruBesar(false);
      });
    }
    const handleResize = () => updateScrollIndicators();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [centerOnGuruBesar, updateScrollIndicators]);

  const scrollLineupBy = (delta: number) => {
    const el = lineupScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = lineupScrollRef.current;
    if (!el) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDown) return;
    const el = lineupScrollRef.current;
    if (!el) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragStateRef.current.moved = true;
    }
    el.scrollLeft = dragStateRef.current.startScrollLeft - dx;
  };

  const handlePointerUpOrLeave = () => {
    dragStateRef.current.isDown = false;
  };

  const currentIdx = HERO_TABS.findIndex((t) => t.key === activeTab);
  const handleCycle = (dir: -1 | 1) => {
    const base = currentIdx === -1 ? 2 : currentIdx;
    const nextIdx = (base + dir + HERO_TABS.length) % HERO_TABS.length;
    onSelectTab(HERO_TABS[nextIdx].key);
  };

  const hasCustomBannerBg = Boolean(activeBranding.bannerBgUrl && !bannerBgFailed);
  const uploadedPhotoCount = cards.filter((c) => Boolean(c.photoUrl)).length;

  return (
    <section className="relative w-full select-none">
      {/* SVG Die-Cut White Body Sticker Outline Filter (hugs exact body contour cleanly) */}
      <svg
        width="0"
        height="0"
        className="w-0 h-0 absolute overflow-hidden pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <filter
            id="sritsat-body-outline"
            x="-18%"
            y="-18%"
            width="136%"
            height="136%"
            colorInterpolationFilters="sRGB"
          >
            <feMorphology in="SourceAlpha" operator="dilate" radius="4.5" result="dilated" />
            <feGaussianBlur in="dilated" stdDeviation="0.9" result="blurred" />
            <feComponentTransfer in="blurred" result="solidMask">
              <feFuncA type="linear" slope="5" intercept="-1.4" />
            </feComponentTransfer>
            <feFlood floodColor="#FFFFFF" floodOpacity="1" result="whiteFill" />
            <feComposite in="whiteFill" in2="solidMask" operator="in" result="whiteBorder" />
            <feDropShadow
              in="whiteBorder"
              dx="0"
              dy="5"
              stdDeviation="4"
              floodColor="#0F172A"
              floodOpacity="0.28"
              result="outlinedWithShadow"
            />
            <feMerge>
              <feMergeNode in="outlinedWithShadow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      {/* Main Illustrated / Real Photo School Hero Frame */}
      <div
        className={`relative w-full overflow-hidden bg-gradient-to-b from-[#0F2A3F] via-[#1B4B66] to-[#2A6F7F] ${
          hideSwitcher
            ? 'pt-6 pb-8 sm:pt-7 sm:pb-10 rounded-xl border border-slate-200'
            : compact
            ? 'pt-7 pb-16 sm:pt-8 sm:pb-20'
            : 'pt-8 pb-20 sm:pt-11 sm:pb-24'
        }`}
      >
        {/* Top-Right Action Controls: Re-center to Guru Besar + Auto Cutout + Quick Edit */}
        <div className="absolute top-3 right-3 sm:top-4 sm:right-5 z-30 flex flex-wrap items-center justify-end gap-2">
          {isOffCenter && (
            <button
              type="button"
              onClick={() => centerOnGuruBesar(true)}
              className="px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-900 text-white border border-white/20 shadow-xs text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Guru Besar</span>
            </button>
          )}
          {canEdit && onAutoCutoutAll && uploadedPhotoCount > 0 && (
            <button
              type="button"
              disabled={Boolean(cutoutProgressText)}
              onClick={onAutoCutoutAll}
              className="px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-85 text-white border border-white/20 shadow-xs text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {cutoutProgressText ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{cutoutProgressText}</span>
                </>
              ) : (
                <>
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Potong Ikut Badan</span>
                </>
              )}
            </button>
          )}
          {canEdit && onOpenEditor && (
            <button
              type="button"
              onClick={() => onOpenEditor()}
              className="px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-slate-900 border border-slate-200 shadow-xs text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Sunting Gambar &amp; Nama</span>
            </button>
          )}
        </div>

        {/* Stylized Vector Clouds */}
        <svg
          viewBox="0 0 1440 160"
          fill="none"
          preserveAspectRatio="none"
          className="absolute top-0 inset-x-0 w-full h-36 sm:h-44 pointer-events-none opacity-85"
          aria-hidden="true"
        >
          <path
            d="M-20 115C-20 82 12 62 46 66C58 40 94 36 116 56C144 54 166 78 164 115H-20Z"
            fill="#E2E8F0"
            opacity="0.7"
          />
          <path
            d="M275 88C275 62 302 44 330 48C346 20 390 20 408 46C434 46 452 66 450 88H275Z"
            fill="#F1F5F9"
            opacity="0.75"
          />
          <path
            d="M845 104C845 72 878 52 912 56C930 22 985 20 1008 52C1040 50 1066 74 1064 104H845Z"
            fill="#F1F5F9"
            opacity="0.78"
          />
          <path
            d="M1230 120C1230 88 1262 66 1296 70C1314 38 1364 38 1384 68C1414 68 1444 90 1444 120H1230Z"
            fill="#E2E8F0"
            opacity="0.7"
          />
        </svg>

        {/* Welcome Headline */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 text-center pt-5 sm:pt-0">
          <p className="text-sm sm:text-base font-medium text-white/95 tracking-wide">
            Selamat datang ke
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl lg:text-[42px] font-extrabold text-white tracking-tight leading-tight drop-shadow-[0_2px_8px_rgba(15,23,42,0.2)] text-balance">
            {activeBranding.schoolName || DEFAULT_SCHOOL_BRANDING.schoolName}
          </h1>
        </div>

        {/* School Facade + Full-Staff Scrollable Portrait Stage */}
        <div className="relative mt-6 sm:mt-8 max-w-7xl mx-auto">
          {hasCustomBannerBg ? (
            <div className="relative w-full h-[250px] sm:h-[310px] lg:h-[340px] overflow-hidden xl:rounded-t-2xl">
              <img
                src={activeBranding.bannerBgUrl}
                alt={activeBranding.schoolName}
                referrerPolicy="no-referrer"
                onError={() => setBannerBgFailed(true)}
                className="w-full h-full object-cover object-center"
              />
              <div
                className="absolute inset-0 bg-gradient-to-b from-[#4C8BD1]/35 via-transparent to-stone-950/35 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          ) : (
            <svg
              viewBox="0 0 1200 330"
              fill="none"
              className="w-full h-[250px] sm:h-[310px] lg:h-[340px] object-cover"
              preserveAspectRatio="xMidYMax slice"
              aria-hidden="true"
            >
              <rect x="0" y="18" width="1200" height="72" fill="#8C5328" />
              <rect x="0" y="12" width="1200" height="8" fill="#6D3E1C" />

              {[30, 180, 330, 480, 640, 790, 940, 1085].map((x, i) => (
                <g key={`up-${i}`}>
                  <rect x={x} y="30" width="96" height="54" fill="#6F3F1D" stroke="#B67B4B" strokeWidth="2" />
                  <rect x={x + 8} y="38" width="38" height="36" fill="#E2E8F0" />
                  <line x1={x + 8} y1="47" x2={x + 46} y2="47" stroke="#94A3B8" strokeWidth="1.5" />
                  <line x1={x + 8} y1="56" x2={x + 46} y2="56" stroke="#94A3B8" strokeWidth="1.5" />
                  <line x1={x + 8} y1="65" x2={x + 46} y2="65" stroke="#94A3B8" strokeWidth="1.5" />
                  <rect x={x + 54} y="38" width="34" height="46" fill="#5C3216" />
                </g>
              ))}

              <g>
                <rect x="172" y="25" width="112" height="19" rx="2" fill="#1E3A8A" stroke="#F8FAFC" strokeWidth="1.2" />
                <text x="228" y="38" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                  6 IBNU SINA
                </text>

                <rect x="774" y="25" width="124" height="19" rx="2" fill="#991B1B" stroke="#F8FAFC" strokeWidth="1.2" />
                <text x="836" y="38" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                  BILIK MESYUARAT
                </text>
              </g>

              <rect x="0" y="90" width="1200" height="44" fill="#E58B19" />
              <rect x="0" y="90" width="1200" height="4" fill="#FBBF24" />
              <rect x="0" y="130" width="1200" height="4" fill="#B45309" />

              <text
                x="600"
                y="120"
                textAnchor="middle"
                fill="#1C1917"
                fontSize="24"
                fontWeight="800"
                letterSpacing="1.5"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                e-SRITSAT · TAHFIZ SAINS &amp; TEKNOLOGI
              </text>

              <rect x="0" y="134" width="1200" height="84" fill="#9A5B2C" />
              {[30, 180, 330, 480, 640, 790, 940, 1085].map((x, i) => (
                <g key={`low-${i}`}>
                  <rect x={x} y="146" width="96" height="64" fill="#73411D" stroke="#C28858" strokeWidth="2" />
                  <rect x={x + 8} y="156" width="38" height="40" fill="#E2E8F0" />
                  <line x1={x + 8} y1="166" x2={x + 46} y2="166" stroke="#94A3B8" strokeWidth="1.5" />
                  <line x1={x + 8} y1="176" x2={x + 46} y2="176" stroke="#94A3B8" strokeWidth="1.5" />
                  <line x1={x + 8} y1="186" x2={x + 46} y2="186" stroke="#94A3B8" strokeWidth="1.5" />
                  <rect x={x + 54} y="154" width="34" height="56" fill="#593014" />
                </g>
              ))}

              <g>
                <rect x="172" y="142" width="112" height="19" rx="2" fill="#1E3A8A" stroke="#F8FAFC" strokeWidth="1.2" />
                <text x="228" y="155" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                  1 IBNU SINA
                </text>

                <rect x="774" y="142" width="112" height="19" rx="2" fill="#065F46" stroke="#F8FAFC" strokeWidth="1.2" />
                <text x="830" y="155" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                  BILIK TAHFIZ
                </text>

                <rect x="1064" y="142" width="108" height="19" rx="2" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.2" />
                <text x="1118" y="155" textAnchor="middle" fill="#1E293B" fontSize="9.5" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                  DEWAN AL-QURAN
                </text>
              </g>

              <rect x="0" y="218" width="1200" height="24" fill="#3B82C4" />
              {Array.from({ length: 48 }).map((_, idx) => (
                <line
                  key={`rail-${idx}`}
                  x1={idx * 25}
                  y1="218"
                  x2={idx * 25}
                  y2="242"
                  stroke="#60A5FA"
                  strokeWidth="1.5"
                  opacity="0.6"
                />
              ))}

              <rect x="0" y="242" width="1200" height="88" fill="#D97224" />
              <line x1="0" y1="264" x2="1200" y2="264" stroke="#FDBA74" strokeWidth="1.2" opacity="0.55" />
              <line x1="0" y1="292" x2="1200" y2="292" stroke="#FDBA74" strokeWidth="1.2" opacity="0.4" />

              <g>
                <line x1="510" y1="22" x2="510" y2="230" stroke="#F1F5F9" strokeWidth="3" />
                <rect x="512" y="26" width="54" height="30" fill="#B91C1C" />
                <circle cx="527" cy="41" r="6" fill="#FACC15" />

                <line x1="580" y1="14" x2="580" y2="230" stroke="#F1F5F9" strokeWidth="3.2" />
                <rect x="582" y="18" width="60" height="34" fill="#FFFFFF" />
                {[0, 6, 12, 18, 24, 30].map((dy) => (
                  <rect key={dy} x="582" y={18 + dy} width="60" height="3" fill="#DC2626" />
                ))}
                <rect x="582" y="18" width="28" height="19" fill="#1E3A8A" />
                <circle cx="595" cy="27.5" r="5" fill="#FACC15" />

                <line x1="654" y1="22" x2="654" y2="230" stroke="#F1F5F9" strokeWidth="3" />
                <rect x="656" y="26" width="54" height="18" fill="#065F46" />
                <rect x="656" y="44" width="54" height="12" fill="#FACC15" />
                <circle cx="683" cy="35" r="5" fill="#FBF4E4" />
              </g>
            </svg>
          )}

          {/* Left & Right Hero Lineup Scroll Buttons */}
          <button
            type="button"
            onClick={() => scrollLineupBy(-320)}
            disabled={!canScrollLeft}
            aria-label="Skrol barisan guru ke kiri"
            className={`absolute left-2 sm:left-3 bottom-12 sm:bottom-16 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/92 hover:bg-white text-stone-800 border border-amber-900/15 shadow-lg flex items-center justify-center transition-all cursor-pointer ${
              canScrollLeft ? 'opacity-100' : 'opacity-30 pointer-events-none'
            }`}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => scrollLineupBy(320)}
            disabled={!canScrollRight}
            aria-label="Skrol barisan guru ke kanan"
            className={`absolute right-2 sm:right-3 bottom-12 sm:bottom-16 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/92 hover:bg-white text-stone-800 border border-amber-900/15 shadow-lg flex items-center justify-center transition-all cursor-pointer ${
              canScrollRight ? 'opacity-100' : 'opacity-30 pointer-events-none'
            }`}
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Horizontally Scrollable All-28 SRITSAT Staff Strip (Centered on Guru Besar + PK by Default) */}
          <div
            ref={lineupScrollRef}
            onScroll={updateScrollIndicators}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrLeave}
            onPointerLeave={handlePointerUpOrLeave}
            aria-label="Barisan kepimpinan dan semua guru SRITSAT — skrol ke kiri dan kanan"
            className="absolute inset-x-0 bottom-0 z-10 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden cursor-grab active:cursor-grabbing"
          >
            <div className="flex items-end gap-2 sm:gap-3 lg:gap-4 px-12 sm:px-20 pb-1 w-max mx-auto">
              {cards.map((card) => {
                const visualMeta = getVisualStyleForCard(card);
                const isCenterGB = card.id === CENTER_LEADER_ID;

                const sizeClasses =
                  visualMeta.tier === 'gb'
                    ? 'w-32 sm:w-40 lg:w-44 z-30'
                    : visualMeta.tier === 'pk'
                    ? 'w-26 sm:w-34 lg:w-36 z-20'
                    : visualMeta.tier === 'core'
                    ? 'w-24 sm:w-30 lg:w-32 z-15'
                    : 'w-23 sm:w-28 lg:w-30 z-10';

                const portraitBoxClasses =
                  visualMeta.tier === 'gb'
                    ? 'w-32 h-40 sm:w-40 sm:h-48 lg:w-44 lg:h-52'
                    : visualMeta.tier === 'pk'
                    ? 'w-26 h-32 sm:w-34 sm:h-40 lg:w-36 lg:h-44'
                    : visualMeta.tier === 'core'
                    ? 'w-24 h-28 sm:w-30 sm:h-36 lg:w-32 lg:h-38'
                    : 'w-23 h-26 sm:w-28 sm:h-34 lg:w-30 lg:h-36';

                const showRealPhoto = Boolean(card.photoUrl && !failedPhotoIds[card.id]);

                return (
                  <div
                    key={card.id}
                    ref={isCenterGB ? centerLeaderRef : undefined}
                    onClick={() => {
                      if (dragStateRef.current.moved) return;
                      if (canEdit && onOpenEditor) {
                        onOpenEditor(card.slotOrder);
                      }
                    }}
                    role={canEdit && onOpenEditor ? 'button' : undefined}
                    tabIndex={canEdit && onOpenEditor ? 0 : undefined}
                    onKeyDown={
                      canEdit && onOpenEditor
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onOpenEditor(card.slotOrder);
                            }
                          }
                        : undefined
                    }
                    title={
                      canEdit && onOpenEditor
                        ? `Klik untuk tukar gambar, nama & jawatan ${card.displayName}`
                        : `${card.displayName} — ${card.roleTitle}`
                    }
                    className={`group flex flex-col items-center shrink-0 ${sizeClasses} ${
                      canEdit && onOpenEditor ? 'cursor-pointer' : ''
                    }`}
                  >
                    <div className={`${portraitBoxClasses} flex items-end justify-center relative overflow-visible`}>
                      {showRealPhoto ? (
                        card.frameStyle === 'framed' ? (
                          <div className="w-[86%] h-[92%] mb-2 rounded-t-[999px] rounded-b-2xl overflow-hidden border-[4px] border-white shadow-[0_8px_22px_rgba(15,23,42,0.28)] bg-stone-100">
                            <img
                              src={card.photoUrl}
                              alt={card.displayName}
                              referrerPolicy="no-referrer"
                              draggable={false}
                              onError={() =>
                                setFailedPhotoIds((prev) => ({ ...prev, [card.id]: true }))
                              }
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                        ) : (
                          <img
                            src={card.photoUrl}
                            alt={card.displayName}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            onError={() =>
                              setFailedPhotoIds((prev) => ({ ...prev, [card.id]: true }))
                            }
                            className="w-full h-full object-contain object-bottom [filter:url(#sritsat-body-outline)]"
                          />
                        )
                      ) : (
                        <LeaderPortraitSvg styleMeta={visualMeta} />
                      )}

                      {canEdit && onOpenEditor && (
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-2 right-2 w-7 h-7 rounded-full bg-white/95 text-[#0F766E] shadow-md flex items-center justify-center pointer-events-none">
                          <Camera className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    <div
                      className={`-mt-6 sm:-mt-8 relative z-40 bg-white rounded-xl shadow-[0_6px_18px_rgba(15,23,42,0.16)] border text-center w-full transition-colors ${
                        isCenterGB
                          ? 'border-[#0F766E]/40 px-2.5 py-2 sm:px-3.5 sm:py-2.5'
                          : 'border-slate-200 px-2 py-1.5 sm:px-2.5 sm:py-2'
                      } ${canEdit && onOpenEditor ? 'group-hover:border-[#0F766E]' : ''}`}
                    >
                      <div
                        className={`font-bold text-slate-900 leading-tight truncate ${
                          visualMeta.tier === 'gb'
                            ? 'text-[11px] sm:text-sm'
                            : 'text-[10px] sm:text-xs'
                        }`}
                        title={card.displayName}
                      >
                        {card.displayName}
                      </div>
                      <div
                        className="text-[9px] sm:text-[11px] font-semibold text-[#0F766E] truncate mt-0.5"
                        title={card.roleTitle}
                      >
                        {card.roleTitle}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Gentle Arched Bottom Divider into Clean Slate-50 Canvas */}
        {!hideSwitcher && (
          <svg
            viewBox="0 0 1440 44"
            fill="none"
            preserveAspectRatio="none"
            className="absolute bottom-0 inset-x-0 w-full h-7 sm:h-10 z-20 pointer-events-none"
            aria-hidden="true"
          >
            <path d="M0 44L0 26Q720 -12 1440 26L1440 44Z" fill="#F8FAFC" />
          </svg>
        )}
      </div>

      {/* Optional Floating Segmented Switcher Bar (used on public Login preview only) */}
      {!hideSwitcher && (
        <div className="relative z-30 -mt-7 sm:-mt-8 px-4 flex items-center justify-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => handleCycle(-1)}
            aria-label="Unit sebelumnya"
            className="w-9 h-9 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            role="tablist"
            aria-label="Navigasi unit sekolah e-SRITSAT"
            className="flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200 shadow-md overflow-x-auto max-w-full"
          >
            {HERO_TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectTab(tab.key)}
                  className={`px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#0F766E] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleCycle(1)}
            aria-label="Unit seterusnya"
            className="w-9 h-9 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
};
