import type { CustomLeaveType, LeaveRequest, StaffLeaveQuota, StaffMember } from '../types';

export type LeaveCategoryGroup = 'Pengurusan' | 'Guru';
export type LeaveBucketKey = 'crk' | 'annual' | 'mc' | 'ctr' | 'ctg' | 'timeslip' | 'other';

export interface CustomLeaveUsageEntry {
  type: CustomLeaveType;
  quota: number;
  used: number;
  pending: number;
  remaining: number;
}

export interface StaffLeaveSummary {
  staff: StaffMember;
  group: LeaveCategoryGroup;
  isCustomQuota: boolean;
  note: string;
  ctrReason: string;
  // Total annual entitlement (days)
  crkQuota: number;
  annualQuota: number;
  mcQuota: number;
  ctrQuota: number;
  // Approved days used
  crkUsed: number;
  annualUsed: number;
  mcUsed: number;
  ctrUsed: number;
  ctgUsed: number;
  otherUsed: number;
  // Approved Time Slip count & total minutes
  timeSlipCount: number;
  timeSlipMinutes: number;
  // Pending approval days / counts
  crkPending: number;
  annualPending: number;
  mcPending: number;
  ctrPending: number;
  ctgPending: number;
  timeSlipPendingCount: number;
  otherPending: number;
  // Remaining balances
  crkRemaining: number;
  annualRemaining: number;
  mcRemaining: number;
  ctrRemaining: number;
  // Dynamic admin-created custom leave fields
  customUsage: Record<string, CustomLeaveUsageEntry>;
  customQuotaOverrides: Record<string, number>;
  totalApprovedDays: number;
  totalPendingRequests: number;
  requests: LeaveRequest[];
}

const PENGURUSAN_ROLES = new Set<StaffMember['role']>([
  'ADMIN',
  'PK_PENTADBIRAN',
  'PK_HEM',
  'PK_KOKURIKULUM',
  'PENYELARAS_TAHFIZ',
]);

export function isPengurusanLeaveGroup(staff: Pick<StaffMember, 'role' | 'position'>): boolean {
  if (PENGURUSAN_ROLES.has(staff.role)) return true;
  const pos = (staff.position || '').toUpperCase();
  return (
    pos.includes('GURU BESAR') ||
    pos.includes('PENOLONG KANAN') ||
    pos.includes('PKPA') ||
    pos.includes('PKHEM') ||
    pos.includes('PKKO') ||
    pos.includes('PKTD')
  );
}

export function getDefaultLeaveQuota(
  staff: Pick<StaffMember, 'role' | 'position'>
): {
  crkQuota: number;
  annualQuota: number;
  mcQuota: number;
  ctrQuota: number;
  group: LeaveCategoryGroup;
} {
  if (isPengurusanLeaveGroup(staff)) {
    return {
      group: 'Pengurusan',
      crkQuota: 10,
      annualQuota: 20,
      mcQuota: 0,
      ctrQuota: 0,
    };
  }
  return {
    group: 'Guru',
    crkQuota: 10,
    annualQuota: 0,
    mcQuota: 10,
    ctrQuota: 0,
  };
}

export function formatCustomLeaveOptionValue(type: Pick<CustomLeaveType, 'label' | 'code'>): string {
  const cleanLabel = type.label.trim();
  const cleanCode = type.code.trim().toUpperCase();
  if (!cleanCode || cleanLabel.toUpperCase().includes(`(${cleanCode})`)) {
    return cleanLabel;
  }
  return `${cleanLabel} (${cleanCode})`;
}

export function matchCustomLeaveType(
  leaveType: string,
  customLeaveTypes: CustomLeaveType[]
): CustomLeaveType | null {
  const lower = (leaveType || '').trim().toLowerCase();
  if (!lower) return null;
  for (const ct of customLeaveTypes) {
    const optVal = formatCustomLeaveOptionValue(ct).toLowerCase();
    const lbl = ct.label.trim().toLowerCase();
    const codeTag = `(${ct.code.trim().toLowerCase()})`;
    if (lower === optVal || lower === lbl || lower.includes(codeTag)) {
      return ct;
    }
  }
  return null;
}

