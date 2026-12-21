import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Settings2, X } from 'lucide-react';
import type {
  AdminSettings,
  Hero,
  PatchData,
  RoleFilter,
  SyncIntervalMinutes,
} from './types/overwatch';
import {
  applyCustomCounterOverrides,
  computeRecommendedCounters,
  filterHeroes,
} from './utils/counterEngine';
import { loadMergedHeroRoster } from './utils/heroRoster';
import { OverwatchEmblem } from './components/OverwatchEmblem';
import { HeroPortrait } from './components/HeroPortrait';
import { PatchNotesPanel } from './components/PatchNotesPanel';
import { AdminPatchModal } from './components/AdminPatchModal';
import { CounterRecommendations } from './components/CounterRecommendations';

const SETTINGS_STORAGE_KEY = 'ow2_thai_meta_admin_settings_v1';

const DEFAULT_SETTINGS: AdminSettings = {
  appId: '2357570',
  pollingMinutes: 5,
  customOverrides: {},
};

const FALLBACK_PATCH: PatchData = {
  title: 'Overwatch 2 SEA Meta Baseline',
  date: new Date().toISOString(),
  thaiDate: 'ข้อมูลพื้นฐานออฟไลน์',
  summary: 'กำลังใช้ข้อมูลแพตช์พื้นฐานชั่วคราว เนื่องจากไม่สามารถเชื่อมต่อบริการซิงค์แพตช์ได้',
  contents: 'กรุณากด "อัปเดตแพตช์ / จัดการข้อมูล" เพื่อลองซิงค์ข้อมูลล่าสุดจาก Steam อีกครั้ง',
  url: '',
  appId: '2357570',
  fetchedAt: new Date().toISOString(),
  fetchedAtThai: 'ยังไม่ได้ตรวจสอบ',
  history: [],
  isFallback: true,
};

const ROLE_FILTERS: RoleFilter[] = ['ทั้งหมด', 'Tank', 'Damage', 'Support'];

