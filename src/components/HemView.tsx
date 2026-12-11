import React from 'react';
import { Clock, Pencil, Plus, Search } from 'lucide-react';
import type {
  HemDisciplineStatus,
  HemSubTab,
  StudentDisciplineRecord,
  StudentFrequencyRow,
} from '../types';

interface HemViewProps {
  hemSubTab: HemSubTab;
  onHemSubTabChange: (tab: HemSubTab) => void;
  hemSearch: string;
  onHemSearchChange: (value: string) => void;
  canViewFullStudentDiscipline: boolean;
  allStudentDiscipline: StudentDisciplineRecord[];
  visibleStudentDiscipline: StudentDisciplineRecord[];
  studentFrequencySummary: StudentFrequencyRow[];
  onOpenStudentDisciplineModal: () => void;
  onUpdateHemStatus: (recordId: string, nextStatus: HemDisciplineStatus) => void;
  currentUserUid?: string;
  onEditStudentDiscipline?: (rec: StudentDisciplineRecord) => void;
}

export const HemView: React.FC<HemViewProps> = ({
  hemSubTab,
  onHemSubTabChange,
  hemSearch,
  onHemSearchChange,
  canViewFullStudentDiscipline,
  allStudentDiscipline,
  visibleStudentDiscipline,
  studentFrequencySummary,
  onOpenStudentDisciplineModal,
  onUpdateHemStatus,
  currentUserUid,
  onEditStudentDiscipline,
}) => {
  const filteredFrequency = studentFrequencySummary.filter((item) => {
    const q = hemSearch.trim().toLowerCase();
    return (
      !q ||
      item.studentName.toLowerCase().includes(q) ||
      item.className.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0D6B5F]">
            {canViewFullStudentDiscipline
              ? 'Hal Ehwal Murid (HEM) · Akses Penuh'
              : 'Hal Ehwal Murid (HEM) · Rekod Anda'}
          </p>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[#072420] tracking-tight">
            Rekod Disiplin &amp; Bimbingan Pelajar
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenStudentDisciplineModal}
          className="px-4 py-2.5 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold shadow-[0_2px_6px_rgba(13,107,95,0.22)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-auto transition-colors"
        >
          <Plus className="w-4 h-4" />
          Key-In Salah Laku Pelajar
        </button>
      </div>

      {/* Controls Bar */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/65 border border-slate-200/80 rounded-xl self-start">
          <button
            type="button"
            onClick={() => onHemSubTabChange('rekod')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              hemSubTab === 'rekod'
                ? 'bg-white text-[#072420] shadow-xs'
                : 'text-slate-600 hover:text-[#072420]'
            }`}
          >
            Senarai Rekod ({visibleStudentDiscipline.length})
          </button>

          {canViewFullStudentDiscipline && (
            <button
              type="button"
              onClick={() => onHemSubTabChange('kekerapan')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                hemSubTab === 'kekerapan'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-slate-600 hover:text-[#072420]'
              }`}
            >
              Kekerapan Nama Pelajar ({studentFrequencySummary.length})
            </button>
          )}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nama pelajar, kelas atau peristiwa..."
            value={hemSearch}
            onChange={(e) => onHemSearchChange(e.target.value)}
            className="pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-xs bg-white w-full focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 focus:border-[#0D6B5F]"
          />
        </div>
      </section>

      {/* Sub-tab 1: Discipline Records Table */}
      {hemSubTab === 'rekod' && (
        <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Tarikh &amp; Masa</th>
                  <th className="py-3.5 px-4">Kelas &amp; Pelajar Terlibat</th>
                  <th className="py-3.5 px-4">Peristiwa / Salah Laku</th>
                  <th className="py-3.5 px-4">Tindakan Guru</th>
                  <th className="py-3.5 px-6">Status &amp; Tindakan PK HEM</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleStudentDiscipline.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 px-6 text-center text-sm text-slate-500">
                      Tiada rekod disiplin pelajar dijumpai. Klik &ldquo;Key-In Salah Laku Pelajar&rdquo; untuk merekod kes baharu.
                    </td>
                  </tr>
                ) : (
                  visibleStudentDiscipline.map((rec) => {
                    const totalTimes = allStudentDiscipline.filter(
                      (x) =>
                        x.studentName.trim().toUpperCase() ===
                        rec.studentName.trim().toUpperCase()
                    ).length;

                    return (
                      <tr key={rec.id} className="hover:bg-[#F7FAF9] transition-colors">
                        <td className="py-3.5 px-6 whitespace-nowrap">
                          <div className="font-mono tabular-nums font-semibold text-[#072420]">
                            {rec.date}
                          </div>
                          <div className="text-xs text-slate-500 inline-flex items-center gap-1 mt-0.5 font-mono tabular-nums">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {rec.time}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#072420]">{rec.studentName}</span>
                            {canViewFullStudentDiscipline && (
                              <span
                                className={`text-xs font-mono tabular-nums font-bold ${
                                  totalTimes >= 2 ? 'text-rose-700' : 'text-amber-700'
                                }`}
                              >
                                · Naik {totalTimes}x
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-semibold text-[#0D6B5F] mt-0.5">
                            {rec.className}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Dilapor oleh: {rec.reportedBy}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700 max-w-xs leading-relaxed">
                          {rec.incident}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700 max-w-xs leading-relaxed">
                          {rec.teacherAction}
                        </td>
                        <td className="py-3.5 px-6">
                          {(() => {
                            const isInitialStatus =
                              rec.hemStatus === 'Baru Dikey-In • Rujukan PK HEM' ||
                              rec.hemStatus === 'Kes Berulang • Perhatian PK HEM';
                            const canEditRec =
                              Boolean(onEditStudentDiscipline) &&
                              (canViewFullStudentDiscipline ||
                                (Boolean(currentUserUid) &&
                                  rec.reportedByUid === currentUserUid &&
                                  isInitialStatus));

                            return (
                              <div className="flex items-center justify-between gap-2">
                                {canViewFullStudentDiscipline ? (
                                  <select
                                    value={rec.hemStatus}
                                    onChange={(e) =>
                                      onUpdateHemStatus(
                                        rec.id,
                                        e.target.value as HemDisciplineStatus
                                      )
                                    }
                                    className="text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200/90 bg-white text-[#072420] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0D6B5F]/30 focus:border-[#0D6B5F]"
                                  >
                                    <option value="Baru Dikey-In • Rujukan PK HEM">
                                      Baru Dikey-In • Rujukan PK HEM
                                    </option>
                                    <option value="Kes Berulang • Perhatian PK HEM">
                                      Kes Berulang • Perhatian PK HEM
                                    </option>
                                    <option value="Dalam Perhatian PK HEM">
                                      Dalam Perhatian PK HEM
                                    </option>
                                    <option value="Perlu Panggilan / Kaunseling">
                                      Perlu Panggilan / Kaunseling
                                    </option>
                                    <option value="Rujukan Waris / Surat Amaran">
                                      Rujukan Waris / Surat Amaran
                                    </option>
                                    <option value="Selesai Tindakan HEM">
                                      Selesai Tindakan HEM
                                    </option>
                                  </select>
                                ) : (
                                  <span className="text-xs font-semibold text-amber-700">
                                    {rec.hemStatus}
                                  </span>
                                )}

                                {canEditRec && onEditStudentDiscipline && (
                                  <button
                                    type="button"
                                    onClick={() => onEditStudentDiscipline(rec)}
                                    title="Edit rekod disiplin pelajar"
                                    aria-label={`Edit rekod disiplin ${rec.studentName}`}
                                    className="p-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-500 hover:text-[#0D6B5F] cursor-pointer shrink-0 transition-colors"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Sub-tab 2: Student Frequency Summary */}
      {hemSubTab === 'kekerapan' && canViewFullStudentDiscipline && (
        <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-6 py-4 bg-[#F6F9F8] border-b border-slate-200/85">
            <h2 className="font-display text-base font-bold text-[#072420]">
              Ringkasan Kekerapan Nama Pelajar Naik Disiplin (Cadangan Tindakan PK HEM)
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Nama Pelajar</th>
                  <th className="py-3.5 px-4">Kelas</th>
                  <th className="py-3.5 px-4 text-right">Kekerapan</th>
                  <th className="py-3.5 px-4">Peristiwa Terakhir</th>
                  <th className="py-3.5 px-6">Cadangan Tindakan Seterusnya</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFrequency.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 px-6 text-center text-sm text-slate-500">
                      Tiada rekod pelajar sepadan.
                    </td>
                  </tr>
                ) : (
                  filteredFrequency.map((row) => {
                    const actionSuggestion =
                      row.count >= 3
                        ? 'Amaran Bertulis & Panggilan Waris Segera'
                        : row.count === 2
                        ? 'Sesi Kaunseling & Amaran Lisan PK HEM'
                        : 'Pemantauan & Teguran Rekod Awal';

                    return (
                      <tr key={row.studentName} className="hover:bg-[#F7FAF9] transition-colors">
                        <td className="py-3.5 px-6 font-semibold text-[#072420]">
                          {row.studentName}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-[#0D6B5F]">
                          {row.className}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold">
                          <span
                            className={
                              row.count >= 3
                                ? 'text-rose-700'
                                : row.count === 2
                                ? 'text-amber-700'
                                : 'text-slate-700'
                            }
                          >
                            {row.count}x
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                          <div>{row.lastIncident}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                            Tarikh terakhir: {row.lastDate}
                          </div>
                        </td>
                        <td className="py-3.5 px-6 text-xs font-semibold text-[#072420]">
                          {actionSuggestion}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
