import React, { useEffect, useMemo, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BookOpen,
  Briefcase,
  CalendarPlus,
  Camera,
  CheckCircle2,
  ChevronRight,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  ShieldAlert,
  Trophy,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import {
  auth,
  clearDriveAccessToken,
  db,
  getDriveAccessToken,
  googleProvider,
  handleFirestoreError,
  OperationType,
  requestDriveAccessToken,
  setDriveAccessToken,
} from './firebase';
import type {
  ActiveTab,
  AnnouncementBanner,
  AnnouncementBannerSpeed,
  CustomLeaveType,
  ErpmSheet,
  HafazanClass,
  HemDisciplineStatus,
  HemSubTab,
  KokurikulumAchievement,
  KokurikulumMeeting,
  KokurikulumSubTab,
  KokurikulumUnit,
  LeadershipCard,
  LeaveRequest,
  PentadbiranSubTab,
  ReliefRecord,
  SchoolBranding,
  SchoolMemo,
  StaffLeaveQuota,
  StaffMember,
  StaffPrivate,
  StaffProfile,
  StudentDisciplineRecord,
  StudentFrequencyRow,
  TakwimCountdown,
  TeacherDisciplineRecord,
} from './types';
import {
  ADMIN_EMAILS,
  DEFAULT_SCHOOL_BRANDING,
  HAFAZAN_MASTER_SHEET,
  HEM_COUNSELOR_EMAILS,
  INITIAL_COUNTDOWNS,
  INITIAL_ERPM_SHEETS,
  INITIAL_HAFAZAN_CLASSES,
  INITIAL_KOKURIKULUM_ACHIEVEMENTS,
  INITIAL_KOKURIKULUM_MEETINGS,
  INITIAL_KOKURIKULUM_UNITS,
  INITIAL_LEADERSHIP_CARDS,
  INITIAL_LEAVE_REQUESTS,
  INITIAL_MEMOS,
  INITIAL_RELIEFS,
  INITIAL_STAFF_2027,
  INITIAL_STUDENT_DISCIPLINE,
  INITIAL_TEACHER_DISCIPLINE,
  isObsoleteHafazanClass,
  KOKO_COORD_EMAILS,
  ROLE_META,
  sanitizeString,
  TAHFIZ_COORD_EMAILS,
} from './data/seedData';
import { LoginScreen } from './components/LoginScreen';
import { SchoolHeroBanner, SritsatCrest } from './components/SchoolHeroBanner';
import emeraldMotifBg from './assets/images/sritsat_emerald_motif_1796880233955.jpg';
import { LeadershipEditorModal } from './components/LeadershipEditorModal';
import { ErpmDriveSyncModal } from './components/ErpmDriveSyncModal';
import { ErpmTeacherLinkModal } from './components/ErpmTeacherLinkModal';
import { DashboardView } from './components/DashboardView';
import { PentadbiranView } from './components/PentadbiranView';
import { HemView } from './components/HemView';
import { KokurikulumView } from './components/KokurikulumView';
import {
  KokurikulumAchievementModal,
  KokurikulumMeetingModal,
  KokurikulumUnitModal,
  type KokurikulumAchievementFormState,
  type KokurikulumMeetingFormState,
  type KokurikulumUnitFormState,
} from './components/KokurikulumModals';
import { TahfizView } from './components/TahfizView';
import { HafazanParentReportModal } from './components/HafazanParentReportModal';
import { DirektoriView } from './components/DirektoriView';
import {
  StaffEditorModal,
  type StaffEditorFormState,
} from './components/StaffEditorModal';
import {
  ApproveReliefModal,
  CountdownModal,
  EditHafazanClassModal,
  EditLeaveQuotaModal,
  EditMissingWeeksModal,
  EditReliefModal,
  LeaveRequestModal,
  MemoModal,
  StudentDisciplineModal,
  TeacherDisciplineModal,
  type CountdownFormState,
  type HafazanClassEditFormState,
  type LeaveFormState,
  type LeaveQuotaFormState,
  type MemoFormState,
  type ReliefEditFormState,
  type StudentDisciplineFormState,
  type TeacherDisciplineFormState,
} from './components/Modals';
import {
  CustomLeaveTypesModal,
  type CustomLeaveTypeInput,
} from './components/CustomLeaveTypesModal';
import { AnnouncementTickerBar } from './components/AnnouncementTickerBar';
import {
  AnnouncementBannerModal,
  type AnnouncementBannerInput,
} from './components/AnnouncementBannerModal';
import {
  HafazanSheetSyncModal,
  type HafazanClassTeacherUpdatePayload,
} from './components/HafazanSheetSyncModal';
import {
  formatTimeRangePeriod,
  isTimeSlipLeave,
  resolveStaffLeaveSummary,
  type StaffLeaveSummary,
} from './utils/leaveQuotas';
import {
  hasPendingCloudSync,
  loadLocalMediaState,
  mergeWithDefaultLineup,
  saveLocalMediaState,
  setPendingCloudSync,
} from './utils/localMediaStore';
import { cutoutPortraitFromUrl } from './utils/bodyCutout';
import {
  extractSpreadsheetId,
  loadLiveErpmSheetConfig,
  saveLiveErpmSheetConfig,
  type LiveErpmSheetConfig,
} from './utils/sheetsErpmLiveFeed';
import {
  autoLinkTeacherSheetsFromGoogleDrive,
  computeWeeklySummaryFromCompleted,
  extractTeacherWeeklyStatusFromSheet,
  loadActiveErpmWeek,
  normalizeWeekCode,
  resolveSheetCompletedWeeks,
  resolveSheetUnit,
  saveActiveErpmWeek,
  sortWeekCodes,
} from './utils/individualErpmExtractor';

async function commitLeadershipAndBrandingToFirestore(
  cards: LeadershipCard[],
  branding: SchoolBranding
): Promise<void> {
  const CHUNK_SIZE = 6;
  for (let i = 0; i < cards.length; i += CHUNK_SIZE) {
    const chunk = cards.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const card of chunk) {
      batch.set(doc(db, 'leadershipCards', card.id), {
        slotOrder: card.slotOrder,
        displayName: sanitizeString(card.displayName, 100),
        roleTitle: sanitizeString(card.roleTitle, 80),
        photoUrl: card.photoUrl.trim(),
        frameStyle: card.frameStyle === 'framed' ? 'framed' : 'cutout',
        published: true,
        updatedAt: serverTimestamp(),
      });
    }
    if (i + CHUNK_SIZE >= cards.length) {
      batch.set(doc(db, 'schoolBranding', 'main'), {
        schoolName: sanitizeString(branding.schoolName, 140),
        crestUrl: branding.crestUrl.trim(),
        bannerBgUrl: branding.bannerBgUrl.trim(),
        published: true,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof val === 'number') return val;
  return 0;
}

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Live Firestore states
  const [staffProfiles, setStaffProfiles] = useState<StaffProfile[]>([]);
  const [staffPrivates, setStaffPrivates] = useState<Record<string, StaffPrivate>>({});
  const [erpmSheetsStatus, setErpmSheetsStatus] = useState<ErpmSheet[]>([]);
  const [hafazanClasses, setHafazanClasses] = useState<HafazanClass[]>([]);
  const [studentDisciplineList, setStudentDisciplineList] = useState<StudentDisciplineRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [leaveQuotas, setLeaveQuotas] = useState<Record<string, StaffLeaveQuota>>({});
  const [customLeaveTypes, setCustomLeaveTypes] = useState<CustomLeaveType[]>([]);
  const [teacherDisciplineList, setTeacherDisciplineList] = useState<TeacherDisciplineRecord[]>([]);
  const [reliefs, setReliefs] = useState<ReliefRecord[]>([]);
  const [memos, setMemos] = useState<SchoolMemo[]>([]);
  const [announcementBanners, setAnnouncementBanners] = useState<AnnouncementBanner[]>([]);
  const [showAnnouncementBannerModal, setShowAnnouncementBannerModal] = useState(false);
  const [bannerSpeed, setBannerSpeed] = useState<AnnouncementBannerSpeed>(() => {
    try {
      const saved = localStorage.getItem('sritsat_banner_speed');
      if (saved === 'perlahan' || saved === 'sederhana' || saved === 'pantas') {
        return saved;
      }
    } catch {
      // Ignore storage restrictions
    }
    return 'sederhana';
  });
  const [countdowns, setCountdowns] = useState<TakwimCountdown[]>([]);
  const [kokurikulumUnits, setKokurikulumUnits] = useState<KokurikulumUnit[]>([]);
  const [kokurikulumMeetings, setKokurikulumMeetings] = useState<KokurikulumMeeting[]>([]);
  const [kokurikulumAchievements, setKokurikulumAchievements] = useState<
    KokurikulumAchievement[]
  >([]);
  const [leadershipCards, setLeadershipCards] = useState<LeadershipCard[]>(
    INITIAL_LEADERSHIP_CARDS
  );
  const [schoolBranding, setSchoolBranding] = useState<SchoolBranding>(
    DEFAULT_SCHOOL_BRANDING
  );
  const [showLeadershipEditor, setShowLeadershipEditor] = useState(false);
  const [editorFocusSlot, setEditorFocusSlot] = useState<number | null>(null);
  const [cutoutProgressText, setCutoutProgressText] = useState<string | null>(null);

  const openLeadershipEditor = (slotOrder?: number) => {
    setEditorFocusSlot(slotOrder ?? null);
    setShowLeadershipEditor(true);
  };

  // Admin preview-as-account switcher
  const [previewStaffId, setPreviewStaffId] = useState<string>('');

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [pentadbiranSubTab, setPentadbiranSubTab] = useState<PentadbiranSubTab>('erpm');
  const [hemSubTab, setHemSubTab] = useState<HemSubTab>('rekod');
  const [kokurikulumSubTab, setKokurikulumSubTab] = useState<KokurikulumSubTab>('unit');
  const [hafazanSearch, setHafazanSearch] = useState('');
  const [hemSearch, setHemSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showDashboardGallery, setShowDashboardGallery] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal states
  const [editingWeeksSheet, setEditingWeeksSheet] = useState<ErpmSheet | null>(null);
  const [weeksInputText, setWeeksInputText] = useState('');
  const [showErpmDriveSyncModal, setShowErpmDriveSyncModal] = useState(false);
  const [showHafazanSyncModal, setShowHafazanSyncModal] = useState(false);
  const [editingHafazanClassId, setEditingHafazanClassId] = useState<string | null>(null);
  const [parentReportClass, setParentReportClass] = useState<HafazanClass | null>(null);
  const [liveSheetConfig, setLiveSheetConfig] = useState<LiveErpmSheetConfig | null>(() =>
    loadLiveErpmSheetConfig()
  );
  const [activeErpmWeek, setActiveErpmWeek] = useState<number>(() => loadActiveErpmWeek());
  const [showTeacherLinkModal, setShowTeacherLinkModal] = useState(false);
  const [editingTeacherLinkSheet, setEditingTeacherLinkSheet] = useState<ErpmSheet | null>(null);
  const [isBulkScanningErpm, setIsBulkScanningErpm] = useState(false);
  const [bulkScanErpmProgress, setBulkScanErpmProgress] = useState('');
  const [scanningErpmSheetId, setScanningErpmSheetId] = useState<string | null>(null);
  const [lastErpmUpdatedLabel, setLastErpmUpdatedLabel] = useState<string>(() =>
    `${new Date().toLocaleString('ms-MY', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })} (Cloud Firestore)`
  );

  const [showTeacherDisciplineModal, setShowTeacherDisciplineModal] = useState(false);
  const [editingTeacherDiscipline, setEditingTeacherDiscipline] =
    useState<TeacherDisciplineRecord | null>(null);
  const [teacherDisciplineForm, setTeacherDisciplineForm] = useState<TeacherDisciplineFormState>({
    date: new Date().toISOString().slice(0, 10),
    teacherName: '',
    position: 'GURU AKADEMIK',
    offenseType: 'Kelewatan Penghantaran e-RPM',
    weeksRef: '',
    fileName: '',
    actionTaken: 'Amaran & Panggilan Perbincangan Pentadbiran',
    status: 'Dalam Tindakan',
  });

  const [showStudentDisciplineModal, setShowStudentDisciplineModal] = useState(false);
  const [editingStudentDiscipline, setEditingStudentDiscipline] =
    useState<StudentDisciplineRecord | null>(null);
  const [studentDisciplineForm, setStudentDisciplineForm] = useState<StudentDisciplineFormState>({
    date: new Date().toISOString().slice(0, 10),
    time: '09:30 PG',
    className: '4 IBNU SINA',
    studentName: '',
    incident: '',
    teacherAction: '',
  });

  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [editingLeaveRequest, setEditingLeaveRequest] = useState<LeaveRequest | null>(null);
  const [leaveForm, setLeaveForm] = useState<LeaveFormState>({
    leaveType: 'Cuti Rehat Khas (CRK)',
    date: new Date().toISOString().slice(0, 10),
    daysCount: 1,
    period: 'Sepenuh Hari',
    timeStart: '09:00',
    timeEnd: '11:00',
    reason: '',
  });

  const [editingRelief, setEditingRelief] = useState<ReliefRecord | null>(null);
  const [reliefEditForm, setReliefEditForm] = useState<ReliefEditFormState>({
    date: new Date().toISOString().slice(0, 10),
    className: '',
    period: '',
    reliefTeacher: '',
    leaveRef: '',
  });

  const [editingHafazanClassDetail, setEditingHafazanClassDetail] = useState<HafazanClass | null>(
    null
  );
  const [hafazanClassEditForm, setHafazanClassEditForm] = useState<HafazanClassEditFormState>({
    juzukTarget: '',
    studentCount: 25,
    sampaitarget: 0,
    latestMonth: 'Januari 2027',
    monthlyStatus: 'Belum Kemaskini',
  });

  const [editingLeaveQuotaSummary, setEditingLeaveQuotaSummary] =
    useState<StaffLeaveSummary | null>(null);
  const [showCustomLeaveTypesModal, setShowCustomLeaveTypesModal] = useState(false);
  const [leaveQuotaForm, setLeaveQuotaForm] = useState<LeaveQuotaFormState>({
    crkQuota: 10,
    annualQuota: 0,
    mcQuota: 10,
    ctrQuota: 0,
    ctrReason: '',
    customQuotas: {},
    note: '',
  });

  const [linkingLeaveItem, setLinkingLeaveItem] = useState<LeaveRequest | null>(null);
  const [approvedLeaveJustNow, setApprovedLeaveJustNow] = useState(false);
  const [selectedReliefTeacher, setSelectedReliefTeacher] = useState('MUHAMMAD DANIEL BIN BADRUL');

  const [showMemoModal, setShowMemoModal] = useState(false);
  const [editingMemo, setEditingMemo] = useState<SchoolMemo | null>(null);
  const [memoForm, setMemoForm] = useState<MemoFormState>({
    title: '',
    category: 'Pengumuman Rasmi',
    content: '',
  });

  const [showCountdownModal, setShowCountdownModal] = useState(false);
  const [editingCountdown, setEditingCountdown] = useState<TakwimCountdown | null>(null);
  const [countdownForm, setCountdownForm] = useState<CountdownFormState>({
    title: '',
    targetDate: new Date().toISOString().slice(0, 10),
    location: 'Semua Kelas SRITSAT',
  });

  const [showKokoUnitModal, setShowKokoUnitModal] = useState(false);
  const [editingKokoUnit, setEditingKokoUnit] = useState<KokurikulumUnit | null>(null);
  const [kokoUnitForm, setKokoUnitForm] = useState<KokurikulumUnitFormState>({
    category: 'Badan Beruniform',
    name: '',
    advisorStaffId: 'STF005',
    meetingSchedule: 'Rabu · 2:30 – 4:00 PTG',
    memberCount: 30,
    meetingsDone: 0,
    meetingsTarget: 12,
    sheetUrl: '',
    status: 'Aktif',
  });

  const [showKokoMeetingModal, setShowKokoMeetingModal] = useState(false);
  const [editingKokoMeeting, setEditingKokoMeeting] = useState<KokurikulumMeeting | null>(null);
  const [kokoMeetingForm, setKokoMeetingForm] = useState<KokurikulumMeetingFormState>({
    unitId: 'KOKO_BB_01',
    meetingNo: 1,
    date: new Date().toISOString().slice(0, 10),
    presentCount: 25,
    totalMembers: 30,
    activitySummary: '',
  });

  const [showKokoAchievementModal, setShowKokoAchievementModal] = useState(false);
  const [editingKokoAchievement, setEditingKokoAchievement] =
    useState<KokurikulumAchievement | null>(null);
  const [kokoAchievementForm, setKokoAchievementForm] =
    useState<KokurikulumAchievementFormState>({
      date: new Date().toISOString().slice(0, 10),
      eventName: '',
      unitName: 'Kelab Memanah Sunnah SRITSAT',
      category: 'Sukan & Permainan',
      level: 'Daerah',
      award: '',
      participants: '',
      advisorName: 'MUHAMMAD JAILANI SHOLEHIN BIN ISA',
    });

  const [showStaffEditorModal, setShowStaffEditorModal] = useState(false);
  const [editingStaffMember, setEditingStaffMember] = useState<StaffMember | null>(null);
  const [staffEditorForm, setStaffEditorForm] = useState<StaffEditorFormState>({
    bil: 1,
    name: '',
    position: 'GURU AKADEMIK',
    role: 'GURU',
    extraRoles: [],
    subject: 'Akademik',
    email: '',
    phone: '',
    isGuruTahfiz: false,
    isGuruRelief: false,
    status: 'Aktif',
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 3600);
  };

  // Merge public staff profiles with authorized private PII records
  const staffList: StaffMember[] = useMemo(() => {
    const source =
      staffProfiles.length > 0
        ? staffProfiles
        : INITIAL_STAFF_2027.map(({ email: _e, phone: _p, ...pub }) => pub);
    return source
      .map((pub) => {
        const priv = staffPrivates[pub.id];
        return {
          ...pub,
          email: priv?.email || '',
          phone: priv?.phone || '',
        };
      })
      .sort((a, b) => (a.bil || 999) - (b.bil || 999));
  }, [staffProfiles, staffPrivates]);

  const verifiedEmail = (firebaseUser?.email || '').toLowerCase();
  const isRealAdmin =
    Boolean(firebaseUser?.emailVerified) && ADMIN_EMAILS.includes(verifiedEmail);
  const isRealTahfizCoord =
    Boolean(firebaseUser?.emailVerified) && TAHFIZ_COORD_EMAILS.includes(verifiedEmail);
  const isRealHemCounselor =
    Boolean(firebaseUser?.emailVerified) && HEM_COUNSELOR_EMAILS.includes(verifiedEmail);
  const isRealKokoCoord =
    Boolean(firebaseUser?.emailVerified) && KOKO_COORD_EMAILS.includes(verifiedEmail);
  const isRealManagement =
    isRealAdmin || isRealTahfizCoord || isRealHemCounselor || isRealKokoCoord;

  const realStaffProfile: StaffMember | null = useMemo(() => {
    if (!firebaseUser) return null;
    const byLiveEmail = staffList.find(
      (s) => s.email && s.email.toLowerCase() === verifiedEmail
    );
    if (byLiveEmail) return byLiveEmail;

    const bySeedEmail = INITIAL_STAFF_2027.find(
      (s) => s.email && s.email.toLowerCase() === verifiedEmail
    );
    if (bySeedEmail) {
      return {
        ...bySeedEmail,
        email: verifiedEmail,
      };
    }

    return {
      id: `USR_${firebaseUser.uid.slice(0, 8)}`,
      bil: 99,
      name: (firebaseUser.displayName || verifiedEmail || 'GURU SRITSAT').toUpperCase(),
      position: 'GURU SRITSAT',
      email: verifiedEmail,
      phone: '',
      role: 'GURU',
      subject: 'Akademik / Umum',
      isGuruTahfiz: false,
      isGuruRelief: false,
      status: 'Aktif',
    };
  }, [firebaseUser, staffList, verifiedEmail]);

  const currentUser: StaffMember | null = useMemo(() => {
    if (!realStaffProfile) return null;
    if (isRealAdmin && previewStaffId) {
      const target = staffList.find((s) => s.id === previewStaffId);
      if (target) return target;
    }
    return realStaffProfile;
  }, [realStaffProfile, isRealAdmin, previewStaffId, staffList]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setPreviewStaffId('');
      }
    });
    return () => unsub();
  }, []);

  // Hydrate locally saved 28-staff photos & branding immediately from IndexedDB + live sync from Firestore
  useEffect(() => {
    let active = true;
    void loadLocalMediaState().then(({ cards, branding }) => {
      if (!active) return;
      if (cards) setLeadershipCards(cards);
      if (branding) setSchoolBranding(branding);
    });

    const unsubLeaders = onSnapshot(
      query(collection(db, 'leadershipCards'), where('published', '==', true), limit(50)),
      (snap) => {
        if (hasPendingCloudSync()) return;
        if (snap.empty) return;
        const incoming: LeadershipCard[] = snap.docs
          .map((d) => {
            const data = d.data();
            const slotOrder = Number(data.slotOrder);
            return {
              id: d.id,
              slotOrder,
              displayName: String(data.displayName || ''),
              roleTitle: String(data.roleTitle || ''),
              photoUrl: String(data.photoUrl || ''),
              frameStyle: (data.frameStyle === 'framed' ? 'framed' : 'cutout') as 'cutout' | 'framed',
              published: Boolean(data.published),
            };
          })
          .filter((item) => item.slotOrder >= 1 && item.slotOrder <= 50);

        const merged = mergeWithDefaultLineup(incoming);
        setLeadershipCards(merged);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'leadershipCards')
    );

    const unsubBranding = onSnapshot(
      query(collection(db, 'schoolBranding'), where('published', '==', true), limit(5)),
      (snap) => {
        if (hasPendingCloudSync()) return;
        if (snap.empty) return;
        const mainDoc = snap.docs.find((d) => d.id === 'main') || snap.docs[0];
        const data = mainDoc.data();
        setSchoolBranding({
          id: mainDoc.id,
          schoolName: String(data.schoolName || DEFAULT_SCHOOL_BRANDING.schoolName),
          crestUrl: String(data.crestUrl || ''),
          bannerBgUrl: String(data.bannerBgUrl || ''),
          published: Boolean(data.published),
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'schoolBranding')
    );

    return () => {
      active = false;
      unsubLeaders();
      unsubBranding();
    };
  }, []);

  // Seed Firestore once (Admin only) & attach role-compliant real-time listeners
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) return;

    let isMounted = true;
    const unsubscribers: Array<() => void> = [];

    const setupFirestore = async () => {
      try {
        if (isRealAdmin) {
          const staffSnap = await getDocs(collection(db, 'staffProfiles'));
          if (staffSnap.empty) {
            const batch = writeBatch(db);
            for (const stf of INITIAL_STAFF_2027) {
              batch.set(doc(db, 'staffProfiles', stf.id), {
                bil: stf.bil,
                name: stf.name,
                position: stf.position,
                role: stf.role,
                subject: stf.subject,
                isGuruTahfiz: stf.isGuruTahfiz,
                isGuruRelief: stf.isGuruRelief,
                status: stf.status,
                updatedAt: serverTimestamp(),
              });
              batch.set(doc(db, 'staffPrivate', stf.id), {
                staffId: stf.id,
                email: stf.email.toLowerCase(),
                phone: stf.phone,
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          }

          // One-time clean population of official 33-teacher SRITSAT 2027 e-RPM roster (BIL 1-33)
          const erpmRoster33Key = 'sritsat_erpm_roster_33_2027_v2';
          if (window.localStorage.getItem(erpmRoster33Key) !== '1') {
            const erpmSnap = await getDocs(collection(db, 'erpmSheets'));
            if (!erpmSnap.empty) {
              const CHUNK = 200;
              for (let i = 0; i < erpmSnap.docs.length; i += CHUNK) {
                const batch = writeBatch(db);
                for (const d of erpmSnap.docs.slice(i, i + CHUNK)) {
                  batch.delete(d.ref);
                }
                await batch.commit();
              }
            }

            const seedBatch = writeBatch(db);
            for (const sheet of INITIAL_ERPM_SHEETS) {
              seedBatch.set(doc(db, 'erpmSheets', sheet.id), {
                staffId: sheet.staffId,
                unit: sanitizeString(sheet.unit || 'SRITSAT', 40),
                teacherName: sanitizeString(sheet.teacherName, 120),
                teacherEmail: sanitizeString(sheet.teacherEmail.toLowerCase(), 160),
                fileName: sanitizeString(sheet.fileName, 160),
                url: sanitizeString(sheet.url, 500),
                weeklyStatus: sheet.weeklyStatus,
                latestWeek: sanitizeString(sheet.latestWeek, 40),
                missingWeeks: (sheet.missingWeeks || []).slice(0, 44),
                completedWeeks: (sheet.completedWeeks || []).slice(0, 44),
                lastCheckedAt: sanitizeString(sheet.lastCheckedAt || '', 40),
                updatedAt: serverTimestamp(),
              });
            }
            await seedBatch.commit();

            saveLiveErpmSheetConfig(null);
            setLiveSheetConfig(null);
            saveActiveErpmWeek(1);
            setActiveErpmWeek(1);
            try {
              window.localStorage.setItem(erpmRoster33Key, '1');
            } catch {
              // Ignore storage errors
            }
            showToast(
              'Senarai rasmi 33 guru e-RPM 2027 telah dimuatkan. Klik "Auto-Paut Drive & Semak Live" untuk sambungan live.'
            );
          }

          const hafazanSnap = await getDocs(collection(db, 'hafazanClasses'));
          if (hafazanSnap.empty) {
            const batch = writeBatch(db);
            for (const cls of INITIAL_HAFAZAN_CLASSES) {
              batch.set(doc(db, 'hafazanClasses', cls.id), {
                sheetTab: cls.sheetTab,
                className: cls.className,
                staffId: cls.staffId,
                teacherName: cls.teacherName,
                teacherEmail: cls.teacherEmail.toLowerCase(),
                juzukTarget: cls.juzukTarget,
                studentCount: cls.studentCount,
                sampaitarget: cls.sampaitarget,
                monthlyStatus: cls.monthlyStatus,
                latestMonth: cls.latestMonth,
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          } else {
            const obsoleteDocs = hafazanSnap.docs.filter((d) => {
              const data = d.data() as Partial<HafazanClass>;
              return isObsoleteHafazanClass({
                id: d.id,
                sheetTab: data.sheetTab,
                className: data.className,
              });
            });
            if (obsoleteDocs.length > 0) {
              const cleanupBatch = writeBatch(db);
              for (const obsoleteDoc of obsoleteDocs) {
                cleanupBatch.delete(doc(db, 'hafazanClasses', obsoleteDoc.id));
              }
              await cleanupBatch.commit();
            }
          }

          const sdisSnap = await getDocs(collection(db, 'studentDiscipline'));
          if (sdisSnap.empty) {
            const batch = writeBatch(db);
            for (const rec of INITIAL_STUDENT_DISCIPLINE) {
              batch.set(doc(db, 'studentDiscipline', rec.id), {
                date: rec.date,
                time: rec.time,
                className: rec.className,
                studentName: rec.studentName,
                incident: rec.incident,
                teacherAction: rec.teacherAction,
                reportedBy: rec.reportedBy,
                reportedByUid: firebaseUser.uid,
                hemStatus: rec.hemStatus,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          }

          const tdisSnap = await getDocs(collection(db, 'teacherDiscipline'));
          if (tdisSnap.empty) {
            const batch = writeBatch(db);
            for (const rec of INITIAL_TEACHER_DISCIPLINE) {
              batch.set(doc(db, 'teacherDiscipline', rec.id), {
                date: rec.date,
                teacherName: rec.teacherName,
                position: rec.position,
                offenseType: rec.offenseType,
                weeksRef: rec.weeksRef,
                fileName: rec.fileName,
                actionTaken: rec.actionTaken,
                recordedBy: rec.recordedBy,
                recordedByUid: firebaseUser.uid,
                status: rec.status,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          }

          const leaveSnap = await getDocs(collection(db, 'leaveRequests'));
          if (leaveSnap.empty) {
            const batch = writeBatch(db);
            for (const lv of INITIAL_LEAVE_REQUESTS) {
              batch.set(doc(db, 'leaveRequests', lv.id), {
                staffId: lv.staffId,
                staffName: lv.staffName,
                position: lv.position,
                leaveType: lv.leaveType,
                date: lv.date,
                period: lv.period,
                className: lv.className,
                reason: lv.reason,
                status: lv.status,
                reliefAssigned: lv.reliefAssigned,
                requesterUid: firebaseUser.uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          }

          const reliefSnap = await getDocs(collection(db, 'reliefs'));
          if (reliefSnap.empty) {
            const batch = writeBatch(db);
            for (const rel of INITIAL_RELIEFS) {
              batch.set(doc(db, 'reliefs', rel.id), {
                date: rel.date,
                absentTeacher: rel.absentTeacher,
                period: rel.period,
                className: rel.className,
                reliefTeacher: rel.reliefTeacher,
                leaveRef: rel.leaveRef,
                leaveId: rel.leaveId,
                createdByUid: firebaseUser.uid,
                published: true,
                createdAt: serverTimestamp(),
              });
            }
            await batch.commit();
          }

          const memoSnap = await getDocs(collection(db, 'memos'));
          if (memoSnap.empty) {
            const batch = writeBatch(db);
            for (const m of INITIAL_MEMOS) {
              batch.set(doc(db, 'memos', m.id), {
                title: m.title,
                category: m.category,
                date: m.date,
                author: m.author,
                content: m.content,
                published: true,
                createdByUid: firebaseUser.uid,
                createdAt: serverTimestamp(),
              });
            }
            await batch.commit();
          }

          const cdSnap = await getDocs(collection(db, 'countdowns'));
          if (cdSnap.empty) {
            const batch = writeBatch(db);
            for (const cd of INITIAL_COUNTDOWNS) {
              batch.set(doc(db, 'countdowns', cd.id), {
                title: cd.title,
                targetDate: cd.targetDate,
                location: cd.location,
                published: true,
                createdByUid: firebaseUser.uid,
                createdAt: serverTimestamp(),
              });
            }
            await batch.commit();
          }

          if (hasPendingCloudSync()) {
            const localState = await loadLocalMediaState();
            const pendingCards = localState.cards || INITIAL_LEADERSHIP_CARDS;
            const pendingBranding = localState.branding || DEFAULT_SCHOOL_BRANDING;
            await commitLeadershipAndBrandingToFirestore(pendingCards, pendingBranding);
            setPendingCloudSync(false);
            showToast('Gambar & nama semua guru telah diselaraskan ke Cloud Firestore.');
          } else {
            const leaderSnap = await getDocs(collection(db, 'leadershipCards'));
            if (leaderSnap.empty) {
              await commitLeadershipAndBrandingToFirestore(
                INITIAL_LEADERSHIP_CARDS,
                DEFAULT_SCHOOL_BRANDING
              );
            }
          }

          // Seed Kokurikulum Units first so meeting references pass exists() check
          const kokoUnitsSnap = await getDocs(collection(db, 'kokurikulumUnits'));
          if (kokoUnitsSnap.empty) {
            const batch = writeBatch(db);
            for (const unit of INITIAL_KOKURIKULUM_UNITS) {
              batch.set(doc(db, 'kokurikulumUnits', unit.id), {
                category: unit.category,
                name: unit.name,
                advisorStaffId: unit.advisorStaffId,
                advisorName: unit.advisorName,
                meetingSchedule: unit.meetingSchedule,
                memberCount: unit.memberCount,
                meetingsDone: unit.meetingsDone,
                meetingsTarget: unit.meetingsTarget,
                sheetUrl: unit.sheetUrl,
                status: unit.status,
                published: true,
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          }

          const kokoMeetingsSnap = await getDocs(collection(db, 'kokurikulumMeetings'));
          if (kokoMeetingsSnap.empty) {
            const batch = writeBatch(db);
            for (const mtg of INITIAL_KOKURIKULUM_MEETINGS) {
              batch.set(doc(db, 'kokurikulumMeetings', mtg.id), {
                unitId: mtg.unitId,
                unitName: mtg.unitName,
                category: mtg.category,
                meetingNo: mtg.meetingNo,
                date: mtg.date,
                presentCount: mtg.presentCount,
                totalMembers: mtg.totalMembers,
                activitySummary: mtg.activitySummary,
                reportedBy: mtg.reportedBy,
                reportedByUid: firebaseUser.uid,
                verificationStatus: mtg.verificationStatus,
                published: true,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          }

          const kokoAchSnap = await getDocs(collection(db, 'kokurikulumAchievements'));
          if (kokoAchSnap.empty) {
            const batch = writeBatch(db);
            for (const ach of INITIAL_KOKURIKULUM_ACHIEVEMENTS) {
              batch.set(doc(db, 'kokurikulumAchievements', ach.id), {
                date: ach.date,
                eventName: ach.eventName,
                unitName: ach.unitName,
                category: ach.category,
                level: ach.level,
                award: ach.award,
                participants: ach.participants,
                advisorName: ach.advisorName,
                recordedByUid: firebaseUser.uid,
                published: true,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          }
        }

        if (!isMounted) return;

        const staffProfilesRef = isRealAdmin
          ? collection(db, 'staffProfiles')
          : query(collection(db, 'staffProfiles'), where('status', '==', 'Aktif'));
        unsubscribers.push(
          onSnapshot(
            staffProfilesRef,
            (snap) => {
              const list: StaffProfile[] = snap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<StaffProfile, 'id'>),
              }));
              setStaffProfiles(list.sort((a, b) => (a.bil || 999) - (b.bil || 999)));
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'staffProfiles')
          )
        );

        const staffPrivateRef = isRealAdmin
          ? collection(db, 'staffPrivate')
          : query(collection(db, 'staffPrivate'), where('email', '==', verifiedEmail));
        unsubscribers.push(
          onSnapshot(
            staffPrivateRef,
            (snap) => {
              const map: Record<string, StaffPrivate> = {};
              snap.docs.forEach((d) => {
                const data = d.data() as StaffPrivate;
                map[d.id] = { ...data, staffId: d.id };
              });
              setStaffPrivates(map);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'staffPrivate')
          )
        );

        const erpmRef = isRealAdmin
          ? collection(db, 'erpmSheets')
          : query(collection(db, 'erpmSheets'), where('teacherEmail', '==', verifiedEmail));
        unsubscribers.push(
          onSnapshot(
            erpmRef,
            (snap) => {
              const list: ErpmSheet[] = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<ErpmSheet, 'id'>) }))
                .sort((a, b) => a.id.localeCompare(b.id));
              setErpmSheetsStatus(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'erpmSheets')
          )
        );

        if (isRealAdmin || isRealTahfizCoord) {
          unsubscribers.push(
            onSnapshot(
              collection(db, 'hafazanClasses'),
              (snap) => {
                const list: HafazanClass[] = snap.docs
                  .map((d) => ({ id: d.id, ...(d.data() as Omit<HafazanClass, 'id'>) }))
                  .filter((cls) => !isObsoleteHafazanClass(cls))
                  .sort((a, b) => a.id.localeCompare(b.id));
                setHafazanClasses(list);
              },
              (err) => handleFirestoreError(err, OperationType.LIST, 'hafazanClasses')
            )
          );
        } else {
          let primaryDocs: HafazanClass[] = [];
          let multiDocs: HafazanClass[] = [];
          const publishMerged = () => {
            const merged = new Map<string, HafazanClass>();
            primaryDocs.forEach((item) => {
              if (!isObsoleteHafazanClass(item)) merged.set(item.id, item);
            });
            multiDocs.forEach((item) => {
              if (!isObsoleteHafazanClass(item)) merged.set(item.id, item);
            });
            setHafazanClasses(
              Array.from(merged.values()).sort((a, b) => a.id.localeCompare(b.id))
            );
          };

          unsubscribers.push(
            onSnapshot(
              query(
                collection(db, 'hafazanClasses'),
                where('teacherEmail', '==', verifiedEmail)
              ),
              (snap) => {
                primaryDocs = snap.docs.map((d) => ({
                  id: d.id,
                  ...(d.data() as Omit<HafazanClass, 'id'>),
                }));
                publishMerged();
              },
              (err) => handleFirestoreError(err, OperationType.LIST, 'hafazanClasses')
            )
          );

          unsubscribers.push(
            onSnapshot(
              query(
                collection(db, 'hafazanClasses'),
                where('teacherEmails', 'array-contains', verifiedEmail)
              ),
              (snap) => {
                multiDocs = snap.docs.map((d) => ({
                  id: d.id,
                  ...(d.data() as Omit<HafazanClass, 'id'>),
                }));
                publishMerged();
              },
              (err) => handleFirestoreError(err, OperationType.LIST, 'hafazanClasses')
            )
          );
        }

        const studentDiscRef =
          isRealAdmin || isRealHemCounselor
            ? collection(db, 'studentDiscipline')
            : query(
                collection(db, 'studentDiscipline'),
                where('reportedByUid', '==', firebaseUser.uid)
              );
        unsubscribers.push(
          onSnapshot(
            studentDiscRef,
            (snap) => {
              const list: StudentDisciplineRecord[] = snap.docs
                .map((d) => {
                  const data = d.data();
                  return {
                    id: d.id,
                    createdAtMs: timestampToMs(data.createdAt),
                    date: String(data.date || ''),
                    time: String(data.time || ''),
                    className: String(data.className || ''),
                    studentName: String(data.studentName || ''),
                    incident: String(data.incident || ''),
                    teacherAction: String(data.teacherAction || ''),
                    reportedBy: String(data.reportedBy || ''),
                    reportedByUid: String(data.reportedByUid || ''),
                    hemStatus: data.hemStatus as HemDisciplineStatus,
                  };
                })
                .sort((a, b) => b.createdAtMs - a.createdAtMs);
              setStudentDisciplineList(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'studentDiscipline')
          )
        );

        if (isRealAdmin) {
          unsubscribers.push(
            onSnapshot(
              collection(db, 'teacherDiscipline'),
              (snap) => {
                const list: TeacherDisciplineRecord[] = snap.docs
                  .map((d) => {
                    const data = d.data();
                    return {
                      id: d.id,
                      createdAtMs: timestampToMs(data.createdAt),
                      date: String(data.date || ''),
                      teacherName: String(data.teacherName || ''),
                      position: String(data.position || ''),
                      offenseType: String(data.offenseType || ''),
                      weeksRef: String(data.weeksRef || ''),
                      fileName: String(data.fileName || ''),
                      actionTaken: String(data.actionTaken || ''),
                      recordedBy: String(data.recordedBy || ''),
                      recordedByUid: String(data.recordedByUid || ''),
                      status: data.status as 'Dalam Tindakan' | 'Selesai',
                    };
                  })
                  .sort((a, b) => b.createdAtMs - a.createdAtMs);
                setTeacherDisciplineList(list);
              },
              (err) => handleFirestoreError(err, OperationType.LIST, 'teacherDiscipline')
            )
          );
        } else {
          setTeacherDisciplineList([]);
        }

        const leavesRef = isRealAdmin
          ? collection(db, 'leaveRequests')
          : query(
              collection(db, 'leaveRequests'),
              where('requesterUid', '==', firebaseUser.uid)
            );
        unsubscribers.push(
          onSnapshot(
            leavesRef,
            (snap) => {
              const list: LeaveRequest[] = snap.docs
                .map((d) => {
                  const data = d.data();
                  return {
                    id: d.id,
                    createdAtMs: timestampToMs(data.createdAt),
                    staffId: String(data.staffId || ''),
                    staffName: String(data.staffName || ''),
                    position: String(data.position || ''),
                    leaveType: String(data.leaveType || ''),
                    date: String(data.date || ''),
                    period: String(data.period || ''),
                    className: String(data.className || ''),
                    daysCount: Number(data.daysCount) >= 1 ? Math.round(Number(data.daysCount)) : 1,
                    staffEmail: String(data.staffEmail || ''),
                    reason: String(data.reason || ''),
                    status: data.status as LeaveRequest['status'],
                    reliefAssigned: String(data.reliefAssigned || ''),
                    requesterUid: String(data.requesterUid || ''),
                  };
                })
                .sort((a, b) => b.createdAtMs - a.createdAtMs);
              setLeaveRequests(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'leaveRequests')
          )
        );

        const leaveQuotasRef = isRealAdmin
          ? collection(db, 'leaveQuotas')
          : query(
              collection(db, 'leaveQuotas'),
              where('staffEmail', '==', verifiedEmail)
            );
        unsubscribers.push(
          onSnapshot(
            leaveQuotasRef,
            (snap) => {
              const map: Record<string, StaffLeaveQuota> = {};
              snap.docs.forEach((d) => {
                const data = d.data();
                const rawCustom =
                  data.customQuotas && typeof data.customQuotas === 'object'
                    ? (data.customQuotas as Record<string, unknown>)
                    : {};
                const parsedCustom: Record<string, number> = {};
                Object.entries(rawCustom)
                  .slice(0, 20)
                  .forEach(([k, v]) => {
                    parsedCustom[k] = Math.max(0, Math.min(365, Math.round(Number(v) || 0)));
                  });
                map[d.id] = {
                  id: d.id,
                  staffId: String(data.staffId || d.id),
                  staffName: String(data.staffName || ''),
                  staffEmail: String(data.staffEmail || ''),
                  crkQuota: Math.max(0, Math.round(Number(data.crkQuota ?? 0))),
                  annualQuota: Math.max(0, Math.round(Number(data.annualQuota ?? 0))),
                  mcQuota: Math.max(0, Math.round(Number(data.mcQuota ?? 0))),
                  ctrQuota: Math.max(0, Math.round(Number(data.ctrQuota ?? 0))),
                  ctrReason: String(data.ctrReason || ''),
                  customQuotas: parsedCustom,
                  note: String(data.note || ''),
                };
              });
              setLeaveQuotas(map);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'leaveQuotas')
          )
        );

        const customLeaveTypesRef = isRealAdmin
          ? collection(db, 'customLeaveTypes')
          : query(collection(db, 'customLeaveTypes'), where('active', '==', true));
        unsubscribers.push(
          onSnapshot(
            customLeaveTypesRef,
            (snap) => {
              const list: CustomLeaveType[] = snap.docs
                .map((d) => {
                  const data = d.data();
                  return {
                    id: d.id,
                    code: String(data.code || '').toUpperCase(),
                    label: String(data.label || ''),
                    trackingMode: (data.trackingMode === 'count_only'
                      ? 'count_only'
                      : 'quota') as CustomLeaveType['trackingMode'],
                    defaultPengurusanQuota: Math.max(
                      0,
                      Math.min(365, Math.round(Number(data.defaultPengurusanQuota ?? 0)))
                    ),
                    defaultGuruQuota: Math.max(
                      0,
                      Math.min(365, Math.round(Number(data.defaultGuruQuota ?? 0)))
                    ),
                    active: data.active !== false,
                  };
                })
                .filter((item) => item.label && item.code)
                .sort((a, b) => a.label.localeCompare(b.label));
              setCustomLeaveTypes(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'customLeaveTypes')
          )
        );

        const reliefsRef = isRealAdmin
          ? collection(db, 'reliefs')
          : query(collection(db, 'reliefs'), where('published', '==', true));
        unsubscribers.push(
          onSnapshot(
            reliefsRef,
            (snap) => {
              const list: ReliefRecord[] = snap.docs
                .map((d) => {
                  const data = d.data();
                  return {
                    id: d.id,
                    createdAtMs: timestampToMs(data.createdAt),
                    date: String(data.date || ''),
                    absentTeacher: String(data.absentTeacher || ''),
                    period: String(data.period || ''),
                    className: String(data.className || ''),
                    reliefTeacher: String(data.reliefTeacher || ''),
                    leaveRef: String(data.leaveRef || ''),
                    leaveId: String(data.leaveId || 'MANUAL'),
                    createdByUid: String(data.createdByUid || ''),
                    published: Boolean(data.published),
                  };
                })
                .sort((a, b) => b.createdAtMs - a.createdAtMs);
              setReliefs(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'reliefs')
          )
        );

        const memosRef = isRealAdmin
          ? collection(db, 'memos')
          : query(collection(db, 'memos'), where('published', '==', true));
        unsubscribers.push(
          onSnapshot(
            memosRef,
            (snap) => {
              const list: SchoolMemo[] = snap.docs
                .map((d) => {
                  const data = d.data();
                  return {
                    id: d.id,
                    createdAtMs: timestampToMs(data.createdAt),
                    title: String(data.title || ''),
                    category: String(data.category || ''),
                    date: String(data.date || ''),
                    author: String(data.author || ''),
                    content: String(data.content || ''),
                    published: Boolean(data.published),
                    createdByUid: String(data.createdByUid || ''),
                  };
                })
                .sort((a, b) => b.createdAtMs - a.createdAtMs);
              setMemos(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'memos')
          )
        );

        const bannersRef = isRealManagement
          ? collection(db, 'announcementBanners')
          : query(collection(db, 'announcementBanners'), where('active', '==', true));
        unsubscribers.push(
          onSnapshot(
            bannersRef,
            (snap) => {
              const list: AnnouncementBanner[] = snap.docs
                .map((d) => {
                  const data = d.data();
                  const rawTag = String(data.tag || 'Pengumuman');
                  const tag = (
                    ['Pengumuman', 'Segera', 'Peringatan', 'Program', 'Takwim'].includes(rawTag)
                      ? rawTag
                      : 'Pengumuman'
                  ) as AnnouncementBanner['tag'];
                  const rawPriority = String(data.priority || 'normal');
                  const priority = (
                    ['normal', 'penting', 'segera'].includes(rawPriority)
                      ? rawPriority
                      : 'normal'
                  ) as AnnouncementBanner['priority'];
                  return {
                    id: d.id,
                    message: String(data.message || ''),
                    tag,
                    priority,
                    active: Boolean(data.active),
                    order: Math.max(1, Math.min(100, Math.round(Number(data.order ?? 1)))),
                    expiresAt: String(data.expiresAt || ''),
                    authorName: String(data.authorName || ''),
                    createdByUid: String(data.createdByUid || ''),
                    updatedAtMs: timestampToMs(data.updatedAt),
                  };
                })
                .filter((item) => item.message.length > 0)
                .sort((a, b) => a.order - b.order || b.updatedAtMs - a.updatedAtMs);
              setAnnouncementBanners(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'announcementBanners')
          )
        );

        const countdownsRef = isRealAdmin
          ? collection(db, 'countdowns')
          : query(collection(db, 'countdowns'), where('published', '==', true));
        unsubscribers.push(
          onSnapshot(
            countdownsRef,
            (snap) => {
              const list: TakwimCountdown[] = snap.docs
                .map((d) => {
                  const data = d.data();
                  return {
                    id: d.id,
                    createdAtMs: timestampToMs(data.createdAt),
                    title: String(data.title || ''),
                    targetDate: String(data.targetDate || ''),
                    location: String(data.location || ''),
                    published: Boolean(data.published),
                    createdByUid: String(data.createdByUid || ''),
                  };
                })
                .sort(
                  (a, b) =>
                    new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime()
                );
              setCountdowns(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'countdowns')
          )
        );
        const kokoUnitsRef =
          isRealAdmin || isRealKokoCoord
            ? query(collection(db, 'kokurikulumUnits'), limit(100))
            : query(
                collection(db, 'kokurikulumUnits'),
                where('published', '==', true),
                limit(100)
              );
        unsubscribers.push(
          onSnapshot(
            kokoUnitsRef,
            (snap) => {
              const categoryOrder: Record<string, number> = {
                'Badan Beruniform': 1,
                'Kelab & Persatuan': 2,
                'Sukan & Permainan': 3,
              };
              const list: KokurikulumUnit[] = snap.docs
                .map((d) => {
                  const data = d.data();
                  return {
                    id: d.id,
                    category: data.category as KokurikulumUnit['category'],
                    name: String(data.name || ''),
                    advisorStaffId: String(data.advisorStaffId || ''),
                    advisorName: String(data.advisorName || ''),
                    meetingSchedule: String(data.meetingSchedule || ''),
                    memberCount: Number(data.memberCount || 0),
                    meetingsDone: Number(data.meetingsDone || 0),
                    meetingsTarget: Number(data.meetingsTarget || 12),
                    sheetUrl: String(data.sheetUrl || ''),
                    status: (data.status === 'Tangguh' ? 'Tangguh' : 'Aktif') as KokurikulumUnit['status'],
                    published: Boolean(data.published),
                  };
                })
                .sort((a, b) => {
                  const catDiff =
                    (categoryOrder[a.category] || 9) - (categoryOrder[b.category] || 9);
                  return catDiff !== 0 ? catDiff : a.name.localeCompare(b.name);
                });
              setKokurikulumUnits(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'kokurikulumUnits')
          )
        );

        const kokoMeetingsRef =
          isRealAdmin || isRealKokoCoord
            ? query(collection(db, 'kokurikulumMeetings'), limit(100))
            : query(
                collection(db, 'kokurikulumMeetings'),
                where('published', '==', true),
                limit(100)
              );
        unsubscribers.push(
          onSnapshot(
            kokoMeetingsRef,
            (snap) => {
              const list: KokurikulumMeeting[] = snap.docs
                .map((d) => {
                  const data = d.data();
                  return {
                    id: d.id,
                    createdAtMs: timestampToMs(data.createdAt),
                    unitId: String(data.unitId || ''),
                    unitName: String(data.unitName || ''),
                    category: data.category as KokurikulumMeeting['category'],
                    meetingNo: Number(data.meetingNo || 1),
                    date: String(data.date || ''),
                    presentCount: Number(data.presentCount || 0),
                    totalMembers: Number(data.totalMembers || 1),
                    activitySummary: String(data.activitySummary || ''),
                    reportedBy: String(data.reportedBy || ''),
                    reportedByUid: String(data.reportedByUid || ''),
                    verificationStatus: (data.verificationStatus === 'Disahkan PKKO'
                      ? 'Disahkan PKKO'
                      : 'Menunggu Semakan') as KokurikulumMeeting['verificationStatus'],
                    published: Boolean(data.published),
                  };
                })
                .sort((a, b) => {
                  const dateDiff = b.date.localeCompare(a.date);
                  return dateDiff !== 0 ? dateDiff : b.createdAtMs - a.createdAtMs;
                });
              setKokurikulumMeetings(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'kokurikulumMeetings')
          )
        );

        const kokoAchievementsRef =
          isRealAdmin || isRealKokoCoord
            ? query(collection(db, 'kokurikulumAchievements'), limit(100))
            : query(
                collection(db, 'kokurikulumAchievements'),
                where('published', '==', true),
                limit(100)
              );
        unsubscribers.push(
          onSnapshot(
            kokoAchievementsRef,
            (snap) => {
              const list: KokurikulumAchievement[] = snap.docs
                .map((d) => {
                  const data = d.data();
                  return {
                    id: d.id,
                    createdAtMs: timestampToMs(data.createdAt),
                    date: String(data.date || ''),
                    eventName: String(data.eventName || ''),
                    unitName: String(data.unitName || ''),
                    category: data.category as KokurikulumAchievement['category'],
                    level: data.level as KokurikulumAchievement['level'],
                    award: String(data.award || ''),
                    participants: String(data.participants || ''),
                    advisorName: String(data.advisorName || ''),
                    recordedByUid: String(data.recordedByUid || ''),
                    published: Boolean(data.published),
                  };
                })
                .sort((a, b) => {
                  const dateDiff = b.date.localeCompare(a.date);
                  return dateDiff !== 0 ? dateDiff : b.createdAtMs - a.createdAtMs;
                });
              setKokurikulumAchievements(list);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'kokurikulumAchievements')
          )
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'initialSeed');
      }
    };

    void setupFirestore();

    return () => {
      isMounted = false;
      unsubscribers.forEach((fn) => fn());
    };
  }, [
    authReady,
    firebaseUser,
    verifiedEmail,
    isRealAdmin,
    isRealTahfizCoord,
    isRealHemCounselor,
    isRealKokoCoord,
    isRealManagement,
  ]);

  const isFullSystemAccess =
    currentUser !== null &&
    (currentUser.role === 'ADMIN' || currentUser.role === 'PK_PENTADBIRAN');

  const isManagementRole =
    isFullSystemAccess ||
    (currentUser !== null &&
      ['PK_HEM', 'PK_KOKURIKULUM', 'PENYELARAS_TAHFIZ', 'KAUNSELOR'].includes(
        currentUser.role
      ));

  const canViewFullStudentDiscipline =
    isFullSystemAccess ||
    (currentUser !== null &&
      (currentUser.role === 'PK_HEM' || currentUser.role === 'KAUNSELOR'));

  const isQuranTeacher =
    currentUser !== null &&
    (Boolean(currentUser.isGuruTahfiz) ||
      /tahfiz|quran|talaqqi|hafazan|tasmik/i.test(
        `${currentUser.position || ''} ${currentUser.subject || ''}`
      ));

  const canMonitorAllHafazan =
    isFullSystemAccess ||
    (currentUser !== null && currentUser.role === 'PENYELARAS_TAHFIZ');

  const canManageKokurikulum =
    isFullSystemAccess ||
    (currentUser !== null &&
      (currentUser.role === 'PK_KOKURIKULUM' ||
        /pkko|kokurikulum/i.test(currentUser.position || '') ||
        KOKO_COORD_EMAILS.includes((currentUser.email || '').toLowerCase())));

  const studentFrequencySummary: StudentFrequencyRow[] = useMemo(() => {
    const map = new Map<string, StudentFrequencyRow>();
    studentDisciplineList.forEach((item) => {
      const cleanName = item.studentName.trim().toUpperCase();
      if (!cleanName) return;
      const existing = map.get(cleanName) || {
        studentName: cleanName,
        className: item.className,
        count: 0,
        lastDate: item.date,
        lastIncident: item.incident,
        hemStatus: item.hemStatus,
      };
      existing.count += 1;
      existing.className = item.className || existing.className;
      if (item.date >= existing.lastDate) {
        existing.lastDate = item.date;
        existing.lastIncident = item.incident;
        existing.hemStatus = item.hemStatus;
      }
      map.set(cleanName, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [studentDisciplineList]);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setLoginError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!result.user.emailVerified) {
        setLoginError('Akaun Google anda belum disahkan (email_verified). Sila sahkan email anda.');
        clearDriveAccessToken();
        await signOut(auth);
        return;
      }
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setDriveAccessToken(credential.accessToken);
      }
      showToast(`Selamat datang ke e-SRITSAT, ${result.user.displayName || result.user.email}`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('popup-closed-by-user')) {
        setLoginError('Tetingkap log masuk Google telah ditutup sebelum selesai.');
      } else if (msg.includes('popup-blocked')) {
        setLoginError('Pelayar menyekat tetingkap pop-up. Sila benarkan pop-up dan cuba lagi.');
      } else {
        setLoginError('Gagal log masuk dengan Google. Sila cuba semula.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    clearDriveAccessToken();
    await signOut(auth);
    setPreviewStaffId('');
    setActiveTab('dashboard');
    showToast('Anda telah log keluar daripada e-SRITSAT.');
  };

  const openNewStudentDisciplineModal = () => {
    setEditingStudentDiscipline(null);
    setStudentDisciplineForm({
      date: new Date().toISOString().slice(0, 10),
      time: '09:30 PG',
      className: '4 IBNU SINA',
      studentName: '',
      incident: '',
      teacherAction: '',
    });
    setShowStudentDisciplineModal(true);
  };

  const openEditStudentDiscipline = (rec: StudentDisciplineRecord) => {
    setEditingStudentDiscipline(rec);
    setStudentDisciplineForm({
      date: rec.date || new Date().toISOString().slice(0, 10),
      time: rec.time || '09:30 PG',
      className: rec.className || '4 IBNU SINA',
      studentName: rec.studentName || '',
      incident: rec.incident || '',
      teacherAction: rec.teacherAction || '',
    });
    setShowStudentDisciplineModal(true);
  };

  const handleSaveStudentDiscipline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !currentUser) return;
    const cleanStudentName = sanitizeString(
      studentDisciplineForm.studentName.toUpperCase(),
      120
    );
    if (cleanStudentName.length < 2) return;

    setIsSubmitting(true);
    try {
      if (editingStudentDiscipline) {
        await updateDoc(doc(db, 'studentDiscipline', editingStudentDiscipline.id), {
          date: sanitizeString(studentDisciplineForm.date, 20),
          time: sanitizeString(studentDisciplineForm.time, 24),
          className: sanitizeString(studentDisciplineForm.className, 60),
          studentName: cleanStudentName,
          incident: sanitizeString(studentDisciplineForm.incident, 600),
          teacherAction: sanitizeString(studentDisciplineForm.teacherAction, 600),
          updatedAt: serverTimestamp(),
        });
        showToast(`Rekod disiplin ${cleanStudentName} berjaya dikemaskini.`);
      } else {
        const prevCount = studentDisciplineList.filter(
          (d) => d.studentName.trim().toUpperCase() === cleanStudentName
        ).length;
        const nextCount = prevCount + 1;

        await addDoc(collection(db, 'studentDiscipline'), {
          date: sanitizeString(studentDisciplineForm.date, 20),
          time: sanitizeString(studentDisciplineForm.time, 24),
          className: sanitizeString(studentDisciplineForm.className, 60),
          studentName: cleanStudentName,
          incident: sanitizeString(studentDisciplineForm.incident, 600),
          teacherAction: sanitizeString(studentDisciplineForm.teacherAction, 600),
          reportedBy: sanitizeString(currentUser.name, 120),
          reportedByUid: firebaseUser.uid,
          hemStatus:
            nextCount >= 2
              ? 'Kes Berulang • Perhatian PK HEM'
              : 'Baru Dikey-In • Rujukan PK HEM',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        showToast(`Salah laku ${cleanStudentName} (Kali ke-${nextCount}) direkodkan ke HEM.`);
      }

      setShowStudentDisciplineModal(false);
      setEditingStudentDiscipline(null);
      setStudentDisciplineForm({
        date: new Date().toISOString().slice(0, 10),
        time: '09:30 PG',
        className: '4 IBNU SINA',
        studentName: '',
        incident: '',
        teacherAction: '',
      });
    } catch (err) {
      handleFirestoreError(
        err,
        editingStudentDiscipline ? OperationType.UPDATE : OperationType.CREATE,
        editingStudentDiscipline
          ? `studentDiscipline/${editingStudentDiscipline.id}`
          : 'studentDiscipline'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateHemStatus = async (
    recordId: string,
    nextStatus: HemDisciplineStatus
  ) => {
    try {
      await updateDoc(doc(db, 'studentDiscipline', recordId), {
        hemStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(`Status HEM dikemaskini: ${nextStatus}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `studentDiscipline/${recordId}`);
    }
  };

  const openNewLeaveModal = () => {
    setEditingLeaveRequest(null);
    setLeaveForm({
      leaveType: 'Cuti Rehat Khas (CRK)',
      date: new Date().toISOString().slice(0, 10),
      daysCount: 1,
      period: 'Sepenuh Hari',
      timeStart: '09:00',
      timeEnd: '11:00',
      reason: '',
    });
    setShowLeaveModal(true);
  };

  const openEditLeaveRequest = (lv: LeaveRequest) => {
    const timeMatch = (lv.period || '').match(/(\d{2}:\d{2})\s*[–-]\s*(\d{2}:\d{2})/);
    setEditingLeaveRequest(lv);
    setLeaveForm({
      leaveType: lv.leaveType || 'Cuti Rehat Khas (CRK)',
      date: lv.date || new Date().toISOString().slice(0, 10),
      daysCount: lv.daysCount && lv.daysCount >= 1 ? Math.round(lv.daysCount) : 1,
      period: lv.period || 'Sepenuh Hari',
      timeStart: timeMatch ? timeMatch[1] : '09:00',
      timeEnd: timeMatch ? timeMatch[2] : '11:00',
      reason: lv.reason || '',
      status: lv.status,
      reliefAssigned: lv.reliefAssigned || '',
    });
    setShowLeaveModal(true);
  };

  const handleSubmitLeaveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !currentUser) return;

    const isTimeSlip = isTimeSlipLeave(leaveForm.leaveType);
    let resolvedPeriod = sanitizeString(leaveForm.period, 100);
    let cleanDaysCount = Math.max(1, Math.min(365, Math.round(Number(leaveForm.daysCount) || 1)));

    if (isTimeSlip) {
      const range = formatTimeRangePeriod(leaveForm.timeStart, leaveForm.timeEnd);
      if (!range.valid) {
        showToast('Sila pilih masa "Hingga Jam" selepas masa "Dari Jam" untuk Time Slip.');
        return;
      }
      resolvedPeriod = sanitizeString(range.periodText, 100);
      cleanDaysCount = 1;
    }

    setIsSubmitting(true);
    try {
      if (editingLeaveRequest) {
        const updatePayload: Record<string, unknown> = {
          leaveType: sanitizeString(leaveForm.leaveType, 80),
          date: sanitizeString(leaveForm.date, 20),
          period: resolvedPeriod,
          daysCount: cleanDaysCount,
          reason: sanitizeString(leaveForm.reason, 400),
          updatedAt: serverTimestamp(),
        };
        if (isRealAdmin) {
          updatePayload.status = leaveForm.status || editingLeaveRequest.status;
          updatePayload.reliefAssigned = sanitizeString(
            leaveForm.reliefAssigned ?? editingLeaveRequest.reliefAssigned,
            120
          );
        }
        await updateDoc(doc(db, 'leaveRequests', editingLeaveRequest.id), updatePayload);
        showToast(`Permohonan cuti ${editingLeaveRequest.staffName} berjaya dikemaskini.`);
      } else {
        await addDoc(collection(db, 'leaveRequests'), {
          staffId: sanitizeString(currentUser.id, 64),
          staffName: sanitizeString(currentUser.name, 120),
          position: sanitizeString(currentUser.position, 80),
          leaveType: sanitizeString(leaveForm.leaveType, 80),
          date: sanitizeString(leaveForm.date, 20),
          period: resolvedPeriod,
          className: '',
          daysCount: cleanDaysCount,
          staffEmail: sanitizeString(
            (currentUser.email || verifiedEmail || '').toLowerCase(),
            160
          ),
          reason: sanitizeString(leaveForm.reason, 400),
          status: 'Menunggu Kelulusan',
          reliefAssigned: '',
          requesterUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        showToast(
          isTimeSlip
            ? 'Permohonan Time Slip dihantar kepada Guru Besar & PK Pentadbiran.'
            : 'Permohonan cuti dihantar kepada Guru Besar & PK Pentadbiran.'
        );
      }

      setShowLeaveModal(false);
      setEditingLeaveRequest(null);
      setLeaveForm({
        leaveType: 'Cuti Rehat Khas (CRK)',
        date: new Date().toISOString().slice(0, 10),
        daysCount: 1,
        period: 'Sepenuh Hari',
        timeStart: '09:00',
        timeEnd: '11:00',
        reason: '',
      });
    } catch (err) {
      handleFirestoreError(
        err,
        editingLeaveRequest ? OperationType.UPDATE : OperationType.CREATE,
        editingLeaveRequest ? `leaveRequests/${editingLeaveRequest.id}` : 'leaveRequests'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditRelief = (rel: ReliefRecord) => {
    setEditingRelief(rel);
    setReliefEditForm({
      date: rel.date || new Date().toISOString().slice(0, 10),
      className: rel.className || 'Dijana Sistem Relief',
      period: rel.period || '',
      reliefTeacher: rel.reliefTeacher || '',
      leaveRef: rel.leaveRef || '',
    });
  };

  const handleSaveReliefEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRelief || !isRealAdmin) return;
    setIsSubmitting(true);
    try {
      await updateDoc(doc(db, 'reliefs', editingRelief.id), {
        date: sanitizeString(reliefEditForm.date, 20),
        className: sanitizeString(reliefEditForm.className, 80),
        period: sanitizeString(reliefEditForm.period, 100),
        reliefTeacher: sanitizeString(reliefEditForm.reliefTeacher, 120),
        leaveRef: sanitizeString(reliefEditForm.leaveRef, 80),
      });
      showToast(`Rekod relief ${editingRelief.absentTeacher} berjaya dikemaskini.`);
      setEditingRelief(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reliefs/${editingRelief.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApproveAndLinkRelief = async (
    leaveItem: LeaveRequest,
    reliefGuruName: string
  ) => {
    if (!firebaseUser || !isRealAdmin) return;
    const chosenRelief = sanitizeString(
      reliefGuruName || 'MUHAMMAD DANIEL BIN BADRUL',
      120
    );
    const resolvedClassName = sanitizeString(
      leaveItem.className || 'Dijana Sistem Relief',
      80
    );

    setIsSubmitting(true);
    try {
      const batch = writeBatch(db);
      const leaveDocRef = doc(db, 'leaveRequests', leaveItem.id);
      const reliefDocRef = doc(collection(db, 'reliefs'));

      batch.update(leaveDocRef, {
        status: 'Diluluskan',
        reliefAssigned: chosenRelief,
        updatedAt: serverTimestamp(),
      });

      batch.set(reliefDocRef, {
        date: sanitizeString(leaveItem.date, 20),
        absentTeacher: sanitizeString(leaveItem.staffName, 120),
        period: sanitizeString(leaveItem.period || 'Waktu Mengajar Terjejas', 100),
        className: resolvedClassName,
        reliefTeacher: chosenRelief,
        leaveRef: sanitizeString(leaveItem.leaveType, 80),
        leaveId: leaveItem.id,
        createdByUid: firebaseUser.uid,
        published: true,
        createdAt: serverTimestamp(),
      });

      await batch.commit();

      const summaryText = `REKOD CUTI & RELIEF SRITSAT: Guru Tiada: ${leaveItem.staffName} | Tarikh: ${leaveItem.date} | Tempoh: ${leaveItem.period} | Jenis Cuti: ${leaveItem.leaveType} | Guru Relief: ${chosenRelief}`;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(summaryText).catch(() => {});
      }

      setApprovedLeaveJustNow(true);
      showToast(`Cuti ${leaveItem.staffName} diluluskan & diselaraskan ke rekod relief.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `leaveRequests/${leaveItem.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectLeave = async (leaveItem: LeaveRequest) => {
    if (!isRealAdmin) return;
    try {
      await updateDoc(doc(db, 'leaveRequests', leaveItem.id), {
        status: 'Ditolak',
        updatedAt: serverTimestamp(),
      });
      showToast(`Permohonan cuti ${leaveItem.staffName} ditolak.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `leaveRequests/${leaveItem.id}`);
    }
  };

  const openEditLeaveQuota = (summary: StaffLeaveSummary) => {
    const initialCustomQuotas: Record<string, number> = {};
    Object.values(summary.customUsage).forEach((cu) => {
      if (cu.type.trackingMode === 'quota') {
        initialCustomQuotas[cu.type.id] = cu.quota;
      }
    });
    setEditingLeaveQuotaSummary(summary);
    setLeaveQuotaForm({
      crkQuota: summary.crkQuota,
      annualQuota: summary.annualQuota,
      mcQuota: summary.mcQuota,
      ctrQuota: summary.ctrQuota,
      ctrReason: summary.ctrReason || '',
      customQuotas: initialCustomQuotas,
      note: summary.note || '',
    });
  };

  const handleSaveLeaveQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLeaveQuotaSummary || !isRealAdmin) return;

    const targetStaff = editingLeaveQuotaSummary.staff;
    const crkQuota = Math.max(0, Math.min(60, Math.round(Number(leaveQuotaForm.crkQuota) || 0)));
    const annualQuota = Math.max(
      0,
      Math.min(60, Math.round(Number(leaveQuotaForm.annualQuota) || 0))
    );
    const mcQuota = Math.max(0, Math.min(60, Math.round(Number(leaveQuotaForm.mcQuota) || 0)));
    const ctrQuota = Math.max(0, Math.min(60, Math.round(Number(leaveQuotaForm.ctrQuota) || 0)));

    const cleanCustomQuotas: Record<string, number> = {};
    customLeaveTypes
      .filter((ct) => ct.active && ct.trackingMode === 'quota')
      .slice(0, 20)
      .forEach((ct) => {
        const val = leaveQuotaForm.customQuotas?.[ct.id];
        if (val !== undefined && val !== null) {
          cleanCustomQuotas[ct.id] = Math.max(0, Math.min(365, Math.round(Number(val) || 0)));
        }
      });

    setIsSubmitting(true);
    try {
      await setDoc(doc(db, 'leaveQuotas', targetStaff.id), {
        staffId: sanitizeString(targetStaff.id, 64),
        staffName: sanitizeString(targetStaff.name, 120),
        staffEmail: sanitizeString((targetStaff.email || '').toLowerCase(), 160),
        crkQuota,
        annualQuota,
        mcQuota,
        ctrQuota,
        ctrReason: sanitizeString(leaveQuotaForm.ctrReason || '', 200),
        customQuotas: cleanCustomQuotas,
        note: sanitizeString(leaveQuotaForm.note || '', 200),
        updatedAt: serverTimestamp(),
      });
      showToast(
        `Kuota cuti ${targetStaff.name} dikemaskini (CRK ${crkQuota}h · Tahunan ${annualQuota}h · MC ${mcQuota}h · CTR ${ctrQuota}h).`
      );
      setEditingLeaveQuotaSummary(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `leaveQuotas/${targetStaff.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveCustomLeaveType = async (input: CustomLeaveTypeInput) => {
    if (!isRealAdmin) return;
    const cleanLabel = sanitizeString(input.label, 80);
    const cleanCode = sanitizeString(
      input.code.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
      24
    );
    if (cleanLabel.length < 2 || cleanCode.length < 2) {
      showToast('Sila masukkan Nama Jenis Cuti dan Kod Ringkas (min. 2 aksara).');
      return;
    }

    const trackingMode = input.trackingMode === 'count_only' ? 'count_only' : 'quota';
    const defaultPengurusanQuota =
      trackingMode === 'quota'
        ? Math.max(0, Math.min(365, Math.round(Number(input.defaultPengurusanQuota) || 0)))
        : 0;
    const defaultGuruQuota =
      trackingMode === 'quota'
        ? Math.max(0, Math.min(365, Math.round(Number(input.defaultGuruQuota) || 0)))
        : 0;

    const docId =
      input.id && /^[a-zA-Z0-9_-]+$/.test(input.id)
        ? input.id
        : `CLT_${cleanCode.slice(0, 12)}_${Date.now().toString(36).toUpperCase()}`;

    setIsSubmitting(true);
    try {
      await setDoc(doc(db, 'customLeaveTypes', docId), {
        code: cleanCode,
        label: cleanLabel,
        trackingMode,
        defaultPengurusanQuota,
        defaultGuruQuota,
        active: input.active !== false,
        updatedAt: serverTimestamp(),
      });
      showToast(
        input.id
          ? `Field cuti "${cleanLabel}" dikemaskini.`
          : `Field cuti baharu "${cleanLabel} (${cleanCode})" telah ditambah.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `customLeaveTypes/${docId}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCustomLeaveType = async (item: CustomLeaveType) => {
    if (!isRealAdmin) return;
    setIsSubmitting(true);
    try {
      await deleteDoc(doc(db, 'customLeaveTypes', item.id));
      showToast(`Field cuti "${item.label}" telah dibuang.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `customLeaveTypes/${item.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditMissingWeeks = (sheet: ErpmSheet) => {
    setEditingWeeksSheet(sheet);
    setWeeksInputText((sheet.missingWeeks || []).join(', '));
  };

  const formatNowErpmLabel = (source: string) =>
    `${new Date().toLocaleString('ms-MY', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })} (${source})`;

  const handleChangeActiveErpmWeek = (weekNum: number) => {
    setActiveErpmWeek(weekNum);
    saveActiveErpmWeek(weekNum);
  };

  const handleSaveMissingWeeks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWeeksSheet || !isRealAdmin) return;

    const parsedWeeks = weeksInputText
      .split(',')
      .map((w) => sanitizeString(w, 40))
      .filter(Boolean)
      .slice(0, 44);

    const missingNormSet = new Set(
      parsedWeeks.map((w) => normalizeWeekCode(w)).filter((w): w is string => Boolean(w))
    );
    const prevCompleted = new Set(resolveSheetCompletedWeeks(editingWeeksSheet, activeErpmWeek));
    for (let i = 1; i <= activeErpmWeek; i++) {
      const code = `M${i}`;
      if (missingNormSet.has(code)) {
        prevCompleted.delete(code);
      } else {
        prevCompleted.add(code);
      }
    }

    const nextCompleted = sortWeekCodes(prevCompleted);
    const nextStatus =
      parsedWeeks.length === 0 ? 'Lengkap Sebelum Minggu Baru' : 'Belum Kemaskini';
    const nextLatestWeek = sanitizeString(
      parsedWeeks[parsedWeeks.length - 1] || editingWeeksSheet.latestWeek || `Minggu ${activeErpmWeek}`,
      40
    );

    setIsSubmitting(true);
    try {
      await updateDoc(doc(db, 'erpmSheets', editingWeeksSheet.id), {
        missingWeeks: parsedWeeks,
        completedWeeks: nextCompleted,
        weeklyStatus: nextStatus,
        latestWeek: nextLatestWeek,
        updatedAt: serverTimestamp(),
      });
      setLastErpmUpdatedLabel(formatNowErpmLabel('Manual'));
      showToast(`Rekod minggu e-RPM ${editingWeeksSheet.teacherName} dikemaskini.`);
      setEditingWeeksSheet(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `erpmSheets/${editingWeeksSheet.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleErpmWeekCell = async (sheet: ErpmSheet, weekCode: string) => {
    if (!isRealAdmin) return;
    const currentCompleted = new Set(resolveSheetCompletedWeeks(sheet, activeErpmWeek));
    const wasDone = currentCompleted.has(weekCode);
    if (wasDone) {
      currentCompleted.delete(weekCode);
    } else {
      currentCompleted.add(weekCode);
    }

    const summary = computeWeeklySummaryFromCompleted(
      Array.from(currentCompleted),
      activeErpmWeek
    );

    try {
      await updateDoc(doc(db, 'erpmSheets', sheet.id), {
        unit: sanitizeString(resolveSheetUnit(sheet, staffList), 40),
        completedWeeks: summary.completedWeeks,
        missingWeeks: summary.missingWeeks,
        weeklyStatus: summary.weeklyStatus,
        latestWeek: summary.latestWeek,
        updatedAt: serverTimestamp(),
      });
      setLastErpmUpdatedLabel(formatNowErpmLabel('Manual'));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `erpmSheets/${sheet.id}`);
    }
  };

  const handleSaveSingleErpmTeacher = async (sheet: ErpmSheet) => {
    if (!isRealAdmin) return;
    setIsSubmitting(true);
    try {
      const existing = erpmSheetsStatus.find((s) => s.id === sheet.id);
      const basePayload = {
        unit: sanitizeString((sheet.unit || resolveSheetUnit(sheet, staffList)).toUpperCase(), 40),
        teacherName: sanitizeString(sheet.teacherName, 120),
        teacherEmail: sanitizeString(sheet.teacherEmail.toLowerCase(), 160),
        fileName: sanitizeString(sheet.fileName || `ERPM_2027_${sheet.teacherName}`, 160),
        url: sanitizeString(sheet.url, 500),
        weeklyStatus: sheet.weeklyStatus,
        latestWeek: sanitizeString(sheet.latestWeek || `Minggu ${activeErpmWeek}`, 40),
        missingWeeks: (sheet.missingWeeks || []).slice(0, 44),
        completedWeeks: (sheet.completedWeeks || []).slice(0, 44),
        lastCheckedAt: sanitizeString(sheet.lastCheckedAt || '', 40),
        updatedAt: serverTimestamp(),
      };

      if (existing) {
        await updateDoc(doc(db, 'erpmSheets', sheet.id), basePayload);
      } else {
        await setDoc(doc(db, 'erpmSheets', sheet.id), {
          staffId: sheet.staffId,
          ...basePayload,
        });
      }

      setLastErpmUpdatedLabel(formatNowErpmLabel('Manual'));
      showToast(`Pautan e-RPM ${sheet.teacherName} berjaya disimpan.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `erpmSheets/${sheet.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteErpmTeacher = async (sheet: ErpmSheet) => {
    if (!isRealAdmin) return;
    try {
      await deleteDoc(doc(db, 'erpmSheets', sheet.id));
      setLastErpmUpdatedLabel(formatNowErpmLabel('Manual'));
      showToast(`Rekod e-RPM ${sheet.teacherName} telah dipadam.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `erpmSheets/${sheet.id}`);
    }
  };

  const handleCommitExtractedErpmSheets = async (
    nextSheets: ErpmSheet[],
    replaceExisting: boolean
  ) => {
    if (!isRealAdmin || nextSheets.length === 0) return;

    setIsSubmitting(true);
    try {
      const existingById = new Map<string, ErpmSheet>();
      for (const oldSheet of erpmSheetsStatus) {
        existingById.set(oldSheet.id, oldSheet);
      }

      const incomingIds = new Set(nextSheets.map((s) => s.id));
      const idsToDelete: string[] = [];

      if (replaceExisting) {
        for (const oldSheet of erpmSheetsStatus) {
          if (!incomingIds.has(oldSheet.id)) {
            idsToDelete.push(oldSheet.id);
          }
        }
      }

      // If an existing doc shares an ID but its staffId changed, delete first so update rule (immutable staffId) is respected
      for (const nextSheet of nextSheets) {
        const prev = existingById.get(nextSheet.id);
        if (prev && prev.staffId !== nextSheet.staffId && !idsToDelete.includes(nextSheet.id)) {
          idsToDelete.push(nextSheet.id);
        }
      }

      const BATCH_LIMIT = 200;
      for (let i = 0; i < idsToDelete.length; i += BATCH_LIMIT) {
        const batch = writeBatch(db);
        for (const id of idsToDelete.slice(i, i + BATCH_LIMIT)) {
          batch.delete(doc(db, 'erpmSheets', id));
        }
        await batch.commit();
      }

      for (let i = 0; i < nextSheets.length; i += BATCH_LIMIT) {
        const batch = writeBatch(db);
        for (const sheet of nextSheets.slice(i, i + BATCH_LIMIT)) {
          const validStatus =
            sheet.weeklyStatus === 'Disemak & Disahkan' ||
            sheet.weeklyStatus === 'Belum Kemaskini'
              ? sheet.weeklyStatus
              : 'Lengkap Sebelum Minggu Baru';

          const completedArr = Array.isArray(sheet.completedWeeks)
            ? sortWeekCodes(sheet.completedWeeks)
            : resolveSheetCompletedWeeks(sheet, activeErpmWeek);

          batch.set(doc(db, 'erpmSheets', sheet.id), {
            staffId: sheet.staffId,
            unit: sanitizeString(
              (sheet.unit || resolveSheetUnit(sheet, staffList)).toUpperCase(),
              40
            ),
            teacherName: sanitizeString(sheet.teacherName, 120),
            teacherEmail: sanitizeString(sheet.teacherEmail.toLowerCase(), 160),
            fileName: sanitizeString(sheet.fileName, 160),
            url: sanitizeString(sheet.url, 500),
            weeklyStatus: validStatus,
            latestWeek: sanitizeString(sheet.latestWeek || `Minggu ${activeErpmWeek}`, 40),
            missingWeeks: (sheet.missingWeeks || [])
              .map((w) => sanitizeString(w, 40))
              .filter(Boolean)
              .slice(0, 44),
            completedWeeks: completedArr.slice(0, 44),
            lastCheckedAt: sanitizeString(sheet.lastCheckedAt || '', 40),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }

      setLastErpmUpdatedLabel(formatNowErpmLabel('Cloud Firestore'));
      showToast(
        `${nextSheets.length} rekod guru e-RPM 2027 berjaya diselaraskan ke Cloud Firestore.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'erpmSheets');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveLiveSheetConfig = (config: LiveErpmSheetConfig) => {
    setLiveSheetConfig(config);
    saveLiveErpmSheetConfig(config);
  };

  const handleScanSingleTeacherSheet = async (sheet: ErpmSheet) => {
    if (!isRealAdmin || scanningErpmSheetId || isBulkScanningErpm) return;

    setScanningErpmSheetId(sheet.id);
    try {
      let token: string = getDriveAccessToken() || (await requestDriveAccessToken());
      let targetUrl = sheet.url;
      let targetFileName = sheet.fileName;

      // Auto-discover teacher's personal Google Sheet from Drive if not linked yet
      if (!extractSpreadsheetId(targetUrl)) {
        let linkResult;
        try {
          linkResult = await autoLinkTeacherSheetsFromGoogleDrive([sheet], token);
        } catch (err) {
          if (
            err instanceof Error &&
            (err.message === 'AUTH_EXPIRED' || err.message === 'SCOPE_MISSING')
          ) {
            clearDriveAccessToken();
            token = await requestDriveAccessToken();
            linkResult = await autoLinkTeacherSheetsFromGoogleDrive([sheet], token);
          } else {
            throw err;
          }
        }

        const matched = linkResult.matchedUpdates[0];
        if (!matched) {
          showToast(
            `Fail "${sheet.fileName}" tidak ditemui dalam Google Drive anda. Sila sunting & tampal pautan Google Sheet guru ini secara manual.`
          );
          return;
        }
        targetUrl = matched.url;
        targetFileName = matched.fileName;
      }

      let extracted;
      try {
        extracted = await extractTeacherWeeklyStatusFromSheet(targetUrl, token, activeErpmWeek);
      } catch (err) {
        if (
          err instanceof Error &&
          (err.message === 'AUTH_EXPIRED' || err.message === 'SCOPE_MISSING')
        ) {
          clearDriveAccessToken();
          token = await requestDriveAccessToken();
          extracted = await extractTeacherWeeklyStatusFromSheet(targetUrl, token, activeErpmWeek);
        } else {
          throw err;
        }
      }

      await updateDoc(doc(db, 'erpmSheets', sheet.id), {
        unit: sanitizeString(resolveSheetUnit(sheet, staffList), 40),
        fileName: sanitizeString(extracted.fileName || targetFileName, 160),
        url: sanitizeString(extracted.url || targetUrl, 500),
        completedWeeks: extracted.completedWeeks.slice(0, 44),
        missingWeeks: extracted.missingWeeks.slice(0, 44),
        weeklyStatus: extracted.weeklyStatus,
        latestWeek: extracted.latestWeek,
        lastCheckedAt: extracted.checkedAtIso,
        updatedAt: serverTimestamp(),
      });

      setLastErpmUpdatedLabel(formatNowErpmLabel(`Live: ${extracted.sourceTabName}`));
      showToast(
        `${sheet.teacherName} (Tab "${extracted.sourceTabName}"): ${extracted.completedWeeks.length} minggu SIAP, ${extracted.missingWeeks.length} belum isi (M1–M${activeErpmWeek}).`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : `Gagal mengekstrak Google Sheet ${sheet.teacherName}.`;
      showToast(msg);
    } finally {
      setScanningErpmSheetId(null);
    }
  };

  const handleScanAllTeacherSheets = async (overrideTargets?: ErpmSheet[]) => {
    if (!isRealAdmin || isBulkScanningErpm) return;
    const sourceList =
      overrideTargets && overrideTargets.length > 0 ? overrideTargets : erpmSheetsStatus;

    if (sourceList.length === 0) {
      showToast('Tiada rekod guru e-RPM untuk disemak.');
      return;
    }

    setIsBulkScanningErpm(true);
    setBulkScanErpmProgress('Menyambung Google Drive...');

    try {
      const initialToken = getDriveAccessToken() || (await requestDriveAccessToken());
      let activeToken: string = initialToken;

      // Step 1: Auto-link any teachers who don't yet have a direct Google Spreadsheet URL
      let workingList = [...sourceList];
      let autoLinkedCount = 0;
      const unlinkedCount = workingList.filter((s) => !extractSpreadsheetId(s.url)).length;

      if (unlinkedCount > 0) {
        setBulkScanErpmProgress(`Mencari ${unlinkedCount} fail di Google Drive...`);
        let linkRes;
        try {
          linkRes = await autoLinkTeacherSheetsFromGoogleDrive(workingList, activeToken);
        } catch (err) {
          if (
            err instanceof Error &&
            (err.message === 'AUTH_EXPIRED' || err.message === 'SCOPE_MISSING')
          ) {
            clearDriveAccessToken();
            activeToken = await requestDriveAccessToken();
            linkRes = await autoLinkTeacherSheetsFromGoogleDrive(workingList, activeToken);
          } else {
            throw err;
          }
        }

        if (linkRes.matchedUpdates.length > 0) {
          autoLinkedCount = linkRes.matchedUpdates.length;
          const updateMap = new Map(linkRes.matchedUpdates.map((u) => [u.sheetId, u]));
          const linkBatch = writeBatch(db);
          for (const upd of linkRes.matchedUpdates) {
            linkBatch.update(doc(db, 'erpmSheets', upd.sheetId), {
              fileName: upd.fileName,
              url: upd.url,
              updatedAt: serverTimestamp(),
            });
          }
          await linkBatch.commit();

          workingList = workingList.map((s) => {
            const matched = updateMap.get(s.id);
            return matched ? { ...s, fileName: matched.fileName, url: matched.url } : s;
          });
        }
      }

      const validTargets = workingList.filter((s) => Boolean(extractSpreadsheetId(s.url)));
      if (validTargets.length === 0) {
        showToast(
          'Tiada fail ERPM guru ditemui secara automatik di Google Drive. Sila pastikan akaun Google anda mempunyai akses ke folder e-RPM 2027 atau tampal pautan melalui "+ Tambah Guru".'
        );
        return;
      }

      setBulkScanErpmProgress(`0/${validTargets.length}`);

      let completedCounter = 0;
      let successCount = 0;
      let changedCount = 0;
      let failCount = 0;
      const CONCURRENCY = 3;

      for (let i = 0; i < validTargets.length; i += CONCURRENCY) {
        const batchTargets = validTargets.slice(i, i + CONCURRENCY);
        const batchResults = await Promise.all(
          batchTargets.map(async (sheet) => {
            try {
              let extracted;
              try {
                extracted = await extractTeacherWeeklyStatusFromSheet(
                  sheet.url,
                  activeToken,
                  activeErpmWeek
                );
              } catch (err) {
                if (
                  err instanceof Error &&
                  (err.message === 'AUTH_EXPIRED' || err.message === 'SCOPE_MISSING')
                ) {
                  clearDriveAccessToken();
                  activeToken = await requestDriveAccessToken();
                  extracted = await extractTeacherWeeklyStatusFromSheet(
                    sheet.url,
                    activeToken,
                    activeErpmWeek
                  );
                } else {
                  throw err;
                }
              }
              return { sheet, extracted, ok: true as const };
            } catch {
              return { sheet, extracted: null, ok: false as const };
            }
          })
        );

        for (const res of batchResults) {
          completedCounter += 1;
          setBulkScanErpmProgress(`Semak ${completedCounter}/${validTargets.length}...`);

          if (!res.ok || !res.extracted) {
            failCount += 1;
            continue;
          }

          successCount += 1;
          const { sheet, extracted } = res;
          const prevCompleted = resolveSheetCompletedWeeks(sheet, activeErpmWeek).join('|');
          const nextCompleted = extracted.completedWeeks.join('|');
          const prevMissing = (sheet.missingWeeks || []).join('|');
          const nextMissing = extracted.missingWeeks.join('|');

          if (
            prevCompleted !== nextCompleted ||
            prevMissing !== nextMissing ||
            sheet.fileName !== extracted.fileName ||
            !sheet.lastCheckedAt
          ) {
            await updateDoc(doc(db, 'erpmSheets', sheet.id), {
              unit: sanitizeString(resolveSheetUnit(sheet, staffList), 40),
              fileName: sanitizeString(extracted.fileName || sheet.fileName, 160),
              url: sanitizeString(extracted.url || sheet.url, 500),
              completedWeeks: extracted.completedWeeks.slice(0, 44),
              missingWeeks: extracted.missingWeeks.slice(0, 44),
              weeklyStatus: extracted.weeklyStatus,
              latestWeek: extracted.latestWeek,
              lastCheckedAt: extracted.checkedAtIso,
              updatedAt: serverTimestamp(),
            });
            changedCount += 1;
          }
        }
      }

      setLastErpmUpdatedLabel(formatNowErpmLabel('Live Google Sheets'));
      const linkedPrefix =
        autoLinkedCount > 0 ? `${autoLinkedCount} pautan dipautkan dari Drive & ` : '';
      showToast(
        failCount > 0
          ? `${linkedPrefix}${successCount}/${validTargets.length} fail guru disemak live (${changedCount} dikemaskini, ${failCount} gagal dicapai).`
          : `Selesai! ${linkedPrefix}semua ${successCount} fail guru telah dibaca secara live (${changedCount} dikemaskini).`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memulakan semakan Google Sheets.';
      showToast(msg);
    } finally {
      setIsBulkScanningErpm(false);
      setBulkScanErpmProgress('');
    }
  };

  const handleSaveBulkErpmTeachers = async (
    sheetsToSave: ErpmSheet[],
    extractAfterSave: boolean
  ) => {
    await handleCommitExtractedErpmSheets(sheetsToSave, false);
    if (extractAfterSave) {
      await handleScanAllTeacherSheets(sheetsToSave);
    }
  };

  const missingOfficialErpmSheets = useMemo(() => {
    const existingIds = new Set(erpmSheetsStatus.map((s) => s.id));
    const existingStaffIds = new Set(erpmSheetsStatus.map((s) => s.staffId));
    return INITIAL_ERPM_SHEETS.filter(
      (seed) => !existingIds.has(seed.id) && !existingStaffIds.has(seed.staffId)
    );
  }, [erpmSheetsStatus]);

  const handleResetAllErpmData = async () => {
    if (!isRealAdmin) return;
    setIsSubmitting(true);
    try {
      const snap = await getDocs(collection(db, 'erpmSheets'));
      const CHUNK = 200;
      for (let i = 0; i < snap.docs.length; i += CHUNK) {
        const batch = writeBatch(db);
        for (const d of snap.docs.slice(i, i + CHUNK)) {
          batch.delete(d.ref);
        }
        await batch.commit();
      }
      saveLiveErpmSheetConfig(null);
      setLiveSheetConfig(null);
      saveActiveErpmWeek(1);
      setActiveErpmWeek(1);
      setLastErpmUpdatedLabel(formatNowErpmLabel('Reset Kosong'));
      showToast('Semua data e-RPM telah direset kosong. Sedia untuk mula baharu.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'erpmSheets');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSyncAllSritsatStaffToErpm = async () => {
    if (!isRealAdmin || missingOfficialErpmSheets.length === 0) return;
    await handleCommitExtractedErpmSheets(missingOfficialErpmSheets, false);
  };

  const openDisciplineFromErpm = (sheet: ErpmSheet, weeksPending: string[] = []) => {
    const matchedStaff = staffList.find(
      (stf) =>
        stf.id === sheet.staffId ||
        stf.name.toLowerCase() === sheet.teacherName.toLowerCase()
    );
    const weeksText =
      weeksPending.length > 0 ? weeksPending.join(', ') : sheet.latestWeek || 'Minggu Semasa';

    setEditingTeacherDiscipline(null);
    setTeacherDisciplineForm({
      date: new Date().toISOString().slice(0, 10),
      teacherName: sheet.teacherName,
      position: matchedStaff?.position || 'GURU SRITSAT',
      offenseType: 'Gagal / Lewat Menyiapkan e-RPM',
      weeksRef: weeksText,
      fileName: sheet.fileName || '',
      actionTaken: `Direkodkan atas isu e-RPM belum siap (${weeksText})`,
      status: 'Dalam Tindakan',
    });
    setShowTeacherDisciplineModal(true);
  };

  const openDisciplineFromHafazan = (cls: HafazanClass) => {
    const matchedStaff = staffList.find(
      (stf) =>
        stf.id === cls.staffId ||
        stf.name.toLowerCase() === cls.teacherName.toLowerCase()
    );
    const refLabel = `${cls.className} (${cls.sheetTab}) — ${cls.latestMonth}`;

    setEditingTeacherDiscipline(null);
    setTeacherDisciplineForm({
      date: new Date().toISOString().slice(0, 10),
      teacherName: cls.teacherName,
      position: matchedStaff?.position || 'GURU TAHFIZ / HALAQAH',
      offenseType: 'Gagal / Lewat Kemaskini Rekod Hafazan Bulanan',
      weeksRef: refLabel,
      fileName: `${HAFAZAN_MASTER_SHEET.title} [Tab: ${cls.sheetTab}]`,
      actionTaken: `Direkodkan atas kelewatan kemaskini Rekod Hafazan Bulanan kelas ${cls.className} (${cls.latestMonth})`,
      status: 'Dalam Tindakan',
    });
    setShowTeacherDisciplineModal(true);
  };

  const openManualTeacherDiscipline = () => {
    const defaultTeacher = staffList[4] || staffList[0];
    setEditingTeacherDiscipline(null);
    setTeacherDisciplineForm({
      date: new Date().toISOString().slice(0, 10),
      teacherName: defaultTeacher?.name || '',
      position: defaultTeacher?.position || 'GURU SRITSAT',
      offenseType: 'Salah Laku / Isu Pentadbiran',
      weeksRef: '',
      fileName: '',
      actionTaken: '',
      status: 'Dalam Tindakan',
    });
    setShowTeacherDisciplineModal(true);
  };

  const openEditTeacherDiscipline = (rec: TeacherDisciplineRecord) => {
    setEditingTeacherDiscipline(rec);
    setTeacherDisciplineForm({
      date: rec.date || new Date().toISOString().slice(0, 10),
      teacherName: rec.teacherName,
      position: rec.position,
      offenseType: rec.offenseType,
      weeksRef: rec.weeksRef || '',
      fileName: rec.fileName || '',
      actionTaken: rec.actionTaken,
      status: rec.status,
    });
    setShowTeacherDisciplineModal(true);
  };

  const handleSaveTeacherDiscipline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !currentUser || !isRealAdmin) return;

    setIsSubmitting(true);
    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      if (editingTeacherDiscipline) {
        await updateDoc(doc(db, 'teacherDiscipline', editingTeacherDiscipline.id), {
          date: sanitizeString(teacherDisciplineForm.date || editingTeacherDiscipline.date || todayStr, 20),
          teacherName: sanitizeString(teacherDisciplineForm.teacherName, 120),
          position: sanitizeString(teacherDisciplineForm.position, 80),
          offenseType: sanitizeString(teacherDisciplineForm.offenseType, 140),
          weeksRef: sanitizeString(teacherDisciplineForm.weeksRef, 160),
          fileName: sanitizeString(teacherDisciplineForm.fileName, 200),
          actionTaken: sanitizeString(teacherDisciplineForm.actionTaken, 600),
          status: teacherDisciplineForm.status,
          updatedAt: serverTimestamp(),
        });
        showToast(
          `Rekod disiplin guru untuk ${teacherDisciplineForm.teacherName} berjaya dikemaskini.`
        );
      } else {
        await addDoc(collection(db, 'teacherDiscipline'), {
          date: todayStr,
          teacherName: sanitizeString(teacherDisciplineForm.teacherName, 120),
          position: sanitizeString(teacherDisciplineForm.position, 80),
          offenseType: sanitizeString(teacherDisciplineForm.offenseType, 140),
          weeksRef: sanitizeString(teacherDisciplineForm.weeksRef, 160),
          fileName: sanitizeString(teacherDisciplineForm.fileName, 200),
          actionTaken: sanitizeString(teacherDisciplineForm.actionTaken, 600),
          recordedBy: sanitizeString(currentUser.name, 120),
          recordedByUid: firebaseUser.uid,
          status: teacherDisciplineForm.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        showToast(
          `Rekod disiplin guru untuk ${teacherDisciplineForm.teacherName} berjaya disimpan.`
        );
        setActiveTab('pentadbiran');
        setPentadbiranSubTab('disiplin_guru');
      }

      setShowTeacherDisciplineModal(false);
      setEditingTeacherDiscipline(null);
    } catch (err) {
      handleFirestoreError(
        err,
        editingTeacherDiscipline ? OperationType.UPDATE : OperationType.CREATE,
        editingTeacherDiscipline
          ? `teacherDiscipline/${editingTeacherDiscipline.id}`
          : 'teacherDiscipline'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTeacherDiscipline = async (rec: TeacherDisciplineRecord) => {
    if (!isRealAdmin) return;
    try {
      await deleteDoc(doc(db, 'teacherDiscipline', rec.id));
      showToast(`Rekod disiplin ${rec.teacherName} telah dipadam.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `teacherDiscipline/${rec.id}`);
    }
  };

  const handleToggleDisciplineStatus = async (recordId: string) => {
    if (!isRealAdmin) return;
    const target = teacherDisciplineList.find((r) => r.id === recordId);
    const nextStatus = target?.status === 'Selesai' ? 'Dalam Tindakan' : 'Selesai';
    try {
      await updateDoc(doc(db, 'teacherDiscipline', recordId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToast('Status rekod disiplin guru dikemaskini.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `teacherDiscipline/${recordId}`);
    }
  };

  const handleToggleHafazanClassStatus = async (cls: HafazanClass) => {
    const nextStatus =
      cls.monthlyStatus === 'Lengkap Kemaskini' ? 'Belum Kemaskini' : 'Lengkap Kemaskini';
    try {
      await updateDoc(doc(db, 'hafazanClasses', cls.id), {
        monthlyStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(`Status Hafazan ${cls.className} dikemaskini: ${nextStatus}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `hafazanClasses/${cls.id}`);
    }
  };

  const handleUpdateHafazanTargetCount = async (cls: HafazanClass, newCount: number) => {
    const clamped = Math.max(0, Math.min(cls.studentCount, Math.trunc(newCount)));
    try {
      await updateDoc(doc(db, 'hafazanClasses', cls.id), {
        sampaitarget: clamped,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `hafazanClasses/${cls.id}`);
    }
  };

  const handlePersistParentReportTracking = async (
    cls: HafazanClass,
    payload: {
      parentReportMonth: string;
      parentReportSentKeys: string[];
      parentReportSentCount: number;
      parentReportLastSentAt: string;
    }
  ) => {
    const cleanKeys = payload.parentReportSentKeys
      .map((k) => sanitizeString(k, 80))
      .filter((k) => k.length >= 1)
      .slice(0, 60);
    const cleanCount = Math.max(0, Math.min(100, Math.trunc(cleanKeys.length)));
    try {
      await updateDoc(doc(db, 'hafazanClasses', cls.id), {
        parentReportMonth: sanitizeString(payload.parentReportMonth, 40),
        parentReportSentKeys: cleanKeys,
        parentReportSentCount: cleanCount,
        parentReportLastSentAt: sanitizeString(payload.parentReportLastSentAt, 40),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `hafazanClasses/${cls.id}`);
    }
  };

  const openEditHafazanClassDetail = (cls: HafazanClass) => {
    setEditingHafazanClassDetail(cls);
    setHafazanClassEditForm({
      juzukTarget: cls.juzukTarget || '',
      studentCount: Math.max(0, Math.min(100, cls.studentCount || 0)),
      sampaitarget: Math.max(0, Math.min(cls.studentCount || 0, cls.sampaitarget || 0)),
      latestMonth: cls.latestMonth || 'Januari 2027',
      monthlyStatus: cls.monthlyStatus || 'Belum Kemaskini',
    });
  };

  const handleSaveHafazanClassEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHafazanClassDetail || !(isRealAdmin || isRealTahfizCoord)) return;
    const cleanStudentCount = Math.max(
      0,
      Math.min(100, Math.trunc(Number(hafazanClassEditForm.studentCount) || 0))
    );
    const cleanSampai = Math.max(
      0,
      Math.min(cleanStudentCount, Math.trunc(Number(hafazanClassEditForm.sampaitarget) || 0))
    );
    setIsSubmitting(true);
    try {
      await updateDoc(doc(db, 'hafazanClasses', editingHafazanClassDetail.id), {
        juzukTarget: sanitizeString(hafazanClassEditForm.juzukTarget, 60),
        studentCount: cleanStudentCount,
        sampaitarget: cleanSampai,
        latestMonth: sanitizeString(hafazanClassEditForm.latestMonth, 40),
        monthlyStatus: hafazanClassEditForm.monthlyStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(`Butiran kelas hafazan ${editingHafazanClassDetail.className} dikemaskini.`);
      setEditingHafazanClassDetail(null);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `hafazanClasses/${editingHafazanClassDetail.id}`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCommitHafazanTeacherSync = async (
    updates: HafazanClassTeacherUpdatePayload[],
    syncedAtLabel: string
  ) => {
    if (!firebaseUser || !(isRealAdmin || isRealTahfizCoord)) return;
    if (updates.length === 0) return;

    setIsSubmitting(true);
    try {
      const batch = writeBatch(db);
      const cleanSyncedAt = sanitizeString(syncedAtLabel, 40);

      updates.forEach((upd) => {
        const existing = hafazanClasses.find((c) => c.id === upd.classId);
        const cleanNames = upd.teacherNames
          .map((n) => sanitizeString(n, 120))
          .filter((n) => n.length >= 2)
          .slice(0, 6);
        const cleanEmails = upd.teacherEmails
          .map((e) => sanitizeString(e.toLowerCase(), 160))
          .filter(Boolean)
          .slice(0, 6);
        const joinedName = sanitizeString(
          cleanNames.length > 0 ? cleanNames.join(' / ') : upd.teacherName,
          240
        );
        const primaryStaffId =
          upd.staffId && /^[a-zA-Z0-9_-]+$/.test(upd.staffId) ? upd.staffId : 'STF_EXT';
        const primaryEmail = sanitizeString(
          (upd.teacherEmail || cleanEmails[0] || '').toLowerCase(),
          160
        );

        const nextStudentCount =
          typeof upd.studentCount === 'number'
            ? Math.max(0, Math.min(100, Math.trunc(upd.studentCount)))
            : undefined;

        const payload: Record<string, unknown> = {
          staffId: primaryStaffId,
          teacherName: joinedName,
          teacherEmail: primaryEmail,
          teacherNames: cleanNames,
          teacherEmails: cleanEmails,
          lastSyncedAt: cleanSyncedAt,
          updatedAt: serverTimestamp(),
        };

        if (nextStudentCount !== undefined && existing) {
          payload.studentCount = nextStudentCount;
          if (existing.sampaitarget > nextStudentCount) {
            payload.sampaitarget = nextStudentCount;
          }
        }

        batch.update(doc(db, 'hafazanClasses', upd.classId), payload);
      });

      await batch.commit();
      showToast(
        `Berjaya sync Guru Quran bagi ${updates.length} kelas hafazan (${cleanSyncedAt}).`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'hafazanClasses');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openNewMemoModal = () => {
    setEditingMemo(null);
    setMemoForm({ title: '', category: 'Pengumuman Rasmi', content: '' });
    setShowMemoModal(true);
  };

  const openEditMemo = (memo: SchoolMemo) => {
    setEditingMemo(memo);
    setMemoForm({
      title: memo.title,
      category: memo.category || 'Pengumuman Rasmi',
      content: memo.content,
    });
    setShowMemoModal(true);
  };

  const handleSaveMemo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !currentUser || !isRealAdmin) return;

    setIsSubmitting(true);
    try {
      if (editingMemo) {
        await updateDoc(doc(db, 'memos', editingMemo.id), {
          title: sanitizeString(memoForm.title, 160),
          category: sanitizeString(memoForm.category, 40),
          content: sanitizeString(memoForm.content, 800),
        });
        showToast('Memo rasmi sekolah berjaya dikemaskini.');
      } else {
        const todayLabel = new Date().toLocaleDateString('ms-MY', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
        await addDoc(collection(db, 'memos'), {
          title: sanitizeString(memoForm.title, 160),
          category: sanitizeString(memoForm.category, 40),
          date: sanitizeString(todayLabel, 40),
          author: sanitizeString(`${currentUser.name} (${currentUser.position})`, 120),
          content: sanitizeString(memoForm.content, 800),
          published: true,
          createdByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
        });
        showToast('Memo rasmi sekolah berjaya disiarkan.');
      }
      setShowMemoModal(false);
      setEditingMemo(null);
      setMemoForm({ title: '', category: 'Pengumuman Rasmi', content: '' });
    } catch (err) {
      handleFirestoreError(
        err,
        editingMemo ? OperationType.UPDATE : OperationType.CREATE,
        editingMemo ? `memos/${editingMemo.id}` : 'memos'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteMemo = async (memo: SchoolMemo) => {
    if (!isRealAdmin) return;
    try {
      await deleteDoc(doc(db, 'memos', memo.id));
      showToast(`Memo "${memo.title}" telah dipadam.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `memos/${memo.id}`);
    }
  };

  const handleChangeBannerSpeed = (nextSpeed: AnnouncementBannerSpeed) => {
    setBannerSpeed(nextSpeed);
    try {
      localStorage.setItem('sritsat_banner_speed', nextSpeed);
    } catch {
      // Ignore storage restrictions
    }
  };

  const handleSaveAnnouncementBanner = async (input: AnnouncementBannerInput) => {
    if (!firebaseUser || !currentUser || !isRealManagement) return;

    const cleanMessage = sanitizeString(input.message, 260);
    if (cleanMessage.length < 3) {
      showToast('Sila masukkan teks pengumuman sekurang-kurangnya 3 aksara.');
      return;
    }

    const cleanTag: AnnouncementBanner['tag'] = [
      'Pengumuman',
      'Segera',
      'Peringatan',
      'Program',
      'Takwim',
    ].includes(input.tag)
      ? input.tag
      : 'Pengumuman';
    const cleanPriority: AnnouncementBanner['priority'] = [
      'normal',
      'penting',
      'segera',
    ].includes(input.priority)
      ? input.priority
      : 'normal';
    const cleanOrder = Math.max(1, Math.min(100, Math.round(Number(input.order) || 1)));
    const cleanExpiresAt = /^\d{4}-\d{2}-\d{2}$/.test(input.expiresAt || '')
      ? input.expiresAt
      : '';
    const authorName = sanitizeString(
      `${currentUser.name} (${currentUser.position})`,
      120
    );

    setIsSubmitting(true);
    try {
      if (input.id && /^[a-zA-Z0-9_-]+$/.test(input.id)) {
        await updateDoc(doc(db, 'announcementBanners', input.id), {
          message: cleanMessage,
          tag: cleanTag,
          priority: cleanPriority,
          active: Boolean(input.active),
          order: cleanOrder,
          expiresAt: cleanExpiresAt,
          authorName,
          updatedAt: serverTimestamp(),
        });
        showToast('Pengumuman banner berjaya dikemaskini.');
      } else {
        const newId = `BAN_${Date.now().toString(36).toUpperCase()}`;
        await setDoc(doc(db, 'announcementBanners', newId), {
          message: cleanMessage,
          tag: cleanTag,
          priority: cleanPriority,
          active: Boolean(input.active),
          order: cleanOrder,
          expiresAt: cleanExpiresAt,
          authorName,
          createdByUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });
        showToast('Pengumuman baharu ditambah ke banner bergerak.');
      }
    } catch (err) {
      handleFirestoreError(
        err,
        input.id ? OperationType.UPDATE : OperationType.CREATE,
        input.id ? `announcementBanners/${input.id}` : 'announcementBanners'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleAnnouncementBannerActive = async (item: AnnouncementBanner) => {
    if (!firebaseUser || !isRealManagement) return;
    setIsSubmitting(true);
    try {
      await updateDoc(doc(db, 'announcementBanners', item.id), {
        active: !item.active,
        updatedAt: serverTimestamp(),
      });
      showToast(
        !item.active
          ? 'Pengumuman banner diaktifkan semula.'
          : 'Pengumuman banner disembunyikan.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `announcementBanners/${item.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReorderAnnouncementBanner = async (
    item: AnnouncementBanner,
    direction: 'up' | 'down'
  ) => {
    if (!firebaseUser || !isRealManagement) return;
    const sorted = [...announcementBanners].sort(
      (a, b) => a.order - b.order || b.updatedAtMs - a.updatedAtMs
    );
    const idx = sorted.findIndex((b) => b.id === item.id);
    if (idx === -1) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;

    const reordered = [...sorted];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);

    setIsSubmitting(true);
    try {
      const batch = writeBatch(db);
      reordered.forEach((entry, i) => {
        const nextOrder = Math.min(100, i + 1);
        if (entry.order !== nextOrder) {
          batch.update(doc(db, 'announcementBanners', entry.id), {
            order: nextOrder,
            updatedAt: serverTimestamp(),
          });
        }
      });
      await batch.commit();
      showToast('Turutan pengumuman banner dikemaskini.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'announcementBanners');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAnnouncementBanner = async (item: AnnouncementBanner) => {
    if (!firebaseUser || !isRealManagement) return;
    setIsSubmitting(true);
    try {
      await deleteDoc(doc(db, 'announcementBanners', item.id));
      showToast('Pengumuman banner telah dibuang.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `announcementBanners/${item.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openNewCountdownModal = () => {
    setEditingCountdown(null);
    setCountdownForm({
      title: '',
      targetDate: new Date().toISOString().slice(0, 10),
      location: 'Semua Kelas SRITSAT',
    });
    setShowCountdownModal(true);
  };

  const openEditCountdown = (cd: TakwimCountdown) => {
    setEditingCountdown(cd);
    setCountdownForm({
      title: cd.title,
      targetDate: (cd.targetDate || '').slice(0, 10) || new Date().toISOString().slice(0, 10),
      location: cd.location || 'Semua Kelas SRITSAT',
    });
    setShowCountdownModal(true);
  };

  const handleSaveCountdown = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !isRealAdmin) return;

    setIsSubmitting(true);
    try {
      const normalizedTargetDate = countdownForm.targetDate.includes('T')
        ? countdownForm.targetDate
        : `${countdownForm.targetDate}T08:00:00`;

      if (editingCountdown) {
        await updateDoc(doc(db, 'countdowns', editingCountdown.id), {
          title: sanitizeString(countdownForm.title, 160),
          targetDate: sanitizeString(normalizedTargetDate, 40),
          location: sanitizeString(countdownForm.location, 120),
        });
        showToast('Countdown takwim berjaya dikemaskini.');
      } else {
        await addDoc(collection(db, 'countdowns'), {
          title: sanitizeString(countdownForm.title, 160),
          targetDate: sanitizeString(normalizedTargetDate, 40),
          location: sanitizeString(countdownForm.location, 120),
          published: true,
          createdByUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
        });
        showToast('Takwim baharu berjaya disimpan.');
      }

      setShowCountdownModal(false);
      setEditingCountdown(null);
      setCountdownForm({
        title: '',
        targetDate: new Date().toISOString().slice(0, 10),
        location: 'Semua Kelas SRITSAT',
      });
    } catch (err) {
      handleFirestoreError(
        err,
        editingCountdown ? OperationType.UPDATE : OperationType.CREATE,
        editingCountdown ? `countdowns/${editingCountdown.id}` : 'countdowns'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCountdown = async (cd: TakwimCountdown) => {
    if (!isRealAdmin) return;
    try {
      await deleteDoc(doc(db, 'countdowns', cd.id));
      showToast(`Countdown "${cd.title}" telah dipadam.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `countdowns/${cd.id}`);
    }
  };

  const handleSaveLeadershipAndBranding = async (
    cards: LeadershipCard[],
    branding: SchoolBranding
  ) => {
    const sanitizedCards: LeadershipCard[] = cards.map((card) => ({
      id: card.id,
      slotOrder: card.slotOrder,
      displayName: sanitizeString(card.displayName, 100),
      roleTitle: sanitizeString(card.roleTitle, 80),
      photoUrl: card.photoUrl.trim(),
      frameStyle: card.frameStyle === 'framed' ? 'framed' : 'cutout',
      published: true,
    }));

    const sanitizedBranding: SchoolBranding = {
      id: 'main',
      schoolName: sanitizeString(branding.schoolName, 140),
      crestUrl: branding.crestUrl.trim(),
      bannerBgUrl: branding.bannerBgUrl.trim(),
      published: true,
    };

    setIsSubmitting(true);
    try {
      // 1. Update live UI & persist immediately in IndexedDB (handles all 28 photos without login)
      setLeadershipCards(sanitizedCards);
      setSchoolBranding(sanitizedBranding);
      const savedLocally = await saveLocalMediaState(
        sanitizedCards,
        sanitizedBranding,
        !(firebaseUser && isRealAdmin)
      );

      // 2. If signed in as Admin, also sync directly to Cloud Firestore in safe chunks
      if (firebaseUser && isRealAdmin) {
        await commitLeadershipAndBrandingToFirestore(sanitizedCards, sanitizedBranding);
        setPendingCloudSync(false);
        setShowLeadershipEditor(false);
        showToast('Gambar real, nama & jawatan disimpan dan diselaraskan ke awan.');
      } else {
        setShowLeadershipEditor(false);
        showToast(
          savedLocally
            ? 'Disimpan terus! Perubahan kekal pada peranti ini.'
            : 'Dikemaskini pada paparan semasa.'
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'leadershipCards');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAutoCutoutAllPhotos = async () => {
    if (cutoutProgressText) return;
    const targets = leadershipCards.filter((c) => Boolean(c.photoUrl));
    if (targets.length === 0) return;

    const updated = [...leadershipCards];
    let processedCount = 0;

    try {
      for (let i = 0; i < updated.length; i++) {
        const card = updated[i];
        if (!card.photoUrl) continue;
        processedCount += 1;
        setCutoutProgressText(`Potong ${processedCount}/${targets.length}...`);
        try {
          const { dataUrl } = await cutoutPortraitFromUrl(card.photoUrl);
          updated[i] = {
            ...card,
            photoUrl: dataUrl,
            frameStyle: 'cutout',
          };
          setLeadershipCards([...updated]);
        } catch {
          // Keep original photo if one specific image fails
        }
      }

      setCutoutProgressText('Menyimpan...');
      await saveLocalMediaState(updated, schoolBranding, !(firebaseUser && isRealAdmin));
      if (firebaseUser && isRealAdmin) {
        await commitLeadershipAndBrandingToFirestore(updated, schoolBranding);
        setPendingCloudSync(false);
      }
      showToast(
        `Selesai! ${targets.length} gambar guru kini mengikut bentuk badan dengan bingkai putih.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'leadershipCards');
    } finally {
      setCutoutProgressText(null);
    }
  };

  // =========================================================================
  // KOKURIKULUM CRUD HANDLERS (CLOUD FIRESTORE)
  // =========================================================================
  const openAddKokoUnit = () => {
    setEditingKokoUnit(null);
    setKokoUnitForm({
      category: 'Badan Beruniform',
      name: '',
      advisorStaffId: staffList[0]?.id || 'STF005',
      meetingSchedule: 'Rabu · 2:30 – 4:00 PTG',
      memberCount: 30,
      meetingsDone: 0,
      meetingsTarget: 12,
      sheetUrl: '',
      status: 'Aktif',
    });
    setShowKokoUnitModal(true);
  };

  const openEditKokoUnit = (unit: KokurikulumUnit) => {
    setEditingKokoUnit(unit);
    setKokoUnitForm({
      category: unit.category,
      name: unit.name,
      advisorStaffId: unit.advisorStaffId,
      meetingSchedule: unit.meetingSchedule,
      memberCount: unit.memberCount,
      meetingsDone: unit.meetingsDone,
      meetingsTarget: unit.meetingsTarget,
      sheetUrl: unit.sheetUrl,
      status: unit.status,
    });
    setShowKokoUnitModal(true);
  };

  const handleSaveKokoUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !(isRealAdmin || isRealKokoCoord)) {
      showToast('Hanya Pentadbir atau PKKO dibenarkan mengurus senarai unit Kokurikulum.');
      return;
    }

    const cleanName = sanitizeString(kokoUnitForm.name, 100);
    if (cleanName.length < 2) return;

    const advisor =
      staffList.find((s) => s.id === kokoUnitForm.advisorStaffId) || staffList[0];
    const rawUrl = kokoUnitForm.sheetUrl.trim();
    const safeSheetUrl = rawUrl.startsWith('https://') ? sanitizeString(rawUrl, 500) : '';

    const payload = {
      category: kokoUnitForm.category,
      name: cleanName,
      advisorStaffId: sanitizeString(advisor?.id || 'STF005', 64),
      advisorName: sanitizeString(advisor?.name || 'MUHAMMAD HIZZUDIN BIN SUHAIMI', 120),
      meetingSchedule: sanitizeString(kokoUnitForm.meetingSchedule || 'Rabu · 2:30 PTG', 100),
      memberCount: Math.max(0, Math.min(250, Math.trunc(Number(kokoUnitForm.memberCount) || 0))),
      meetingsDone: Math.max(0, Math.min(30, Math.trunc(Number(kokoUnitForm.meetingsDone) || 0))),
      meetingsTarget: Math.max(
        1,
        Math.min(30, Math.trunc(Number(kokoUnitForm.meetingsTarget) || 12))
      ),
      sheetUrl: safeSheetUrl,
      status: kokoUnitForm.status === 'Tangguh' ? 'Tangguh' : 'Aktif',
      published: true,
      updatedAt: serverTimestamp(),
    };

    setIsSubmitting(true);
    try {
      if (editingKokoUnit) {
        await updateDoc(doc(db, 'kokurikulumUnits', editingKokoUnit.id), payload);
        showToast(`Unit ${cleanName} berjaya dikemaskini.`);
      } else {
        await addDoc(collection(db, 'kokurikulumUnits'), payload);
        showToast(`Unit ${cleanName} berjaya ditambah ke Kokurikulum SRITSAT.`);
      }
      setShowKokoUnitModal(false);
      setEditingKokoUnit(null);
    } catch (err) {
      handleFirestoreError(
        err,
        editingKokoUnit ? OperationType.UPDATE : OperationType.CREATE,
        editingKokoUnit ? `kokurikulumUnits/${editingKokoUnit.id}` : 'kokurikulumUnits'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteKokoUnit = async (unit: KokurikulumUnit) => {
    if (!firebaseUser || !(isRealAdmin || isRealKokoCoord)) return;
    try {
      await deleteDoc(doc(db, 'kokurikulumUnits', unit.id));
      showToast(`Unit ${unit.name} telah dipadamkan.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `kokurikulumUnits/${unit.id}`);
    }
  };

  const handleAdjustKokoUnitMeetings = async (unit: KokurikulumUnit, delta: number) => {
    if (!firebaseUser || !(isRealAdmin || isRealKokoCoord)) return;
    const nextDone = Math.max(0, Math.min(30, unit.meetingsDone + delta));
    if (nextDone === unit.meetingsDone) return;
    try {
      await updateDoc(doc(db, 'kokurikulumUnits', unit.id), {
        meetingsDone: nextDone,
        updatedAt: serverTimestamp(),
      });
      showToast(`${unit.name}: ${nextDone}/${unit.meetingsTarget} perjumpaan selesai.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `kokurikulumUnits/${unit.id}`);
    }
  };

  const openLogKokoMeeting = (preselectedUnit?: KokurikulumUnit) => {
    const unit = preselectedUnit || kokurikulumUnits[0];
    if (!unit) {
      showToast('Sila tambah sekurang-kurangnya satu unit Kokurikulum terlebih dahulu.');
      return;
    }
    const nextNo = Math.min(30, Math.max(1, unit.meetingsDone + 1));
    const total = Math.max(1, unit.memberCount || 20);
    setEditingKokoMeeting(null);
    setKokoMeetingForm({
      unitId: unit.id,
      meetingNo: nextNo,
      date: new Date().toISOString().slice(0, 10),
      presentCount: total,
      totalMembers: total,
      activitySummary: '',
    });
    setShowKokoMeetingModal(true);
  };

  const openEditKokoMeeting = (meeting: KokurikulumMeeting) => {
    setEditingKokoMeeting(meeting);
    setKokoMeetingForm({
      unitId: meeting.unitId,
      meetingNo: Math.max(1, Math.min(30, meeting.meetingNo || 1)),
      date: meeting.date || new Date().toISOString().slice(0, 10),
      presentCount: Math.max(0, meeting.presentCount || 0),
      totalMembers: Math.max(1, meeting.totalMembers || 1),
      activitySummary: meeting.activitySummary || '',
    });
    setShowKokoMeetingModal(true);
  };

  const handleSaveKokoMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !currentUser) return;

    const cleanSummary = sanitizeString(kokoMeetingForm.activitySummary, 600);
    if (cleanSummary.length < 3) return;

    const safeTotal = Math.max(
      1,
      Math.min(250, Math.trunc(Number(kokoMeetingForm.totalMembers) || 1))
    );
    const safePresent = Math.max(
      0,
      Math.min(safeTotal, Math.trunc(Number(kokoMeetingForm.presentCount) || 0))
    );
    const safeMeetingNo = Math.max(
      1,
      Math.min(30, Math.trunc(Number(kokoMeetingForm.meetingNo) || 1))
    );
    const autoVerify = isRealAdmin || isRealKokoCoord;

    setIsSubmitting(true);
    try {
      if (editingKokoMeeting) {
        await updateDoc(doc(db, 'kokurikulumMeetings', editingKokoMeeting.id), {
          meetingNo: safeMeetingNo,
          date: sanitizeString(kokoMeetingForm.date, 20),
          presentCount: safePresent,
          totalMembers: safeTotal,
          activitySummary: cleanSummary,
          updatedAt: serverTimestamp(),
        });
        setShowKokoMeetingModal(false);
        setEditingKokoMeeting(null);
        showToast(`Rekod Perjumpaan ${safeMeetingNo} (${editingKokoMeeting.unitName}) dikemaskini.`);
      } else {
        const unit = kokurikulumUnits.find((u) => u.id === kokoMeetingForm.unitId);
        if (!unit) return;
        const batch = writeBatch(db);
        const meetingRef = doc(collection(db, 'kokurikulumMeetings'));
        batch.set(meetingRef, {
          unitId: unit.id,
          unitName: sanitizeString(unit.name, 100),
          category: unit.category,
          meetingNo: safeMeetingNo,
          date: sanitizeString(kokoMeetingForm.date, 20),
          presentCount: safePresent,
          totalMembers: safeTotal,
          activitySummary: cleanSummary,
          reportedBy: sanitizeString(currentUser.name, 120),
          reportedByUid: firebaseUser.uid,
          verificationStatus: autoVerify ? 'Disahkan PKKO' : 'Menunggu Semakan',
          published: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (autoVerify && safeMeetingNo > unit.meetingsDone) {
          batch.update(doc(db, 'kokurikulumUnits', unit.id), {
            meetingsDone: safeMeetingNo,
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();
        setShowKokoMeetingModal(false);
        setKokurikulumSubTab('perjumpaan');
        showToast(
          autoVerify
            ? `Perjumpaan ${safeMeetingNo} (${unit.name}) direkod & disahkan PKKO.`
            : `Laporan Perjumpaan ${safeMeetingNo} (${unit.name}) dihantar untuk semakan PKKO.`
        );
      }
    } catch (err) {
      handleFirestoreError(
        err,
        editingKokoMeeting ? OperationType.UPDATE : OperationType.CREATE,
        editingKokoMeeting
          ? `kokurikulumMeetings/${editingKokoMeeting.id}`
          : 'kokurikulumMeetings'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyKokoMeeting = async (meeting: KokurikulumMeeting) => {
    if (!firebaseUser || !(isRealAdmin || isRealKokoCoord)) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'kokurikulumMeetings', meeting.id), {
        verificationStatus: 'Disahkan PKKO',
        updatedAt: serverTimestamp(),
      });
      const parentUnit = kokurikulumUnits.find((u) => u.id === meeting.unitId);
      if (parentUnit && meeting.meetingNo > parentUnit.meetingsDone) {
        batch.update(doc(db, 'kokurikulumUnits', parentUnit.id), {
          meetingsDone: Math.min(30, meeting.meetingNo),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast(`Laporan ${meeting.unitName} (Perjumpaan ${meeting.meetingNo}) disahkan PKKO.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `kokurikulumMeetings/${meeting.id}`);
    }
  };

  const handleDeleteKokoMeeting = async (meeting: KokurikulumMeeting) => {
    if (!firebaseUser || !(isRealAdmin || isRealKokoCoord)) return;
    try {
      await deleteDoc(doc(db, 'kokurikulumMeetings', meeting.id));
      showToast(`Laporan perjumpaan ${meeting.unitName} dipadamkan.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `kokurikulumMeetings/${meeting.id}`);
    }
  };

  const openAddKokoAchievement = () => {
    const firstUnit = kokurikulumUnits[0];
    setEditingKokoAchievement(null);
    setKokoAchievementForm({
      date: new Date().toISOString().slice(0, 10),
      eventName: '',
      unitName: firstUnit?.name || 'Kelab Memanah Sunnah SRITSAT',
      category: firstUnit?.category || 'Sukan & Permainan',
      level: 'Daerah',
      award: '',
      participants: '',
      advisorName: firstUnit?.advisorName || currentUser?.name || '',
    });
    setShowKokoAchievementModal(true);
  };

  const openEditKokoAchievement = (ach: KokurikulumAchievement) => {
    setEditingKokoAchievement(ach);
    setKokoAchievementForm({
      date: ach.date || new Date().toISOString().slice(0, 10),
      eventName: ach.eventName || '',
      unitName: ach.unitName || '',
      category: ach.category || 'Sukan & Permainan',
      level: ach.level || 'Daerah',
      award: ach.award || '',
      participants: ach.participants || '',
      advisorName: ach.advisorName || '',
    });
    setShowKokoAchievementModal(true);
  };

  const handleSaveKokoAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !currentUser) return;

    const cleanEvent = sanitizeString(kokoAchievementForm.eventName, 160);
    const cleanAward = sanitizeString(kokoAchievementForm.award, 100);
    const cleanParticipants = sanitizeString(kokoAchievementForm.participants, 300);
    if (cleanEvent.length < 2 || cleanAward.length < 2 || cleanParticipants.length < 2) return;

    setIsSubmitting(true);
    try {
      if (editingKokoAchievement) {
        await updateDoc(doc(db, 'kokurikulumAchievements', editingKokoAchievement.id), {
          date: sanitizeString(kokoAchievementForm.date, 20),
          eventName: cleanEvent,
          unitName: sanitizeString(kokoAchievementForm.unitName, 100),
          category: kokoAchievementForm.category,
          level: kokoAchievementForm.level,
          award: cleanAward,
          participants: cleanParticipants,
          advisorName: sanitizeString(kokoAchievementForm.advisorName || currentUser.name, 120),
          updatedAt: serverTimestamp(),
        });
        setShowKokoAchievementModal(false);
        setEditingKokoAchievement(null);
        showToast(`Pencapaian "${cleanAward}" berjaya dikemaskini.`);
      } else {
        await addDoc(collection(db, 'kokurikulumAchievements'), {
          date: sanitizeString(kokoAchievementForm.date, 20),
          eventName: cleanEvent,
          unitName: sanitizeString(kokoAchievementForm.unitName, 100),
          category: kokoAchievementForm.category,
          level: kokoAchievementForm.level,
          award: cleanAward,
          participants: cleanParticipants,
          advisorName: sanitizeString(kokoAchievementForm.advisorName || currentUser.name, 120),
          recordedByUid: firebaseUser.uid,
          published: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setShowKokoAchievementModal(false);
        setKokurikulumSubTab('pencapaian');
        showToast(`Pencapaian "${cleanAward}" berjaya direkodkan.`);
      }
    } catch (err) {
      handleFirestoreError(
        err,
        editingKokoAchievement ? OperationType.UPDATE : OperationType.CREATE,
        editingKokoAchievement
          ? `kokurikulumAchievements/${editingKokoAchievement.id}`
          : 'kokurikulumAchievements'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteKokoAchievement = async (achievement: KokurikulumAchievement) => {
    if (!firebaseUser || !(isRealAdmin || isRealKokoCoord)) return;
    try {
      await deleteDoc(doc(db, 'kokurikulumAchievements', achievement.id));
      showToast(`Rekod pencapaian "${achievement.eventName}" dipadamkan.`);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `kokurikulumAchievements/${achievement.id}`
      );
    }
  };

  // =========================================================================
  // DIREKTORI GURU CRUD HANDLERS (ADMIN ONLY · ATOMIC PROFILE + PRIVATE SYNC)
  // =========================================================================
  const openAddStaff = () => {
    const nextBil =
      staffList.reduce((max, s) => Math.max(max, Number(s.bil) || 0), 0) + 1;
    setEditingStaffMember(null);
    setStaffEditorForm({
      bil: Math.min(1000, nextBil),
      name: '',
      position: 'GURU AKADEMIK',
      role: 'GURU',
      extraRoles: [],
      subject: 'Akademik',
      email: '',
      phone: '',
      isGuruTahfiz: false,
      isGuruRelief: false,
      status: 'Aktif',
    });
    setShowStaffEditorModal(true);
  };

  const openEditStaff = (staff: StaffMember) => {
    setEditingStaffMember(staff);
    setStaffEditorForm({
      bil: Math.max(1, Math.min(1000, Number(staff.bil) || 1)),
      name: staff.name,
      position: staff.position,
      role: staff.role,
      extraRoles: Array.isArray(staff.extraRoles) ? [...staff.extraRoles] : [],
      subject: staff.subject || '',
      email: staff.email || '',
      phone: staff.phone || '',
      isGuruTahfiz: Boolean(staff.isGuruTahfiz),
      isGuruRelief: Boolean(staff.isGuruRelief),
      status: staff.status || 'Aktif',
    });
    setShowStaffEditorModal(true);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !isRealAdmin) {
      showToast('Hanya Pentadbir / PK Pentadbiran boleh menyunting Direktori Guru.');
      return;
    }

    const cleanName = sanitizeString(staffEditorForm.name.toUpperCase(), 120);
    const cleanPosition = sanitizeString(staffEditorForm.position.toUpperCase(), 80);
    if (cleanName.length < 2 || cleanPosition.length < 2) return;

    const cleanExtraRoles = Array.from(
      new Set(
        (staffEditorForm.extraRoles || [])
          .map((r) => sanitizeString(r, 60))
          .filter((r) => r.length >= 2)
      )
    ).slice(0, 10);

    let targetStaffId = editingStaffMember?.id || '';
    if (!targetStaffId) {
      const existingIds = new Set(staffList.map((s) => s.id));
      let nextNum = staffList.length + 1;
      while (existingIds.has(`STF${String(nextNum).padStart(3, '0')}`)) {
        nextNum += 1;
      }
      targetStaffId = `STF${String(nextNum).padStart(3, '0')}`;
    }

    const cleanBil = Math.max(
      1,
      Math.min(1000, Math.trunc(Number(staffEditorForm.bil) || staffList.length + 1))
    );
    const cleanEmail = sanitizeString(staffEditorForm.email.toLowerCase(), 160);
    const cleanPhone = sanitizeString(staffEditorForm.phone, 32);

    setIsSubmitting(true);
    try {
      const batch = writeBatch(db);
      const profilePayload = {
        bil: cleanBil,
        name: cleanName,
        position: cleanPosition,
        role: staffEditorForm.role,
        extraRoles: cleanExtraRoles,
        subject: sanitizeString(staffEditorForm.subject, 120),
        isGuruTahfiz: Boolean(staffEditorForm.isGuruTahfiz),
        isGuruRelief: Boolean(staffEditorForm.isGuruRelief),
        status: staffEditorForm.status,
        updatedAt: serverTimestamp(),
      };
      const privatePayload = {
        staffId: targetStaffId,
        email: cleanEmail,
        phone: cleanPhone,
        updatedAt: serverTimestamp(),
      };

      if (editingStaffMember) {
        batch.set(doc(db, 'staffProfiles', targetStaffId), profilePayload);
        batch.set(doc(db, 'staffPrivate', targetStaffId), privatePayload);
      } else {
        batch.set(doc(db, 'staffProfiles', targetStaffId), profilePayload);
        batch.set(doc(db, 'staffPrivate', targetStaffId), privatePayload);
      }

      await batch.commit();
      setShowStaffEditorModal(false);
      setEditingStaffMember(null);
      showToast(
        editingStaffMember
          ? `Maklumat & peranan ${cleanName} berjaya dikemaskini.`
          : `${cleanName} berjaya ditambah ke Direktori Guru SRITSAT.`
      );
    } catch (err) {
      handleFirestoreError(
        err,
        editingStaffMember ? OperationType.UPDATE : OperationType.CREATE,
        `staffProfiles/${targetStaffId}`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteStaff = async (staff: StaffMember) => {
    if (!firebaseUser || !isRealAdmin) return;
    if (staff.email && staff.email.toLowerCase() === verifiedEmail) {
      showToast('Akaun pentadbir yang sedang log masuk tidak boleh dibuang.');
      return;
    }

    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'staffProfiles', staff.id));
      batch.delete(doc(db, 'staffPrivate', staff.id));
      await batch.commit();
      if (previewStaffId === staff.id) {
        setPreviewStaffId('');
      }
      showToast(`${staff.name} telah dibuang daripada Direktori Guru.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `staffProfiles/${staff.id}`);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 px-5 py-3.5 rounded-xl bg-white border border-slate-200 shadow-xs text-sm font-semibold text-slate-700">
          <SritsatCrest className="w-6 h-6 shrink-0" crestUrl={schoolBranding.crestUrl} />
          <span>Menyambung ke Portal e-SRITSAT...</span>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !currentUser) {
    return (
      <>
        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2.5 max-w-md"
          >
            <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
            <span className="text-xs sm:text-sm font-medium">{toastMessage}</span>
          </div>
        )}

        <LoginScreen
          onGoogleSignIn={handleGoogleSignIn}
          isSigningIn={isSigningIn}
          errorMessage={loginError}
          leadershipCards={leadershipCards}
          branding={schoolBranding}
          onOpenEditor={openLeadershipEditor}
          onAutoCutoutAll={() => void handleAutoCutoutAllPhotos()}
          cutoutProgressText={cutoutProgressText}
        />

        <LeadershipEditorModal
          open={showLeadershipEditor}
          onClose={() => setShowLeadershipEditor(false)}
          leadershipCards={leadershipCards}
          branding={schoolBranding}
          onSaveAll={handleSaveLeadershipAndBranding}
          isSubmitting={isSubmitting}
          initialSlotOrder={editorFocusSlot}
          isCloudAdmin={false}
        />
      </>
    );
  }

  const pendingLeavesBadgeCount = leaveRequests.filter(
    (l) => l.status === 'Menunggu Kelulusan'
  ).length;

  const sidebarNavItems: Array<{
    key: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { key: 'dashboard', label: 'Utama', icon: LayoutDashboard },
    {
      key: 'pentadbiran',
      label: 'Pentadbiran',
      icon: Briefcase,
      count: isFullSystemAccess && pendingLeavesBadgeCount > 0 ? pendingLeavesBadgeCount : undefined,
    },
    {
      key: 'hem',
      label: 'Hal Ehwal Murid',
      icon: HeartHandshake,
    },
    {
      key: 'kokurikulum',
      label: 'Kokurikulum',
      icon: Trophy,
    },
    {
      key: 'tahfiz',
      label: 'Tahfiz & Hafazan',
      icon: BookOpen,
    },
    {
      key: 'direktori',
      label: 'Direktori Guru',
      icon: Users,
    },
  ];

  const bilByStaffId = new Map<string, number>();
  staffList.forEach((s) => bilByStaffId.set(s.id, s.bil || 999));
  const erpmOrderNumber = (sheet: ErpmSheet): number => {
    const idMatch = sheet.id.match(/^ERPM27_(\d{1,3})$/);
    if (idMatch) return Number(idMatch[1]);
    return bilByStaffId.get(sheet.staffId) ?? 999;
  };
  const sortedErpmSheets = [...erpmSheetsStatus].sort((a, b) => {
    const orderA = erpmOrderNumber(a);
    const orderB = erpmOrderNumber(b);
    if (orderA !== orderB) return orderA - orderB;
    return a.teacherName.localeCompare(b.teacherName);
  });

  const visibleErpmSheets = isFullSystemAccess
    ? sortedErpmSheets
    : sortedErpmSheets.filter(
        (s) =>
          s.staffId === currentUser.id ||
          s.teacherName.toLowerCase() === currentUser.name.toLowerCase() ||
          (currentUser.email && s.teacherEmail.toLowerCase() === currentUser.email.toLowerCase())
      );

  const visibleHafazanClasses = hafazanClasses.filter((cls) => {
    const curEmail = (currentUser.email || '').toLowerCase();
    const curName = currentUser.name.toLowerCase();
    const matchRole =
      canMonitorAllHafazan ||
      cls.staffId === currentUser.id ||
      cls.teacherName.toLowerCase().includes(curName) ||
      (curEmail && cls.teacherEmail.toLowerCase() === curEmail) ||
      (curEmail &&
        Array.isArray(cls.teacherEmails) &&
        cls.teacherEmails.some((e) => e.toLowerCase() === curEmail)) ||
      (Array.isArray(cls.teacherNames) &&
        cls.teacherNames.some((n) => n.toLowerCase() === curName));

    const q = hafazanSearch.trim().toLowerCase();
    const matchQuery =
      !q ||
      cls.className.toLowerCase().includes(q) ||
      cls.sheetTab.toLowerCase().includes(q) ||
      cls.teacherName.toLowerCase().includes(q);

    return matchRole && matchQuery;
  });

  const visibleStudentDiscipline = studentDisciplineList.filter((rec) => {
    const matchAccess =
      canViewFullStudentDiscipline ||
      rec.reportedBy.toLowerCase() === currentUser.name.toLowerCase() ||
      rec.reportedByUid === firebaseUser.uid;

    const q = hemSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      rec.studentName.toLowerCase().includes(q) ||
      rec.className.toLowerCase().includes(q) ||
      rec.incident.toLowerCase().includes(q) ||
      rec.reportedBy.toLowerCase().includes(q);

    return matchAccess && matchSearch;
  });

  const visibleLeaves = isFullSystemAccess
    ? leaveRequests
    : leaveRequests.filter(
        (lv) =>
          lv.staffId === currentUser.id ||
          lv.staffName.toLowerCase() === currentUser.name.toLowerCase() ||
          lv.requesterUid === firebaseUser.uid
      );

  const currentUserLeaveSummary = resolveStaffLeaveSummary(
    currentUser,
    leaveQuotas[currentUser.id],
    visibleLeaves,
    customLeaveTypes
  );

  const currentRoleInfo = ROLE_META[currentUser.role] || ROLE_META.GURU;

  const userInitials = currentUser.name
    .split(/\s+/)
    .filter((w) => w.length > 0 && !['BIN', 'BINTI', 'BT', 'MD'].includes(w.toUpperCase()))
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('') || 'SR';

  const activeBreadcrumb = (() => {
    switch (activeTab) {
      case 'dashboard':
        return { section: 'Utama', sub: 'Ringkasan Operasi' };
      case 'pentadbiran':
        return {
          section: 'Pentadbiran',
          sub:
            pentadbiranSubTab === 'erpm'
              ? 'Pemantauan e-RPM'
              : pentadbiranSubTab === 'rekod_cuti'
              ? 'Rekod Cuti Guru'
              : pentadbiranSubTab === 'cuti_relief'
              ? 'Cuti & Relief'
              : 'Disiplin Guru',
        };
      case 'hem':
        return {
          section: 'Hal Ehwal Murid',
          sub: hemSubTab === 'rekod' ? 'Rekod Disiplin' : 'Kekerapan Nama',
        };
      case 'kokurikulum':
        return {
          section: 'Kokurikulum',
          sub:
            kokurikulumSubTab === 'unit'
              ? 'Unit & Kelab'
              : kokurikulumSubTab === 'perjumpaan'
              ? 'Rekod Perjumpaan'
              : 'Pencapaian',
        };
      case 'tahfiz':
        return { section: 'Tahfiz & Hafazan', sub: 'Rekod Bulanan 1IS–6IK' };
      case 'direktori':
        return { section: 'Direktori Guru', sub: 'Warga Pendidik 2027' };
    }
  })();

  const renderSidebarContent = () => (
    <div className="relative flex flex-col h-full bg-[#072420] text-emerald-50 overflow-hidden">
      {/* Subtle Architectural Emerald & Gold Geometric Texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-56 opacity-20 mix-blend-luminosity bg-cover bg-center"
        style={{ backgroundImage: `url(${emeraldMotifBg})` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-[#072420]/30 via-[#072420]/80 to-[#072420]"
      />

      {/* Brand Header */}
      <div className="relative z-10 h-[72px] px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => {
            setActiveTab('dashboard');
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-3 text-left cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-white/10 ring-1 ring-[#D4A34A]/40 p-1 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-[1.03]">
            <SritsatCrest className="w-8 h-8 shrink-0" crestUrl={schoolBranding.crestUrl} />
          </div>
          <div className="leading-tight">
            <div className="font-display text-lg font-bold tracking-tight text-white">
              e-SRITSAT
            </div>
            <div className="text-[11px] font-medium text-[#E5C17B] tracking-wide">
              Portal Rasmi · Sesi 2027
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Tutup menu navigasi"
          className="lg:hidden p-1.5 rounded-lg text-emerald-200/80 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav
        aria-label="Navigasi utama e-SRITSAT"
        className="relative z-10 flex-1 overflow-y-auto px-3.5 py-4 space-y-1"
      >
        <div className="px-3 pb-2 text-[11px] font-medium text-emerald-300/60">
          Modul Pengurusan
        </div>
        {sidebarNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setActiveTab(item.key);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-[#0F766E] to-[#115E59] text-white font-semibold shadow-[0_6px_20px_-6px_rgba(15,118,110,0.65)] ring-1 ring-emerald-300/25'
                  : 'text-emerald-100/75 hover:bg-white/[0.07] hover:text-white font-medium'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-[#F0CF8E]' : 'text-emerald-300/60'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && (
                <span className="px-2 py-0.5 rounded-md bg-[#D4A34A] text-[#072420] text-[11px] font-mono font-bold tabular-nums shrink-0">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}

        {(isRealAdmin || isRealManagement) && (
          <div className="pt-5 mt-5 border-t border-white/10 space-y-2">
            <div className="px-3 pb-1 text-[11px] font-medium text-emerald-300/60">
              {isRealAdmin ? 'Tetapan Pentadbir' : 'Tetapan Pengurusan'}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowAnnouncementBannerModal(true);
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-emerald-100/80 hover:bg-white/[0.07] hover:text-white transition-colors cursor-pointer"
            >
              <Megaphone className="w-4 h-4 text-[#E5C17B] shrink-0" />
              <span className="truncate">Banner Pengumuman</span>
            </button>

            {isRealAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    openLeadershipEditor();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-emerald-100/80 hover:bg-white/[0.07] hover:text-white transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-[#E5C17B] shrink-0" />
                  <span className="truncate">Galeri Kepimpinan &amp; Logo</span>
                </button>

                <div className="px-2 pt-1">
                  <label className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-200/70 px-1.5 mb-1.5">
                    <UserCog className="w-3.5 h-3.5 text-[#E5C17B] shrink-0" />
                    <span>Pratonton Akaun Staf</span>
                  </label>
                  <select
                    aria-label="Pratonton peranan akaun"
                    value={previewStaffId || realStaffProfile?.id || ''}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      if (nextId === realStaffProfile?.id) {
                        setPreviewStaffId('');
                        showToast('Kembali ke paparan akaun pentadbir anda.');
                      } else {
                        setPreviewStaffId(nextId);
                        const target = staffList.find((s) => s.id === nextId);
                        if (target) showToast(`Pratonton paparan: ${target.name}`);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-white/15 bg-[#0B302B] text-xs font-medium text-emerald-50 focus:outline-none focus:ring-2 focus:ring-[#D4A34A]/60 cursor-pointer"
                  >
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id} className="bg-[#072420] text-white">
                        {s.bil}. {s.name} ({s.position})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>
        )}
      </nav>

      {/* Signed-in Profile Footer */}
      <div className="relative z-10 p-3.5 border-t border-white/10 bg-[#051B18]/80 shrink-0 space-y-2.5">
        <div className="flex items-center gap-3 px-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#D4A34A] to-[#A67828] text-[#072420] font-display font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
            {userInitials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate" title={currentUser.name}>
              {currentUser.name}
            </div>
            <div className="text-[11px] text-emerald-200/70 truncate">
              {currentRoleInfo.shortLabel} · {currentUser.position}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-rose-500/20 text-emerald-100 hover:text-rose-200 border border-white/10 hover:border-rose-400/30 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Log Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F2F5F4] text-slate-900 flex">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#072420] text-white px-4 py-3 rounded-xl shadow-xl border border-[#D4A34A]/30 flex items-center gap-2.5 max-w-md"
        >
          <CheckCircle2 className="w-4 h-4 text-[#E5C17B] shrink-0" />
          <span className="text-xs sm:text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[268px] lg:fixed lg:inset-y-0 lg:left-0 shadow-[4px_0_24px_rgba(7,36,32,0.08)] z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Backdrop & Panel */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#041412]/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#072420] h-full shadow-2xl z-10 flex flex-col">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[268px]">
        {/* Clean Contextual Sticky Top Header */}
        <header className="sticky top-0 z-20 h-[72px] bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="font-display font-semibold text-slate-900 truncate">
                {activeBreadcrumb.section}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              <span className="text-slate-500 font-medium truncate">{activeBreadcrumb.sub}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {previewStaffId && isRealAdmin && (
              <button
                type="button"
                onClick={() => setPreviewStaffId('')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200/90 text-amber-900 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <span>Pratonton: {currentUser.name.split(' ')[0]}</span>
                <span className="underline">Tamat</span>
              </button>
            )}

            <button
              type="button"
              onClick={openNewLeaveModal}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Mohon Cuti</span>
            </button>

            <button
              type="button"
              onClick={openNewStudentDisciplineModal}
              className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer shadow-[0_4px_12px_-4px_rgba(13,107,95,0.45)]"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Key-In Disiplin</span>
            </button>
          </div>
        </header>

        {/* Management Moving Announcement Banner */}
        <AnnouncementTickerBar
          banners={announcementBanners}
          memos={memos}
          speed={bannerSpeed}
          canManage={isRealManagement && isManagementRole}
          onOpenManage={() => setShowAnnouncementBannerModal(true)}
        />

        {/* Workspace Content */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
          {/* Optional Collapsible School Leadership Showcase (Dashboard Only) */}
          {activeTab === 'dashboard' && showDashboardGallery && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Galeri Barisan Kepimpinan &amp; Warga Pendidik SRITSAT 2027
                </span>
                <button
                  type="button"
                  onClick={() => setShowDashboardGallery(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Tutup Galeri
                </button>
              </div>
              <SchoolHeroBanner
                activeTab={activeTab}
                onSelectTab={setActiveTab}
                compact
                hideSwitcher
                leadershipCards={leadershipCards}
                branding={schoolBranding}
                canEdit={true}
                onOpenEditor={openLeadershipEditor}
                onAutoCutoutAll={() => void handleAutoCutoutAllPhotos()}
                cutoutProgressText={cutoutProgressText}
              />
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              currentUser={currentUser}
              staffList={staffList}
              erpmSheetsStatus={visibleErpmSheets}
              hafazanClasses={hafazanClasses}
              leaveRequests={visibleLeaves}
              leaveQuotas={leaveQuotas}
              customLeaveTypes={customLeaveTypes}
              studentDisciplineList={visibleStudentDiscipline}
              teacherDisciplineList={teacherDisciplineList}
              memos={memos}
              countdowns={countdowns}
              isFullSystemAccess={isFullSystemAccess}
              isManagementRole={isManagementRole}
              isQuranTeacher={isQuranTeacher}
              showGallery={showDashboardGallery}
              onToggleGallery={() => setShowDashboardGallery((prev) => !prev)}
              onNavigateTab={(tab, sub) => {
                if (sub) setPentadbiranSubTab(sub);
                setActiveTab(tab);
              }}
              onOpenLeaveModal={openNewLeaveModal}
              onOpenStudentDisciplineModal={openNewStudentDisciplineModal}
              onOpenApproveReliefModal={(lv) => {
                setLinkingLeaveItem(lv);
                setApprovedLeaveJustNow(false);
                setSelectedReliefTeacher('MUHAMMAD DANIEL BIN BADRUL');
              }}
              onRejectLeave={handleRejectLeave}
              onOpenEditMissingWeeks={openEditMissingWeeks}
              onOpenDisciplineFromErpm={openDisciplineFromErpm}
              onOpenMemoModal={openNewMemoModal}
              onOpenCountdownModal={openNewCountdownModal}
              onEditLeave={openEditLeaveRequest}
              onEditCountdown={openEditCountdown}
              onDeleteCountdown={(cd) => void handleDeleteCountdown(cd)}
              onEditMemo={openEditMemo}
              onDeleteMemo={(m) => void handleDeleteMemo(m)}
            />
          )}

          {activeTab === 'pentadbiran' && (
            <PentadbiranView
              subTab={
                !isFullSystemAccess && pentadbiranSubTab === 'disiplin_guru'
                  ? 'erpm'
                  : pentadbiranSubTab
              }
              onSubTabChange={setPentadbiranSubTab}
              currentUser={currentUser}
              currentUserUid={firebaseUser.uid}
              isFullSystemAccess={isFullSystemAccess}
              staffList={staffList}
              erpmSheetsStatus={visibleErpmSheets}
              leaveRequests={visibleLeaves}
              leaveQuotas={leaveQuotas}
              customLeaveTypes={customLeaveTypes}
              reliefs={reliefs}
              teacherDisciplineList={teacherDisciplineList}
              activeErpmWeek={activeErpmWeek}
              onChangeActiveErpmWeek={handleChangeActiveErpmWeek}
              lastErpmUpdatedLabel={lastErpmUpdatedLabel}
              isBulkScanningErpm={isBulkScanningErpm}
              bulkScanErpmProgress={bulkScanErpmProgress}
              scanningErpmSheetId={scanningErpmSheetId}
              onToggleErpmWeekCell={(sheet, wk) => void handleToggleErpmWeekCell(sheet, wk)}
              onScanSingleErpmSheet={(sheet) => void handleScanSingleTeacherSheet(sheet)}
              onScanAllErpmSheets={() => void handleScanAllTeacherSheets()}
              onOpenAddErpmTeacher={() => {
                setEditingTeacherLinkSheet(null);
                setShowTeacherLinkModal(true);
              }}
              onOpenEditErpmTeacher={(sheet) => {
                setEditingTeacherLinkSheet(sheet);
                setShowTeacherLinkModal(true);
              }}
              onDeleteErpmTeacher={(sheet) => void handleDeleteErpmTeacher(sheet)}
              onOpenDisciplineFromErpm={openDisciplineFromErpm}
              onOpenManualTeacherDiscipline={openManualTeacherDiscipline}
              onToggleDisciplineStatus={handleToggleDisciplineStatus}
              onEditTeacherDiscipline={openEditTeacherDiscipline}
              onDeleteTeacherDiscipline={(rec) => void handleDeleteTeacherDiscipline(rec)}
              onOpenLeaveModal={openNewLeaveModal}
              onOpenApproveReliefModal={(lv) => {
                setLinkingLeaveItem(lv);
                setApprovedLeaveJustNow(false);
                setSelectedReliefTeacher('MUHAMMAD DANIEL BIN BADRUL');
              }}
              onRejectLeave={handleRejectLeave}
              onEditLeave={openEditLeaveRequest}
              onEditRelief={openEditRelief}
              onOpenEditLeaveQuota={openEditLeaveQuota}
              onOpenManageCustomLeaveTypes={() => setShowCustomLeaveTypesModal(true)}
              onOpenErpmDriveSync={() => setShowErpmDriveSyncModal(true)}
              missingStaffCount={missingOfficialErpmSheets.length}
              onSyncAllSritsatStaff={() => void handleSyncAllSritsatStaffToErpm()}
              onResetAllErpmData={handleResetAllErpmData}
            />
          )}

          {activeTab === 'hem' && (
            <HemView
              hemSubTab={
                !canViewFullStudentDiscipline && hemSubTab === 'kekerapan'
                  ? 'rekod'
                  : hemSubTab
              }
              onHemSubTabChange={setHemSubTab}
              hemSearch={hemSearch}
              onHemSearchChange={setHemSearch}
              canViewFullStudentDiscipline={canViewFullStudentDiscipline}
              allStudentDiscipline={studentDisciplineList}
              visibleStudentDiscipline={visibleStudentDiscipline}
              studentFrequencySummary={studentFrequencySummary}
              onOpenStudentDisciplineModal={openNewStudentDisciplineModal}
              onUpdateHemStatus={handleUpdateHemStatus}
              currentUserUid={firebaseUser.uid}
              onEditStudentDiscipline={openEditStudentDiscipline}
            />
          )}

          {activeTab === 'kokurikulum' && (
            <KokurikulumView
              subTab={kokurikulumSubTab}
              onSubTabChange={setKokurikulumSubTab}
              canManageKokurikulum={canManageKokurikulum}
              units={kokurikulumUnits}
              meetings={kokurikulumMeetings}
              achievements={kokurikulumAchievements}
              staffList={staffList}
              onOpenAddUnit={openAddKokoUnit}
              onOpenEditUnit={openEditKokoUnit}
              onDeleteUnit={(u) => void handleDeleteKokoUnit(u)}
              onAdjustUnitMeetings={(u, delta) => void handleAdjustKokoUnitMeetings(u, delta)}
              onOpenLogMeeting={openLogKokoMeeting}
              onToggleVerifyMeeting={(m) => void handleVerifyKokoMeeting(m)}
              onDeleteMeeting={(m) => void handleDeleteKokoMeeting(m)}
              onOpenAddAchievement={openAddKokoAchievement}
              onDeleteAchievement={(a) => void handleDeleteKokoAchievement(a)}
              currentUserUid={firebaseUser.uid}
              onOpenEditMeeting={openEditKokoMeeting}
              onOpenEditAchievement={openEditKokoAchievement}
            />
          )}

          {activeTab === 'tahfiz' && (
            <TahfizView
              canMonitorAllHafazan={canMonitorAllHafazan}
              isFullSystemAccess={isFullSystemAccess}
              hafazanClasses={hafazanClasses}
              visibleHafazanClasses={visibleHafazanClasses}
              staffList={staffList}
              hafazanSearch={hafazanSearch}
              onHafazanSearchChange={setHafazanSearch}
              onToggleHafazanClassStatus={handleToggleHafazanClassStatus}
              onUpdateTargetReached={handleUpdateHafazanTargetCount}
              onOpenDisciplineFromHafazan={openDisciplineFromHafazan}
              onOpenSyncHafazanTeachers={() => {
                setEditingHafazanClassId(null);
                setShowHafazanSyncModal(true);
              }}
              onEditClassTeachers={(cls) => {
                setEditingHafazanClassId(cls.id);
                setShowHafazanSyncModal(true);
              }}
              onEditHafazanClass={openEditHafazanClassDetail}
              onOpenParentWhatsAppReport={(cls) => setParentReportClass(cls)}
            />
          )}

          {activeTab === 'direktori' && (
            <DirektoriView
              staffList={staffList}
              isFullSystemAccess={isFullSystemAccess}
              currentUserEmail={currentUser.email || verifiedEmail}
              onOpenAddStaff={openAddStaff}
              onOpenEditStaff={openEditStaff}
              onDeleteStaff={(s) => void handleDeleteStaff(s)}
            />
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white/60 py-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <div>© 2027 e-SRITSAT · Sekolah Rendah Islam Tahfiz Sains &amp; Teknologi</div>
            <div className="text-slate-400">Sesi Persekolahan 2027</div>
          </div>
        </footer>
      </div>

      {/* Modals */}
      <StudentDisciplineModal
        open={showStudentDisciplineModal}
        isEditing={Boolean(editingStudentDiscipline)}
        onClose={() => {
          setShowStudentDisciplineModal(false);
          setEditingStudentDiscipline(null);
        }}
        form={studentDisciplineForm}
        onChange={setStudentDisciplineForm}
        onSubmit={handleSaveStudentDiscipline}
        hafazanClasses={
          hafazanClasses.length >= INITIAL_HAFAZAN_CLASSES.length
            ? hafazanClasses
            : INITIAL_HAFAZAN_CLASSES
        }
        isSubmitting={isSubmitting}
      />

      <LeaveRequestModal
        open={showLeaveModal}
        isEditing={Boolean(editingLeaveRequest)}
        editingStaffName={editingLeaveRequest?.staffName}
        canEditAdminFields={isRealAdmin}
        staffList={staffList}
        onClose={() => {
          setShowLeaveModal(false);
          setEditingLeaveRequest(null);
        }}
        form={leaveForm}
        onChange={setLeaveForm}
        onSubmit={handleSubmitLeaveRequest}
        isSubmitting={isSubmitting}
        leaveSummary={editingLeaveRequest ? null : currentUserLeaveSummary}
        customLeaveTypes={customLeaveTypes}
      />

      <EditReliefModal
        reliefItem={editingRelief}
        form={reliefEditForm}
        onChange={setReliefEditForm}
        staffList={staffList}
        onClose={() => setEditingRelief(null)}
        onSubmit={handleSaveReliefEdit}
        isSubmitting={isSubmitting}
      />

      <EditHafazanClassModal
        targetClass={editingHafazanClassDetail}
        form={hafazanClassEditForm}
        onChange={setHafazanClassEditForm}
        onClose={() => setEditingHafazanClassDetail(null)}
        onSubmit={handleSaveHafazanClassEdit}
        onJumpToTeachers={(cls) => {
          setEditingHafazanClassId(cls.id);
          setShowHafazanSyncModal(true);
        }}
        isSubmitting={isSubmitting}
      />

      <EditLeaveQuotaModal
        targetSummary={editingLeaveQuotaSummary}
        form={leaveQuotaForm}
        onChange={setLeaveQuotaForm}
        onClose={() => setEditingLeaveQuotaSummary(null)}
        onSubmit={handleSaveLeaveQuota}
        isSubmitting={isSubmitting}
        customLeaveTypes={customLeaveTypes}
      />

      <CustomLeaveTypesModal
        open={showCustomLeaveTypesModal}
        onClose={() => setShowCustomLeaveTypesModal(false)}
        customLeaveTypes={customLeaveTypes}
        onSaveType={handleSaveCustomLeaveType}
        onDeleteType={handleDeleteCustomLeaveType}
        isSubmitting={isSubmitting}
      />

      <ApproveReliefModal
        leaveItem={linkingLeaveItem}
        approvedJustNow={approvedLeaveJustNow}
        onClose={() => {
          setLinkingLeaveItem(null);
          setApprovedLeaveJustNow(false);
        }}
        staffList={staffList}
        selectedReliefTeacher={selectedReliefTeacher}
        onSelectReliefTeacher={setSelectedReliefTeacher}
        onApprove={handleApproveAndLinkRelief}
        isSubmitting={isSubmitting}
      />

      <EditMissingWeeksModal
        sheet={editingWeeksSheet}
        weeksText={weeksInputText}
        onChangeWeeksText={setWeeksInputText}
        onClose={() => setEditingWeeksSheet(null)}
        onSubmit={handleSaveMissingWeeks}
        isSubmitting={isSubmitting}
      />

      <TeacherDisciplineModal
        open={showTeacherDisciplineModal}
        isEditing={Boolean(editingTeacherDiscipline)}
        onClose={() => {
          setShowTeacherDisciplineModal(false);
          setEditingTeacherDiscipline(null);
        }}
        staffList={staffList}
        form={teacherDisciplineForm}
        onChange={setTeacherDisciplineForm}
        onSubmit={handleSaveTeacherDiscipline}
        isSubmitting={isSubmitting}
      />

      <MemoModal
        open={showMemoModal}
        isEditing={Boolean(editingMemo)}
        onClose={() => {
          setShowMemoModal(false);
          setEditingMemo(null);
        }}
        form={memoForm}
        onChange={setMemoForm}
        onSubmit={handleSaveMemo}
        isSubmitting={isSubmitting}
      />

      <AnnouncementBannerModal
        open={showAnnouncementBannerModal}
        onClose={() => setShowAnnouncementBannerModal(false)}
        banners={announcementBanners}
        speed={bannerSpeed}
        onChangeSpeed={handleChangeBannerSpeed}
        onSaveBanner={handleSaveAnnouncementBanner}
        onToggleBannerActive={handleToggleAnnouncementBannerActive}
        onReorderBanner={handleReorderAnnouncementBanner}
        onDeleteBanner={handleDeleteAnnouncementBanner}
        isSubmitting={isSubmitting}
      />

      <CountdownModal
        open={showCountdownModal}
        isEditing={Boolean(editingCountdown)}
        onClose={() => {
          setShowCountdownModal(false);
          setEditingCountdown(null);
        }}
        form={countdownForm}
        onChange={setCountdownForm}
        onSubmit={handleSaveCountdown}
        isSubmitting={isSubmitting}
      />

      <LeadershipEditorModal
        open={showLeadershipEditor}
        onClose={() => setShowLeadershipEditor(false)}
        leadershipCards={leadershipCards}
        branding={schoolBranding}
        onSaveAll={handleSaveLeadershipAndBranding}
        isSubmitting={isSubmitting}
        initialSlotOrder={editorFocusSlot}
        isCloudAdmin={isRealAdmin}
      />

      <ErpmDriveSyncModal
        open={showErpmDriveSyncModal}
        onClose={() => setShowErpmDriveSyncModal(false)}
        staffList={staffList}
        existingSheets={erpmSheetsStatus}
        liveSheetConfig={liveSheetConfig}
        onSaveLiveSheetConfig={handleSaveLiveSheetConfig}
        onCommitSheets={handleCommitExtractedErpmSheets}
        isSubmitting={isSubmitting}
      />

      <HafazanSheetSyncModal
        open={showHafazanSyncModal}
        onClose={() => {
          setShowHafazanSyncModal(false);
          setEditingHafazanClassId(null);
        }}
        hafazanClasses={hafazanClasses}
        staffList={staffList}
        initialEditClassId={editingHafazanClassId}
        onCommitUpdates={handleCommitHafazanTeacherSync}
        isSubmitting={isSubmitting}
      />

      <HafazanParentReportModal
        open={Boolean(parentReportClass)}
        initialClass={parentReportClass}
        availableClasses={canMonitorAllHafazan ? hafazanClasses : visibleHafazanClasses}
        currentUserName={currentUser.name}
        onClose={() => setParentReportClass(null)}
        onPersistSentTracking={handlePersistParentReportTracking}
      />

      <ErpmTeacherLinkModal
        open={showTeacherLinkModal}
        editingSheet={editingTeacherLinkSheet}
        staffList={staffList}
        existingSheets={erpmSheetsStatus}
        activeWeekNumber={activeErpmWeek}
        isSubmitting={isSubmitting}
        onClose={() => {
          setShowTeacherLinkModal(false);
          setEditingTeacherLinkSheet(null);
        }}
        onSaveSingle={handleSaveSingleErpmTeacher}
        onSaveBulk={handleSaveBulkErpmTeachers}
        onOpenDriveSync={() => setShowErpmDriveSyncModal(true)}
      />

      <KokurikulumUnitModal
        open={showKokoUnitModal}
        editingUnit={editingKokoUnit}
        form={kokoUnitForm}
        onChange={setKokoUnitForm}
        staffList={staffList}
        onClose={() => {
          setShowKokoUnitModal(false);
          setEditingKokoUnit(null);
        }}
        onSubmit={handleSaveKokoUnit}
        isSubmitting={isSubmitting}
      />

      <KokurikulumMeetingModal
        open={showKokoMeetingModal}
        editingMeeting={editingKokoMeeting}
        units={kokurikulumUnits}
        form={kokoMeetingForm}
        onChange={setKokoMeetingForm}
        onClose={() => {
          setShowKokoMeetingModal(false);
          setEditingKokoMeeting(null);
        }}
        onSubmit={handleSaveKokoMeeting}
        isSubmitting={isSubmitting}
        canAutoVerify={isRealAdmin || isRealKokoCoord}
      />

      <KokurikulumAchievementModal
        open={showKokoAchievementModal}
        editingAchievement={editingKokoAchievement}
        units={kokurikulumUnits}
        form={kokoAchievementForm}
        onChange={setKokoAchievementForm}
        onClose={() => {
          setShowKokoAchievementModal(false);
          setEditingKokoAchievement(null);
        }}
        onSubmit={handleSaveKokoAchievement}
        isSubmitting={isSubmitting}
      />

      <StaffEditorModal
        open={showStaffEditorModal}
        editingStaff={editingStaffMember}
        form={staffEditorForm}
        onChange={setStaffEditorForm}
        onClose={() => {
          setShowStaffEditorModal(false);
          setEditingStaffMember(null);
        }}
        onSubmit={handleSaveStaff}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
