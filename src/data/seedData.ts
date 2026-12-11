import type {
  StaffMember,
  ErpmSheet,
  HafazanClass,
  StudentDisciplineRecord,
  TeacherDisciplineRecord,
  LeaveRequest,
  ReliefRecord,
  SchoolMemo,
  TakwimCountdown,
  StaffRole,
  LeadershipCard,
  SchoolBranding,
  KokurikulumUnit,
  KokurikulumMeeting,
  KokurikulumAchievement,
} from '../types';

export const RELIEF_SYSTEM_URL =
  'https://sistem-jadual-relief-guru-325903287932.asia-southeast1.run.app/';

export interface ErpmDriveFolderSource {
  id: string;
  label: string;
  url: string;
}

export const ERPM_2027_DRIVE_FOLDERS: ErpmDriveFolderSource[] = [
  {
    id: '1_4tOaMpvEmN6yC8u7eWFU6bU85V7rFru',
    label: 'Folder e-RPM 2027 (1)',
    url: 'https://drive.google.com/drive/folders/1_4tOaMpvEmN6yC8u7eWFU6bU85V7rFru?usp=drive_link',
  },
  {
    id: '1vwplWMekvBNcQPDHxz5iDw7LsCo9Kcby',
    label: 'Folder e-RPM 2027 (2)',
    url: 'https://drive.google.com/drive/folders/1vwplWMekvBNcQPDHxz5iDw7LsCo9Kcby?usp=drive_link',
  },
];

export const ERPM_MASTER_DASHBOARD = {
  title: 'Folder Google Drive e-RPM SRITSAT 2027',
  url: ERPM_2027_DRIVE_FOLDERS[0].url,
};

export const HAFAZAN_MASTER_SHEET = {
  title: 'REKOD HAFAZAN BULANAN SRITSAT 2027',
  url: 'https://docs.google.com/spreadsheets/d/14Qss1R19wP-wEySZ0yXTcxEjG2rsahBRaMbhz4bvIPg/edit?usp=drive_link',
};

export const ADMIN_EMAILS = ['ukhtihana92@gmail.com', 'motoex5ku@gmail.com'];
export const TAHFIZ_COORD_EMAILS = ['fatin.msarif@gmail.com'];
export const HEM_COUNSELOR_EMAILS = ['kaunselor@sritsat.edu.my'];
export const KOKO_COORD_EMAILS = ['hizzudin5649@gmail.com'];

export const ROLE_META: Record<StaffRole, { label: string; shortLabel: string }> = {
  ADMIN: {
    label: 'Pentadbir / Guru Besar (Akses Penuh)',
    shortLabel: 'Guru Besar',
  },
  PK_PENTADBIRAN: {
    label: 'PK Pentadbiran (Akses Penuh)',
    shortLabel: 'PK Pentadbiran',
  },
  PK_HEM: {
    label: 'PK Hal Ehwal Murid (HEM)',
    shortLabel: 'PK HEM',
  },
  PK_KOKURIKULUM: {
    label: 'PK Kokurikulum (PKKO)',
    shortLabel: 'PKKO',
  },
  KAUNSELOR: {
    label: 'Kaunselor & HEM',
    shortLabel: 'Kaunselor',
  },
  PENYELARAS_TAHFIZ: {
    label: 'PK Tahfiz & Diniah',
    shortLabel: 'PK Tahfiz',
  },
  GURU: {
    label: 'Guru SRITSAT',
    shortLabel: 'Guru',
  },
};

export const SUGGESTED_SCHOOL_ROLES: string[] = [
  'Guru Kelas',
  'Guru Disiplin',
  'Setiausaha Kokurikulum',
  'Setiausaha Peperiksaan',
  'Guru Penasihat TKRS',
  'Guru Penasihat PPIM',
  'Guru Penasihat Pengakap',
  'Guru Penasihat Memanah',
  'Guru SPBT',
  'Guru Pusat Sumber',
  'Ketua Panitia',
  'Guru Jadual Waktu & Relief',
  'Penyelaras UPKK',
  'Guru Data & ICT',
];

export function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function formatWhatsAppPhone(rawPhone?: string): string {
  if (!rawPhone || typeof rawPhone !== 'string') return '';
  const digitsOnly = rawPhone.replace(/\D/g, '');
  if (!digitsOnly) return '';
  if (digitsOnly.startsWith('60')) return digitsOnly;
  if (digitsOnly.startsWith('0')) return `60${digitsOnly.slice(1)}`;
  return `60${digitsOnly}`;
}

export function buildErpmWhatsAppUrl({
  teacherName,
  phone,
  missingWeeks = [],
  weekLabel,
  fileName,
}: {
  teacherName: string;
  phone?: string;
  missingWeeks?: string[];
  weekLabel?: string;
  fileName?: string;
}): string {
  const cleanPhone = formatWhatsAppPhone(phone);
  const weeksText =
    Array.isArray(missingWeeks) && missingWeeks.length > 0
      ? missingWeeks.join(', ')
      : weekLabel || 'Minggu Semasa';
  const fileText = fileName ? ` (Fail: ${fileName})` : '';

  const defaultMessage = `Assalamualaikum ${teacherName}, sila siapkan e-RPM bagi ${weeksText}${fileText} dengan segera sebelum minggu persekolahan baharu bermula. Terima kasih.`;
  const encodedText = encodeURIComponent(defaultMessage);

  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}

export function buildHafazanWhatsAppUrl({
  teacherName,
  phone,
  className,
  monthLabel,
}: {
  teacherName: string;
  phone?: string;
  className: string;
  monthLabel?: string;
}): string {
  const cleanPhone = formatWhatsAppPhone(phone);
  const defaultMessage = `Assalamualaikum ${teacherName}, sila lengkapkan Rekod Hafazan Bulanan (${monthLabel || 'Bulan Semasa'}) bagi kelas ${className} dalam Google Sheets REKOD HAFAZAN BULANAN SRITSAT 2027. Terima kasih.`;
  const encodedText = encodeURIComponent(defaultMessage);

  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}

export function buildKokurikulumWhatsAppUrl({
  teacherName,
  phone,
  unitName,
  meetingsDone,
  meetingsTarget,
}: {
  teacherName: string;
  phone?: string;
  unitName: string;
  meetingsDone: number;
  meetingsTarget: number;
}): string {
  const cleanPhone = formatWhatsAppPhone(phone);
  const defaultMessage = `Assalamualaikum ${teacherName}, mohon kemaskini laporan perjumpaan & kehadiran bagi unit Kokurikulum ${unitName} (${meetingsDone}/${meetingsTarget} perjumpaan selesai) di portal e-SRITSAT 2027. Terima kasih.`;
  const encodedText = encodeURIComponent(defaultMessage);

  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}