export function classifyLeaveBucket(leaveType: string): LeaveBucketKey {
  const lower = (leaveType || '').toLowerCase();
  if (lower.includes('time slip') || lower.includes('timeslip')) {
    return 'timeslip';
  }
  if (lower.includes('ctg') || lower.includes('tanpa gaji')) {
    return 'ctg';
  }
  if (lower.includes('crk') || lower.includes('rehat khas')) {
    return 'crk';
  }
  if (lower.includes('tahunan') || lower.includes('annual')) {
    return 'annual';
  }
  if (lower.includes('mc') || lower.includes('sakit')) {
    return 'mc';
  }
  if (lower.includes('ctr') || lower.includes('tanpa rekod')) {
    return 'ctr';
  }
  return 'other';
}

export function isTimeSlipLeave(leaveType: string): boolean {
  return classifyLeaveBucket(leaveType) === 'timeslip';
}

export function parseTimeToMinutes(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function formatMinutesLabel(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return '';
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0 && mins > 0) return `${hours} jam ${mins} min`;
  if (hours > 0) return `${hours} jam`;
  return `${mins} min`;
}

export function formatTimeRangePeriod(
  timeStart: string,
  timeEnd: string
): { periodText: string; minutes: number; valid: boolean } {
  const startMin = parseTimeToMinutes(timeStart);
  const endMin = parseTimeToMinutes(timeEnd);
  if (startMin === null || endMin === null || endMin <= startMin) {
    return { periodText: '', minutes: 0, valid: false };
  }
  const diff = endMin - startMin;
  const dur = formatMinutesLabel(diff);
  return {
    periodText: `${timeStart} - ${timeEnd} (${dur})`,
    minutes: diff,
    valid: true,
  };
}

