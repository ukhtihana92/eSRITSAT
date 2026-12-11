import React, { useState } from 'react';
import { Layers, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { CustomLeaveTrackingMode, CustomLeaveType } from '../types';

export interface CustomLeaveTypeInput {
  id?: string;
  code: string;
  label: string;
  trackingMode: CustomLeaveTrackingMode;
  defaultPengurusanQuota: number;
  defaultGuruQuota: number;
  active: boolean;
}

const PRESET_TEMPLATES: Array<{
  label: string;
  code: string;
  trackingMode: CustomLeaveTrackingMode;
  defaultPengurusanQuota: number;
  defaultGuruQuota: number;
}> = [
  {
    label: 'Cuti Bersalin',
    code: 'BERSALIN',
    trackingMode: 'quota',
    defaultPengurusanQuota: 0,
    defaultGuruQuota: 0,
  },
  {
    label: 'Cuti Isteri Bersalin',
    code: 'CIB',
    trackingMode: 'quota',
    defaultPengurusanQuota: 7,
    defaultGuruQuota: 7,
  },
  {
    label: 'Cuti Umrah',
    code: 'UMRAH',
    trackingMode: 'quota',
    defaultPengurusanQuota: 7,
    defaultGuruQuota: 7,
  },
  {
    label: 'Cuti Haji',
    code: 'HAJI',
    trackingMode: 'quota',
    defaultPengurusanQuota: 40,
    defaultGuruQuota: 40,
  },
  {
    label: 'Cuti Kuarantin',
    code: 'KUARANTIN',
    trackingMode: 'count_only',
    defaultPengurusanQuota: 0,
    defaultGuruQuota: 0,
  },
  {
    label: 'Cuti Kematian Waris',
    code: 'KEMATIAN',
    trackingMode: 'quota',
    defaultPengurusanQuota: 3,
    defaultGuruQuota: 3,
  },
];

function suggestCodeFromLabel(label: string): string {
  const words = label
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return '';
  if (words.length === 1) return words[0].slice(0, 12);
  if (words[0] === 'CUTI' && words.length === 2) return words[1].slice(0, 12);
  return words.map((w) => w[0]).join('').slice(0, 10);
}

export const CustomLeaveTypesModal: React.FC<{
  open: boolean;
  onClose: () => void;
  customLeaveTypes: CustomLeaveType[];
  onSaveType: (input: CustomLeaveTypeInput) => Promise<void>;
  onDeleteType: (item: CustomLeaveType) => Promise<void>;
  isSubmitting: boolean;
}> = ({ open, onClose, customLeaveTypes, onSaveType, onDeleteType, isSubmitting }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [code, setCode] = useState('');
  const [trackingMode, setTrackingMode] = useState<CustomLeaveTrackingMode>('quota');
  const [defaultPengurusanQuota, setDefaultPengurusanQuota] = useState(0);
  const [defaultGuruQuota, setDefaultGuruQuota] = useState(0);

  if (!open) return null;

  const resetForm = () => {
    setEditingId(null);
    setLabel('');
    setCode('');
    setTrackingMode('quota');
    setDefaultPengurusanQuota(0);
    setDefaultGuruQuota(0);
  };

  const handleSelectEdit = (item: CustomLeaveType) => {
    setEditingId(item.id);
    setLabel(item.label);
    setCode(item.code);
    setTrackingMode(item.trackingMode);
    setDefaultPengurusanQuota(item.defaultPengurusanQuota);
    setDefaultGuruQuota(item.defaultGuruQuota);
  };

  const handleApplyPreset = (preset: (typeof PRESET_TEMPLATES)[number]) => {
    setEditingId(null);
    setLabel(preset.label);
    setCode(preset.code);
    setTrackingMode(preset.trackingMode);
    setDefaultPengurusanQuota(preset.defaultPengurusanQuota);
    setDefaultGuruQuota(preset.defaultGuruQuota);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = label.trim();
    const cleanCode = (code.trim() || suggestCodeFromLabel(cleanLabel)).toUpperCase().slice(0, 24);
    if (cleanLabel.length < 2 || cleanCode.length < 2) return;

    await onSaveType({
      id: editingId || undefined,
      label: cleanLabel,
      code: cleanCode,
      trackingMode,
      defaultPengurusanQuota:
        trackingMode === 'quota'
          ? Math.max(0, Math.min(365, Math.round(Number(defaultPengurusanQuota) || 0)))
          : 0,
      defaultGuruQuota:
        trackingMode === 'quota'
          ? Math.max(0, Math.min(365, Math.round(Number(defaultGuruQuota) || 0)))
          : 0,
      active: true,
    });
    resetForm();
  };

  const reachedMax = !editingId && customLeaveTypes.length >= 20;

  return (
    <div className="fixed inset-0 z-50 bg-[#072420]/55 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="bg-white border border-slate-200/90 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0D6B5F]/10 text-[#0D6B5F] flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-base text-[#072420]">
                Urus Field / Jenis Cuti Tambahan
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Field cuti baharu akan terus dipaparkan dalam borang Mohon Cuti &amp; jadual Rekod Cuti Guru
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Add / Edit Custom Leave Type Form */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="p-4 rounded-xl bg-[#F6F9F8] border border-slate-200/80 space-y-3.5 text-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#072420]">
              {editingId ? 'Sunting Field Cuti' : 'Tambah Field Cuti Baharu'}
            </span>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 underline cursor-pointer"
              >
                Batal Suntingan
              </button>
            )}
          </div>

          {!editingId && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-500">
                Cadangan pantas (klik untuk isi automatik):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_TEMPLATES.map((preset) => (
                  <button
                    key={preset.code}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 hover:border-[#0D6B5F]/40 text-[11px] font-semibold text-slate-700 hover:text-[#0D6B5F] transition-colors cursor-pointer"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Jenis Cuti
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                placeholder="Cth: Cuti Bersalin / Cuti Isteri Bersalin / Cuti Umrah"
                value={label}
                onChange={(e) => {
                  const val = e.target.value;
                  setLabel(val);
                  if (!editingId && (!code || code === suggestCodeFromLabel(label))) {
                    setCode(suggestCodeFromLabel(val));
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kod Ringkas (Lajur)
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={24}
                placeholder="Cth: CIB / UMRAH"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mod Kiraan Rekod
              </label>
              <select
                value={trackingMode}
                onChange={(e) => setTrackingMode(e.target.value as CustomLeaveTrackingMode)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
              >
                <option value="quota">Ada Kuota Hari (Baki / Kuota)</option>
                <option value="count_only">Rekod Jumlah Hari Sahaja</option>
              </select>
            </div>

            {trackingMode === 'quota' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Default Pengurusan (Hari)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={365}
                    value={defaultPengurusanQuota}
                    onChange={(e) =>
                      setDefaultPengurusanQuota(
                        Math.max(0, Math.min(365, Number(e.target.value) || 0))
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Default Guru (Hari)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={365}
                    value={defaultGuruQuota}
                    onChange={(e) =>
                      setDefaultGuruQuota(
                        Math.max(0, Math.min(365, Number(e.target.value) || 0))
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]"
                  />
                </div>
              </>
            )}
          </div>

          <p className="text-[11px] text-slate-500">
            Tip: Tetapkan default kepada <strong className="font-mono">0</strong> jika cuti ini hanya diberi kepada guru tertentu (pentadbir boleh beri kuota individu melalui butang <strong>Ubah Kuota</strong>).
          </p>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || reachedMax}
              className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {isSubmitting
                ? 'Menyimpan...'
                : editingId
                ? 'Kemaskini Field Cuti'
                : 'Tambah Field Cuti'}
            </button>
          </div>
        </form>

        {/* Existing Custom Leave Types List */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Senarai Field Cuti Tambahan ({customLeaveTypes.length} / 20)
            </h4>
          </div>

          {customLeaveTypes.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
              Belum ada field cuti tambahan. Tambah jenis cuti baharu di atas (cth: Cuti Bersalin, Cuti Umrah, Cuti Kuarantin).
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
              {customLeaveTypes.map((ct) => (
                <div
                  key={ct.id}
                  className="px-4 py-3 bg-white hover:bg-[#F7FAF9] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#072420]">{ct.label}</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-slate-700">
                        {ct.code}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {ct.trackingMode === 'quota' ? (
                        <span className="font-mono tabular-nums">
                          Kuota Default — Pengurusan: {ct.defaultPengurusanQuota}h · Guru:{' '}
                          {ct.defaultGuruQuota}h
                        </span>
                      ) : (
                        <span>Mod Rekod Jumlah Hari Sahaja (tanpa had kuota)</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSelectEdit(ct)}
                      className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3 text-[#0D6B5F]" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void onDeleteType(ct)}
                      className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-[11px] font-semibold text-rose-700 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3 h-3" />
                      Buang
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
};