export function daysUntil(isoTargetDate: string): number {
  const target = new Date(isoTargetDate).getTime();
  if (Number.isNaN(target)) return 0;
  const now = Date.now();
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
}

export const INITIAL_STAFF_2027: StaffMember[] = [
  { id: 'STF001', bil: 1, name: 'MOHAMAD HAFIZ BIN AHMAD', position: 'GURU BESAR', email: 'motoex5ku@gmail.com', phone: '0 19-505 3228', role: 'ADMIN', subject: 'Kepimpinan & Tahfiz', isGuruTahfiz: true, isGuruRelief: true, status: 'Aktif' },
  { id: 'STF002', bil: 2, name: 'NURUL FARHANA BINTI KHAIRUZAMAN', position: 'PKPA', email: 'ukhtihana92@gmail.com', phone: '011-59843420', role: 'PK_PENTADBIRAN', subject: 'Bahasa Inggeris & Kualiti e-RPM', isGuruTahfiz: false, isGuruRelief: true, status: 'Aktif' },
  { id: 'STF003', bil: 3, name: 'SYAZWAN', position: 'PKHEM', email: '', phone: '', role: 'PK_HEM', subject: 'Hal Ehwal Murid', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF005', bil: 4, name: 'MUHAMMAD HIZZUDIN BIN SUHAIMI', position: 'PKKO', email: 'hizzudin5649@gmail.com', phone: '0 11-6092 4630', role: 'PK_KOKURIKULUM', subject: 'Kokurikulum & Diniah', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF004', bil: 5, name: 'FATIN NASIRAH BINTI MD SARIF', position: 'PKTD', email: 'fatin.msarif@gmail.com', phone: '0 19-990 7233', role: 'PENYELARAS_TAHFIZ', subject: 'Tahfiz & Diniah', isGuruTahfiz: true, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF018', bil: 6, name: "NOR'AIN BINTI CHE RAMLI", position: 'KETUA LEMBAGA PEPERIKSAAN', email: 'noraincheramli1212@gmail.com', phone: '0 12-579 3756', role: 'GURU', subject: 'Akademik', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF011', bil: 7, name: 'MUHAMMAD HAZIM BIN HASSHIM', position: 'KETUA UNIT JADUAL WAKTU', email: 'hazymhz@gmail.com', phone: '0 19-400 1893', role: 'GURU', subject: 'Akademik, Talaqqi & Relief', isGuruTahfiz: true, isGuruRelief: true, status: 'Aktif' },
  { id: 'STF017', bil: 8, name: 'NOR SHAHIDA BINTI TAIB', position: 'GURU SPBT 456', email: 'shahida2729@gmail.com', phone: '0 11-3226 2280', role: 'GURU', subject: 'Akademik', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF020', bil: 9, name: 'NUR SHUHADA BT RUSLAN', position: 'GURU SPBT 123', email: 'shuhadaruslan@gmail.com', phone: '0 11-3941 2612', role: 'GURU', subject: 'Akademik', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF025', bil: 10, name: 'NURLIANA SYAFIQAH BINTI KYAIRUN NAIIM', position: 'SETIAUSAHA UPKK', email: 'pqaliana01@gmail.com', phone: '0 11-5979 7088', role: 'GURU', subject: 'Akademik', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF021', bil: 11, name: 'HAZIRAH BINTI ZAKARIA TALIB', position: 'S/U PEPERIKSAAN DALAMAN', email: 'hazirahzakariatalib12@gmail.com', phone: '0 13-474 8184', role: 'GURU', subject: 'Akademik & Tahfiz', isGuruTahfiz: true, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF024', bil: 12, name: 'YUSNIMASITA BINTI ABD. HAMID', position: 'KETUA U. PROMOSI', email: 'irisa2003@gmail.com', phone: '0 13-492 7827', role: 'GURU', subject: 'Akademik', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF027', bil: 13, name: 'AZRINA BINTI ABDUL RAHMAN', position: 'GURU PUSAT SUMBER', email: 'azmiazwan@gmail.com', phone: '0 11-1107 3660', role: 'GURU', subject: 'Akademik', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF012', bil: 14, name: 'MUHAMMAD JAILANI SHOLEHIN BIN ISA', position: 'GK 1IS', email: 'jailanisolihin2@gmail.com', phone: '0 17-538 6788', role: 'GURU', subject: 'Tahfiz Al-Quran', isGuruTahfiz: true, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF029', bil: 15, name: 'KAUTHAR', position: 'GK 1IK', email: 'nurulkausar01@gmail.com', phone: '', role: 'GURU', subject: 'Guru Kelas 1IK', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF013', bil: 16, name: 'ZAID BIN ANUAR', position: 'GK 1IR', email: 'zaidanuar052123@gmail.com', phone: '0 10-869 5631', role: 'GURU', subject: 'Tahfiz Al-Quran', isGuruTahfiz: true, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF006', bil: 17, name: 'MD NOOR HAZIM BIN AB HAMID', position: 'GK 2IS', email: 'mdnoorhazim@gmail.com', phone: '0 12-276 3885', role: 'GURU', subject: 'Akademik & Tahfiz', isGuruTahfiz: true, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF007', bil: 18, name: 'MOHD EDRUS BIN ABU BAKAR', position: 'GK 2IK', email: 'mohdedrus769@gmail.com', phone: '0 11-5634 8845', role: 'GURU', subject: 'Diniah & Tahfiz', isGuruTahfiz: true, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF030', bil: 19, name: 'ANIS', position: 'GK 2IR', email: 'pediatrics2be@gmail.com', phone: '', role: 'GURU', subject: 'Guru Kelas 2IR', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF019', bil: 20, name: "QURRATU 'AINI BINTI RUSLAN", position: 'GK 3IS', email: 'qurratulaini600@gmail.com', phone: '0 18-468 8562', role: 'GURU', subject: 'Akademik & Tahfiz', isGuruTahfiz: true, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF026', bil: 21, name: 'NUR INSYIRAH IZZATI BINTI INSA', position: 'GK 3IK', email: 'ninsyirahinsa@gmail.com', phone: '0 11-3710 5586', role: 'GURU', subject: 'Akademik & Tahfiz', isGuruTahfiz: true, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF023', bil: 22, name: 'UMMI YASMEEN BINTI MOHAMAD', position: 'GK 3IR', email: 'yasmeenummi@gmail.com', phone: '0 13-258 4510', role: 'GURU', subject: 'Diniah & Tahfiz', isGuruTahfiz: true, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF031', bil: 23, name: 'DANIEL BIN ZOOLKEFLE', position: 'GK 4IS', email: 'danielassyafie91@gmail.com', phone: '', role: 'GURU', subject: 'Guru Kelas 4IS', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF010', bil: 24, name: 'MUHAMMAD DANIEL BIN BADRUL', position: 'GK 4IK', email: 'danielbadrul17@gmail.com', phone: '0 18-474 9637', role: 'GURU', subject: 'Diniah & Relief', isGuruTahfiz: false, isGuruRelief: true, status: 'Aktif' },
  { id: 'STF015', bil: 25, name: 'NOOR SHARIZIE BINTI RIDHUAN', position: 'GK 4IR', email: 'noorsharizie87@gmail.com', phone: '0 18-325 6183', role: 'GURU', subject: 'Diniah', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF008', bil: 26, name: 'MOHD FAKHRUL HAKIMI BIN MD HAMIDI', position: 'GK 5IS', email: 'mhakimi.fakhrul@gmail.com', phone: '0 19-411 5664', role: 'GURU', subject: 'Diniah & Tahfiz', isGuruTahfiz: true, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF014', bil: 27, name: 'FARIHAN NOOR BINTI MD REJAB', position: 'GK 5IK', email: 'farihannoor199@gmail.com', phone: '0 11-2643 8708', role: 'GURU', subject: 'Akademik', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF022', bil: 28, name: 'WAN HANAN BINTI WAN HASSAN', position: 'GK 6IS', email: 'wanhanan91@gmail.com', phone: '0 18-206 4003', role: 'GURU', subject: 'Diniah', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF009', bil: 29, name: 'MUHAMMAD ALHAKIM BIN AHMAD', position: 'GK 6IK', email: 'hakimahmad5453@gmail.com', phone: '0 11-3361 8308', role: 'GURU', subject: 'Diniah & Hafazan', isGuruTahfiz: true, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF016', bil: 30, name: 'NOR HAFIZAH BINTI HUSIN', position: 'PEGAWAI SUMBER MANUSIA', email: 'pzah.7th@gmail.com', phone: '0 19-977 8709', role: 'GURU', subject: 'Sumber Manusia & Diniah', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF032', bil: 31, name: 'AHMAD MUZAKKIR BIN ROHAIZAT', position: 'PEGAWAI PEMBANGUNAN DAN DANA', email: 'ahmadmuzakkirrohaizat@gmail.com', phone: '', role: 'GURU', subject: 'Pembangunan & Dana', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF028', bil: 32, name: 'TUAN MOHD REZZA BIN TUAN MOHD KHANAFIAH', position: 'KAUNSELOR', email: 'kaunselor@sritsat.edu.my', phone: '0 19-440 2828', role: 'KAUNSELOR', subject: 'Bimbingan & Kaunseling HEM', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
  { id: 'STF033', bil: 33, name: 'HABIB', position: 'PENGURUS KEWANGAN', email: '', phone: '', role: 'GURU', subject: 'Pengurusan Kewangan', isGuruTahfiz: false, isGuruRelief: false, status: 'Aktif' },
];

export const ERPM_2027_JAWATAN_BY_SHEET_ID: Record<string, string> = {
  ERPM27_01: 'GURU BESAR',
  ERPM27_02: 'PKPA',
  ERPM27_03: 'PKHEM',
  ERPM27_04: 'PKKO',
  ERPM27_05: 'PKTD',
  ERPM27_06: 'KETUA LEMBAGA PEPERIKSAAN',
  ERPM27_07: 'KETUA UNIT JADUAL WAKTU',
  ERPM27_08: 'GURU SPBT 456',
  ERPM27_09: 'GURU SPBT 123',
  ERPM27_10: 'SETIAUSAHA UPKK',
  ERPM27_11: 'S/U PEPERIKSAAN DALAMAN',
  ERPM27_12: 'KETUA U. PROMOSI',
  ERPM27_13: 'GURU PUSAT SUMBER',
  ERPM27_14: 'GK 1IS',
  ERPM27_15: 'GK 1IK',
  ERPM27_16: 'GK 1IR',
  ERPM27_17: 'GK 2IS',
  ERPM27_18: 'GK 2IK',
  ERPM27_19: 'GK 2IR',
  ERPM27_20: 'GK 3IS',
  ERPM27_21: 'GK 3IK',
  ERPM27_22: 'GK 3IR',
  ERPM27_23: 'GK 4IS',
  ERPM27_24: 'GK 4IK',
  ERPM27_25: 'GK 4IR',
  ERPM27_26: 'GK 5IS',
  ERPM27_27: 'GK 5IK',
  ERPM27_28: 'GK 6IS',
  ERPM27_29: 'GK 6IK',
  ERPM27_30: 'PEGAWAI SUMBER MANUSIA',
  ERPM27_31: 'PEGAWAI PEMBANGUNAN DAN DANA',
  ERPM27_32: 'KAUNSELOR',
  ERPM27_33: 'PENGURUS KEWANGAN',
};

const ERPM_2027_DEFAULT_FOLDER_URL = ERPM_2027_DRIVE_FOLDERS[0].url;

function buildSeedErpmSheet(
  bil: number,
  staffId: string,
  teacherName: string,
  unit: string,
  teacherEmail: string,
  fileName: string,
  completedWeeks: string[]
): ErpmSheet {
  const id = `ERPM27_${String(bil).padStart(2, '0')}`;
  const isM1Done = completedWeeks.includes('M1');
  const highestWeekNum = completedWeeks.reduce((max, wk) => {
    const n = Number(wk.replace(/\D/g, '')) || 0;
    return Math.max(max, n);
  }, 1);

  return {
    id,
    staffId,
    teacherName,
    teacherEmail: teacherEmail.toLowerCase(),
    unit,
    fileName,
    url: ERPM_2027_DEFAULT_FOLDER_URL,
    weeklyStatus: isM1Done ? 'Lengkap Sebelum Minggu Baru' : 'Belum Kemaskini',
    latestWeek: `Minggu ${highestWeekNum}`,
    missingWeeks: isM1Done ? [] : ['M1'],
    completedWeeks,
    lastCheckedAt: '',
  };
}

// Rasmi 33 Guru Pemantauan e-RPM SRITSAT 2027 (BIL 1–33) beserta status awal daripada 33 fail ERPM 2027
export const INITIAL_ERPM_SHEETS: ErpmSheet[] = [
  buildSeedErpmSheet(1, 'STF001', 'MOHAMAD HAFIZ BIN AHMAD', 'PENTADBIRAN', 'motoex5ku@gmail.com', 'HAFIZ ERPM 2027', ['M1', 'M3']),
  buildSeedErpmSheet(2, 'STF002', 'NURUL FARHANA BINTI KHAIRUZAMAN', 'PENTADBIRAN', 'ukhtihana92@gmail.com', 'FARHANA ERPM 2027', ['M2']),
  buildSeedErpmSheet(3, 'STF003', 'SYAZWAN', 'PENTADBIRAN', '', 'SYAZWAN ERPM 2027', ['M1']),
  buildSeedErpmSheet(4, 'STF005', 'MUHAMMAD HIZZUDIN BIN SUHAIMI', 'PENTADBIRAN', 'hizzudin5649@gmail.com', 'HIZZUDIN ERPM 2027', ['M1']),
  buildSeedErpmSheet(5, 'STF004', 'FATIN NASIRAH BINTI MD SARIF', 'PENTADBIRAN', 'fatin.msarif@gmail.com', 'FATIN ERPM 2027', ['M2']),
  buildSeedErpmSheet(6, 'STF018', "NOR'AIN BINTI CHE RAMLI", 'PENYELARAS', 'noraincheramli1212@gmail.com', 'NORAIN ERPM 2027', ['M1']),
  buildSeedErpmSheet(7, 'STF011', 'MUHAMMAD HAZIM BIN HASSHIM', 'PENYELARAS', 'hazymhz@gmail.com', 'HAZIM ERPM 2027', ['M1']),
  buildSeedErpmSheet(8, 'STF017', 'NOR SHAHIDA BINTI TAIB', 'PENYELARAS', 'shahida2729@gmail.com', 'SHAHIDA ERPM 2027', ['M1']),
  buildSeedErpmSheet(9, 'STF020', 'NUR SHUHADA BT RUSLAN', 'PENYELARAS', 'shuhadaruslan@gmail.com', 'SHUHADA ERPM 2027', ['M1']),
  buildSeedErpmSheet(10, 'STF025', 'NURLIANA SYAFIQAH BINTI KYAIRUN NAIIM', 'PENYELARAS', 'pqaliana01@gmail.com', 'SYAFIQAH ERPM 2027', ['M1']),
  buildSeedErpmSheet(11, 'STF021', 'HAZIRAH BINTI ZAKARIA TALIB', 'PENYELARAS', 'hazirahzakariatalib12@gmail.com', 'HAZIRAH ERPM 2027', ['M1']),
  buildSeedErpmSheet(12, 'STF024', 'YUSNIMASITA BINTI ABD. HAMID', 'PENYELARAS', 'irisa2003@gmail.com', 'YUSNIMASITA ERPM 2027', ['M1']),
  buildSeedErpmSheet(13, 'STF027', 'AZRINA BINTI ABDUL RAHMAN', 'PENYELARAS', 'azmiazwan@gmail.com', 'AZRINA ERPM 2027', ['M1', 'M7']),
  buildSeedErpmSheet(14, 'STF012', 'MUHAMMAD JAILANI SHOLEHIN BIN ISA', 'GURU KELAS', 'jailanisolihin2@gmail.com', 'JAILANI ERPM 2027', ['M1']),
  buildSeedErpmSheet(15, 'STF029', 'KAUTHAR', 'GURU KELAS', 'nurulkausar01@gmail.com', 'KAUTHAR ERPM 2027', ['M1']),
  buildSeedErpmSheet(16, 'STF013', 'ZAID BIN ANUAR', 'GURU KELAS', 'zaidanuar052123@gmail.com', 'ZAID ERPM 2027', ['M1']),
  buildSeedErpmSheet(17, 'STF006', 'MD NOOR HAZIM BIN AB HAMID', 'GURU KELAS', 'mdnoorhazim@gmail.com', 'MDNOOR ERPM 2027', ['M1']),
  buildSeedErpmSheet(18, 'STF007', 'MOHD EDRUS BIN ABU BAKAR', 'GURU KELAS', 'mohdedrus769@gmail.com', 'EDRUS ERPM 2027', ['M1']),
  buildSeedErpmSheet(19, 'STF030', 'ANIS', 'GURU KELAS', 'pediatrics2be@gmail.com', 'ANIS ERPM 2027', ['M1', 'M27']),
  buildSeedErpmSheet(20, 'STF019', "QURRATU 'AINI BINTI RUSLAN", 'GURU KELAS', 'qurratulaini600@gmail.com', 'AINI ERPM 2027', ['M1', 'M2']),
  buildSeedErpmSheet(21, 'STF026', 'NUR INSYIRAH IZZATI BINTI INSA', 'GURU KELAS', 'ninsyirahinsa@gmail.com', 'INSYIRAH ERPM 2027', ['M1']),
  buildSeedErpmSheet(22, 'STF023', 'UMMI YASMEEN BINTI MOHAMAD', 'GURU KELAS', 'yasmeenummi@gmail.com', 'YASMEEN ERPM 2027', ['M1']),
  buildSeedErpmSheet(23, 'STF031', 'DANIEL BIN ZOOLKEFLE', 'GURU KELAS', 'danielassyafie91@gmail.com', 'DANIEL Z ERPM 2027', ['M2']),
  buildSeedErpmSheet(24, 'STF010', 'MUHAMMAD DANIEL BIN BADRUL', 'GURU KELAS', 'danielbadrul17@gmail.com', 'DANIEL B ERPM 2027', ['M1']),
  buildSeedErpmSheet(25, 'STF015', 'NOOR SHARIZIE BINTI RIDHUAN', 'GURU KELAS', 'noorsharizie87@gmail.com', 'SHARIZIE ERPM 2027', ['M1']),
  buildSeedErpmSheet(26, 'STF008', 'MOHD FAKHRUL HAKIMI BIN MD HAMIDI', 'GURU KELAS', 'mhakimi.fakhrul@gmail.com', 'FAKHRUL ERPM 2027', ['M1', 'M3']),
  buildSeedErpmSheet(27, 'STF014', 'FARIHAN NOOR BINTI MD REJAB', 'GURU KELAS', 'farihannoor199@gmail.com', 'FARIHAN ERPM 2027', ['M1']),
  buildSeedErpmSheet(28, 'STF022', 'WAN HANAN BINTI WAN HASSAN', 'GURU KELAS', 'wanhanan91@gmail.com', 'HANAN ERPM 2027', ['M1']),
  buildSeedErpmSheet(29, 'STF009', 'MUHAMMAD ALHAKIM BIN AHMAD', 'GURU KELAS', 'hakimahmad5453@gmail.com', 'HAKIM ERPM 2027', ['M2']),
  buildSeedErpmSheet(30, 'STF016', 'NOR HAFIZAH BINTI HUSIN', 'PENGURUSAN', 'pzah.7th@gmail.com', 'HAFIZAH ERPM 2027', ['M1']),
  buildSeedErpmSheet(31, 'STF032', 'AHMAD MUZAKKIR BIN ROHAIZAT', 'PENGURUSAN', 'ahmadmuzakkirrohaizat@gmail.com', 'MUZAKKIR ERPM 2027', ['M1']),
  buildSeedErpmSheet(32, 'STF028', 'TUAN MOHD REZZA BIN TUAN MOHD KHANAFIAH', 'PENGURUSAN', '', 'REZZA ERPM 2027', ['M1']),
  buildSeedErpmSheet(33, 'STF033', 'HABIB', 'PENGURUSAN', '', 'HABIB ERPM 2027', ['M1']),
];

export const OBSOLETE_HAFAZAN_CLASS_IDS = new Set(['HFZ_5IR', 'HFZ_6IR']);
export const OBSOLETE_HAFAZAN_SHEET_TABS = new Set(['5IR', '6IR']);

export function isObsoleteHafazanClass(cls: {
  id?: string;
  sheetTab?: string;
  className?: string;
}): boolean {
  const id = (cls.id || '').trim().toUpperCase();
  const tab = (cls.sheetTab || '').trim().toUpperCase().replace(/\s+/g, '');
  const name = (cls.className || '').trim().toUpperCase().replace(/\s+/g, ' ');
  return (
    OBSOLETE_HAFAZAN_CLASS_IDS.has(id) ||
    OBSOLETE_HAFAZAN_SHEET_TABS.has(tab) ||
    /^[56]\s*IBNU\s*(RUSHD|RUSYD)$/.test(name)
  );
}

export const INITIAL_HAFAZAN_CLASSES: HafazanClass[] = [
  { id: 'HFZ_1IS', sheetTab: '1IS', className: '1 IBNU SINA', staffId: 'STF007', teacherName: 'MOHD EDRUS BIN ABU BAKAR', teacherEmail: 'mohdedrus769@gmail.com', juzukTarget: 'Juzuk 30', studentCount: 24, sampaitarget: 14, monthlyStatus: 'Lengkap Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_1IK', sheetTab: '1IK', className: '1 IBNU KHALDUN', staffId: 'STF026', teacherName: 'NUR INSYIRAH IZZATI BT INSA', teacherEmail: 'ninsyirahinsa@gmail.com', juzukTarget: 'Juzuk 30', studentCount: 21, sampaitarget: 12, monthlyStatus: 'Lengkap Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_1IR', sheetTab: '1IR', className: '1 IBNU RUSHD', staffId: 'STF023', teacherName: 'UMMI YASMEEN BINTI MOHAMAD', teacherEmail: 'yasmeenummi@gmail.com', juzukTarget: 'Juzuk 30', studentCount: 22, sampaitarget: 9, monthlyStatus: 'Belum Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_2IS', sheetTab: '2IS', className: '2 IBNU SINA', staffId: 'STF012', teacherName: 'MUHAMMAD JAILANI SHOLEHIN BIN ISA', teacherEmail: 'jailanisolihin2@gmail.com', juzukTarget: 'Juzuk 29 & 28 1/2', studentCount: 24, sampaitarget: 11, monthlyStatus: 'Belum Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_2IK', sheetTab: '2IK', className: '2 IBNU KHALDUN', staffId: 'STF013', teacherName: 'ZAID BIN ANUAR', teacherEmail: 'zaidanuar052123@gmail.com', juzukTarget: 'Juzuk 29 & 28 1/2', studentCount: 23, sampaitarget: 15, monthlyStatus: 'Lengkap Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_2IR', sheetTab: '2IR', className: '2 IBNU RUSHD', staffId: 'STF005', teacherName: 'MUHAMMAD HIZZUDIN BIN SUHAIMI', teacherEmail: 'hizzudin5649@gmail.com', juzukTarget: 'Juzuk 29 & 28 1/2', studentCount: 22, sampaitarget: 13, monthlyStatus: 'Lengkap Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_3IS', sheetTab: '3IS', className: '3 IBNU SINA', staffId: 'STF008', teacherName: 'MOHD FAKHRUL HAKIMI BIN HAMIDI', teacherEmail: 'mhakimi.fakhrul@gmail.com', juzukTarget: 'Juzuk 28 & 27', studentCount: 25, sampaitarget: 18, monthlyStatus: 'Lengkap Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_3IK', sheetTab: '3IK', className: '3 IBNU KHALDUN', staffId: 'STF009', teacherName: 'MUHAMMAD ALHAKIM BIN AHMAD', teacherEmail: 'hakimahmad5453@gmail.com', juzukTarget: 'Juzuk 28 & 27', studentCount: 24, sampaitarget: 16, monthlyStatus: 'Lengkap Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_3IR', sheetTab: '3IR', className: '3 IBNU RUSHD', staffId: 'STF015', teacherName: 'NOOR SHARIZIE BINTI RIDHUAN', teacherEmail: 'noorsharizie87@gmail.com', juzukTarget: 'Juzuk 28 & 27', studentCount: 22, sampaitarget: 12, monthlyStatus: 'Belum Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_4IS', sheetTab: '4IS', className: '4 IBNU SINA', staffId: 'STF011', teacherName: 'MUHAMMAD HAZIM BIN HASSHIM', teacherEmail: 'hazymhz@gmail.com', juzukTarget: 'Juzuk 26 & 25', studentCount: 26, sampaitarget: 19, monthlyStatus: 'Lengkap Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_4IK', sheetTab: '4IK', className: '4 IBNU KHALDUN', staffId: 'STF019', teacherName: "NUR QURRATUL 'AINI BINTI RUSLAN", teacherEmail: 'qurratulaini600@gmail.com', juzukTarget: 'Juzuk 26 & 25', studentCount: 25, sampaitarget: 17, monthlyStatus: 'Lengkap Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_4IR', sheetTab: '4IR', className: '4 IBNU RUSHD', staffId: 'STF016', teacherName: 'NOR HAFIZAH BINTI HUSIN', teacherEmail: 'pzah.7th@gmail.com', juzukTarget: 'Juzuk 26 & 25', studentCount: 23, sampaitarget: 14, monthlyStatus: 'Belum Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_5IS', sheetTab: '5IS', className: '5 IBNU SINA', staffId: 'STF021', teacherName: 'HAZIRAH BINTI ZAKARIA TALIB', teacherEmail: 'hazirahzakariatalib12@gmail.com', juzukTarget: 'Juzuk 24 & 23', studentCount: 25, sampaitarget: 20, monthlyStatus: 'Lengkap Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_5IK', sheetTab: '5IK', className: '5 IBNU KHALDUN', staffId: 'STF006', teacherName: 'MD NOOR HAZIM BIN AB HAMID', teacherEmail: 'mdnoorhazim@gmail.com', juzukTarget: 'Juzuk 24 & 23', studentCount: 24, sampaitarget: 15, monthlyStatus: 'Belum Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_6IS', sheetTab: '6IS', className: '6 IBNU SINA', staffId: 'STF004', teacherName: 'FATIN NASIRAH BINTI ND SARIF', teacherEmail: 'fatin.msarif@gmail.com', juzukTarget: 'Juzuk 22 & 21', studentCount: 24, sampaitarget: 21, monthlyStatus: 'Lengkap Kemaskini', latestMonth: 'November 2026' },
  { id: 'HFZ_6IK', sheetTab: '6IK', className: '6 IBNU KHALDUN', staffId: 'STF010', teacherName: 'MUHAMMAD DANIEL BIN BADRUL', teacherEmail: 'danielbadrul17@gmail.com', juzukTarget: 'Juzuk 22 & 21', studentCount: 23, sampaitarget: 18, monthlyStatus: 'Lengkap Kemaskini', latestMonth: 'November 2026' },
];

export const INITIAL_STUDENT_DISCIPLINE: Omit<StudentDisciplineRecord, 'reportedByUid'>[] = [
  {
    id: 'SDIS001',
    createdAtMs: Date.parse('2026-11-18T07:50:00Z'),
    date: '2026-11-18',
    time: '07:50 PG',
    className: '4 IBNU SINA',
    studentName: 'ABDUL RAHMAN MUAZ BIN MUHAMMAD AERIF',
    incident: 'Lewat masuk kelas selepas rehat & tidak membawa buku latihan',
    teacherAction: 'Teguran lisan, dicatat nama & diarahkan menyiapkan latihan pada waktu rehat',
    reportedBy: 'MUHAMMAD HAZIM BIN HASSHIM',
    hemStatus: 'Dalam Perhatian PK HEM',
  },
  {
    id: 'SDIS002',
    createdAtMs: Date.parse('2026-11-21T10:15:00Z'),
    date: '2026-11-21',
    time: '10:15 PG',
    className: '4 IBNU SINA',
    studentName: 'ABDUL RAHMAN MUAZ BIN MUHAMMAD AERIF',
    incident: 'Bergurau kasar di koridor & mengabaikan arahan guru bertugas',
    teacherAction: 'Diasingkan seketika, dinasihatkan di tepi kelas & dirujuk kepada PK HEM',
    reportedBy: 'MOHD EDRUS BIN ABU BAKAR',
    hemStatus: 'Perlu Panggilan / Kaunseling',
  },
];

export const INITIAL_LEAVE_REQUESTS: Omit<LeaveRequest, 'requesterUid'>[] = [
  {
    id: 'LEAVE001',
    createdAtMs: Date.parse('2026-11-24T08:00:00Z'),
    staffId: 'STF011',
    staffName: 'MUHAMMAD HAZIM BIN HASSHIM',
    position: 'GURU AKADEMIK',
    leaveType: 'Cuti Rehat Khas (CRK)',
    date: '2026-11-26',
    period: 'Waktu 1 - 4 (08:00 - 10:30 PG)',
    className: '4 IBNU SINA',
    reason: 'Urusan keluarga kecemasan',
    status: 'Menunggu Kelulusan',
    reliefAssigned: '',
  },
];

export const INITIAL_TEACHER_DISCIPLINE: Omit<TeacherDisciplineRecord, 'recordedByUid'>[] = [
  {
    id: 'TDIS001',
    createdAtMs: Date.parse('2026-11-20T10:00:00Z'),
    date: '2026-11-20',
    teacherName: 'AZRINA BINTI AB RAHMAN',
    position: 'GURU AKADEMIK',
    offenseType: 'Kelewatan Penghantaran e-RPM',
    weeksRef: 'Minggu 36, Minggu 37',
    fileName: 'ERPM_SRITSAT_2027_AZRINA',
    actionTaken: 'Peringatan lisan & surat teguran pentadbiran pertama',
    recordedBy: 'NURUL FARHANA BINTI KHAIRUZAMAN',
    status: 'Dalam Tindakan',
  },
];

export const INITIAL_RELIEFS: Omit<ReliefRecord, 'createdByUid'>[] = [
  {
    id: 'REL001',
    createdAtMs: Date.parse('2026-11-24T09:00:00Z'),
    date: '2026-11-26',
    absentTeacher: 'NUR SHUHADA BINTI RUSLAN',
    period: 'Waktu 3 - 6 (09:30 - 12:00 TGH)',
    className: '5 IBNU SINA',
    reliefTeacher: 'MUHAMMAD DANIEL BIN BADRUL',
    leaveRef: 'Cuti Sakit (MC)',
    leaveId: 'MANUAL',
    published: true,
  },
];

export const INITIAL_MEMOS: Omit<SchoolMemo, 'createdByUid'>[] = [
  {
    id: 'MEMO001',
    createdAtMs: Date.parse('2026-11-24T06:00:00Z'),
    title: 'Ujian Rintis Live Feed e-SRITSAT (Sesi 2027)',
    category: 'Pengumuman Rasmi',
    date: '24 Nov 2026',
    author: 'NURUL FARHANA BINTI KHAIRUZAMAN (PK Pentadbiran)',
    content:
      'Semua kemaskini e-RPM, Rekod Hafazan Bulanan, Cuti & Relief, serta Disiplin Pelajar diselaraskan secara langsung di Cloud Firestore.',
    published: true,
  },
];

export const INITIAL_COUNTDOWNS: Omit<TakwimCountdown, 'createdByUid'>[] = [
  {
    id: 'CD001',
    createdAtMs: Date.parse('2026-11-24T06:00:00Z'),
    title: 'Penutupan Rekod Hafazan Bulanan Nov',
    targetDate: '2026-11-30T17:00:00',
    location: 'Google Sheets Hafazan 2027',
    published: true,
  },
  {
    id: 'CD002',
    createdAtMs: Date.parse('2026-11-24T06:05:00Z'),
    title: 'Peperiksaan Akhir Tahun (PAT)',
    targetDate: '2026-12-07T08:00:00',
    location: 'Semua Kelas SRITSAT',
    published: true,
  },
];

export const CENTER_LEADER_ID = 'slot_3';
export const CORE_LEADERSHIP_IDS = ['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5'] as const;

export const INITIAL_LEADERSHIP_CARDS: LeadershipCard[] = [
  // Sayap Kiri (Guru Lelaki — Skrol ke kiri)
  {
    id: 'stf_STF013',
    slotOrder: 1,
    displayName: 'Ustaz Zaid Anuar',
    roleTitle: 'Guru Tahfiz',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF012',
    slotOrder: 2,
    displayName: 'Ustaz Muhammad Jailani',
    roleTitle: 'Guru Tahfiz',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF011',
    slotOrder: 3,
    displayName: 'Ustaz Muhammad Hazim',
    roleTitle: 'Guru Akademik',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF010',
    slotOrder: 4,
    displayName: 'Ustaz Muhammad Daniel',
    roleTitle: 'Guru Diniah',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF009',
    slotOrder: 5,
    displayName: 'Ustaz Muhammad Alhakim',
    roleTitle: 'Guru Diniah',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF008',
    slotOrder: 6,
    displayName: 'Ustaz Mohd Fakhrul Hakimi',
    roleTitle: 'Guru Diniah',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF007',
    slotOrder: 7,
    displayName: 'Ustaz Mohd Edrus',
    roleTitle: 'Guru Diniah',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF006',
    slotOrder: 8,
    displayName: 'Ustaz Md Noor Hazim',
    roleTitle: 'Guru Akademik',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF005',
    slotOrder: 9,
    displayName: 'Ustaz Muhammad Hizzudin',
    roleTitle: 'Guru Diniah',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },

  // Teras Kepimpinan (Paparan Default Tengah: Guru Besar + Penolong-Penolong Kanan & Kaunselor)
  {
    id: 'slot_1',
    slotOrder: 10,
    displayName: 'Kaunselor SRITSAT',
    roleTitle: 'Kaunseling & HEM',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'slot_2',
    slotOrder: 11,
    displayName: 'Ustaz Amirul Faiz',
    roleTitle: 'PK HEM & PK KO',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'slot_3',
    slotOrder: 12,
    displayName: 'Ustaz Muhamad Hafiz',
    roleTitle: 'Guru Besar',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'slot_4',
    slotOrder: 13,
    displayName: 'Teacher Farhana',
    roleTitle: 'PK Pentadbiran',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'slot_5',
    slotOrder: 14,
    displayName: 'Ustazah Fatin Nasirah',
    roleTitle: 'PK Tahfiz & Diniah',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },

  // Sayap Kanan (Guru Perempuan — Skrol ke kanan)
  {
    id: 'stf_STF014',
    slotOrder: 15,
    displayName: 'Cikgu Farihan Noor',
    roleTitle: 'Guru Akademik',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF015',
    slotOrder: 16,
    displayName: 'Ustazah Noor Sharizie',
    roleTitle: 'Guru Diniah',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF016',
    slotOrder: 17,
    displayName: 'Ustazah Nor Hafizah',
    roleTitle: 'Guru Diniah',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF017',
    slotOrder: 18,
    displayName: 'Cikgu Nor Shahida',
    roleTitle: 'Guru Akademik',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF018',
    slotOrder: 19,
    displayName: "Cikgu Nor'ain Che Ramli",
    roleTitle: 'Guru Akademik',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF019',
    slotOrder: 20,
    displayName: "Cikgu Nur Qurratul 'Aini",
    roleTitle: 'Guru Akademik',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF020',
    slotOrder: 21,
    displayName: 'Cikgu Nur Shuhada',
    roleTitle: 'Guru Akademik',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF021',
    slotOrder: 22,
    displayName: 'Cikgu Hazirah Zakaria',
    roleTitle: 'Guru Akademik',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF022',
    slotOrder: 23,
    displayName: 'Ustazah Wan Hanan',
    roleTitle: 'Guru Diniah',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF023',
    slotOrder: 24,
    displayName: 'Ustazah Ummi Yasmeen',
    roleTitle: 'Guru Diniah',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF024',
    slotOrder: 25,
    displayName: 'Cikgu Yusnimasita',
    roleTitle: 'Guru Akademik',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF025',
    slotOrder: 26,
    displayName: 'Cikgu Nurliana Syafiqah',
    roleTitle: 'Guru Akademik',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF026',
    slotOrder: 27,
    displayName: 'Cikgu Nur Insyirah Izzati',
    roleTitle: 'Guru Akademik',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
  {
    id: 'stf_STF027',
    slotOrder: 28,
    displayName: 'Cikgu Azrina Ab Rahman',
    roleTitle: 'Guru Akademik',
    photoUrl: '',
    frameStyle: 'cutout',
    published: true,
  },
];

export const DEFAULT_SCHOOL_BRANDING: SchoolBranding = {
  id: 'main',
  schoolName: 'Sekolah Rendah Islam Tahfiz Sains & Teknologi',
  crestUrl: '',
  bannerBgUrl: '',
  published: true,
};

export const INITIAL_KOKURIKULUM_UNITS: KokurikulumUnit[] = [
  {
    id: 'KOKO_BB_01',
    category: 'Badan Beruniform',
    name: 'Tunas Kadet Remaja Sekolah (TKRS)',
    advisorStaffId: 'STF005',
    advisorName: 'MUHAMMAD HIZZUDIN BIN SUHAIMI',
    meetingSchedule: 'Rabu · 2:30 – 4:00 PTG',
    memberCount: 38,
    meetingsDone: 4,
    meetingsTarget: 12,
    sheetUrl: '',
    status: 'Aktif',
    published: true,
  },
  {
    id: 'KOKO_BB_02',
    category: 'Badan Beruniform',
    name: 'Pergerakan Puteri Islam Malaysia (PPIM)',
    advisorStaffId: 'STF021',
    advisorName: 'HAZIRAH BINTI ZAKARIA TALIB',
    meetingSchedule: 'Rabu · 2:30 – 4:00 PTG',
    memberCount: 42,
    meetingsDone: 5,
    meetingsTarget: 12,
    sheetUrl: '',
    status: 'Aktif',
    published: true,
  },
  {
    id: 'KOKO_BB_03',
    category: 'Badan Beruniform',
    name: 'Persekutuan Pengakap Kanak-Kanak',
    advisorStaffId: 'STF008',
    advisorName: 'MOHD FAKHRUL HAKIMI BIN MD HAMIDI',
    meetingSchedule: 'Rabu · 2:30 – 4:00 PTG',
    memberCount: 34,
    meetingsDone: 3,
    meetingsTarget: 12,
    sheetUrl: '',
    status: 'Aktif',
    published: true,
  },
  {
    id: 'KOKO_KP_01',
    category: 'Kelab & Persatuan',
    name: 'Persatuan Bahasa Arab & Al-Quran',
    advisorStaffId: 'STF007',
    advisorName: 'MOHD EDRUS BIN ABU BAKAR',
    meetingSchedule: 'Rabu · 2:30 – 4:00 PTG',
    memberCount: 36,
    meetingsDone: 4,
    meetingsTarget: 12,
    sheetUrl: '',
    status: 'Aktif',
    published: true,
  },
  {
    id: 'KOKO_KP_02',
    category: 'Kelab & Persatuan',
    name: 'Kelab Sains, Teknologi & Robotik',
    advisorStaffId: 'STF011',
    advisorName: 'MUHAMMAD HAZIM BIN HASSHIM',
    meetingSchedule: 'Rabu · 2:30 – 4:00 PTG',
    memberCount: 32,
    meetingsDone: 5,
    meetingsTarget: 12,
    sheetUrl: '',
    status: 'Aktif',
    published: true,
  },
  {
    id: 'KOKO_KP_03',
    category: 'Kelab & Persatuan',
    name: 'Kelab Nasyid & Seni Khat Islam',
    advisorStaffId: 'STF019',
    advisorName: "QURRATU 'AINI BINTI RUSLAN",
    meetingSchedule: 'Rabu · 2:30 – 4:00 PTG',
    memberCount: 28,
    meetingsDone: 3,
    meetingsTarget: 12,
    sheetUrl: '',
    status: 'Aktif',
    published: true,
  },
  {
    id: 'KOKO_SP_01',
    category: 'Sukan & Permainan',
    name: 'Kelab Memanah Sunnah SRITSAT',
    advisorStaffId: 'STF012',
    advisorName: 'MUHAMMAD JAILANI SHOLEHIN BIN ISA',
    meetingSchedule: 'Khamis · 4:30 – 6:00 PTG',
    memberCount: 30,
    meetingsDone: 6,
    meetingsTarget: 12,
    sheetUrl: '',
    status: 'Aktif',
    published: true,
  },
  {
    id: 'KOKO_SP_02',
    category: 'Sukan & Permainan',
    name: 'Kelab Bola Sepak & Futsal',
    advisorStaffId: 'STF010',
    advisorName: 'MUHAMMAD DANIEL BIN BADRUL',
    meetingSchedule: 'Khamis · 4:30 – 6:00 PTG',
    memberCount: 40,
    meetingsDone: 4,
    meetingsTarget: 12,
    sheetUrl: '',
    status: 'Aktif',
    published: true,
  },
  {
    id: 'KOKO_SP_03',
    category: 'Sukan & Permainan',
    name: 'Kelab Badminton & Ping Pong',
    advisorStaffId: 'STF014',
    advisorName: 'FARIHAN NOOR BINTI MD REJAB',
    meetingSchedule: 'Khamis · 4:30 – 6:00 PTG',
    memberCount: 35,
    meetingsDone: 4,
    meetingsTarget: 12,
    sheetUrl: '',
    status: 'Aktif',
    published: true,
  },
];

export const INITIAL_KOKURIKULUM_MEETINGS: Omit<KokurikulumMeeting, 'reportedByUid'>[] = [
  {
    id: 'KMTG_01',
    createdAtMs: Date.parse('2026-11-19T08:00:00Z'),
    unitId: 'KOKO_SP_01',
    unitName: 'Kelab Memanah Sunnah SRITSAT',
    category: 'Sukan & Permainan',
    meetingNo: 6,
    date: '2026-11-19',
    presentCount: 28,
    totalMembers: 30,
    activitySummary: 'Latihan postur asas memanah jarak 10m & keselamatan lapang sasar.',
    reportedBy: 'MUHAMMAD JAILANI SHOLEHIN BIN ISA',
    verificationStatus: 'Disahkan PKKO',
    published: true,
  },
  {
    id: 'KMTG_02',
    createdAtMs: Date.parse('2026-11-18T08:00:00Z'),
    unitId: 'KOKO_BB_02',
    unitName: 'Pergerakan Puteri Islam Malaysia (PPIM)',
    category: 'Badan Beruniform',
    meetingNo: 5,
    date: '2026-11-18',
    presentCount: 39,
    totalMembers: 42,
    activitySummary: 'Bengkel simpulan & ikatan asas serta bacaan ikrar Puteri Islam.',
    reportedBy: 'HAZIRAH BINTI ZAKARIA TALIB',
    verificationStatus: 'Disahkan PKKO',
    published: true,
  },
  {
    id: 'KMTG_03',
    createdAtMs: Date.parse('2026-11-18T09:00:00Z'),
    unitId: 'KOKO_KP_02',
    unitName: 'Kelab Sains, Teknologi & Robotik',
    category: 'Kelab & Persatuan',
    meetingNo: 5,
    date: '2026-11-18',
    presentCount: 30,
    totalMembers: 32,
    activitySummary: 'Pemasangan kit sensor cahaya & pengaturcaraan asas mikropengawal.',
    reportedBy: 'MUHAMMAD HAZIM BIN HASSHIM',
    verificationStatus: 'Menunggu Semakan',
    published: true,
  },
];

export const INITIAL_KOKURIKULUM_ACHIEVEMENTS: Omit<KokurikulumAchievement, 'recordedByUid'>[] = [
  {
    id: 'KACH_01',
    createdAtMs: Date.parse('2026-11-12T08:00:00Z'),
    date: '2026-11-12',
    eventName: 'Kejohanan Memanah Tradisional Sekolah Islam Peringkat Negeri',
    unitName: 'Kelab Memanah Sunnah SRITSAT',
    category: 'Sukan & Permainan',
    level: 'Negeri',
    award: 'Johan (Kategori Bawah 12)',
    participants: 'Ahmad Faiz (6IS), Muhammad Rayyan (5IS), Nur Iman (6IK)',
    advisorName: 'MUHAMMAD JAILANI SHOLEHIN BIN ISA',
    published: true,
  },
  {
    id: 'KACH_02',
    createdAtMs: Date.parse('2026-10-28T08:00:00Z'),
    date: '2026-10-28',
    eventName: 'Pertandingan Kalam Jamaie & Nasyid Sekolah Rendah Islam Daerah',
    unitName: 'Persatuan Bahasa Arab & Al-Quran',
    category: 'Kelab & Persatuan',
    level: 'Daerah',
    award: 'Naib Johan',
    participants: 'Pasukan Kalam Jamaie SRITSAT (12 Murid Tahap 2)',
    advisorName: 'MOHD EDRUS BIN ABU BAKAR',
    published: true,
  },
  {
    id: 'KACH_03',
    createdAtMs: Date.parse('2026-10-15T08:00:00Z'),
    date: '2026-10-15',
    eventName: 'Perkhemahan Perdana & Kawad Kaki TKRS Zon Selatan',
    unitName: 'Tunas Kadet Remaja Sekolah (TKRS)',
    category: 'Badan Beruniform',
    level: 'Daerah',
    award: 'Tempat Ketiga (Kawad Kaki Terbaik)',
    participants: 'Platun TKRS SRITSAT (16 Murid Tahun 4-6)',
    advisorName: 'MUHAMMAD HIZZUDIN BIN SUHAIMI',
    published: true,
  },
];


