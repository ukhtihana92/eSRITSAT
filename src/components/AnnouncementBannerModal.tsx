import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AnnouncementBanner,
  AnnouncementBannerPriority,
  AnnouncementBannerSpeed,
  AnnouncementBannerTag,
} from '../types';

export interface AnnouncementBannerInput {
  id?: string;
  message: string;
  tag: AnnouncementBannerTag;
  priority: AnnouncementBannerPriority;
  active: boolean;
  order: number;
  expiresAt: string;
}

const TAG_OPTIONS: AnnouncementBannerTag[] = [
  'Pengumuman',
  'Segera',
  'Peringatan',
  'Program',
  'Takwim',
];

const QUICK_TEMPLATES: Array<{
  label: string;
  tag: AnnouncementBannerTag;
  priority: AnnouncementBannerPriority;
  message: string;
}> = [
  {
    label: 'Tarikh Akhir e-RPM',
    tag: 'Peringatan',
    priority: 'penting',
    message:
      'Semua guru diminta melengkapkan penghantaran e-RPM mingguan sebelum jam 5.00 petang hari Jumaat.',
  },
  {
    label: 'Mesyuarat Guru',
    tag: 'Pengumuman',
    priority: 'normal',
    message:
      'Mesyuarat Pengurusan & Guru SRITSAT akan diadakan pada hari Rabu jam 2.30 petang di Bilik Mesyuarat Utama.',
  },
  {
    label: 'Arahan Segera',
    tag: 'Segera',
    priority: 'segera',
    message:
      'Makluman segera: Sila semak jadual guru ganti (relief) terkini sebelum waktu pertama bermula.',
  },
  {
    label: 'Program Sekolah',
    tag: 'Program',
    priority: 'normal',
    message:
      'Persiapan Majlis Apresiasi & Haflah Tahfiz SRITSAT 2027 sedang berjalan. Sila rujuk AJK masing-masing.',
  },
];

interface AnnouncementBannerModalProps {
  open: boolean;
  onClose: () => void;
  banners: AnnouncementBanner[];
  speed: AnnouncementBannerSpeed;
  onChangeSpeed: (next: AnnouncementBannerSpeed) => void;
  onSaveBanner: (input: AnnouncementBannerInput) => Promise<void>;
  onToggleBannerActive: (item: AnnouncementBanner) => Promise<void>;
  onReorderBanner: (item: AnnouncementBanner, direction: 'up' | 'down') => Promise<void>;
  onDeleteBanner: (item: AnnouncementBanner) => Promise<void>;
  isSubmitting: boolean;
}

