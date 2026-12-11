import React, { useState } from 'react';
import { Pencil, Plus, Search, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import type { StaffMember } from '../types';
import { ROLE_META } from '../data/seedData';

interface DirektoriViewProps {
  staffList: StaffMember[];
  isFullSystemAccess: boolean;
  currentUserEmail: string;
  onOpenAddStaff: () => void;
  onOpenEditStaff: (staff: StaffMember) => void;
  onDeleteStaff: (staff: StaffMember) => void;
}

export const DirektoriView: React.FC<DirektoriViewProps> = ({
  staffList,
  isFullSystemAccess,
  currentUserEmail,
  onOpenAddStaff,
  onOpenEditStaff,
  onDeleteStaff,
}) => {
  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState<'all' | 'pengurusan' | 'tahfiz' | 'relief'>('all');
  const [isEditMode, setIsEditMode] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredStaff = staffList.filter((stf) => {
    const matchUnit =
      unitFilter === 'all' ||
      (unitFilter === 'pengurusan' && stf.role !== 'GURU') ||
      (unitFilter === 'tahfiz' && stf.isGuruTahfiz) ||
      (unitFilter === 'relief' && stf.isGuruRelief);

    const q = search.trim().toLowerCase();
    const extraRolesText = (stf.extraRoles || []).join(' ').toLowerCase();
    const matchQuery =
      !q ||
      stf.name.toLowerCase().includes(q) ||
      stf.position.toLowerCase().includes(q) ||
      stf.subject.toLowerCase().includes(q) ||
      extraRolesText.includes(q) ||
      (ROLE_META[stf.role]?.shortLabel || '').toLowerCase().includes(q) ||
      (stf.email && stf.email.toLowerCase().includes(q));

    return matchUnit && matchQuery;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0D6B5F]">
            Warga Pendidik · {staffList.length} Guru &amp; Staf Berdaftar
          </p>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[#072420] tracking-tight">
            Direktori Guru SRITSAT 2027
          </h1>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0D6B5F] shrink-0" />
            <span>
              {isFullSystemAccess
                ? 'Akses pentadbir: anda boleh tambah guru baharu, buang rekod, serta sunting dan tambah peranan.'
                : 'Privasi dilindungi: maklumat perhubungan hanya dipaparkan untuk rekod anda sendiri dan pentadbir.'}
            </span>
          </p>
        </div>

        {isFullSystemAccess && (
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => {
                setIsEditMode((prev) => !prev);
                setConfirmDeleteId(null);
              }}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                isEditMode
                  ? 'bg-[#072420] text-[#F5D99B] border-[#072420] shadow-xs'
                  : 'bg-white hover:bg-[#F7FAF9] text-[#072420] border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              {isEditMode ? 'Tamat Edit Direktori' : 'Edit Direktori'}
            </button>

            <button
              type="button"
              onClick={onOpenAddStaff}
              className="px-4 py-2.5 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(13,107,95,0.22)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              Tambah Guru
            </button>
          </div>
        )}
      </div>

      {/* Filters & Search Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/65 border border-slate-200/80 rounded-xl self-start overflow-x-auto max-w-full">
          {(
            [
              { key: 'all', label: 'Semua' },
              { key: 'pengurusan', label: 'Pengurusan' },
              { key: 'tahfiz', label: 'Guru Tahfiz' },
              { key: 'relief', label: 'Guru Relief' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setUnitFilter(opt.key)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                unitFilter === opt.key
                  ? 'bg-white text-[#072420] shadow-xs'
                  : 'text-slate-600 hover:text-[#072420]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, jawatan atau peranan..."
            className="pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-xs bg-white w-full focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 focus:border-[#0D6B5F]"
          />
        </div>
      </div>

      <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3.5 px-6">Bil</th>
                <th className="py-3.5 px-4">Nama &amp; Jawatan</th>
                <th className="py-3.5 px-4">Bidang / Subjek</th>
                <th className="py-3.5 px-4">Peranan Sistem &amp; Tugas</th>
                <th className="py-3.5 px-4">Email Rasmi</th>
                <th className="py-3.5 px-4">No. Telefon</th>
                {isFullSystemAccess && (
                  <th className="py-3.5 px-6 text-right">Tindakan</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td
                    colSpan={isFullSystemAccess ? 7 : 6}
                    className="py-10 px-6 text-center text-sm text-slate-500"
                  >
                    Tiada rekod guru sepadan dengan carian semasa.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((stf, idx) => {
                  const isSelf =
                    Boolean(currentUserEmail) &&
                    Boolean(stf.email) &&
                    stf.email.toLowerCase() === currentUserEmail.toLowerCase();
                  const canSeeContact = isFullSystemAccess || isSelf;
                  const extraRoles = Array.isArray(stf.extraRoles) ? stf.extraRoles : [];
                  const isConfirmingDelete = confirmDeleteId === stf.id;

                  return (
                    <tr
                      key={stf.id}
                      className={`hover:bg-[#F7FAF9] transition-colors ${
                        stf.status !== 'Aktif' ? 'bg-slate-50/70' : ''
                      }`}
                    >
                      <td className="py-3.5 px-6 font-mono tabular-nums text-xs font-semibold text-slate-400">
                        {stf.bil || idx + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#072420]">{stf.name}</div>
                        <div className="text-xs text-slate-500">
                          <span>{stf.position}</span>
                          {stf.status !== 'Aktif' && (
                            <>
                              <span className="mx-1.5 text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-semibold text-rose-700">{stf.status}</span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">
                        <div>{stf.subject || '—'}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {[
                            stf.isGuruTahfiz ? 'Tahfiz' : null,
                            stf.isGuruRelief ? 'Relief' : null,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Akademik / Umum'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <div className="font-semibold text-[#0D6B5F]">
                          {ROLE_META[stf.role]?.shortLabel || stf.role}
                        </div>
                        {extraRoles.length > 0 && (
                          <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                            {extraRoles.join(' · ')}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                        {canSeeContact ? stf.email || '—' : 'Terlindung'}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs font-medium text-slate-700 whitespace-nowrap">
                        {canSeeContact ? stf.phone || '—' : 'Terlindung'}
                      </td>
                      {isFullSystemAccess && (
                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenEditStaff(stf)}
                              title="Sunting guru & tambah peranan"
                              className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                isEditMode
                                  ? 'border-teal-200 bg-teal-50 hover:bg-teal-100 text-[#0D6B5F]'
                                  : 'border-slate-200/90 bg-white hover:bg-[#F7FAF9] text-[#072420]'
                              }`}
                            >
                              {isEditMode ? (
                                <>
                                  <Plus className="w-3 h-3" />
                                  Edit / Peranan
                                </>
                              ) : (
                                <>
                                  <Pencil className="w-3 h-3" />
                                  Edit
                                </>
                              )}
                            </button>

                            {isConfirmingDelete ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmDeleteId(null);
                                    onDeleteStaff(stf);
                                  }}
                                  className="px-2.5 py-1.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  Buang
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 text-[11px] font-semibold cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(stf.id)}
                                disabled={isSelf}
                                title={
                                  isSelf
                                    ? 'Akaun sendiri tidak boleh dibuang'
                                    : `Buang ${stf.name}`
                                }
                                className={`p-1.5 rounded-xl border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                                  isEditMode
                                    ? 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700'
                                    : 'border-slate-200/90 bg-white hover:bg-rose-50 hover:text-rose-700 text-slate-400'
                                }`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