function formatClientThaiTimestamp(date: Date): string {
  const datePart = new Intl.DateTimeFormat('th-TH', {
    timeZone: 'Asia/Bangkok',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
  const timePart = new Intl.DateTimeFormat('th-TH', {
    timeZone: 'Asia/Bangkok',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return `${datePart} เวลา ${timePart} น.`;
}

function loadSavedSettings(): AdminSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AdminSettings>;
    const validPolling: SyncIntervalMinutes =
      parsed.pollingMinutes === 1 ||
      parsed.pollingMinutes === 5 ||
      parsed.pollingMinutes === 15 ||
      parsed.pollingMinutes === 30
        ? parsed.pollingMinutes
        : 5;
    return {
      appId:
        typeof parsed.appId === 'string' && /^\d{1,10}$/.test(parsed.appId)
          ? parsed.appId
          : '2357570',
      pollingMinutes: validPolling,
      customOverrides:
        parsed.customOverrides && typeof parsed.customOverrides === 'object'
          ? parsed.customOverrides
          : {},
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

export default function App() {
  const [settings, setSettings] = useState<AdminSettings>(() => loadSavedSettings());
  const [rawHeroes, setRawHeroes] = useState<Hero[]>([]);
  const [liveApiSynced, setLiveApiSynced] = useState(false);
  const [isLoadingHeroes, setIsLoadingHeroes] = useState(true);

  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ทั้งหมด');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEnemyKeys, setSelectedEnemyKeys] = useState<string[]>([]);

  const [patch, setPatch] = useState<PatchData>(FALLBACK_PATCH);
  const [isSyncingPatch, setIsSyncingPatch] = useState(true);
  const [lastCheckedThai, setLastCheckedThai] = useState<string>('กำลังตรวจสอบ...');
  const [showPatchNotes, setShowPatchNotes] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'info') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const refreshHeroRoster = useCallback(async (notify = false) => {
    setIsLoadingHeroes(true);
    try {
      const result = await loadMergedHeroRoster();
      setRawHeroes(result.heroes);
      setLiveApiSynced(result.liveApiSynced);
      if (notify) {
        showToast(
          `อัปเดตรายชื่อฮีโร่แล้ว ${result.heroes.length} ตัว`,
          'success'
        );
      }
    } finally {
      setIsLoadingHeroes(false);
    }
  }, [showToast]);

  const syncPatchFromServer = useCallback(
    async (targetAppId: string, notifyOnSuccess = false) => {
      setIsSyncingPatch(true);
      const checkedAt = formatClientThaiTimestamp(new Date());
      try {
        const res = await fetch(`/api/patch?appid=${encodeURIComponent(targetAppId)}`, {
          cache: 'no-store',
        });

        let payload: unknown = null;
        try {
          payload = await res.json();
        } catch {
          payload = null;
        }

        if (!res.ok) {
          const errMessage =
            payload &&
            typeof payload === 'object' &&
            'error' in payload &&
            typeof (payload as { error?: unknown }).error === 'string'
              ? (payload as { error: string }).error
              : `HTTP ${res.status}`;
          throw new Error(`HTTP ${res.status}: ${errMessage}`);
        }

        const livePatch = payload as PatchData;
        if (!livePatch || !livePatch.title) {
          throw new Error('ข้อมูลแพตช์ที่ได้รับไม่สมบูรณ์');
        }

        setPatch({ ...livePatch, isFallback: false });
        setLastCheckedThai(livePatch.fetchedAtThai || checkedAt);

        if (notifyOnSuccess) {
          showToast(`ซิงค์แพตช์ล่าสุดสำเร็จ: ${livePatch.title}`, 'success');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'เชื่อมต่อล้มเหลว';
        console.error('[OW2 Patch Sync Error]', msg);
        setLastCheckedThai(checkedAt);
        setPatch((prev) =>
          prev.isFallback
            ? { ...prev, fetchedAtThai: checkedAt }
            : prev
        );
        showToast(`ซิงค์แพตช์ไม่สำเร็จ (${msg})`, 'error');
      } finally {
        setIsSyncingPatch(false);
      }
    },
    [showToast]
  );

  // Initial load: hero roster + live Steam patch
  useEffect(() => {
    void refreshHeroRoster(false);
  }, [refreshHeroRoster]);

  useEffect(() => {
    void syncPatchFromServer(settings.appId, false);
  }, [settings.appId, syncPatchFromServer]);

  // Background Auto-Sync Polling
  useEffect(() => {
    const intervalMs = settings.pollingMinutes * 60 * 1000;
    const timer = window.setInterval(() => {
      void syncPatchFromServer(settings.appId, false);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [settings.pollingMinutes, settings.appId, syncPatchFromServer]);

  const heroesWithOverrides = useMemo(
    () => applyCustomCounterOverrides(rawHeroes, settings.customOverrides),
    [rawHeroes, settings.customOverrides]
  );

  const visibleHeroes = useMemo(
    () => filterHeroes(heroesWithOverrides, roleFilter, searchQuery),
    [heroesWithOverrides, roleFilter, searchQuery]
  );

  const selectedEnemies = useMemo(() => {
    const heroMap = new Map(heroesWithOverrides.map((h) => [h.key, h]));
    return selectedEnemyKeys
      .map((key) => heroMap.get(key))
      .filter((h): h is Hero => Boolean(h));
  }, [heroesWithOverrides, selectedEnemyKeys]);

  const recommendations = useMemo(
    () => computeRecommendedCounters(selectedEnemyKeys, heroesWithOverrides, 10),
    [selectedEnemyKeys, heroesWithOverrides]
  );

  const toggleEnemyHero = (heroKey: string) => {
    setSelectedEnemyKeys((prev) =>
      prev.includes(heroKey)
        ? prev.filter((k) => k !== heroKey)
        : [...prev, heroKey]
    );
  };

  const handleSaveAndSync = async (nextSettings: AdminSettings) => {
    setSettings(nextSettings);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(nextSettings));
    } catch {
      // Ignore storage quota errors
    }
    setIsAdminOpen(false);
    await syncPatchFromServer(nextSettings.appId, true);
  };

  const handleResetOverrides = () => {
    const updated: AdminSettings = {
      ...settings,
      customOverrides: {},
    };
    setSettings(updated);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore
    }
    showToast('รีเซ็ตข้อมูลตัวแก้ทางกลับเป็นค่าเริ่มต้น SEA Meta แล้ว', 'info');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-3 px-2.5 sm:py-6 sm:px-6">
      <main className="mx-auto max-w-6xl rounded-3xl bg-white border border-[#E2E8F0] shadow-xs px-3.5 pt-6 pb-44 sm:px-8 sm:pt-8 md:pb-8">
        {/* Centered Header Section */}
        <header className="flex flex-col items-center text-center">
          <OverwatchEmblem size={48} className="mb-2.5" />
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1E293B] uppercase">
            OVERWATCH
          </h1>
          <p className="mt-1 text-sm sm:text-base font-medium text-slate-600">
            เช็กตัวแก้ทางแพตช์ล่าสุด (SEA Meta)
          </p>

          {/* Live Patch Status Pill */}
          <div className="mt-3.5 flex flex-col items-center gap-2 max-w-full">
            <div className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1.5 text-xs sm:text-sm text-[#1E293B] max-w-full">
              {isSyncingPatch ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#60A5FA]" />
                  กำลังซิงค์...
                </span>
              ) : (
                <span className="font-medium leading-snug">
                  <span aria-hidden="true">🟢 </span>
                  อัปเดตตามแพตช์ล่าสุด:{' '}
                  <strong className="font-bold text-[#1E293B]">{patch.title}</strong>{' '}
                  <span className="text-slate-500 tabular-nums">
                    (อัปเดตเมื่อ {patch.thaiDate})
                  </span>
                </span>
              )}

              <button
                type="button"
                onClick={() => setShowPatchNotes((prev) => !prev)}
                aria-expanded={showPatchNotes}
                className="font-bold text-[#3B82F6] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showPatchNotes ? 'ซ่อนแพตช์โน้ต' : 'ดูแพตช์โน้ต'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
              <span className="tabular-nums">
                ตรวจสอบเมื่อ {lastCheckedThai}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setIsAdminOpen(true)}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[#1E293B] underline-offset-2 hover:underline cursor-pointer"
              >
                <Settings2 className="h-3 w-3" />
                อัปเดตแพตช์ / จัดการข้อมูล
              </button>
            </div>
          </div>
        </header>

        {showPatchNotes && (
          <PatchNotesPanel
            patch={patch}
            onClose={() => setShowPatchNotes(false)}
          />
        )}

        {/* Sticky Top Filter & Search Bar (Mobile Sticky, Static on Desktop) */}
        <div className="sticky top-0 md:static z-20 mt-5 bg-white/95 backdrop-blur py-2 border-b border-slate-100">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <div
              role="group"
              aria-label="กรองฮีโร่ตามบทบาท"
              className="flex flex-wrap items-center justify-center gap-1.5"
            >
              {ROLE_FILTERS.map((role) => {
                const active = roleFilter === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setRoleFilter(role)}
                    aria-pressed={active}
                    className={`rounded-full px-4 py-1.5 text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#93C5FD] border border-[#60A5FA]/70 text-white font-bold shadow-xs [text-shadow:0_1px_1px_rgba(15,23,42,0.22)]'
                        : 'bg-[#F1F5F9] text-[#1E293B] font-medium hover:bg-slate-200/80'
                    }`}
                  >
                    {role}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="🔍 ค้นหาชื่อฮีโร่..."
                aria-label="ค้นหาชื่อฮีโร่"
                className="w-full rounded-full border border-[#E2E8F0] bg-[#F8FAFC] pl-4 pr-8 py-1.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="ล้างคำค้นหา"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-[#1E293B]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Enemy Hero Selection Grid */}
        <section aria-label="เลือกฮีโร่ฝั่งตรงข้าม" className="mt-4">
          <div className="mb-2.5 flex items-center justify-between text-xs text-slate-500">
            <span>คลิกเลือกฮีโร่ฝั่งตรงข้าม (เลือกได้หลายตัว)</span>
            <span className="tabular-nums">แสดง {visibleHeroes.length} ตัว</span>
          </div>

          {isLoadingHeroes ? (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-7 md:gap-3">
              {Array.from({ length: 14 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 sm:h-28 rounded-xl sm:rounded-2xl bg-slate-100 animate-pulse border border-slate-200"
                />
              ))}
            </div>
          ) : visibleHeroes.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] py-10 px-4 text-center">
              <p className="text-sm font-semibold text-[#1E293B]">
                ไม่พบฮีโร่ที่ตรงกับคำค้นหา &ldquo;{searchQuery}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  setRoleFilter('ทั้งหมด');
                  setSearchQuery('');
                }}
                className="mt-3 rounded-xl bg-[#93C5FD] hover:bg-[#60A5FA] px-4 py-1.5 text-xs font-bold text-white transition-colors"
              >
                แสดงฮีโร่ทั้งหมด
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-7 md:gap-3">
              {visibleHeroes.map((hero) => {
                const isSelected = selectedEnemyKeys.includes(hero.key);
                return (
                  <button
                    key={hero.key}
                    type="button"
                    onClick={() => toggleEnemyHero(hero.key)}
                    aria-pressed={isSelected}
                    className={`group flex flex-col items-center justify-start bg-white p-2 rounded-xl sm:p-3 sm:rounded-2xl transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                      isSelected
                        ? 'border-2 border-[#60A5FA] ring-4 ring-[#93C5FD]/30 shadow-md shadow-[#60A5FA]/15 -translate-y-0.5'
                        : 'border border-[#E2E8F0] shadow-xs hover:border-[#93C5FD] hover:shadow-sm'
                    }`}
                  >
                    <HeroPortrait
                      src={hero.portrait}
                      name={hero.name}
                      role={hero.role}
                      className="w-11 h-11 sm:w-16 sm:h-16"
                      roundedClass="rounded-lg sm:rounded-xl"
                    />
                    <span className="mt-1.5 sm:mt-2 w-full text-center text-[11px] sm:text-xs font-semibold text-[#1E293B] truncate">
                      {hero.name}
                    </span>
                    <span className="hidden sm:block mt-0.5 text-[11px] text-slate-500">
                      {hero.role}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom Counter Recommendation Box (Desktop) & Sticky Drawer (Mobile) */}
        <CounterRecommendations
          selectedEnemies={selectedEnemies}
          recommendations={recommendations}
          onClearSelection={() => setSelectedEnemyKeys([])}
        />
      </main>

      {/* Admin & Patch Management Modal */}
      {isAdminOpen && (
        <AdminPatchModal
          isOpen={isAdminOpen}
          onClose={() => setIsAdminOpen(false)}
          settings={settings}
          patch={patch}
          isSyncing={isSyncingPatch}
          heroes={heroesWithOverrides}
          liveApiSynced={liveApiSynced}
          onSaveAndSync={handleSaveAndSync}
          onResetOverrides={handleResetOverrides}
          onRefreshHeroes={() => refreshHeroRoster(true)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-3 left-3 right-3 sm:left-auto sm:right-4 sm:top-4 z-50 sm:max-w-sm rounded-2xl border px-4 py-3 shadow-lg text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 transition-all ${
            toast.tone === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : toast.tone === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-white border-[#E2E8F0] text-[#1E293B]'
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="ปิดการแจ้งเตือน"
            className="p-1 rounded-lg hover:bg-black/5 shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