export const AnnouncementBannerModal: React.FC<AnnouncementBannerModalProps> = ({
  open,
  onClose,
  banners,
  speed,
  onChangeSpeed,
  onSaveBanner,
  onToggleBannerActive,
  onReorderBanner,
  onDeleteBanner,
  isSubmitting,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [tag, setTag] = useState<AnnouncementBannerTag>('Pengumuman');
  const [priority, setPriority] = useState<AnnouncementBannerPriority>('normal');
  const [expiresAt, setExpiresAt] = useState('');
  const [active, setActive] = useState(true);

  if (!open) return null;

  const sortedBanners = [...banners].sort(
    (a, b) => a.order - b.order || b.updatedAtMs - a.updatedAtMs
  );

  const resetForm = () => {
    setEditingId(null);
    setMessage('');
    setTag('Pengumuman');
    setPriority('normal');
    setExpiresAt('');
    setActive(true);
  };

  const handleSelectEdit = (item: AnnouncementBanner) => {
    setEditingId(item.id);
    setMessage(item.message);
    setTag(item.tag);
    setPriority(item.priority);
    setExpiresAt(item.expiresAt || '');
    setActive(item.active);
  };

  const handleApplyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    setEditingId(null);
    setMessage(tpl.message);
    setTag(tpl.tag);
    setPriority(tpl.priority);
    setActive(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (trimmed.length < 3) return;

    const existingItem = editingId ? banners.find((b) => b.id === editingId) : undefined;
    const nextOrder = existingItem
      ? existingItem.order
      : Math.min(100, (sortedBanners[sortedBanners.length - 1]?.order || 0) + 1);

    await onSaveBanner({
      id: editingId || undefined,
      message: trimmed,
      tag,
      priority,
      active,
      order: nextOrder,
      expiresAt: expiresAt.trim(),
    });
    resetForm();
  };

  const previewTagColor =
    priority === 'segera' || tag === 'Segera'
      ? 'text-[#FDA4AF]'
      : priority === 'penting' || tag === 'Peringatan'
      ? 'text-[#F5D08A]'
      : 'text-[#E5C17B]';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#041412]/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="banner-manager-title"
        className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#072420] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Megaphone className="w-4 h-4 text-[#E5C17B] shrink-0" />
            <div className="min-w-0">
              <h3
                id="banner-manager-title"
                className="font-display font-bold text-base truncate"
              >
                Urus Banner Pengumuman Bergerak
              </h3>
              <p className="text-xs text-emerald-200/75 truncate">
                Tetapan siaran pengumuman rasmi pihak pengurusan untuk semua warga SRITSAT
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengurusan banner"
            className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Speed Setting Control */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
            <div>
              <div className="text-xs font-semibold text-slate-800">
                Kelajuan Gerakan Banner
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Laras kelajuan teks bergerak mengikut keselesaan bacaan guru.
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
              {(
                [
                  { key: 'perlahan', label: 'Perlahan' },
                  { key: 'sederhana', label: 'Sederhana' },
                  { key: 'pantas', label: 'Pantas' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onChangeSpeed(opt.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    speed === opt.key
                      ? 'bg-white text-[#072420] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Add / Edit Form */}
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-slate-900">
                {editingId ? 'Kemaskini Pengumuman Banner' : 'Tambah Pengumuman Baharu'}
              </h4>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Batal Edit
                </button>
              )}
            </div>

            {/* Quick Template Actions */}
            {!editingId && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500 mr-1">
                  Templat pantas:
                </span>
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 text-xs font-medium text-slate-700 hover:text-[#0D6B5F] transition-colors cursor-pointer"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="banner-message-input"
                  className="text-xs font-semibold text-slate-700"
                >
                  Teks Pengumuman
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {message.length} / 260
                </span>
              </div>
              <textarea
                id="banner-message-input"
                required
                rows={2}
                minLength={3}
                maxLength={260}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Contoh: Mesyuarat Guru SRITSAT jam 2.30 petang di Bilik Mesyuarat Utama."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="banner-tag-select"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Label Kategori
                </label>
                <select
                  id="banner-tag-select"
                  value={tag}
                  onChange={(e) => setTag(e.target.value as AnnouncementBannerTag)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                >
                  {TAG_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="banner-priority-select"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Tahap Keutamaan
                </label>
                <select
                  id="banner-priority-select"
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as AnnouncementBannerPriority)
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                >
                  <option value="normal">Normal (Emas Rasmi)</option>
                  <option value="penting">Penting (Sorotan Emas)</option>
                  <option value="segera">Segera (Amaran Merah)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="banner-expiry-input"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Tamat Paparan (Pilihan)
                </label>
                <input
                  id="banner-expiry-input"
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                />
              </div>
            </div>

            {/* Live Banner Preview */}
            {message.trim().length > 0 && (
              <div className="rounded-xl overflow-hidden border border-slate-200">
                <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-200 text-[11px] font-medium text-slate-500">
                  Pratonton Paparan Banner
                </div>
                <div className="bg-[#072420] px-4 py-2.5 flex items-center gap-2.5 overflow-hidden">
                  {priority === 'segera' && (
                    <AlertTriangle className="w-3.5 h-3.5 text-[#FDA4AF] shrink-0" />
                  )}
                  <span className={`text-xs font-semibold shrink-0 ${previewTagColor}`}>
                    {tag}
                  </span>
                  <span className="text-white/30 text-xs shrink-0">·</span>
                  <span className="text-xs sm:text-[13px] text-emerald-50 font-medium truncate">
                    {message.trim()}
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 accent-[#0D6B5F]"
                />
                <span>Siarkan terus pada banner portal</span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting || message.trim().length < 3}
                className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {isSubmitting
                    ? 'Menyimpan...'
                    : editingId
                    ? 'Simpan Perubahan'
                    : 'Tambah ke Banner'}
                </span>
              </button>
            </div>
          </form>

          {/* Existing Configured Banners List */}
          <div className="pt-5 border-t border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-sm font-bold text-slate-900">
                Senarai Pengumuman Banner ({sortedBanners.length})
              </h4>
              {sortedBanners.length === 0 && (
                <span className="text-xs text-slate-500">
                  Kini memaparkan Memo Rasmi secara automatik
                </span>
              )}
            </div>

            {sortedBanners.length === 0 ? (
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                Belum ada teks banner khusus ditetapkan. Buat masa ini, banner bergerak memaparkan
                tajuk <strong>Memo Rasmi Sekolah</strong> secara automatik. Sebaik sahaja pihak
                pengurusan menambah pengumuman di atas, hanya senarai pengumuman banner ini yang
                akan disiarkan.
              </div>
            ) : (
              <div className="divide-y divide-slate-200/80 border border-slate-200/85 rounded-xl overflow-hidden bg-white">
                {sortedBanners.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      item.active ? 'bg-white' : 'bg-slate-50/80 opacity-75'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className="font-mono tabular-nums text-slate-400">
                          {idx + 1}.
                        </span>
                        <span
                          className={`font-semibold ${
                            item.priority === 'segera'
                              ? 'text-rose-700'
                              : item.priority === 'penting'
                              ? 'text-amber-700'
                              : 'text-[#0D6B5F]'
                          }`}
                        >
                          {item.tag}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span
                          className={
                            item.active
                              ? 'text-emerald-700 font-medium'
                              : 'text-slate-500 font-medium'
                          }
                        >
                          {item.active ? 'Aktif' : 'Disembunyikan'}
                        </span>
                        {item.expiresAt && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span className="font-mono tabular-nums text-slate-500">
                              Hingga {item.expiresAt}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-800 leading-snug break-words">
                        {item.message}
                      </p>
                      <div className="text-[11px] text-slate-400">
                        Oleh: {item.authorName}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        disabled={isSubmitting || idx === 0}
                        onClick={() => void onReorderBanner(item, 'up')}
                        title="Naikkan turutan"
                        aria-label="Naikkan turutan"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isSubmitting || idx === sortedBanners.length - 1}
                        onClick={() => void onReorderBanner(item, 'down')}
                        title="Turunkan turutan"
                        aria-label="Turunkan turutan"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => void onToggleBannerActive(item)}
                        title={item.active ? 'Sembunyikan' : 'Aktifkan'}
                        aria-label={item.active ? 'Sembunyikan pengumuman' : 'Aktifkan pengumuman'}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        {item.active ? (
                          <Eye className="w-3.5 h-3.5 text-[#0D6B5F]" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleSelectEdit(item)}
                        title="Edit pengumuman"
                        aria-label="Edit pengumuman"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => void onDeleteBanner(item)}
                        title="Buang pengumuman"
                        aria-label="Buang pengumuman"
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
