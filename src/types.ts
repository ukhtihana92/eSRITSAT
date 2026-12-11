export type StaffRole =
  | 'ADMIN'
  | 'PK_PENTADBIRAN'
  | 'PK_HEM'
  | 'PK_KOKURIKULUM'
  | 'PENYELARAS_TAHFIZ'
  | 'KAUNSELOR'
  | 'GURU';

export interface StaffProfile {
  id: string;
  bil: number;
  name: string;
  position: string;
  role: StaffRole;
  extraRoles?: string[];
  subject: string;
  isGuruTahfiz: boolean;
  isGuruRelief: boolean;
  status: 'Aktif' | 'Cuti Panjang' | 'Tidak Aktif';
}

export interface StaffPrivate {
  staffId: string;
  email: string;
  phone: string;
}

export interface StaffMember extends StaffProfile {
  email: string;
  phone: string;
}

export type ErpmWeeklyStatus =
  | 'Lengkap Sebelum Minggu Baru'
  | 'Disemak & Disahkan'
  | 'Belum Kemaskini';

export interface ErpmSheet {
  id: string;
  staffId: string;
  teacherName: string;
  teacherEmail: string;
  unit?: string;
  fileName: string;
  url: string;
  weeklyStatus: ErpmWeeklyStatus;
  latestWeek: string;
  missingWeeks: string[];
  completedWeeks?: string[];
  lastCheckedAt?: string;
}

export type HafazanMonthlyStatus = 'Lengkap Kemaskini' | 'Belum Kemaskini';

export interface HafazanClass {
  id: string;
  sheetTab: string;
  className: string;
  staffId: string;
  teacherName: string;
  teacherEmail: string;
  teacherNames?: string[];
  teacherEmails?: string[];
  juzukTarget: string;
  studentCount: number;
  sampaitarget: number;
  monthlyStatus: HafazanMonthlyStatus;
  latestMonth: string;
  lastSyncedAt?: string;
  parentReportMonth?: string;
  parentReportSentKeys?: string[];
  parentReportSentCount?: number;
  parentReportLastSentAt?: string;
}

export type HemDisciplineStatus =
  | 'Baru Dikey-In • Rujukan PK HEM'
  | 'Kes Berulang • Perhatian PK HEM'
  | 'Dalam Perhatian PK HEM'
  | 'Perlu Panggilan / Kaunseling'
  | 'Rujukan Waris / Surat Amaran'
  | 'Selesai Tindakan HEM';

export interface StudentDisciplineRecord {
  id: string;
  createdAtMs: number;
  date: string;
  time: string;
  className: string;
  studentName: string;
  incident: string;
  teacherAction: string;
  reportedBy: string;
  reportedByUid: string;
  hemStatus: HemDisciplineStatus;
}

export interface StudentFrequencyRow {
  studentName: string;
  className: string;
  count: number;
  lastDate: string;
  lastIncident: string;
  hemStatus: HemDisciplineStatus;
}

export type TeacherDisciplineStatus = 'Dalam Tindakan' | 'Selesai';

export interface TeacherDisciplineRecord {
  id: string;
  createdAtMs: number;
  date: string;
  teacherName: string;
  position: string;
  offenseType: string;
  weeksRef: string;
  fileName: string;
  actionTaken: string;
  recordedBy: string;
  recordedByUid: string;
  status: TeacherDisciplineStatus;
}

export type LeaveStatus = 'Menunggu Kelulusan' | 'Diluluskan' | 'Ditolak';

export interface LeaveRequest {
  id: string;
  createdAtMs: number;
  staffId: string;
  staffName: string;
  position: string;
  leaveType: string;
  date: string;
  period: string;
  className: string;
  daysCount?: number;
  staffEmail?: string;
  reason: string;
  status: LeaveStatus;
  reliefAssigned: string;
  requesterUid: string;
}

export type CustomLeaveTrackingMode = 'quota' | 'count_only';

export interface CustomLeaveType {
  id: string;
  code: string;
  label: string;
  trackingMode: CustomLeaveTrackingMode;
  defaultPengurusanQuota: number;
  defaultGuruQuota: number;
  active: boolean;
}

