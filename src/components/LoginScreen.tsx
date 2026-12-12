import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  HeartHandshake,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import type { ActiveTab, LeadershipCard, SchoolBranding } from '../types';
import { auth } from '../firebase';
import { SchoolHeroBanner, SritsatCrest } from './SchoolHeroBanner';
import campusHeroImg from '../assets/images/sritsat_campus_hero_1796880234732.jpg';
import emeraldMotifImg from '../assets/images/sritsat_emerald_motif_1796880233955.jpg';

interface LoginScreenProps {
  onGoogleSignIn: () => Promise<void>;
  isSigningIn: boolean;
  errorMessage: string;
  leadershipCards?: LeadershipCard[];
  branding?: SchoolBranding;
  onOpenEditor?: (slotOrder?: number) => void;
  onAutoCutoutAll?: () => void;
  cutoutProgressText?: string | null;
}

const UNIT_PREVIEWS: Record<
  ActiveTab,
  {
    kicker: string;
    headline: string;
    summary: string;
    highlights: string[];
  }
> = {
  dashboard: {
    kicker: 'Portal Pengurusan Bersepadu',
    headline: 'Membina generasi Al-Quran & Sains',
    summary:
      'Sekolah Rendah Islam Tahfiz Sains & Teknologi (SRITSAT) menyatukan kurikulum tahfiz Al-Quran berstruktur dengan pendidikan akademik, diniah, dan sahsiah. Portal e-SRITSAT menyelaras operasi harian 33 warga pendidik secara langsung di awan.',
    highlights: [
      'Pemantauan e-RPM mingguan guru (M1-M44) dengan pautan Google Sheets & peringatan WhatsApp terus',
      'Rekod Hafazan Bulanan 2027 merangkumi 16 kelas halaqah (1IS hingga 6IK)',
      'Permohonan cuti guru yang diselaraskan terus ke jadual guru ganti (Relief)',
      'Rekod disiplin pelajar HEM dengan analisis kekerapan automatik untuk PK HEM & Kaunselor',
    ],
  },
  pentadbiran: {
    kicker: 'Pentadbiran & e-RPM',
    headline: 'Kualiti PdP, cuti & jadual relief',
    summary:
      'Pengurusan tertinggi memantau status penghantaran e-RPM mingguan setiap guru secara langsung, meluluskan permohonan cuti berserta penetapan guru ganti, dan menyelenggara rekod pematuhan pentadbiran.',
    highlights: [
      'Matriks pemantauan M1-M44 dengan ekstraksi langsung daripada Google Sheets individu',
      'Kelulusan cuti guru oleh Guru Besar & PK Pentadbiran berpaut ke Sistem Jadual Relief',
      'Rekod disiplin guru yang sulit dan terhad kepada Pentadbir & PK Pentadbiran sahaja',
    ],
  },
  tahfiz: {
    kicker: 'Unit Tahfiz & Diniah',
    headline: 'Pemantauan 16 kelas halaqah 1IS - 6IK',
    summary:
      'Setiap guru tahfiz mengemaskini pencapaian target juzuk murid mengikut kelas masing-masing, dipantau secara langsung oleh Guru Besar, PK Pentadbiran, dan PK Tahfiz & Diniah.',
    highlights: [
      'Sasaran berperingkat daripada Juzuk 30 (Tahun 1) hingga Juzuk 21-22 (Tahun 6)',
      'Pautan terus ke Google Sheets REKOD HAFAZAN BULANAN SRITSAT 2027 mengikut tab kelas',
      'Kiraan peratus pencapaian target murid secara langsung bagi setiap kelas',
    ],
  },
  hem: {
    kicker: 'Hal Ehwal Murid (HEM)',
    headline: 'Bimbingan sahsiah & rekod disiplin',
    summary:
      'Semua guru boleh merekod salah laku pelajar berserta tindakan awal dari kelas atau koridor. Sistem mengira kekerapan nama pelajar secara automatik untuk tindakan susulan PK HEM dan Kaunselor.',
    highlights: [
      'Key-in pantas tarikh, masa, kelas, nama pelajar, peristiwa dan tindakan awal guru',
      'Jadual kekerapan nama naik bagi mengenal pasti kes berulang untuk kaunseling atau rujukan waris',
      'Kawalan privasi akses antara guru biasa dan pengurusan HEM / Kaunselor',
    ],
  },
  kokurikulum: {
    kicker: 'Unit Kokurikulum SRITSAT',
    headline: 'Badan Beruniform, Kelab & Sukan',
    summary:
      'Pengurusan bersepadu unit Kokurikulum di bawah seliaan PK Kokurikulum (PKKO) merangkumi pemantauan 12 perjumpaan tahunan, kehadiran mingguan murid, serta rekod pencapaian pertandingan.',
    highlights: [
      'Pemantauan langsung Badan Beruniform, Kelab & Persatuan, serta Sukan & Permainan',
      'Pelaporan perjumpaan & kehadiran mingguan guru penasihat dengan pengesahan PKKO',
      'Rekod pencapaian pertandingan peringkat Sekolah, Daerah, Negeri hingga Kebangsaan',
    ],
  },
  direktori: {
    kicker: 'Warga Pendidik 2027',
    headline: 'Direktori guru & barisan kepimpinan',
    summary:
      'Direktori rasmi SRITSAT 2027 merangkumi Guru Besar, barisan Penolong Kanan, Kaunselor, serta guru-guru Akademik, Diniah dan Tahfiz dengan kawalan privasi maklumat perhubungan.',
    highlights: [
      'Penapisan pantas mengikut Pengurusan, Guru Tahfiz, dan Guru Relief',
      'Urus tambah/buang staf serta peranan tugas tambahan terus daripada direktori',
      'Pengesahan rasmi melalui akaun Google (Gmail) yang didaftarkan',
    ],
  },
};

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onGoogleSignIn,
  isSigningIn,
  errorMessage,
  leadershipCards,
  branding,
  onOpenEditor,
  onAutoCutoutAll,
  cutoutProgressText,
}) => {
  const [previewTab, setPreviewTab] = useState<ActiveTab>('pentadbiran');
  const [showGallery, setShowGallery] = useState(false);
  const activeCopy = UNIT_PREVIEWS[previewTab];

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailInfo, setEmailInfo] = useState('');

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setEmailInfo('');
    if (!emailInput.trim() || !passwordInput) {
      setEmailError('Sila isi email dan kata laluan.');
      return;
    }
    setEmailBusy(true);
    try {
      const cred = await signInWithEmailAndPassword(
        auth,
        emailInput.trim().toLowerCase(),
        passwordInput
      );
      if (!cred.user.emailVerified) {
        await signOut(auth);
        setEmailError(
          'Email anda belum disahkan. Sila klik pautan dalam email pengesahan yang dihantar oleh Firebase, kemudian log masuk semula.'
        );
      }
    } catch (err) {
      const code = (err as { code?: string }).code || '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setEmailError('Email atau kata laluan tidak betul.');
      } else if (code === 'auth/too-many-requests') {
        setEmailError('Terlalu banyak percubaan. Sila cuba sebentar lagi.');
      } else if (code === 'auth/invalid-email') {
        setEmailError('Format email tidak sah.');
      } else {
        setEmailError(
          'Gagal log masuk: ' + (err instanceof Error ? err.message : String(err))
        );
      }
    } finally {
      setEmailBusy(false);
    }
  };

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setEmailInfo('');
    if (!emailInput.trim() || !passwordInput) {
      setEmailError('Sila isi email dan kata laluan.');
      return;
    }
    if (passwordInput.length < 6) {
      setEmailError('Kata laluan mesti sekurang-kurangnya 6 aksara.');
      return;
    }
    if (passwordInput !== confirmInput) {
      setEmailError('Kata laluan dan pengesahan tidak sama.');
      return;
    }
    setEmailBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        emailInput.trim().toLowerCase(),
        passwordInput
      );
      await sendEmailVerification(cred.user);
      await signOut(auth);
      setEmailInfo(
        'Akaun dicipta. Pautan pengesahan telah dihantar ke ' +
          emailInput.trim().toLowerCase() +
          '. Klik pautan itu, kemudian log masuk semula.'
      );
      setPasswordInput('');
      setConfirmInput('');
      setAuthMode('login');
    } catch (err) {
      const code = (err as { code?: string }).code || '';
      if (code === 'auth/email-already-in-use') {
        setEmailError('Email ini sudah didaftarkan. Sila log masuk.');
      } else if (code === 'auth/invalid-email') {
        setEmailError('Format email tidak sah.');
      } else if (code === 'auth/weak-password') {
        setEmailError('Kata laluan terlalu lemah.');
      } else {
        setEmailError(
          'Gagal mendaftar: ' + (err instanceof Error ? err.message : String(err))
        );
      }
    } finally {
      setEmailBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F5F4] text-slate-900 flex flex-col">
      {/* 3-Zone Institutional Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#utama"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#072420] whitespace-nowrap shrink-0"
          >
            <SritsatCrest className="w-8 h-8 shrink-0" crestUrl={branding?.crestUrl} />
            <span>e-SRITSAT</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#utama"
              className="hover:text-[#0D6B5F] transition-colors whitespace-nowrap shrink-0"
            >
              Utama
            </a>
            <a
              href="#modul"
              className="hover:text-[#0D6B5F] transition-colors whitespace-nowrap shrink-0"
            >
              Modul Sistem
            </a>
            <a
              href="#visi-misi"
              className="hover:text-[#0D6B5F] transition-colors whitespace-nowrap shrink-0"
            >
              Visi &amp; Misi
            </a>
            <a
              href="#galeri-kepimpinan"
              onClick={() => setShowGallery(true)}
              className="hover:text-[#0D6B5F] transition-colors whitespace-nowrap shrink-0"
            >
              Kepimpinan
            </a>
          </nav>

          <button
            type="button"
            disabled={isSigningIn}
            onClick={onGoogleSignIn}
            className="px-4 py-2 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_4px_12px_-4px_rgba(13,107,95,0.45)]"
          >
            {isSigningIn ? 'Mengesahkan...' : 'Log Masuk Google'}
          </button>
        </div>
      </header>

      {/* Architectural Full-Bleed Hero & Executive Sign-In Split */}
      <section
        id="utama"
        className="relative overflow-hidden bg-[#072420] text-white"
      >
        <img
          src={branding?.bannerBgUrl || campusHeroImg}
          alt="Kampus Sekolah Rendah Islam Tahfiz Sains dan Teknologi"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#051B18]/95 via-[#072420]/84 to-[#072420]/62"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#051B18] via-transparent to-[#051B18]/30"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Editorial Anchor */}
            <div className="lg:col-span-7 space-y-6">
              <div className="text-xs sm:text-sm font-medium text-[#E5C17B] tracking-wide">
                {branding?.schoolName || 'Sekolah Rendah Islam Tahfiz Sains & Teknologi'} - Sesi 2027
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.08] text-white text-balance">
                Membina generasi Al-Quran &amp; Sains secara bersepadu.
              </h1>

              <p className="text-sm sm:text-base text-emerald-100/80 leading-relaxed max-w-xl">
                Portal pengurusan digital rasmi SRITSAT bagi pemantauan e-RPM mingguan guru,
                rekod hafazan bulanan 16 kelas halaqah, pengurusan cuti &amp; relief, hal ehwal
                murid serta kokurikulum sekolah.
              </p>

              {/* Quantitative Proof Strip */}
              <div className="pt-4 border-t border-white/15 grid grid-cols-3 gap-4 max-w-lg">
                <div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                    33
                  </div>
                  <div className="text-xs text-emerald-200/75 mt-0.5">Warga Pendidik</div>
                </div>
                <div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-[#F0CF8E] tabular-nums">
                    16
                  </div>
                  <div className="text-xs text-emerald-200/75 mt-0.5">Kelas Halaqah 1IS-6IK</div>
                </div>
                <div>
                  <div className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                    M1-M44
                  </div>
                  <div className="text-xs text-emerald-200/75 mt-0.5">Pemantauan e-RPM</div>
                </div>
              </div>
            </div>

            {/* Right Elevated Porcelain Sign-In Card */}
            <div
              id="portal-masuk"
              className="lg:col-span-5 bg-white text-slate-900 rounded-2xl p-6 sm:p-8 shadow-[0_24px_64px_-16px_rgba(4,20,18,0.65)] ring-1 ring-white/20 space-y-5"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-[#072420] p-1.5 flex items-center justify-center shrink-0 ring-1 ring-[#D4A34A]/40">
                  <SritsatCrest className="w-9 h-9" crestUrl={branding?.crestUrl} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#0D6B5F]">
                    Akses Rasmi Warga SRITSAT
                  </p>
                  <h2 className="font-display text-xl font-bold text-slate-900 tracking-tight">
                    Log Masuk Portal e-SRITSAT
                  </h2>
                </div>
              </div>

              {/* Mode switcher */}
              <div className="inline-flex w-full items-center gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setEmailError('');
                    setEmailInfo('');
                  }}
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-white text-[#072420] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Log Masuk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setEmailError('');
                    setEmailInfo('');
                  }}
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-white text-[#072420] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Daftar Akaun
                </button>
              </div>

              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {emailError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{emailError}</span>
                </div>
              )}

              {emailInfo && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-start gap-2.5">
                  <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{emailInfo}</span>
                </div>
              )}

              <form
                onSubmit={authMode === 'login' ? handleEmailLogin : handleEmailRegister}
                className="space-y-3"
              >
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Email</label>
                  <input
                    type="email"
                    autoComplete="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="nama@gmail.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0D6B5F] focus:ring-2 focus:ring-[#0D6B5F]/20 outline-none text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Kata Laluan</label>
                  <input
                    type="password"
                    autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Sekurang-kurangnya 6 aksara"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0D6B5F] focus:ring-2 focus:ring-[#0D6B5F]/20 outline-none text-sm"
                  />
                </div>

                {authMode === 'register' && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">
                      Sahkan Kata Laluan
                    </label>
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={confirmInput}
                      onChange={(e) => setConfirmInput(e.target.value)}
                      placeholder="Taip semula kata laluan"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0D6B5F] focus:ring-2 focus:ring-[#0D6B5F]/20 outline-none text-sm"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={emailBusy}
                  className="w-full py-3 px-5 rounded-xl bg-[#0D6B5F] hover:bg-[#0A544B] disabled:opacity-60 text-white font-semibold text-sm transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-[0_10px_24px_-8px_rgba(13,107,95,0.55)]"
                >
                  <span>
                    {emailBusy
                      ? 'Memproses...'
                      : authMode === 'login'
                        ? 'Log Masuk'
                        : 'Daftar Akaun'}
                  </span>
                  {!emailBusy && <ArrowRight className="w-4 h-4 shrink-0" />}
                </button>
              </form>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-xs text-slate-400">atau</span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              <button
                type="button"
                disabled={isSigningIn}
                onClick={onGoogleSignIn}
                className="w-full py-3 px-5 rounded-xl bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-800 font-semibold text-sm transition-all duration-150 flex items-center justify-center gap-3 cursor-pointer border border-slate-300"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.74 4.35-5.27 4.35-3.17 0-5.76-2.62-5.76-5.85s2.59-5.85 5.76-5.85c1.81 0 3.01.77 3.7 1.43l2.52-2.44C16.78 4.21 14.69 3.3 12.17 3.3 7.11 3.3 3 7.41 3 12.58s4.11 9.28 9.17 9.28c5.29 0 8.8-3.72 8.8-8.95 0-.6-.07-1.06-.15-1.81z"
                  />
                </svg>
                <span>
                  {isSigningIn ? 'Mengesahkan Akaun Google...' : 'Teruskan dengan Akaun Google'}
                </span>
              </button>

              <div className="pt-3 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500">
                <ShieldCheck className="w-4 h-4 text-[#0D6B5F] shrink-0 mt-0.5" />
                <span>
                  Akaun baru perlu disahkan melalui email, dan diluluskan oleh pentadbir sebelum
                  boleh mengakses data sekolah.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Sections */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-14 space-y-16">
        {/* Interactive 5-Module Showcase */}
        <section id="modul" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#0D6B5F]">Ekosistem Digital SRITSAT</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Lima modul utama dalam satu portal rasmi
              </h2>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/65 rounded-xl self-start">
              {[
                { key: 'pentadbiran' as ActiveTab, label: 'Pentadbiran & e-RPM', icon: FileSpreadsheet },
                { key: 'tahfiz' as ActiveTab, label: 'Tahfiz', icon: BookOpen },
                { key: 'hem' as ActiveTab, label: 'HEM', icon: HeartHandshake },
                { key: 'kokurikulum' as ActiveTab, label: 'Kokurikulum', icon: Trophy },
                { key: 'direktori' as ActiveTab, label: 'Direktori', icon: Users },
              ].map((tab) => {
                const Icon = tab.icon;
                const isSelected = previewTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPreviewTab(tab.key)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-white text-[#072420] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-[#0D6B5F]' : 'text-slate-400'}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 shadow-[0_2px_12px_rgba(15,23,42,0.03)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-semibold text-[#0D6B5F]">{activeCopy.kicker}</p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
                {activeCopy.headline}
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {activeCopy.summary}
              </p>
            </div>

            <div className="lg:col-span-6 bg-[#F6F9F8] rounded-xl p-5 sm:p-6 border border-slate-200/70 space-y-3">
              <div className="text-xs font-semibold text-slate-500">Keupayaan Utama Modul</div>
              <ul className="space-y-3 text-sm text-slate-700">
                {activeCopy.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-md bg-emerald-100/90 text-[#0D6B5F] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Visi & Misi Editorial Strip */}
        <section id="visi-misi" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden bg-[#072420] text-white p-7 sm:p-8 flex flex-col justify-between min-h-[220px]">
            <img
              src={emeraldMotifImg}
              alt="Corak geometri Islam zamrud"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-35"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[#072420]/90 via-[#072420]/80 to-[#0D6B5F]/70"
            />
            <div className="relative z-10 space-y-2.5">
              <p className="text-xs font-semibold text-[#E5C17B]">Visi SRITSAT</p>
              <h3 className="font-display text-2xl font-bold text-white leading-snug">
                Pendidikan Tahfiz &amp; Sains Terbilang
              </h3>
              <p className="text-sm text-emerald-100/85 leading-relaxed">
                Melahirkan generasi huffaz yang cemerlang dalam ilmu naqli dan aqli, berakhlak
                mulia, serta bersedia memimpin masyarakat berteraskan Al-Quran dan teknologi.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-7 sm:p-8 flex flex-col justify-between shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-5">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#0D6B5F]">Misi Pengurusan Digital</p>
              <h3 className="font-display text-2xl font-bold text-slate-900 leading-snug">
                Sistematik, Telus &amp; Berfokuskan Kemenjadian Murid
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Memperkasa kualiti pengajaran e-RPM, pemantauan hafazan bulanan, pembangunan
                kokurikulum, serta kebajikan dan sahsiah murid melalui platform awan yang pantas
                dan selamat untuk semua guru SRITSAT.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <span>Diselaraskan dengan Google Workspace &amp; Cloud Firestore</span>
              <button
                type="button"
                disabled={isSigningIn}
                onClick={onGoogleSignIn}
                className="font-semibold text-[#0D6B5F] hover:text-[#072420] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Masuk ke Portal Sekarang</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Optional Collapsible Leadership Gallery */}
        <section id="galeri-kepimpinan" className="space-y-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Barisan Kepimpinan &amp; Warga Pendidik SRITSAT 2027
              </h3>
              <p className="text-xs text-slate-500">
                Paparan interaktif foto barisan pentadbir dan warga pendidik sekolah
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGallery((prev) => !prev)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>{showGallery ? 'Sembunyikan Galeri' : 'Papar Galeri Kepimpinan'}</span>
              {showGallery ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {showGallery && (
            <div className="rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm">
              <SchoolHeroBanner
                activeTab={previewTab}
                onSelectTab={setPreviewTab}
                compact
                hideSwitcher
                leadershipCards={leadershipCards}
                branding={branding}
                canEdit={Boolean(onOpenEditor)}
                onOpenEditor={onOpenEditor}
                onAutoCutoutAll={onAutoCutoutAll}
                cutoutProgressText={cutoutProgressText}
              />
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-6 px-4 sm:px-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>2027 e-SRITSAT - Sekolah Rendah Islam Tahfiz Sains &amp; Teknologi</div>
          <div>Sesi Persekolahan 2027 - Portal Pengurusan Sekolah</div>
        </div>
      </footer>
    </div>
  );
};