export function extractTimeSlipMinutes(period: string): number {
  const match = /(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/.exec(period || '');
  if (!match) return 0;
  const startMin = parseTimeToMinutes(match[1]);
  const endMin = parseTimeToMinutes(match[2]);
  if (startMin === null || endMin === null || endMin <= startMin) return 0;
  return endMin - startMin;
}

export function getLeaveDaysCount(leave: Pick<LeaveRequest, 'daysCount'>): number {
  const val = Number(leave.daysCount);
  if (Number.isFinite(val) && val >= 1) return Math.round(val);
  return 1;
}

export function matchesStaffLeave(leave: LeaveRequest, staff: StaffMember): boolean {
  if (leave.staffId && leave.staffId === staff.id) return true;
  if (
    leave.staffEmail &&
    staff.email &&
    leave.staffEmail.toLowerCase() === staff.email.toLowerCase()
  ) {
    return true;
  }
  return leave.staffName.trim().toLowerCase() === staff.name.trim().toLowerCase();
}

export function resolveStaffLeaveSummary(
  staff: StaffMember,
  customQuota: StaffLeaveQuota | undefined,
  allLeaveRequests: LeaveRequest[],
  customLeaveTypes: CustomLeaveType[] = []
): StaffLeaveSummary {
  const defaults = getDefaultLeaveQuota(staff);
  const crkQuota = customQuota ? customQuota.crkQuota : defaults.crkQuota;
  const annualQuota = customQuota ? customQuota.annualQuota : defaults.annualQuota;
  const mcQuota = customQuota ? customQuota.mcQuota : defaults.mcQuota;
  const ctrQuota = customQuota ? customQuota.ctrQuota ?? 0 : defaults.ctrQuota;
  const customQuotaOverrides = customQuota?.customQuotas || {};

  const customUsage: Record<string, CustomLeaveUsageEntry> = {};
  for (const ct of customLeaveTypes) {
    const defaultDays =
      defaults.group === 'Pengurusan' ? ct.defaultPengurusanQuota : ct.defaultGuruQuota;
    const resolvedQuota =
      ct.trackingMode === 'quota'
        ? typeof customQuotaOverrides[ct.id] === 'number'
          ? customQuotaOverrides[ct.id]
          : defaultDays
        : 0;
    customUsage[ct.id] = {
      type: ct,
      quota: Math.max(0, Math.round(resolvedQuota)),
      used: 0,
      pending: 0,
      remaining: Math.max(0, Math.round(resolvedQuota)),
    };
  }

  const staffLeaves = allLeaveRequests.filter((lv) => matchesStaffLeave(lv, staff));

  let crkUsed = 0;
  let annualUsed = 0;
  let mcUsed = 0;
  let ctrUsed = 0;
  let ctgUsed = 0;
  let otherUsed = 0;
  let customUsedTotal = 0;
  let timeSlipCount = 0;
  let timeSlipMinutes = 0;

  let crkPending = 0;
  let annualPending = 0;
  let mcPending = 0;
  let ctrPending = 0;
  let ctgPending = 0;
  let timeSlipPendingCount = 0;
  let otherPending = 0;

  let totalPendingRequests = 0;

  for (const lv of staffLeaves) {
    const days = getLeaveDaysCount(lv);
    const matchedCustom = matchCustomLeaveType(lv.leaveType, customLeaveTypes);

    if (matchedCustom && customUsage[matchedCustom.id]) {
      if (lv.status === 'Diluluskan') {
        customUsage[matchedCustom.id].used += days;
        customUsedTotal += days;
      } else if (lv.status === 'Menunggu Kelulusan') {
        totalPendingRequests += 1;
        customUsage[matchedCustom.id].pending += days;
      }
      continue;
    }

    const bucket = classifyLeaveBucket(lv.leaveType);

    if (lv.status === 'Diluluskan') {
      if (bucket === 'crk') crkUsed += days;
      else if (bucket === 'annual') annualUsed += days;
      else if (bucket === 'mc') mcUsed += days;
      else if (bucket === 'ctr') ctrUsed += days;
      else if (bucket === 'ctg') ctgUsed += days;
      else if (bucket === 'timeslip') {
        timeSlipCount += 1;
        timeSlipMinutes += extractTimeSlipMinutes(lv.period);
      } else otherUsed += days;
    } else if (lv.status === 'Menunggu Kelulusan') {
      totalPendingRequests += 1;
      if (bucket === 'crk') crkPending += days;
      else if (bucket === 'annual') annualPending += days;
      else if (bucket === 'mc') mcPending += days;
      else if (bucket === 'ctr') ctrPending += days;
      else if (bucket === 'ctg') ctgPending += days;
      else if (bucket === 'timeslip') timeSlipPendingCount += 1;
      else otherPending += days;
    }
  }

  for (const entry of Object.values(customUsage)) {
    entry.remaining = Math.max(0, entry.quota - entry.used);
  }

  return {
    staff,
    group: defaults.group,
    isCustomQuota: Boolean(customQuota),
    note: customQuota?.note || '',
    ctrReason: customQuota?.ctrReason || '',
    crkQuota,
    annualQuota,
    mcQuota,
    ctrQuota,
    crkUsed,
    annualUsed,
    mcUsed,
    ctrUsed,
    ctgUsed,
    otherUsed,
    timeSlipCount,
    timeSlipMinutes,
    crkPending,
    annualPending,
    mcPending,
    ctrPending,
    ctgPending,
    timeSlipPendingCount,
    otherPending,
    crkRemaining: Math.max(0, crkQuota - crkUsed),
    annualRemaining: Math.max(0, annualQuota - annualUsed),
    mcRemaining: Math.max(0, mcQuota - mcUsed),
    ctrRemaining: Math.max(0, ctrQuota - ctrUsed),
    customUsage,
    customQuotaOverrides,
    totalApprovedDays: crkUsed + annualUsed + mcUsed + ctrUsed + ctgUsed + customUsedTotal + otherUsed,
    totalPendingRequests,
    requests: staffLeaves,
  };
}