export interface StaffLeaveQuota {
  id: string;
  staffId: string;
  staffName: string;
  staffEmail: string;
  crkQuota: number;
  annualQuota: number;
  mcQuota: number;
  ctrQuota: number;
  ctrReason: string;
  customQuotas?: Record<string, number>;
  note: string;
}

export interface ReliefRecord {
  id: string;
  createdAtMs: number;
  date: string;
  absentTeacher: string;
  period: string;
  className: string;
  reliefTeacher: string;
  leaveRef: string;
  leaveId: string;
  createdByUid: string;
  published: boolean;
}

export interface SchoolMemo {
  id: string;
  createdAtMs: number;
  title: string;
  category: string;
  date: string;
  author: string;
  content: string;
  published: boolean;
  createdByUid: string;
}

export type AnnouncementBannerTag =
  | 'Pengumuman'
  | 'Segera'
  | 'Peringatan'
  | 'Program'
  | 'Takwim';

export type AnnouncementBannerPriority = 'normal' | 'penting' | 'segera';

export type AnnouncementBannerSpeed = 'perlahan' | 'sederhana' | 'pantas';

export interface AnnouncementBanner {
  id: string;
  message: string;
  tag: AnnouncementBannerTag;
  priority: AnnouncementBannerPriority;
  active: boolean;
  order: number;
  expiresAt: string;
  authorName: string;
  createdByUid: string;
  updatedAtMs: number;
}

export interface TakwimCountdown {
  id: string;
  createdAtMs: number;
  title: string;
  targetDate: string;
  location: string;
  published: boolean;
  createdByUid: string;
}

export type LeadershipFrameStyle = 'cutout' | 'framed';

export interface LeadershipCard {
  id: string;
  slotOrder: number;
  displayName: string;
  roleTitle: string;
  photoUrl: string;
  frameStyle: LeadershipFrameStyle;
  published: boolean;
}

export interface SchoolBranding {
  id: string;
  schoolName: string;
  crestUrl: string;
  bannerBgUrl: string;
  published: boolean;
}

export type KokurikulumCategory =
  | 'Badan Beruniform'
  | 'Kelab & Persatuan'
  | 'Sukan & Permainan';

export type KokurikulumUnitStatus = 'Aktif' | 'Tangguh';

export interface KokurikulumUnit {
  id: string;
  category: KokurikulumCategory;
  name: string;
  advisorStaffId: string;
  advisorName: string;
  meetingSchedule: string;
  memberCount: number;
  meetingsDone: number;
  meetingsTarget: number;
  sheetUrl: string;
  status: KokurikulumUnitStatus;
  published: boolean;
}

export type KokurikulumVerificationStatus = 'Menunggu Semakan' | 'Disahkan PKKO';

export interface KokurikulumMeeting {
  id: string;
  createdAtMs: number;
  unitId: string;
  unitName: string;
  category: KokurikulumCategory;
  meetingNo: number;
  date: string;
  presentCount: number;
  totalMembers: number;
  activitySummary: string;
  reportedBy: string;
  reportedByUid: string;
  verificationStatus: KokurikulumVerificationStatus;
  published: boolean;
}

export type KokurikulumLevel =
  | 'Sekolah'
  | 'Daerah'
  | 'Negeri'
  | 'Kebangsaan'
  | 'Antarabangsa';

export interface KokurikulumAchievement {
  id: string;
  createdAtMs: number;
  date: string;
  eventName: string;
  unitName: string;
  category: KokurikulumCategory;
  level: KokurikulumLevel;
  award: string;
  participants: string;
  advisorName: string;
  recordedByUid: string;
  published: boolean;
}

export type ActiveTab =
  | 'dashboard'
  | 'pentadbiran'
  | 'hem'
  | 'kokurikulum'
  | 'tahfiz'
  | 'direktori';
export type PentadbiranSubTab = 'erpm' | 'rekod_cuti' | 'cuti_relief' | 'disiplin_guru';
export type HemSubTab = 'rekod' | 'kekerapan';
export type KokurikulumSubTab = 'unit' | 'perjumpaan' | 'pencapaian';


