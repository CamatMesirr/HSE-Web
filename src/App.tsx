import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  BarChart3,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cloud,
  Database,
  Eye,
  FilePlus2,
  FileText,
  Flame,
  HardHat,
  Home,
  Info,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  PanelLeft,
  PanelLeftClose,
  Plus,
  ShieldCheck,
  Truck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AparFormModal } from './components/AparFormModal';
import { AparSection } from './components/AparSection';
import { AuthLanding, INTERNAL_AUTH_DOMAIN } from './components/AuthLanding';
import { CapaTable } from './components/CapaTable';
import { ChartsSection } from './components/ChartsSection';
import { FilterBar } from './components/FilterBar';
import { HazardCategoryManager } from './components/HazardCategoryManager';
import { ManHoursModal } from './components/ManHoursModal';
import { CloudSettingsModal } from './components/CloudSettingsModal';
import { EmployeeDetailModal } from './components/EmployeeDetailModal';
import { EmployeeFormModal } from './components/EmployeeFormModal';
import { EmployeeTable } from './components/EmployeeTable';
import { HomeDashboard } from './components/HomeDashboard';
import { AnimatePresence, motion } from 'motion/react';
import { AnimatedGroup } from './components/motion/animated-group';
import { CountUp } from './components/motion/count-up';
import { AreaSparkline, BarSparkline } from './components/charts/sparkline';
import { K3DocumentDetailModal } from './components/K3DocumentDetailModal';
import { K3DocumentFormModal } from './components/K3DocumentFormModal';
import { K3DocumentsSection } from './components/K3DocumentsSection';
import { PhotoLightboxModal } from './components/PhotoLightboxModal';
import { ReportModal } from './components/ReportModal';
import {
  computeAparHealth,
  formatMonthLabel,
  LOCAL_STORAGE_KEYS,
} from './data/initialData';
import { auth } from './lib/firebase';
import {
  createAparInFirestore,
  createCapaInFirestore,
  createEmployeeInFirestore,
  createK3DocumentInFirestore,
  deleteAparInFirestore,
  deleteCapaInFirestore,
  deleteEmployeeInFirestore,
  deleteK3DocumentInFirestore,
  deleteManHoursRecord,
  ensureUserWorkspace,
  saveHazardCategories,
  saveManHoursRecord,
  subscribeToHazardCategories,
  subscribeToManHours,
  subscribeToWorkspaceData,
  updateAparInspectionInFirestore,
  updateCapaInFirestore,
  updateK3DocumentAttachmentInFirestore,
  updateK3DocumentInFirestore,
} from './lib/hseFirestore';
import {
  computeHazardSlices,
  DEFAULT_HAZARD_CATEGORIES,
  sanitizeHazardCategories,
} from './lib/hazardCategories';
import {
  buildTrendSeries,
  computeSioCompliance,
  filterCapaByZoneAndPeriod,
  summarizeManHours,
} from './lib/realStats';
import type {
  AparChecklist,
  AparRecord,
  CapaFilter,
  CapaItem,
  CloudSyncState,
  EmployeeRecord,
  HazardCategory,
  K3DocKind,
  K3DocumentRecord,
  ManHoursRecord,
  PeriodMode,
  SidebarModule,
  ToastItem,
  ZoneKey,
} from './types/hse';

