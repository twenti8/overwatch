import { useState, type FormEvent } from 'react';
import { RefreshCw, RotateCcw, Plus, Trash2, X } from 'lucide-react';
import type {
  AdminSettings,
  CounterMatchup,
  Hero,
  PatchData,
  SyncIntervalMinutes,
} from '../types/overwatch';

interface AdminPatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AdminSettings;
  patch: PatchData;
  isSyncing: boolean;
  heroes: Hero[];
  liveApiSynced: boolean;
  onSaveAndSync: (nextSettings: AdminSettings) => Promise<void>;
  onResetOverrides: () => void;
  onRefreshHeroes: () => Promise<void>;
}

const POLLING_OPTIONS: SyncIntervalMinutes[] = [1, 5, 15, 30];

export function AdminPatchModal({
  isOpen,
  onClose,
  settings,
  patch,
  isSyncing,
  heroes,
  liveApiSynced,
  onSaveAndSync,
  onResetOverrides,
  onRefreshHeroes,
}: AdminPatchModalProps) {
  const [appId, setAppId] = useState(settings.appId);
  const [pollingMinutes, setPollingMinutes] = useState<SyncIntervalMinutes>(settings.pollingMinutes);
  const [overrides, setOverrides] = useState<Record<string, CounterMatchup[]>>(
    settings.customOverrides || {}
  );
  const [selectedEnemyKey, setSelectedEnemyKey] = useState<string>(heroes[0]?.key || 'dva');
  const [newCounterKey, setNewCounterKey] = useState<string>(heroes[1]?.key || 'zarya');
  const [newScore, setNewScore] = useState<number>(3);
  const [newReason, setNewReason] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [isRefreshingRoster, setIsRefreshingRoster] = useState(false);

  if (!isOpen) return null;

  const currentEnemyHero = heroes.find((h) => h.key === selectedEnemyKey);
  const activeMatchups: CounterMatchup[] =
    overrides[selectedEnemyKey] ?? currentEnemyHero?.counteredBy ?? [];

  const handleAddMatchup = () => {
    if (!newReason.trim()) {
      setFormError('กรุณากรอกเหตุผลการแก้ทางเป็นภาษาไทยก่อนเพิ่มรายการ');
      return;
    }
    setFormError('');
    const filtered = activeMatchups.filter((m) => m.key !== newCounterKey);
    const updatedList: CounterMatchup[] = [
      { key: newCounterKey, score: newScore, reason: newReason.trim() },
      ...filtered,
    ];
    setOverrides((prev) => ({
      ...prev,
      [selectedEnemyKey]: updatedList,
    }));
    setNewReason('');
  };

  const handleRemoveMatchup = (counterKey: string) => {
    const updatedList = activeMatchups.filter((m) => m.key !== counterKey);
    setOverrides((prev) => ({
      ...prev,
      [selectedEnemyKey]: updatedList,
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedAppId = appId.trim();
    if (!/^\d{1,10}$/.test(cleanedAppId)) {
      setFormError('รหัส Steam App ID ต้องเป็นตัวเลข 1-10 หลักเท่านั้น (ค่าเริ่มต้น 2357570)');
      return;
    }
    setFormError('');
    await onSaveAndSync({
      appId: cleanedAppId,
      pollingMinutes,
      customOverrides: overrides,
    });
  };

  const handleRosterRefreshClick = async () => {
    setIsRefreshingRoster(true);
    try {
      await onRefreshHeroes();
    } finally {
      setIsRefreshingRoster(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#E2E8F0] shadow-xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3.5">
          <div>
            <h2 id="admin-modal-title" className="text-base sm:text-lg font-bold text-[#1E293B]">
              อัปเดตแพตช์และจัดการข้อมูล SEA Meta
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              ตรวจสอบแพตช์ล่าสุดเมื่อ {patch.fetchedAtThai}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างจัดการข้อมูล"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-[#1E293B] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-5">
          {/* Steam Patch Sync Settings */}
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-3.5">
            <h3 className="text-sm font-bold text-[#1E293B]">
              ตั้งค่าการซิงค์แพตช์เรียลไทม์ (Steam News API)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="steam-appid-input"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  รหัสเกมบน Steam (App ID)
                </label>
                <input
                  id="steam-appid-input"
                  type="text"
                  inputMode="numeric"
                  value={appId}
                  onChange={(e) => setAppId(e.target.value)}
                  placeholder="2357570"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#1E293B] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  ค่าเริ่มต้นของ Overwatch 2 คือ 2357570
                </p>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-600 mb-1">
                  ความถี่การซิงค์อัตโนมัติ (Auto-Sync)
                </span>
                <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="เลือกความถี่การซิงค์">
                  {POLLING_OPTIONS.map((mins) => {
                    const active = pollingMinutes === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setPollingMinutes(mins)}
                        className={`py-2 px-1 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#60A5FA] text-white'
                            : 'bg-white text-slate-600 border border-[#E2E8F0] hover:bg-slate-100'
                        }`}
                      >
                        {mins} นาที
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-600">
              <span>
                รายชื่อฮีโร่ที่โหลด: <strong className="tabular-nums">{heroes.length}</strong> ตัว{' '}
                ({liveApiSynced ? 'ซิงค์ OverFast API แล้ว' : 'ใช้ข้อมูลพื้นฐาน SEA Meta'})
              </span>
              <button
                type="button"
                onClick={handleRosterRefreshClick}
                disabled={isRefreshingRoster}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1E293B] hover:bg-slate-100 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRefreshingRoster ? 'animate-spin' : ''}`} />
                อัปเดตรายชื่อฮีโร่
              </button>
            </div>
          </div>

          {/* Custom SEA Meta Counter Overrides */}
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#1E293B]">
                ปรับแต่งตัวแก้ทางเฉพาะทีม (Custom Counter Override)
              </h3>
              <button
                type="button"
                onClick={() => {
                  setOverrides({});
                  onResetOverrides();
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-rose-600"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                รีเซ็ตเป็นค่าเริ่มต้น
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="override-enemy-select"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  เลือกฮีโร่ฝั่งตรงข้ามที่ต้องการแก้ไข
                </label>
                <select
                  id="override-enemy-select"
                  value={selectedEnemyKey}
                  onChange={(e) => setSelectedEnemyKey(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
                >
                  {heroes.map((h) => (
                    <option key={h.key} value={h.key}>
                      {h.name} ({h.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="override-counter-select"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  เพิ่มฮีโร่ตัวแก้ทาง
                </label>
                <div className="flex gap-2">
                  <select
                    id="override-counter-select"
                    value={newCounterKey}
                    onChange={(e) => setNewCounterKey(e.target.value)}
                    className="flex-1 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
                  >
                    {heroes.map((h) => (
                      <option key={h.key} value={h.key}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="ระดับความได้เปรียบ"
                    value={newScore}
                    onChange={(e) => setNewScore(Number(e.target.value))}
                    className="w-24 rounded-xl border border-[#E2E8F0] bg-white px-2 py-2 text-xs font-semibold text-[#1E293B]"
                  >
                    <option value={3}>แก้ทางหนัก (3)</option>
                    <option value={2}>ได้เปรียบ (2)</option>
                    <option value={1}>พอใช้ได้ (1)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                placeholder="ระบุเหตุผลการแก้ทาง (เช่น ลำแสงทะลุ Matrix ได้ 100%)"
                aria-label="เหตุผลการแก้ทาง"
                className="flex-1 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#60A5FA]"
              />
              <button
                type="button"
                onClick={handleAddMatchup}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-700 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                เพิ่มตัวแก้ทาง
              </button>
            </div>

            <div className="space-y-1.5 max-h-36 overflow-y-auto pt-1">
              {activeMatchups.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  ยังไม่มีตัวแก้ทางสำหรับฮีโร่นี้
                </p>
              ) : (
                activeMatchups.map((item) => {
                  const targetHero = heroes.find((h) => h.key === item.key);
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white border border-[#E2E8F0] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-[#1E293B]">
                          {targetHero?.name || item.key}
                        </span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="text-slate-600">{item.reason}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveMatchup(item.key)}
                        aria-label={`ลบ ${targetHero?.name || item.key}`}
                        className="shrink-0 p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isSyncing}
              className="inline-flex items-center gap-2 rounded-xl bg-[#60A5FA] hover:bg-[#3B82F6] px-5 py-2 text-sm font-bold text-white shadow-xs transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'กำลังซิงค์...' : 'บันทึกและซิงค์ทันที'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
