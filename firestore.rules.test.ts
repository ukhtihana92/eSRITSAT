/**
 * Phase 0 Payload-First Security TDD Spec for e-SRITSAT Firestore Rules.
 * Verifies the "Dirty Dozen" adversarial payloads and expected PERMISSION_DENIED outcomes.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  collectionPath: string;
  docId: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read on e-RPM Sheets',
    collectionPath: 'erpmSheets',
    docId: 'SHEET_01',
    operation: 'get',
    auth: null,
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoof on Teacher Discipline',
    collectionPath: 'teacherDiscipline',
    docId: 'TDIS_SPOOF',
    operation: 'create',
    auth: { uid: 'spoof-uid', email: 'ukhtihana92@gmail.com', email_verified: false },
    payload: {
      date: '2026-11-24',
      teacherName: 'TEST',
      position: 'GURU',
      offenseType: 'Test',
      weeksRef: 'Minggu 39',
      fileName: 'FILE',
      actionTaken: 'Teguran',
      recordedBy: 'SPOOF',
      recordedByUid: 'spoof-uid',
      status: 'Dalam Tindakan'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 3,
    name: 'PII Cross-Read on Another Teacher StaffPrivate Doc',
    collectionPath: 'staffPrivate',
    docId: 'STF001',
    operation: 'get',
    auth: { uid: 'teacher-uid', email: 'hazymhz@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 4,
    name: 'Non-Admin Exfiltration of Teacher Discipline',
    collectionPath: 'teacherDiscipline',
    docId: 'TDIS001',
    operation: 'get',
    auth: { uid: 'teacher-uid', email: 'hazymhz@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 5,
    name: 'Shadow Field Injection on Student Discipline',
    collectionPath: 'studentDiscipline',
    docId: 'SDIS_SHADOW',
    operation: 'create',
    auth: { uid: 'teacher-uid', email: 'hazymhz@gmail.com', email_verified: true },
    payload: {
      date: '2026-11-24',
      time: '09:00 PG',
      className: '4 IBNU SINA',
      studentName: 'PELAJAR A',
      incident: 'Lewat masuk kelas',
      teacherAction: 'Teguran lisan',
      reportedBy: 'GURU A',
      reportedByUid: 'teacher-uid',
      hemStatus: 'Baru Dikey-In • Rujukan PK HEM',
      isAdminApproved: true
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 6,
    name: 'Identity Spoofing on Leave Request Creation',
    collectionPath: 'leaveRequests',
    docId: 'LEAVE_SPOOF',
    operation: 'create',
    auth: { uid: 'teacher-uid', email: 'hazymhz@gmail.com', email_verified: true },
    payload: {
      staffId: 'STF011',
      staffName: 'MUHAMMAD HAZIM BIN HASSHIM',
      position: 'GURU AKADEMIK',
      leaveType: 'Cuti Rehat Khas (CRK)',
      date: '2026-11-26',
      period: 'Waktu 1 - 4',
      className: '4 IBNU SINA',
      reason: 'Urusan keluarga',
      status: 'Menunggu Kelulusan',
      reliefAssigned: '',
      requesterUid: 'OTHER_USER_UID'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 7,
    name: 'Self-Approving Leave Request on Creation',
    collectionPath: 'leaveRequests',
    docId: 'LEAVE_SELF_APPROVE',
    operation: 'create',
    auth: { uid: 'teacher-uid', email: 'hazymhz@gmail.com', email_verified: true },
    payload: {
      staffId: 'STF011',
      staffName: 'MUHAMMAD HAZIM BIN HASSHIM',
      position: 'GURU AKADEMIK',
      leaveType: 'Cuti Rehat Khas (CRK)',
      date: '2026-11-26',
      period: 'Waktu 1 - 4',
      className: '4 IBNU SINA',
      reason: 'Urusan keluarga',
      status: 'Diluluskan',
      reliefAssigned: 'MUHAMMAD DANIEL BIN BADRUL',
      requesterUid: 'teacher-uid'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 8,
    name: 'Client-Forged Timestamp on Student Discipline',
    collectionPath: 'studentDiscipline',
    docId: 'SDIS_TIME_FORGE',
    operation: 'create',
    auth: { uid: 'teacher-uid', email: 'hazymhz@gmail.com', email_verified: true },
    payload: {
      date: '2026-11-24',
      time: '09:00 PG',
      className: '4 IBNU SINA',
      studentName: 'PELAJAR A',
      incident: 'Lewat masuk kelas',
      teacherAction: 'Teguran lisan',
      reportedBy: 'GURU A',
      reportedByUid: 'teacher-uid',
      hemStatus: 'Baru Dikey-In • Rujukan PK HEM',
      createdAt: '2020-01-01T00:00:00Z'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 9,
    name: 'ID Poisoning with Invalid Document ID Characters',
    collectionPath: 'studentDiscipline',
    docId: 'invalid$id!with*spaces',
    operation: 'create',
    auth: { uid: 'teacher-uid', email: 'hazymhz@gmail.com', email_verified: true },
    payload: {},
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 10,
    name: 'Value Poisoning / Size Overflow on Incident Field',
    collectionPath: 'studentDiscipline',
    docId: 'SDIS_OVERFLOW',
    operation: 'create',
    auth: { uid: 'teacher-uid', email: 'hazymhz@gmail.com', email_verified: true },
    payload: {
      incident: 'X'.repeat(2000)
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 11,
    name: 'Unauthorized Field Mutation on Hafazan Class by Assigned Teacher',
    collectionPath: 'hafazanClasses',
    docId: 'HFZ_1IS',
    operation: 'update',
    auth: { uid: 'edrus-uid', email: 'mohdedrus769@gmail.com', email_verified: true },
    payload: {
      juzukTarget: 'Juzuk 1',
      teacherEmail: 'attacker@example.com'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 12,
    name: 'Array Size Overflow on e-RPM missingWeeks',
    collectionPath: 'erpmSheets',
    docId: 'SHEET_01',
    operation: 'update',
    auth: { uid: 'admin-uid', email: 'ukhtihana92@gmail.com', email_verified: true },
    payload: {
      missingWeeks: Array.from({ length: 25 }, (_, i) => `Minggu ${i + 1}`)
    },
    expected: 'PERMISSION_DENIED'
  }
];