function getNextNumericSuffix(ids: string[], minStart: number): number {
  let maxNum = minStart - 1;
  for (const id of ids) {
    const match = id.match(/(\d+)$/);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return maxNum + 1;
}

function formatAccountHandle(user: User): string {
  if (!user.email) return 'Tim HSE';
  const suffix = `@${INTERNAL_AUTH_DOMAIN}`;
  if (user.email.toLowerCase().endsWith(suffix)) {
    return user.email.slice(0, -suffix.length);
  }
  return user.email;
}

function formatAccountDisplayName(user: User): string {
  if (user.displayName && user.displayName.trim()) {
    return user.displayName.trim();
  }
  const handle = formatAccountHandle(user);
  return handle.includes('@') ? handle.split('@')[0] : handle;
}

function getInitialsFromLabel(label: string): string {
  const cleaned = label.trim() || 'HSE';
  const parts = cleaned.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export default function App() {
  // Firebase Auth & Guest Mode state
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  const isReadOnly = isGuest || !user;

  // Realtime Cloud Firestore domain state — ruang kerja baru dimulai KOSONG.
  // Tidak ada lagi data dummy: semua angka dihitung dari data nyata di bawah.
  const [capaItems, setCapaItems] = useState<CapaItem[]>([]);
  const [aparItems, setAparItems] = useState<AparRecord[]>([]);
  const [k3Docs, setK3Docs] = useState<K3DocumentRecord[]>([]);
  const [employeesData, setEmployeesData] = useState<EmployeeRecord[]>([]);
  const [manHoursRecords, setManHoursRecords] = useState<ManHoursRecord[]>([]);
  const [hazardCategories, setHazardCategories] = useState<HazardCategory[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEYS.HAZARD_CATEGORIES);
      return sanitizeHazardCategories(stored ? JSON.parse(stored) : null) || [
        ...DEFAULT_HAZARD_CATEGORIES,
      ];
    } catch {
      return [...DEFAULT_HAZARD_CATEGORIES];
    }
  });

  // Optional Google Sheets Sync state
  const [googleSheetsApiUrl, setGoogleSheetsApiUrl] = useState<string>(
    () => localStorage.getItem(LOCAL_STORAGE_KEYS.GOOGLE_SHEETS_URL) || ''
  );
  const [cloudSyncState, setCloudSyncState] = useState<CloudSyncState>(() =>
    localStorage.getItem(LOCAL_STORAGE_KEYS.GOOGLE_SHEETS_URL) ? 'connected' : 'idle'
  );

  // Navigation & Filters (Default to clean Beranda tab)
  const [activeSidebarModule, setActiveSidebarModule] = useState<SidebarModule>('HOME');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem(LOCAL_STORAGE_KEYS.SIDEBAR_COLLAPSED) === '1'
  );
  // Dashboard ini mencakup seluruh proyek tol — tidak ada filter zona.
  // Zona internal selalu 'ALL' di semua pemakaian di bawah.
  const currentZone: ZoneKey = 'ALL';
  const [periodMode, setPeriodMode] = useState<PeriodMode>('MONTHLY');
  const [currentPeriod, setCurrentPeriod] = useState('2026-11');
  const [currentYear, setCurrentYear] = useState('2026');
  const [currentCapaFilter, setCurrentCapaFilter] = useState<CapaFilter>('ALL');

  // Modals
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [aparFormOpen, setAparFormOpen] = useState(false);
  const [k3DocFormOpen, setK3DocFormOpen] = useState(false);
  const [k3DocFormKind, setK3DocFormKind] = useState<K3DocKind>('TEMPLATE');
  const [editingK3Doc, setEditingK3Doc] = useState<K3DocumentRecord | null>(null);
  const [detailK3DocNumber, setDetailK3DocNumber] = useState<string | null>(null);
  const [lightboxItemId, setLightboxItemId] = useState<string | null>(null);
  const [employeeFormOpen, setEmployeeFormOpen] = useState(false);
  const [detailEmployeeNrp, setDetailEmployeeNrp] = useState<string | null>(null);
  const [cloudSettingsOpen, setCloudSettingsOpen] = useState(false);
  const [hazardManagerOpen, setHazardManagerOpen] = useState(false);
  const [manHoursOpen, setManHoursOpen] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastCounterRef = useRef(0);
  const hasGreetedUidRef = useRef<string | null>(null);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(LOCAL_STORAGE_KEYS.SIDEBAR_COLLAPSED, next ? '1' : '0');
      } catch {
        // localStorage tidak tersedia — pilihan hanya berlaku sesi ini.
      }
      return next;
    });
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'info') => {
    const id = ++toastCounterRef.current;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAvatarLoadError(false);
      setAuthReady(true);
      if (firebaseUser) {
        setIsGuest(false);
      } else {
        setWorkspaceReady(false);
        hasGreetedUidRef.current = null;
      }
    });
    return () => unsubscribe();
  }, []);

  // Initialize & subscribe to user's private Cloud Firestore workspace
  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    let unsubscribeData: (() => void) | null = null;
    let unsubscribeSettings: (() => void) | null = null;
    setWorkspaceReady(false);

    const bootstrapWorkspace = async () => {
      try {
        await ensureUserWorkspace(user);
        if (cancelled) return;

        unsubscribeData = subscribeToWorkspaceData(user.uid, {
          onCapaChange: (items) => {
            if (!cancelled) setCapaItems(items);
          },
          onEmployeesChange: (employees) => {
            if (!cancelled) setEmployeesData(employees);
          },
          onAparChange: (items) => {
            if (!cancelled) setAparItems(items);
          },
          onK3DocsChange: (docs) => {
            if (!cancelled) setK3Docs(docs);
          },
          onError: (err) => {
            if (!cancelled) setFatalError(err);
          },
        });

        // Kategori bahaya custom (Firestore; fallback localStorage bila aturan
        // Firestore baru belum di-deploy atau pengguna belum login cloud).
        const unsubscribeHazards = subscribeToHazardCategories(user.uid, {
          onChange: (categories) => {
            if (cancelled) return;
            if (categories) {
              setHazardCategories(categories);
              try {
                localStorage.setItem(
                  LOCAL_STORAGE_KEYS.HAZARD_CATEGORIES,
                  JSON.stringify(categories)
                );
              } catch {
                // Abaikan kegagalan tulis localStorage.
              }
            }
          },
          onError: () => {
            if (cancelled) return;
            try {
              const stored = localStorage.getItem(LOCAL_STORAGE_KEYS.HAZARD_CATEGORIES);
              const parsed = sanitizeHazardCategories(stored ? JSON.parse(stored) : null);
              if (parsed) setHazardCategories(parsed);
            } catch {
              // Tetap pakai daftar default.
            }
          },
        });

        // Catatan man-hours bulanan (Firestore; fallback localStorage).
        const unsubscribeManHours = subscribeToManHours(user.uid, {
          onChange: (records) => {
            if (cancelled) return;
            setManHoursRecords(records);
            try {
              localStorage.setItem(LOCAL_STORAGE_KEYS.MAN_HOURS, JSON.stringify(records));
            } catch {
              // Abaikan kegagalan tulis localStorage.
            }
          },
          onError: () => {
            if (cancelled) return;
            try {
              const stored = localStorage.getItem(LOCAL_STORAGE_KEYS.MAN_HOURS);
              const parsed = stored ? (JSON.parse(stored) as ManHoursRecord[]) : null;
              if (Array.isArray(parsed)) setManHoursRecords(parsed);
            } catch {
              // Tetap kosong — pengguna bisa mengisi lewat modal.
            }
          },
        });

        unsubscribeSettings = () => {
          unsubscribeHazards();
          unsubscribeManHours();
        };

        setWorkspaceReady(true);
        if (hasGreetedUidRef.current !== user.uid) {
          hasGreetedUidRef.current = user.uid;
          showToast(
            `Selamat datang, ${formatAccountDisplayName(user)}. Data tersinkron ke Cloud Firestore.`,
            'success'
          );
        }
      } catch (err) {
        if (!cancelled) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    };

    bootstrapWorkspace();

    return () => {
      cancelled = true;
      if (unsubscribeData) unsubscribeData();
      if (unsubscribeSettings) unsubscribeSettings();
    };
  }, [user, showToast]);

  // Optional Google Sheets push
  const pushToGoogleSheets = useCallback(
    async (action: string, data: unknown) => {
      if (!googleSheetsApiUrl) return;
      setCloudSyncState('syncing');
      try {
        const res = await fetch(googleSheetsApiUrl, {
          method: 'POST',
          body: JSON.stringify({ action, data }),
        });
        if (!res.ok) throw new Error(`HTTP status ${res.status}`);
        const json = (await res.json()) as { status?: string; message?: string };
        if (json.status !== 'ok') {
          throw new Error(json.message || 'Server mengembalikan status error');
        }
        setCloudSyncState('connected');
      } catch {
        setCloudSyncState('error');
        showToast('Tersimpan di Cloud Firestore, namun gagal sinkron ke Google Sheets.', 'info');
      }
    },
    [googleSheetsApiUrl, showToast]
  );

  const testGoogleSheetsConnection = useCallback(
    async (targetUrl: string) => {
      if (!targetUrl) return;
      setCloudSyncState('syncing');
      try {
        const res = await fetch(targetUrl);
        if (!res.ok) throw new Error(`HTTP status ${res.status}`);
        const json = (await res.json()) as { status?: string };
        if (json.status === 'ok') {
          setCloudSyncState('connected');
          showToast('Koneksi cadangan Google Sheets berhasil diaktifkan.', 'success');
        } else {
          setCloudSyncState('error');
          showToast('URL Google Sheets tidak mengembalikan status ok.', 'info');
        }
      } catch {
        setCloudSyncState('error');
        showToast('Gagal menghubungi URL Google Sheets.', 'info');
      }
    },
    [showToast]
  );

  // Close active modals / drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (reportModalOpen) setReportModalOpen(false);
      if (aparFormOpen) setAparFormOpen(false);
      if (k3DocFormOpen) setK3DocFormOpen(false);
      if (detailK3DocNumber) setDetailK3DocNumber(null);
      if (lightboxItemId) setLightboxItemId(null);
      if (employeeFormOpen) setEmployeeFormOpen(false);
      if (detailEmployeeNrp) setDetailEmployeeNrp(null);
      if (cloudSettingsOpen) setCloudSettingsOpen(false);
      if (hazardManagerOpen) setHazardManagerOpen(false);
      if (manHoursOpen) setManHoursOpen(false);
      if (mobileSidebarOpen) setMobileSidebarOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    reportModalOpen,
    aparFormOpen,
    k3DocFormOpen,
    detailK3DocNumber,
    lightboxItemId,
    employeeFormOpen,
    detailEmployeeNrp,
    cloudSettingsOpen,
    hazardManagerOpen,
    manHoursOpen,
    mobileSidebarOpen,
  ]);

  // Semua angka beranda/grafik dihitung dari data nyata yang sudah difilter
  // zona + periode aktif. Tidak ada pengali, angka simulasi, atau stats lama.
  const filteredCapa = useMemo(
    () => filterCapaByZoneAndPeriod(capaItems, currentZone, periodMode, currentPeriod, currentYear),
    [capaItems, currentZone, periodMode, currentPeriod, currentYear]
  );

  const realStats = useMemo(
    () => ({
      trend: buildTrendSeries(filteredCapa, periodMode),
      manhours: summarizeManHours(
        manHoursRecords,
        currentZone,
        periodMode,
        currentPeriod,
        currentYear
      ),
      compliance: computeSioCompliance(employeesData, currentZone),
      hazardSlices: computeHazardSlices(filteredCapa, hazardCategories),
      totalFindings: filteredCapa.length,
    }),
    [
      filteredCapa,
      manHoursRecords,
      employeesData,
      hazardCategories,
      currentZone,
      periodMode,
      currentPeriod,
      currentYear,
    ]
  );

  // Deret bulanan tahun aktif dari catatan man-hours nyata (zona aktif),
  // hanya bulan yang ada catatannya — bulan tanpa catatan tidak diisi nol.
  // Untuk sparkline kartu KPI Safe Man-Hours & TRIR.
  const monthlyManhoursSeries = useMemo(() => {
    const byMonth = new Map<string, { manhours: number; recordable: number }>();
    for (const r of manHoursRecords) {
      if (currentZone !== 'ALL' && r.zone !== currentZone) continue;
      if (!r.period.startsWith(`${currentYear}-`)) continue;
      const acc = byMonth.get(r.period) ?? { manhours: 0, recordable: 0 };
      acc.manhours += r.manhours;
      acc.recordable += r.recordable;
      byMonth.set(r.period, acc);
    }
    return [...byMonth.entries()].sort().map(([period, v]) => ({
      period,
      manhours: v.manhours,
      trir: v.manhours > 0 ? (v.recordable * 200000) / v.manhours : null,
    }));
  }, [manHoursRecords, currentZone, currentYear]);

  const trirSeries = useMemo(
    () => monthlyManhoursSeries.filter((d) => d.trir !== null),
    [monthlyManhoursSeries],
  );

  const findingsSeries = useMemo(
    () =>
      realStats.trend.labels.map((label, i) => ({
        label,
        value:
          (realStats.trend.uc[i] ?? 0) +
          (realStats.trend.ua[i] ?? 0) +
          (realStats.trend.nm[i] ?? 0) +
          (realStats.trend.kk[i] ?? 0),
      })),
    [realStats.trend],
  );

  const hazardUsageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const category of hazardCategories) counts[category.id] = 0;
    for (const item of filteredCapa) {
      const matched = hazardCategories.find(
        (c) => c.label.trim().toLowerCase() === (item.hazard || '').trim().toLowerCase()
      );
      if (matched) counts[matched.id] = (counts[matched.id] || 0) + 1;
    }
    return counts;
  }, [filteredCapa, hazardCategories]);

  const zoneCapaStats = useMemo(() => {
    const closedCount = filteredCapa.filter((item) => item.status === 'CLOSED').length;
    const totalCount = filteredCapa.length;
    const rate = totalCount > 0 ? (closedCount / totalCount) * 100 : null;
    return { closedCount, totalCount, rate };
  }, [filteredCapa]);

  const openCapaCount = useMemo(
    () => filteredCapa.filter((item) => item.status === 'OPEN').length,
    [filteredCapa]
  );

  const aparAttentionCount = useMemo(
    () =>
      aparItems.filter(
        (item) =>
          (currentZone === 'ALL' || item.zone === currentZone) &&
          computeAparHealth(item).status !== 'READY'
      ).length,
    [aparItems, currentZone]
  );

  const k3DocsKindCounts = useMemo(() => {
    let templateCount = 0;
    let archiveCount = 0;
    for (const doc of k3Docs) {
      if (currentZone !== 'ALL' && doc.zone !== 'ALL' && doc.zone !== currentZone) continue;
      if (doc.kind === 'TEMPLATE') templateCount += 1;
      else archiveCount += 1;
    }
    return { templateCount, archiveCount };
  }, [k3Docs, currentZone]);

  const nextCapaNumber = useMemo(
    () => getNextNumericSuffix(capaItems.map((c) => c.id), 1),
    [capaItems]
  );

  const nextAparNumber = useMemo(
    () => getNextNumericSuffix(aparItems.map((a) => a.code), 3),
    [aparItems]
  );

  const nextEmployeeSequence = useMemo(
    () => getNextNumericSuffix(employeesData.map((e) => e.nrp), 13),
    [employeesData]
  );

  // Throw fatal Firestore errors so ErrorBoundary catches them cleanly
  if (fatalError) {
    throw fatalError;
  }

  // Handlers
  const handleEnterGuestMode = () => {
    // Mode Tamu menampilkan ruang kerja KOSONG (hanya lihat) — tidak ada lagi
    // data contoh/simulasi yang bisa disangka data proyek nyata.
    setCapaItems([]);
    setAparItems([]);
    setK3Docs([]);
    setEmployeesData([]);
    setManHoursRecords([]);
    setHazardCategories([...DEFAULT_HAZARD_CATEGORIES]);
    setPeriodMode('MONTHLY');
    setCurrentPeriod('2026-11');
    setCurrentYear('2026');
    setCurrentCapaFilter('ALL');
    setActiveSidebarModule('HOME');
    setReportModalOpen(false);
    setAparFormOpen(false);
    setK3DocFormOpen(false);
    setDetailK3DocNumber(null);
    setEmployeeFormOpen(false);
    setCloudSettingsOpen(false);
    setHazardManagerOpen(false);
    setManHoursOpen(false);
    setIsGuest(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(
      'Masuk sebagai Tamu (Mode Lihat Saja). Masuk dengan akun HSE untuk melihat data nyata.',
      'info'
    );
  };

  const handleExitGuestMode = () => {
    setMobileSidebarOpen(false);
    setLightboxItemId(null);
    setDetailK3DocNumber(null);
    setDetailEmployeeNrp(null);
    setIsGuest(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    try {
      setMobileSidebarOpen(false);
      await signOut(auth);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('Anda telah keluar dari HSE Workspace.', 'info');
    } catch {
      showToast('Gagal keluar dari sesi akun.', 'error');
    }
  };

  const handleToggleCapaStatus = async (id: string) => {
    if (isReadOnly || !user) return;
    const target = capaItems.find((i) => i.id === id);
    if (!target) return;
    const newStatus: CapaItem['status'] = target.status === 'OPEN' ? 'CLOSED' : 'OPEN';

    try {
      await updateCapaInFirestore(user.uid, id, newStatus, target.afterPhoto);
      pushToGoogleSheets('UPDATE_CAPA', {
        id,
        status: newStatus,
        afterPhoto: target.afterPhoto || '',
      });
      showToast(
        newStatus === 'CLOSED'
          ? `Temuan ${id} telah diverifikasi & ditutup.`
          : `Temuan ${id} dibuka kembali untuk pemantauan ulang.`,
        newStatus === 'CLOSED' ? 'success' : 'info'
      );
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleAddCapa = async (newEntry: CapaItem, hasPhoto: boolean) => {
    if (isReadOnly || !user) return;
    // Grafik & donat dihitung ulang otomatis dari data CAPA nyata — tidak ada
    // lagi penyesuaian angka stats simulasi di sini.
    try {
      await createCapaInFirestore(user.uid, newEntry);
      setReportModalOpen(false);
      pushToGoogleSheets('ADD_CAPA', newEntry);
      showToast(
        hasPhoto
          ? `Temuan ${newEntry.id} beserta foto bukti berhasil disimpan ke Cloud.`
          : `Temuan ${newEntry.id} berhasil dicatat ke log CAPA.`,
        'success'
      );
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleUploadAfterPhoto = async (id: string, compressedDataUrl: string) => {
    if (isReadOnly || !user) return;
    try {
      await updateCapaInFirestore(user.uid, id, 'CLOSED', compressedDataUrl);
      pushToGoogleSheets('UPDATE_CAPA', {
        id,
        status: 'CLOSED',
        afterPhoto: compressedDataUrl,
      });
      showToast(`Foto perbaikan diunggah & temuan ${id} resmi ditutup.`, 'success');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleAddEmployee = async (newEmp: EmployeeRecord) => {
    if (isReadOnly || !user) return;
    try {
      await createEmployeeInFirestore(user.uid, newEmp);
      setEmployeeFormOpen(false);
      pushToGoogleSheets('ADD_EMPLOYEE', newEmp);
      showToast(`Karyawan ${newEmp.fullName} (${newEmp.nrp}) berhasil didaftarkan.`, 'success');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleAddApar = async (newApar: AparRecord) => {
    if (isReadOnly || !user) return;
    try {
      await createAparInFirestore(user.uid, newApar);
      setAparFormOpen(false);
      showToast(`Unit APAR ${newApar.code} berhasil ditambahkan ke daftar lokasi.`, 'success');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleSaveAparInspection = async (
    code: string,
    updates: {
      checklist: AparChecklist;
      lastCheckedDate: string;
      nextMaintenanceDate: string;
      inspector: string;
      notes: string;
      expiryDate?: string;
    },
    successMessage: string
  ) => {
    if (isReadOnly || !user) return;
    try {
      await updateAparInspectionInFirestore(user.uid, code, updates);
      showToast(successMessage, 'success');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleAddK3Doc = async (newDoc: K3DocumentRecord) => {
    if (isReadOnly || !user) return;
    try {
      await createK3DocumentInFirestore(user.uid, newDoc);
      setK3DocFormOpen(false);
      setEditingK3Doc(null);
      showToast(`Dokumen "${newDoc.title}" berhasil disimpan ke Cloud.`, 'success');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleUpdateK3Doc = async (
    docNumber: string,
    updates: {
      kind?: K3DocumentRecord['kind'];
      category?: K3DocumentRecord['category'];
      title?: string;
      description?: string;
      fileName?: string;
      fileData?: string;
    }
  ) => {
    if (isReadOnly || !user) return;
    try {
      await updateK3DocumentInFirestore(user.uid, docNumber, updates);
      setK3DocFormOpen(false);
      setEditingK3Doc(null);
      showToast('Dokumen K3 berhasil diperbarui.', 'success');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleUpdateK3DocAttachment = async (
    docNumber: string,
    fileName: string,
    fileData: string
  ) => {
    if (isReadOnly || !user) return;
    try {
      await updateK3DocumentAttachmentInFirestore(user.uid, docNumber, { fileName, fileData });
      showToast(
        fileName
          ? `Berkas "${fileName}" berhasil diunggah.`
          : 'Lampiran berkas telah dihapus.',
        fileName ? 'success' : 'info'
      );
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteK3Doc = async (docNumber: string) => {
    if (isReadOnly || !user) return;
    try {
      await deleteK3DocumentInFirestore(user.uid, docNumber);
      showToast('Dokumen K3 telah dihapus.', 'info');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteCapa = async (id: string) => {
    if (isReadOnly || !user) return;
    try {
      await deleteCapaInFirestore(user.uid, id);
      showToast(`Temuan ${id} telah dihapus.`, 'info');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteApar = async (code: string) => {
    if (isReadOnly || !user) return;
    try {
      await deleteAparInFirestore(user.uid, code);
      showToast(`Unit APAR ${code} telah dihapus.`, 'info');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDeleteEmployee = async (nrp: string) => {
    if (isReadOnly || !user) return;
    try {
      await deleteEmployeeInFirestore(user.uid, nrp);
      showToast(`Data karyawan ${nrp} telah dihapus.`, 'info');
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleSaveHazardCategories = async (categories: HazardCategory[]) => {
    setHazardCategories(categories);
    setHazardManagerOpen(false);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEYS.HAZARD_CATEGORIES, JSON.stringify(categories));
    } catch {
      // Abaikan kegagalan tulis localStorage.
    }
    if (!user) return;
    try {
      await saveHazardCategories(user.uid, categories);
      showToast('Kategori bahaya berhasil disimpan ke Cloud.', 'success');
    } catch {
      showToast(
        'Kategori tersimpan di perangkat ini. Aktifkan aturan Firestore settings terbaru agar tersimpan ke Cloud.',
        'info'
      );
    }
  };

  const handleSaveManHours = async (record: ManHoursRecord) => {
    setManHoursOpen(false);
    if (!user) {
      setManHoursRecords((prev) => {
        const next = prev.filter((r) => r.id !== record.id);
        next.push(record);
        try {
          localStorage.setItem(LOCAL_STORAGE_KEYS.MAN_HOURS, JSON.stringify(next));
        } catch {
          // Abaikan kegagalan tulis localStorage.
        }
        return next;
      });
      showToast('Man-hours berhasil disimpan di perangkat ini.', 'success');
      return;
    }
    try {
      await saveManHoursRecord(user.uid, record);
      showToast('Man-hours berhasil disimpan ke Cloud.', 'success');
    } catch {
      setManHoursRecords((prev) => {
        const next = prev.filter((r) => r.id !== record.id);
        next.push(record);
        try {
          localStorage.setItem(LOCAL_STORAGE_KEYS.MAN_HOURS, JSON.stringify(next));
        } catch {
          // Abaikan kegagalan tulis localStorage.
        }
        return next;
      });
      showToast(
        'Man-hours tersimpan di perangkat ini. Aktifkan aturan Firestore manhours terbaru agar tersimpan ke Cloud.',
        'info'
      );
    }
  };

  const handleDeleteManHours = async (recordId: string) => {
    setManHoursOpen(false);
    if (!user) {
      setManHoursRecords((prev) => prev.filter((r) => r.id !== recordId));
      return;
    }
    try {
      await deleteManHoursRecord(user.uid, recordId);
      showToast('Catatan man-hours telah dihapus.', 'info');
    } catch {
      setManHoursRecords((prev) => prev.filter((r) => r.id !== recordId));
      showToast('Catatan man-hours dihapus di perangkat ini.', 'info');
    }
  };

  const handleSaveCloudUrl = (url: string) => {
    if (isReadOnly) return;
    setGoogleSheetsApiUrl(url);
    localStorage.setItem(LOCAL_STORAGE_KEYS.GOOGLE_SHEETS_URL, url);
    setCloudSettingsOpen(false);
    testGoogleSheetsConnection(url);
  };

  const handleDisconnectCloud = () => {
    if (isReadOnly) return;
    setGoogleSheetsApiUrl('');
    localStorage.removeItem(LOCAL_STORAGE_KEYS.GOOGLE_SHEETS_URL);
    setCloudSyncState('idle');
    showToast('Koneksi Google Sheets diputuskan. Cloud Firestore tetap aktif.', 'info');
  };

  const handleSelectModule = (mod: SidebarModule) => {
    setActiveSidebarModule(mod);
    setMobileSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMonthInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.trim();
    if (/^\d{4}-\d{2}$/.test(val)) {
      setCurrentPeriod(val);
    } else if (val === '') {
      setCurrentPeriod('2026-11');
    } else {
      showToast('Format bulan tidak valid. Gunakan format YYYY-MM (contoh: 2026-11).', 'info');
    }
  };

  const activeLightboxItem = useMemo(
    () => capaItems.find((item) => item.id === lightboxItemId) || null,
    [capaItems, lightboxItemId]
  );

  const activeDetailEmployee = useMemo(
    () => employeesData.find((emp) => emp.nrp === detailEmployeeNrp) || null,
    [employeesData, detailEmployeeNrp]
  );

  const activeDetailK3Doc = useMemo(
    () => k3Docs.find((doc) => doc.docNumber === detailK3DocNumber) || null,
    [k3Docs, detailK3DocNumber]
  );

  const sheetsStatusLabel = !googleSheetsApiUrl
    ? 'Firestore Aktif'
    : cloudSyncState === 'syncing'
      ? 'Sinkronisasi Sheets...'
      : cloudSyncState === 'error'
        ? 'Sheets Error'
        : 'Firestore + Sheets';

  const sheetsIndicatorColor = !googleSheetsApiUrl
    ? 'text-green'
    : cloudSyncState === 'syncing'
      ? 'text-warn'
      : cloudSyncState === 'error'
        ? 'text-danger'
        : 'text-green';

  const periodDisplayLabel =
    periodMode === 'YEARLY' ? `Tahun ${currentYear}` : formatMonthLabel(currentPeriod);

  const showHome = activeSidebarModule === 'HOME';
  const showOverview = activeSidebarModule === 'OVERVIEW';
  const showCapa = activeSidebarModule === 'CAPA';
  const showApar = activeSidebarModule === 'APAR';
  const showDocs = activeSidebarModule === 'DOCS';
  const showEmployees = activeSidebarModule === 'EMPLOYEES';

  const accountDisplayName = user ? formatAccountDisplayName(user) : 'Tamu (Pengunjung)';
  const accountSubtitle = user ? formatAccountHandle(user) : 'Mode Lihat Saja';
  const accountInitials = user ? getInitialsFromLabel(accountDisplayName) : 'TM';

  return (
    <>
      {/* Material 3 Snackbar / Toast Container */}
      <div
        aria-live="polite"
        className="fixed bottom-6 right-6 z-[60] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto bg-ink text-paper-2 px-4 py-3 rounded-xl shadow-[var(--shadow-float)] flex items-center gap-3 text-xs leading-relaxed"
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-green-light shrink-0" />
            ) : toast.type === 'error' ? (
              <Info className="w-4 h-4 text-danger-light shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-warn-light shrink-0" />
            )}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="text-rule-strong hover:text-paper-2 p-1 rounded-md cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Loading Screen while checking Firebase Auth / Seeding Firestore */}
      {!isGuest && (!authReady || (user && !workspaceReady)) ? (
        <div className="min-h-screen bg-paper flex flex-col items-center justify-center p-6">
          <div className="bg-paper-2 rounded-xl border border-rule px-8 py-7 flex flex-col items-center gap-4 max-w-sm w-full text-center">
            <Loader2 className="w-6 h-6 animate-spin text-accent-deep" />
            <div>
              <h2 className="text-base font-semibold text-ink">
                {!authReady ? 'Memeriksa Sesi Akun...' : 'Menyiapkan Ruang Kerja HSE...'}
              </h2>
              <p className="text-xs text-muted mt-1">
                {!authReady
                  ? 'Menghubungkan dengan sistem autentikasi HSE PT. DMT'
                  : 'Menyinkronkan data CAPA, APAR & Dossier Karyawan dari Cloud Firestore'}
              </p>
            </div>
          </div>
        </div>
      ) : !user && !isGuest ? (
        <AuthLanding onEnterGuestMode={handleEnterGuestMode} onNotify={showToast} />
      ) : (
        <div className="min-h-screen flex bg-paper">
          {/* Mobile Sidebar Backdrop */}
          <AnimatePresence>
            {mobileSidebarOpen && (
              <motion.div
                onClick={() => setMobileSidebarOpen(false)}
                className="fixed inset-0 z-40 bg-ink/40 lg:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
              />
            )}
          </AnimatePresence>

          {/* Google Workspace-Style Navigation Drawer */}
          <aside
            aria-label="Navigasi HSE Workspace"
            className={`fixed inset-y-0 left-0 z-40 w-[272px] bg-paper lg:bg-paper-3 border-r border-rule flex flex-col transform transition-transform duration-200 ease-out ${
              mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
            } ${sidebarCollapsed ? 'lg:-translate-x-full' : 'lg:translate-x-0'}`}
          >
            {/* Brand Header */}
            <div className="px-5 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <HardHat className="w-4 h-4 text-ink shrink-0" />
                <div className="min-w-0">
                  <span className="text-[15px] font-semibold text-ink block truncate">
                    HSE Workspace
                  </span>
                  <span className="text-xs text-muted block truncate">
                    PT. Daya Mulia Turangga
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={toggleSidebarCollapsed}
                  className="hidden lg:block text-muted hover:text-ink hover:bg-rule p-1.5 rounded-md cursor-pointer"
                  aria-label="Sembunyikan sidebar"
                  aria-expanded={!sidebarCollapsed}
                  title="Sembunyikan sidebar"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="lg:hidden text-muted hover:text-ink hover:bg-rule p-1.5 rounded-md cursor-pointer"
                  aria-label="Tutup Menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Google Workspace Extended FAB (Hidden in Read-Only Guest Mode) */}
            {!isReadOnly && (
              <div className="px-4 pb-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setReportModalOpen(true);
                    setMobileSidebarOpen(false);
                  }}
                  className="inline-flex items-center gap-3 bg-paper-2 hover:bg-paper active:bg-accent-soft text-ink border border-rule pl-4 pr-5 py-3 rounded-xl text-sm font-medium transition cursor-pointer"
                >
                  <Plus className="w-5 h-5 text-accent-deep shrink-0" strokeWidth={2.5} />
                  <span>Catat Temuan</span>
                </button>
              </div>
            )}

            {/* Scrollable Navigation Body */}
            <div className="px-3 py-2 space-y-5 overflow-y-auto flex-1">
              {/* Material 3 Navigation Pill Items */}
              <nav className="space-y-1" aria-label="Navigasi Modul K3">
                {(
                  [
                    { key: 'HOME', label: 'Beranda', icon: Home },
                    { key: 'OVERVIEW', label: 'KPI & Grafik', icon: BarChart3 },
                    {
                      key: 'CAPA',
                      label: 'Log CAPA',
                      icon: ClipboardCheck,
                      meta: openCapaCount > 0 ? `${openCapaCount} Open` : String(capaItems.length),
                      metaClass:
                        openCapaCount > 0
                          ? 'text-warn font-semibold'
                          : 'text-muted font-medium',
                    },
                    {
                      key: 'APAR',
                      label: 'Inspeksi APAR',
                      icon: Flame,
                      meta:
                        aparAttentionCount > 0
                          ? `${aparAttentionCount} Perlu Cek`
                          : String(aparItems.length),
                      metaClass:
                        aparAttentionCount > 0
                          ? 'text-danger font-semibold'
                          : 'text-green font-medium',
                    },
                    {
                      key: 'DOCS',
                      label: 'Dokumen K3',
                      icon: FileText,
                      meta: `${k3DocsKindCounts.templateCount} Tmpl · ${k3DocsKindCounts.archiveCount} Arsip`,
                      metaClass: 'text-muted font-medium',
                    },
                    {
                      key: 'EMPLOYEES',
                      label: 'Karyawan & SIO',
                      icon: Users,
                      meta: String(employeesData.length),
                      metaClass: 'text-muted font-medium',
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = activeSidebarModule === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleSelectModule(item.key)}
                      className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-md text-[13px] transition cursor-pointer ${
                        active
                          ? 'bg-accent text-white font-semibold'
                          : 'text-ink-2 hover:bg-paper-3 font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 ${
                            active ? 'text-white' : 'text-muted'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {'meta' in item && (
                        <span className={`text-xs tabular-nums shrink-0 ${active ? 'text-white/80 font-medium' : item.metaClass}`}>
                          {item.meta}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <FilterBar
                idPrefix="side-"
                layout="vertical"
                periodMode={periodMode}
                onPeriodModeChange={setPeriodMode}
                currentPeriod={currentPeriod}
                onMonthChange={handleMonthInputChange}
                currentYear={currentYear}
                onYearChange={setCurrentYear}
              />

              {/* Secondary Quick Actions (Hidden in Read-Only Guest Mode) */}
              {!isReadOnly && (
                <div className="pt-4 border-t border-rule space-y-1">
                  <p className="px-3 text-xs font-medium text-muted mb-1">Aksi Cepat</p>
                  <button
                    type="button"
                    onClick={() => {
                      setReportModalOpen(true);
                      setMobileSidebarOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 rounded-md text-xs font-medium text-ink-2 hover:bg-paper-3 transition cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-warn shrink-0" />
                    <span>Inspeksi + Foto Bukti</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAparFormOpen(true);
                      setMobileSidebarOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 rounded-md text-xs font-medium text-ink-2 hover:bg-paper-3 transition cursor-pointer"
                  >
                    <Flame className="w-4 h-4 text-danger shrink-0" />
                    <span>Tambah Unit APAR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setK3DocFormKind('TEMPLATE');
                      setEditingK3Doc(null);
                      setK3DocFormOpen(true);
                      setMobileSidebarOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 rounded-md text-xs font-medium text-ink-2 hover:bg-paper-3 transition cursor-pointer"
                  >
                    <FilePlus2 className="w-4 h-4 text-accent-deep shrink-0" />
                    <span>Tambah Dokumen K3</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmployeeFormOpen(true);
                      setMobileSidebarOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 rounded-md text-xs font-medium text-ink-2 hover:bg-paper-3 transition cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4 text-green shrink-0" />
                    <span>Tambah Karyawan &amp; SIO</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCloudSettingsOpen(true);
                      setMobileSidebarOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-4 py-2 rounded-md text-xs font-medium text-ink-2 hover:bg-paper-3 transition cursor-pointer"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Cloud className="w-4 h-4 text-accent-deep shrink-0" />
                      <span className="truncate">Ekspor Google Sheets</span>
                    </span>
                    <span className={`text-xs font-semibold shrink-0 ${sheetsIndicatorColor}`}>
                      {googleSheetsApiUrl ? 'Aktif' : 'Opsional'}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Account / Guest Profile Footer */}
            <div className="p-3.5 border-t border-rule bg-paper-2 shrink-0 space-y-2.5">
              <div className="flex items-center gap-2.5">
                {user?.photoURL && !avatarLoadError ? (
                  <img
                    src={user.photoURL}
                    alt={accountDisplayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarLoadError(true)}
                    className="w-9 h-9 rounded-md object-cover border border-rule shrink-0"
                  />
                ) : (
                  <div
                    className={`w-9 h-9 rounded-md text-xs font-semibold flex items-center justify-center shrink-0 ${
                      isGuest
                        ? 'bg-paper-3 text-muted'
                        : 'bg-accent-soft text-accent-deep'
                    }`}
                  >
                    {accountInitials}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ink truncate">
                    {accountDisplayName}
                  </p>
                  <p className="text-xs text-muted truncate">{accountSubtitle}</p>
                </div>
                {isGuest ? (
                  <button
                    type="button"
                    onClick={handleExitGuestMode}
                    title="Masuk dengan akun HSE"
                    className="p-2 rounded-md text-accent-deep hover:bg-accent-soft transition cursor-pointer shrink-0"
                    aria-label="Masuk Akun"
                  >
                    <LogIn className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Keluar dari akun"
                    className="p-2 rounded-md text-muted hover:text-danger hover:bg-danger-soft transition cursor-pointer shrink-0"
                    aria-label="Keluar"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className="text-xs text-muted px-1 pt-2 border-t border-paper-3">
                SMK3 PP 50/2012 — ISO 45001
              </p>
            </div>
          </aside>

          {/* Main Content Shell */}
          <div
            className={`flex-1 min-w-0 flex flex-col transition-[padding] duration-200 ease-out ${
              sidebarCollapsed ? 'lg:pl-0' : 'lg:pl-[272px]'
            }`}
          >
            {/* Minimal Sticky Google Top App Bar */}
            <header className="sticky top-0 z-30 bg-paper border-b border-rule">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(true)}
                    className="lg:hidden p-2 rounded-md text-muted hover:bg-rule cursor-pointer shrink-0"
                    aria-label="Buka Menu Sidebar"
                  >
                    <Menu className="w-5 h-5" />
                  </button>
                  {sidebarCollapsed && (
                    <button
                      type="button"
                      onClick={toggleSidebarCollapsed}
                      className="hidden lg:block p-2 rounded-md text-muted hover:text-ink hover:bg-rule cursor-pointer shrink-0"
                      aria-label="Tampilkan sidebar"
                      aria-expanded={!sidebarCollapsed}
                      title="Tampilkan sidebar"
                    >
                      <PanelLeft className="w-5 h-5" />
                    </button>
                  )}

                  <div className="min-w-0">
                    <h1 className="text-base sm:text-lg font-semibold tracking-tight text-ink truncate">
                      HSE Departemen PT. DMT
                    </h1>
                    <p className="hidden sm:block text-xs text-muted truncate">
                      Seluruh Proyek Tol —{' '}
                      {periodMode === 'YEARLY'
                        ? `Rekap Tahun ${currentYear}`
                        : formatMonthLabel(currentPeriod)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isGuest ? (
                    <>
                      <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-muted px-2">
                        <Eye className="w-3.5 h-3.5 text-muted" />
                        <span>Mode Tamu — Hanya Lihat</span>
                      </span>
                      <button
                        type="button"
                        onClick={handleExitGuestMode}
                        className="inline-flex items-center gap-1.5 bg-accent hover:bg-accent-hover text-white px-4 py-1.5 rounded-md text-xs font-medium transition cursor-pointer whitespace-nowrap active:scale-[0.98]"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Masuk Akun</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setCloudSettingsOpen(true)}
                        className="inline-flex items-center gap-2 bg-paper-2 hover:bg-paper-3 border border-rule px-3.5 py-1.5 rounded-md text-xs font-medium text-ink-2 transition cursor-pointer whitespace-nowrap"
                      >
                        <Database className={`w-3.5 h-3.5 ${sheetsIndicatorColor}`} />
                        <span className="hidden sm:inline">{sheetsStatusLabel}</span>
                        <span className="sm:hidden">Cloud</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="inline-flex items-center gap-1.5 bg-paper-2 hover:bg-danger-soft hover:text-danger-deep hover:border-danger-soft border border-rule px-3.5 py-1.5 rounded-md text-xs font-medium text-muted transition cursor-pointer whitespace-nowrap"
                        title="Keluar dari akun"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Keluar</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </header>

            {/* Main Container */}
            <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7 w-full flex-1">
              {/* Context Summary & Reset Action */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted">
                  Menampilkan data K3 untuk{' '}
                  <strong className="font-medium text-ink">Seluruh Proyek Tol</strong>{' '}
                  —{' '}
                  {periodMode === 'YEARLY' ? (
                    <strong className="font-medium text-ink">
                      Tahun {currentYear} (Rekap Tahunan)
                    </strong>
                  ) : (
                    <strong className="font-medium text-ink">
                      {formatMonthLabel(currentPeriod)}
                    </strong>
                  )}
                </p>
                {isReadOnly && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                    <Eye className="w-3.5 h-3.5" />
                    <span>Mode Tamu — hanya lihat</span>
                  </span>
                )}
              </div>

              {/* 0. Beranda (Clean Default Home View) */}
              {showHome && (
                <>
                  <FilterBar
                    idPrefix="home-"
                    layout="horizontal"
                    periodMode={periodMode}
                    onPeriodModeChange={setPeriodMode}
                    currentPeriod={currentPeriod}
                    onMonthChange={handleMonthInputChange}
                    currentYear={currentYear}
                    onYearChange={setCurrentYear}
                  />
                  <HomeDashboard
                    userName={accountDisplayName}
                    currentZone={currentZone}
                    periodLabel={periodDisplayLabel}
                    realStats={realStats}
                    capaItems={filteredCapa}
                    aparItems={aparItems}
                    k3Docs={k3Docs}
                    employees={employeesData}
                    isReadOnly={isReadOnly}
                    charts={
                      <ChartsSection
                        trend={realStats.trend}
                        hazardSlices={realStats.hazardSlices}
                        periodLabel={periodDisplayLabel}
                        visible={showHome}
                        isReadOnly={isReadOnly}
                        onManageHazards={() => setHazardManagerOpen(true)}
                        period={currentPeriod}
                        periodMode={periodMode}
                        year={currentYear}
                      />
                    }
                    onNavigate={handleSelectModule}
                    onOpenReportModal={() => !isReadOnly && setReportModalOpen(true)}
                    onOpenAparModal={() => !isReadOnly && setAparFormOpen(true)}
                    onOpenK3DocModal={() => {
                      if (isReadOnly) return;
                      setK3DocFormKind('TEMPLATE');
                      setEditingK3Doc(null);
                      setK3DocFormOpen(true);
                    }}
                    onOpenEmployeeModal={() => !isReadOnly && setEmployeeFormOpen(true)}
                    onOpenManHours={() => !isReadOnly && setManHoursOpen(true)}
                    onOpenCapaLightbox={(id) => setLightboxItemId(id)}
                    manhoursSeries={monthlyManhoursSeries}
                  />
                </>
              )}

              {/* 1. Four Google Material 3 KPI Cards (KPI & Grafik Tab) */}
              {showOverview && (
                <section aria-label="Metrik Utama K3 Proyek Jalan Tol">
                  <AnimatedGroup
                    preset="fade"
                    variants={{
                      container: { visible: { transition: { staggerChildren: 0.05 } } },
                      item: {
                        hidden: { opacity: 0 },
                        visible: { opacity: 1, transition: { duration: 0.25, ease: 'easeOut' } },
                      },
                    }}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
                  >
                  {/* KPI 1: Safe Man-Hours */}
                  <div className="bg-paper-2 rounded-xl p-5 sm:p-6 border border-rule hover:border-rule transition flex flex-col justify-between h-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted">
                        Safe Man-Hours Proyek
                      </span>
                      <Clock className="w-4 h-4 text-accent-deep shrink-0" />
                    </div>
                    <div className="my-3.5">
                      {realStats.manhours.manhours === null ? (
                        <>
                          <div className="text-2xl font-semibold tracking-tight text-muted tabular-nums">
                            Belum diisi
                          </div>
                          <p className="text-xs text-muted mt-1">
                            Isi man-hours bulanan per zona agar angka ini terhitung dari data
                            nyata.
                          </p>
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() => setManHoursOpen(true)}
                              className="mt-2 text-xs font-medium text-accent-deep hover:underline cursor-pointer"
                            >
                              Isi Man-Hours
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="text-2xl font-semibold tracking-tight text-ink tabular-nums">
                            <CountUp value={realStats.manhours.manhours} />
                          </div>
                          <p className="text-xs text-muted mt-1">
                            Jam kerja selamat staf &amp; pekerja lapangan
                          </p>
                          {monthlyManhoursSeries.length >= 2 && (
                            <AreaSparkline
                              data={monthlyManhoursSeries}
                              dataKey="manhours"
                              height={32}
                              color="#1D4ED8"
                              fill="gradient"
                              animationDuration={250}
                              aria-label="Tren Safe Man-Hours bulanan tahun ini"
                              className="mt-3"
                            />
                          )}
                        </>
                      )}
                    </div>
                    <div className="pt-3 border-t border-paper-3 flex items-center justify-between text-xs">
                      <span className="font-medium text-green">
                        {realStats.manhours.hasData
                          ? `${realStats.manhours.lti} LTI tercatat`
                          : 'Belum ada data kecelakaan'}
                      </span>
                      <span className="text-muted">Target: Zero LTI</span>
                    </div>
                  </div>

                  {/* KPI 2: TRIR & LTIFR */}
                  <div className="bg-paper-2 rounded-xl p-5 sm:p-6 border border-rule hover:border-rule transition flex flex-col justify-between h-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted">TRIR &amp; LTIFR</span>
                      <ShieldCheck className="w-4 h-4 text-green shrink-0" />
                    </div>
                    <div className="my-3.5">
                      {realStats.manhours.trir === null ? (
                        <>
                          <div className="text-2xl font-semibold tracking-tight text-muted tabular-nums">
                            — / —
                          </div>
                          <p className="text-xs text-muted mt-1">
                            TRIR &amp; LTIFR terhitung setelah man-hours diisi.
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-semibold tracking-tight text-ink tabular-nums">
                              <CountUp value={realStats.manhours.trir} decimals={2} />
                            </span>
                            <span className="text-rule">/</span>
                            <span className="text-xl font-medium text-muted tabular-nums">
                              {realStats.manhours.ltifr === null
                                ? '—'
                                : realStats.manhours.ltifr.toFixed(2)}
                            </span>
                          </div>
                          <p className="text-xs text-muted mt-1 tabular-nums">
                            {realStats.manhours.recordable} kecelakaan recordable tercatat
                          </p>
                          {trirSeries.length >= 2 && (
                            <AreaSparkline
                              data={trirSeries}
                              dataKey="trir"
                              height={32}
                              color="#1D4ED8"
                              fill="gradient"
                              animationDuration={250}
                              aria-label="Tren TRIR bulanan tahun ini"
                              className="mt-3"
                            />
                          )}
                        </>
                      )}
                    </div>
                    <div className="pt-3 border-t border-paper-3 flex items-center justify-between text-xs">
                      <span className="font-medium text-green">
                        {!realStats.manhours.hasData
                          ? 'Belum ada data'
                          : realStats.manhours.recordable === 0 && realStats.manhours.lti === 0
                            ? 'Zero Accident'
                            : 'Perlu tindak lanjut'}
                      </span>
                      <span className="text-muted">SMK3 PP 50</span>
                    </div>
                  </div>

                  {/* KPI 3: CAPA Closure Rate */}
                  <div className="bg-paper-2 rounded-xl p-5 sm:p-6 border border-rule hover:border-rule transition flex flex-col justify-between h-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted">
                        Inspeksi K3 &amp; CAPA
                      </span>
                      <ClipboardCheck className="w-4 h-4 text-warn shrink-0" />
                    </div>
                    <div className="my-3.5">
                      {zoneCapaStats.rate === null ? (
                        <>
                          <div className="text-2xl font-semibold tracking-tight text-muted tabular-nums">
                            —
                          </div>
                          <p className="text-xs text-muted mt-1 tabular-nums">
                            Belum ada temuan pada periode ini
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="text-2xl font-semibold tracking-tight text-ink tabular-nums">
                            <CountUp
                              value={zoneCapaStats.rate}
                              decimals={1}
                              format={(n) => `${n.toFixed(1).replace('.', ',')}%`}
                            />
                          </div>
                          <p className="text-xs text-muted mt-1 tabular-nums">
                            {zoneCapaStats.closedCount} dari {zoneCapaStats.totalCount} temuan
                            lapangan ditutup
                          </p>
                          {findingsSeries.length >= 2 && (
                            <BarSparkline
                              data={findingsSeries}
                              dataKey="value"
                              height={32}
                              color="#1D4ED8"
                              animationDuration={250}
                              aria-label="Temuan per periode"
                              className="mt-3"
                            />
                          )}
                        </>
                      )}
                    </div>
                    <div className="pt-3 border-t border-paper-3">
                      <div className="w-full bg-paper-3 rounded-md h-1.5 overflow-hidden">
                        <div
                          className="bg-accent h-1.5 rounded-md transition-transform duration-200"
                          style={{ width: `${zoneCapaStats.rate ?? 0}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* KPI 4: APD, PTW & SIO Compliance */}
                  <div className="bg-paper-2 rounded-xl p-5 sm:p-6 border border-rule hover:border-rule transition flex flex-col justify-between h-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted">
                        Kepatuhan APD &amp; SIO
                      </span>
                      <Truck className="w-4 h-4 text-accent-deep shrink-0" />
                    </div>
                    <div className="my-3.5">
                      {realStats.compliance.rate === null ? (
                        <>
                          <div className="text-2xl font-semibold tracking-tight text-muted tabular-nums">
                            —
                          </div>
                          <p className="text-xs text-muted mt-1">
                            Belum ada personel bersertifikat tercatat di zona ini
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="text-2xl font-semibold tracking-tight text-ink tabular-nums">
                            <CountUp
                              value={realStats.compliance.rate}
                              decimals={1}
                              format={(n) => `${n.toFixed(1).replace('.', ',')}%`}
                            />
                          </div>
                          <p className="text-xs text-muted mt-1 tabular-nums">
                            {realStats.compliance.compliant} dari{' '}
                            {realStats.compliance.withCerts} personel bersertifikat aktif
                          </p>
                        </>
                      )}
                    </div>
                    <div className="pt-3 border-t border-paper-3 flex items-center justify-between text-xs">
                      <span className="font-medium text-green">
                        {realStats.compliance.rate === null
                          ? 'Belum ada data sertifikasi'
                          : 'Sertifikasi K3 & SIO aktif'}
                      </span>
                      <span className="text-muted">P2H Rutin</span>
                    </div>
                  </div>
                  </AnimatedGroup>
                </section>
              )}

              {/* 2. Grafik Interaktif (Bklit) */}
              <ChartsSection
                trend={realStats.trend}
                hazardSlices={realStats.hazardSlices}
                periodLabel={periodDisplayLabel}
                visible={showOverview}
                isReadOnly={isReadOnly}
                onManageHazards={() => setHazardManagerOpen(true)}
                period={currentPeriod}
                periodMode={periodMode}
                year={currentYear}
              />

              {/* 3. CAPA Inspection Log */}
              {showCapa && (
                <CapaTable
                  items={filteredCapa}
                  currentZone={currentZone}
                  currentFilter={currentCapaFilter}
                  isReadOnly={isReadOnly}
                  onFilterChange={setCurrentCapaFilter}
                  onToggleStatus={handleToggleCapaStatus}
                  onOpenLightbox={(id) => setLightboxItemId(id)}
                  onOpenReportModal={() => !isReadOnly && setReportModalOpen(true)}
                  onDelete={handleDeleteCapa}
                />
              )}

              {/* 4. APAR Checklist & Expiry/Maintenance Countdown */}
              {showApar && (
                <AparSection
                  items={aparItems}
                  currentZone={currentZone}
                  defaultInspector={user ? formatAccountDisplayName(user) : 'Tim HSE PT. DMT'}
                  isReadOnly={isReadOnly}
                  onOpenAddModal={() => !isReadOnly && setAparFormOpen(true)}
                  onSaveInspection={handleSaveAparInspection}
                  onDelete={handleDeleteApar}
                />
              )}

              {/* 5. Dokumen & Administrasi K3 (Template & Arsip, jenis dokumen bebas) */}
              {showDocs && (
                <K3DocumentsSection
                  documents={k3Docs}
                  currentZone={currentZone}
                  isReadOnly={isReadOnly}
                  onOpenAddModal={(kind) => {
                    if (isReadOnly) return;
                    setK3DocFormKind(kind);
                    setEditingK3Doc(null);
                    setK3DocFormOpen(true);
                  }}
                  onOpenDetailModal={(docNum) => setDetailK3DocNumber(docNum)}
                  onUploadAttachment={handleUpdateK3DocAttachment}
                  onNotify={showToast}
                />
              )}

              {/* 6. Employee Database & K3 Certifications */}
              {showEmployees && (
                <EmployeeTable
                  employees={employeesData}
                  currentZone={currentZone}
                  isReadOnly={isReadOnly}
                  onOpenAddModal={() => !isReadOnly && setEmployeeFormOpen(true)}
                  onOpenDetailModal={(nrp) => setDetailEmployeeNrp(nrp)}
                  onDelete={handleDeleteEmployee}
                />
              )}
            </main>

            {/* Clean Footer */}
            <footer className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 mt-4 border-t border-rule w-full">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
                <p>
                  HSE Workspace — Proyek Konstruksi Jalan Tol PT. Daya Mulia Turangga (PT. DMT).
                </p>
                <p>SMK3 PP No. 50/2012 — Permenaker K3 Konstruksi — ISO 45001:2018</p>
              </div>
            </footer>
          </div>
        </div>
      )}

      {/* Modals */}
      {!isReadOnly && (
        <ReportModal
          isOpen={reportModalOpen}
          nextIdNumber={nextCapaNumber}
          hazardCategories={hazardCategories}
          onClose={() => setReportModalOpen(false)}
          onSubmit={handleAddCapa}
          onNotify={showToast}
        />
      )}

      {!isReadOnly && (
        <AparFormModal
          isOpen={aparFormOpen}
          defaultInspector={user ? formatAccountDisplayName(user) : 'Tim HSE PT. DMT'}
          nextSequenceNumber={nextAparNumber}
          onClose={() => setAparFormOpen(false)}
          onSubmit={handleAddApar}
          onNotify={showToast}
        />
      )}

      {!isReadOnly && (
        <K3DocumentFormModal
          isOpen={k3DocFormOpen}
          currentZone={currentZone}
          defaultKind={k3DocFormKind}
          editingDoc={editingK3Doc}
          onClose={() => {
            setK3DocFormOpen(false);
            setEditingK3Doc(null);
          }}
          onSubmit={handleAddK3Doc}
          onUpdate={handleUpdateK3Doc}
          onNotify={showToast}
        />
      )}

      <K3DocumentDetailModal
        documentItem={activeDetailK3Doc}
        isReadOnly={isReadOnly}
        onClose={() => setDetailK3DocNumber(null)}
        onEdit={(doc) => {
          setDetailK3DocNumber(null);
          setK3DocFormKind(doc.kind === 'TEMPLATE' ? 'TEMPLATE' : 'ARCHIVE');
          setEditingK3Doc(doc);
          setK3DocFormOpen(true);
        }}
        onUploadAttachment={handleUpdateK3DocAttachment}
        onDelete={handleDeleteK3Doc}
        onNotify={showToast}
      />

      <PhotoLightboxModal
        item={activeLightboxItem}
        isReadOnly={isReadOnly}
        onClose={() => setLightboxItemId(null)}
        onUploadAfterPhoto={handleUploadAfterPhoto}
        onNotify={showToast}
      />

      {!isReadOnly && (
        <EmployeeFormModal
          isOpen={employeeFormOpen}
          nextSequenceNumber={nextEmployeeSequence}
          onClose={() => setEmployeeFormOpen(false)}
          onSubmit={handleAddEmployee}
          onNotify={showToast}
        />
      )}

      <EmployeeDetailModal
        employee={activeDetailEmployee}
        onClose={() => setDetailEmployeeNrp(null)}
      />

      {!isReadOnly && (
        <CloudSettingsModal
          isOpen={cloudSettingsOpen}
          currentUrl={googleSheetsApiUrl}
          syncState={cloudSyncState}
          onClose={() => setCloudSettingsOpen(false)}
          onSaveUrl={handleSaveCloudUrl}
          onDisconnect={handleDisconnectCloud}
          onNotify={showToast}
        />
      )}

      {!isReadOnly && (
        <HazardCategoryManager
          isOpen={hazardManagerOpen}
          categories={hazardCategories}
          usageCounts={hazardUsageCounts}
          onSave={handleSaveHazardCategories}
          onClose={() => setHazardManagerOpen(false)}
          onNotify={showToast}
        />
      )}

      {!isReadOnly && (
        <ManHoursModal
          isOpen={manHoursOpen}
          currentZone={currentZone}
          currentPeriod={currentPeriod}
          existingRecords={manHoursRecords}
          onClose={() => setManHoursOpen(false)}
          onSubmit={handleSaveManHours}
          onDelete={handleDeleteManHours}
          onNotify={showToast}
        />
      )}
    </>
  );
}
