import React, { useState } from 'react';
import {
  ArrowRightLeft,
  CalendarCheck2,
  FileSpreadsheet,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type {
  CustomLeaveType,
  ErpmSheet,
  LeaveRequest,
  PentadbiranSubTab,
  ReliefRecord,
  StaffLeaveQuota,
  StaffMember,
  TeacherDisciplineRecord,
} from '../types';
import { ErpmMatrixDashboard } from './ErpmMatrixDashboard';
import { LeaveRecordsPanel } from './LeaveRecordsPanel';
import type { StaffLeaveSummary } from '../utils/leaveQuotas';

interface PentadbiranViewProps {
  subTab: PentadbiranSubTab;
  onSubTabChange: (tab: PentadbiranSubTab) => void;
  currentUser: StaffMember;
  isFullSystemAccess: boolean;
  staffList: StaffMember[];
  erpmSheetsStatus: ErpmSheet[];
  leaveRequests: LeaveRequest[];
  leaveQuotas: Record<string, StaffLeaveQuota>;
  customLeaveTypes: CustomLeaveType[];
  reliefs: ReliefRecord[];
  teacherDisciplineList: TeacherDisciplineRecord[];
  activeErpmWeek: number;
  onChangeActiveErpmWeek: (weekNum: number) => void;
  lastErpmUpdatedLabel: string;
  isBulkScanningErpm: boolean;
  bulkScanErpmProgress: string;
  scanningErpmSheetId: string | null;
  onToggleErpmWeekCell: (sheet: ErpmSheet, weekCode: string) => void;
  onScanSingleErpmSheet: (sheet: ErpmSheet) => void;
  onScanAllErpmSheets: () => void;
  onOpenAddErpmTeacher: () => void;
  onOpenEditErpmTeacher: (sheet: ErpmSheet) => void;
  onDeleteErpmTeacher: (sheet: ErpmSheet) => void;
  onOpenDisciplineFromErpm: (sheet: ErpmSheet, weeksPending: string[]) => void;
  onOpenManualTeacherDiscipline: () => void;
  onToggleDisciplineStatus: (recordId: string) => void;
  onOpenLeaveModal: () => void;
  onOpenApproveReliefModal: (leave: LeaveRequest) => void;
  onRejectLeave: (leave: LeaveRequest) => void;
  onOpenEditLeaveQuota: (summary: StaffLeaveSummary) => void;
  onOpenManageCustomLeaveTypes: () => void;
  onOpenErpmDriveSync: () => void;
  missingStaffCount: number;
  onSyncAllSritsatStaff: () => void;
  onResetAllErpmData: () => Promise<void>;
  currentUserUid?: string;
  onEditLeave?: (leave: LeaveRequest) => void;
  onEditRelief?: (relief: ReliefRecord) => void;
  onEditTeacherDiscipline?: (rec: TeacherDisciplineRecord) => void;
  onDeleteTeacherDiscipline?: (rec: TeacherDisciplineRecord) => void;
}

export const PentadbiranView: React.FC<PentadbiranViewProps> = ({
  subTab,
  onSubTabChange,
  currentUser,
  isFullSystemAccess,
  staffList,
  erpmSheetsStatus,
  leaveRequests,
  leaveQuotas,
  customLeaveTypes,
  reliefs,
  teacherDisciplineList,
  activeErpmWeek,
  onChangeActiveErpmWeek,
  lastErpmUpdatedLabel,
  isBulkScanningErpm,
  bulkScanErpmProgress,
  scanningErpmSheetId,
  onToggleErpmWeekCell,
  onScanSingleErpmSheet,
  onScanAllErpmSheets,
  onOpenAddErpmTeacher,
  onOpenEditErpmTeacher,
  onDeleteErpmTeacher,
  onOpenDisciplineFromErpm,
  onOpenManualTeacherDiscipline,
  onToggleDisciplineStatus,
  onOpenLeaveModal,
  onOpenApproveReliefModal,
  onRejectLeave,
  onOpenEditLeaveQuota,
  onOpenManageCustomLeaveTypes,
  onOpenErpmDriveSync,
  missingStaffCount,
  onSyncAllSritsatStaff,
  onResetAllErpmData,
  currentUserUid,
  onEditLeave,
  onEditRelief,
  onEditTeacherDiscipline,
  onDeleteTeacherDiscipline,
}) => {
  const [confirmDeleteDisciplineId, setConfirmDeleteDisciplineId] = useState<string | null>(null);
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0D6B5F]">
            Unit Pentadbiran &amp; Kualiti
          </p>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[#072420] tracking-tight">
            e-RPM, Cuti &amp; Relief Guru
          </h1>
        </div>

        {/* Segmented Control */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/65 border border-slate-200/80 rounded-xl self-start">
          <button
            type="button"
            onClick={() => onSubTabChange('erpm')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'erpm'
                ? 'bg-white text-[#072420] shadow-xs'
                : 'text-slate-600 hover:text-[#072420]'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#0D6B5F]" />
            Pemantauan e-RPM
          </button>

          <button
            type="button"
            onClick={() => onSubTabChange('rekod_cuti')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'rekod_cuti'
                ? 'bg-white text-[#072420] shadow-xs'
                : 'text-slate-600 hover:text-[#072420]'
            }`}
          >
            <CalendarCheck2 className="w-3.5 h-3.5 text-[#0D6B5F]" />
            Rekod Cuti Guru
          </button>

          <button
            type="button"
            onClick={() => onSubTabChange('cuti_relief')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'cuti_relief'
                ? 'bg-white text-[#072420] shadow-xs'
                : 'text-slate-600 hover:text-[#072420]'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-[#0D6B5F]" />
            Cuti &amp; Relief ({leaveRequests.length})
          </button>

          {isFullSystemAccess && (
            <button
              type="button"
              onClick={() => onSubTabChange('disiplin_guru')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'disiplin_guru'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-slate-600 hover:text-[#072420]'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
              Disiplin Guru ({teacherDisciplineList.length})
            </button>
          )}
        </div>
      </div>

      {/* Sub-tab 1: e-RPM Monitoring (M1–M44 Matrix & Unit Summary Dashboard) */}
      {subTab === 'erpm' && (
        <ErpmMatrixDashboard
          isFullSystemAccess={isFullSystemAccess}
          staffList={staffList}
          erpmSheetsStatus={erpmSheetsStatus}
          activeWeekNumber={activeErpmWeek}
          onChangeActiveWeek={onChangeActiveErpmWeek}
          lastUpdatedLabel={lastErpmUpdatedLabel}
          isBulkScanning={isBulkScanningErpm}
          bulkScanProgress={bulkScanErpmProgress}
          scanningSheetId={scanningErpmSheetId}
          onToggleWeekCell={onToggleErpmWeekCell}
          onScanSingleSheet={onScanSingleErpmSheet}
          onScanAllSheets={onScanAllErpmSheets}
          onOpenAddTeacher={onOpenAddErpmTeacher}
          onOpenEditTeacher={onOpenEditErpmTeacher}
          onDeleteTeacher={onDeleteErpmTeacher}
          onOpenDisciplineFromErpm={onOpenDisciplineFromErpm}
          onOpenDriveSync={onOpenErpmDriveSync}
          missingStaffCount={missingStaffCount}
          onSyncAllSritsatStaff={onSyncAllSritsatStaff}
          onResetAllErpmData={onResetAllErpmData}
        />
      )}

      {/* Sub-tab 2: Rekod Cuti Guru (Personal Balances, Admin Quota Management & History) */}
      {subTab === 'rekod_cuti' && (
        <LeaveRecordsPanel
          mode="rekod_cuti"
          currentUser={currentUser}
          currentUserUid={currentUserUid}
          isFullSystemAccess={isFullSystemAccess}
          staffList={staffList}
          leaveRequests={leaveRequests}
          leaveQuotas={leaveQuotas}
          customLeaveTypes={customLeaveTypes}
          reliefs={reliefs}
          onOpenLeaveModal={onOpenLeaveModal}
          onOpenApproveReliefModal={onOpenApproveReliefModal}
          onRejectLeave={onRejectLeave}
          onEditLeave={onEditLeave}
          onEditRelief={onEditRelief}
          onOpenEditLeaveQuota={onOpenEditLeaveQuota}
          onOpenManageCustomLeaveTypes={onOpenManageCustomLeaveTypes}
        />
      )}

      {/* Sub-tab 3: Leave Applications & Synchronized Relief */}
      {subTab === 'cuti_relief' && (
        <LeaveRecordsPanel
          mode="cuti_relief"
          currentUser={currentUser}
          currentUserUid={currentUserUid}
          isFullSystemAccess={isFullSystemAccess}
          staffList={staffList}
          leaveRequests={leaveRequests}
          leaveQuotas={leaveQuotas}
          customLeaveTypes={customLeaveTypes}
          reliefs={reliefs}
          onOpenLeaveModal={onOpenLeaveModal}
          onOpenApproveReliefModal={onOpenApproveReliefModal}
          onRejectLeave={onRejectLeave}
          onEditLeave={onEditLeave}
          onEditRelief={onEditRelief}
          onOpenEditLeaveQuota={onOpenEditLeaveQuota}
          onOpenManageCustomLeaveTypes={onOpenManageCustomLeaveTypes}
          onSwitchToRekodCuti={() => onSubTabChange('rekod_cuti')}
        />
      )}

      {/* Sub-tab 3: Teacher Discipline (Admin Only) */}
      {subTab === 'disiplin_guru' && isFullSystemAccess && (
        <section className="bg-white border border-slate-200/85 rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-6 py-4 bg-[#F6F9F8] border-b border-slate-200/85 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#072420] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                Rekod Disiplin &amp; Salah Laku Guru ({teacherDisciplineList.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Rekod sulit pentadbiran · Hanya boleh diakses oleh Guru Besar &amp; PK Pentadbiran
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenManualTeacherDiscipline}
              className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold shadow-[0_2px_6px_rgba(190,18,60,0.2)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Rekod Disiplin
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F6F9F8] border-b border-slate-200/85 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Tarikh &amp; Guru</th>
                  <th className="py-3.5 px-4">Jenis Salah Laku / Isu</th>
                  <th className="py-3.5 px-4">Minggu / Rujukan Rekod</th>
                  <th className="py-3.5 px-4">Tindakan Diambil</th>
                  <th className="py-3.5 px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teacherDisciplineList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 px-6 text-center text-sm text-slate-500">
                      Tiada rekod disiplin guru buat masa ini.
                    </td>
                  </tr>
                ) : (
                  teacherDisciplineList.map((rec) => (
                    <tr key={rec.id} className="hover:bg-[#F7FAF9] transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="font-semibold text-[#072420]">{rec.teacherName}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {rec.position} · <span className="font-mono tabular-nums">{rec.date}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-rose-700">
                        {rec.offenseType}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {rec.weeksRef ? (
                          <div className="font-semibold text-[#072420]">{rec.weeksRef}</div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                        {rec.fileName && (
                          <div className="font-mono text-[11px] text-slate-400 mt-0.5">
                            {rec.fileName}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 max-w-xs">
                        <div>{rec.actionTaken}</div>
                        <div className="text-[11px] text-slate-400 mt-1">Oleh: {rec.recordedBy}</div>
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleDisciplineStatus(rec.id)}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                              rec.status === 'Selesai'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                            }`}
                          >
                            {rec.status}
                          </button>
                          {onEditTeacherDiscipline && (
                            <button
                              type="button"
                              onClick={() => onEditTeacherDiscipline(rec)}
                              title="Edit rekod disiplin guru"
                              aria-label={`Edit rekod disiplin ${rec.teacherName}`}
                              className="p-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-500 hover:text-[#0D6B5F] cursor-pointer transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onDeleteTeacherDiscipline &&
                            (confirmDeleteDisciplineId === rec.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmDeleteDisciplineId(null);
                                    onDeleteTeacherDiscipline(rec);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-rose-700 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  Padam
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteDisciplineId(null)}
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteDisciplineId(rec.id)}
                                title="Padam rekod disiplin guru"
                                aria-label={`Padam rekod disiplin ${rec.teacherName}`}
                                className="p-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-700 cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
