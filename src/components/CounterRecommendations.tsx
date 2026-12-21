import { useEffect, useState } from 'react';
import { Info, X } from 'lucide-react';
import type { CounterRecommendation, Hero } from '../types/overwatch';
import { HeroPortrait } from './HeroPortrait';

interface CounterRecommendationsProps {
  selectedEnemies: Hero[];
  recommendations: CounterRecommendation[];
  onClearSelection: () => void;
}

export function CounterRecommendations({
  selectedEnemies,
  recommendations,
  onClearSelection,
}: CounterRecommendationsProps) {
  const [activeCounterKey, setActiveCounterKey] = useState<string | null>(null);

  useEffect(() => {
    if (recommendations.length === 0) {
      setActiveCounterKey(null);
      return;
    }
    const stillExists = recommendations.some((r) => r.hero.key === activeCounterKey);
    if (!stillExists) {
      setActiveCounterKey(null);
    }
  }, [recommendations, activeCounterKey]);

  const activeRecommendation = recommendations.find(
    (r) => r.hero.key === activeCounterKey
  );

  const toggleCounterDetail = (key: string) => {
    setActiveCounterKey((prev) => (prev === key ? null : key));
  };

  return (
    <>
      {/* Desktop Counter Recommendation Box */}
      <section
        aria-label="คำแนะนำตัวแก้ทาง"
        className="hidden md:block mt-6 rounded-2xl bg-[#F1F5F9] border border-[#E2E8F0] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#1E293B]">
            🎮 ควรหยิบตัวอะไรมาแก้ทางดี?
          </h2>
          {selectedEnemies.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span>
                เลือกฝั่งตรงข้ามแล้ว <strong className="tabular-nums">{selectedEnemies.length}</strong> ตัว
              </span>
              <button
                type="button"
                onClick={onClearSelection}
                className="rounded-lg bg-white border border-[#E2E8F0] px-2.5 py-1 font-semibold text-slate-600 hover:text-rose-600 hover:border-rose-200 transition-colors"
              >
                ล้างที่เลือก
              </button>
            </div>
          )}
        </div>

        {selectedEnemies.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            คลิกเลือกฮีโร่ฝั่งตรงข้ามด้านบน 1 ตัวขึ้นไป เพื่อดูรายชื่อฮีโร่แก้ทางที่แนะนำในแพตช์ล่าสุด
          </p>
        ) : recommendations.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            ยังไม่มีข้อมูลตัวแก้ทางเฉพาะเจาะจงสำหรับฮีโร่ที่เลือก สามารถเพิ่มได้ในเมนู &ldquo;อัปเดตแพตช์ / จัดการข้อมูล&rdquo;
          </p>
        ) : (
          <>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {recommendations.map((rec) => {
                const isInspected = activeCounterKey === rec.hero.key;
                return (
                  <button
                    key={rec.hero.key}
                    type="button"
                    onClick={() => toggleCounterDetail(rec.hero.key)}
                    aria-expanded={isInspected}
                    className={`inline-flex items-center gap-2 rounded-full pl-1.5 pr-3.5 py-1.5 text-sm font-bold text-white border transition-all duration-150 cursor-pointer [text-shadow:0_1px_1px_rgba(15,23,42,0.22)] ${
                      isInspected
                        ? 'bg-[#60A5FA] border-[#3B82F6] ring-2 ring-[#3B82F6]/30 shadow-sm'
                        : 'bg-[#93C5FD] border-[#60A5FA]/70 hover:bg-[#60A5FA]'
                    }`}
                  >
                    <HeroPortrait
                      src={rec.hero.portrait}
                      name={rec.hero.name}
                      role={rec.hero.role}
                      className="w-6 h-6"
                      roundedClass="rounded-full"
                    />
                    <span className="whitespace-nowrap">{rec.hero.name}</span>
                    {selectedEnemies.length > 1 && rec.enemiesCounteredCount > 1 && (
                      <span className="rounded-full bg-white/25 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums">
                        แก้ {rec.enemiesCounteredCount} ตัว
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {activeRecommendation ? (
              <div
                role="region"
                aria-label={`เหตุผลที่ ${activeRecommendation.hero.name} แก้ทางได้`}
                className="mt-4 rounded-xl bg-white border border-[#E2E8F0] p-4 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <HeroPortrait
                      src={activeRecommendation.hero.portrait}
                      name={activeRecommendation.hero.name}
                      role={activeRecommendation.hero.role}
                      className="w-8 h-8"
                      roundedClass="rounded-full"
                    />
                    <div>
                      <p className="text-sm font-bold text-[#1E293B]">
                        ทำไม {activeRecommendation.hero.name} ({activeRecommendation.hero.role}) ถึงแก้ทางได้?
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveCounterKey(null)}
                    aria-label="ปิดคำอธิบายตัวแก้ทาง"
                    className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <ul className="mt-2.5 space-y-1.5">
                  {activeRecommendation.reasons.map((detail) => (
                    <li key={detail.enemyKey} className="text-sm text-slate-700 leading-relaxed">
                      <span className="font-bold text-[#1E293B]">
                        แก้ทาง {detail.enemyName}:
                      </span>{' '}
                      {detail.reason}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Info className="h-3.5 w-3.5 text-[#60A5FA]" />
                คลิกที่ชื่อฮีโร่แก้ทางด้านบนเพื่อดูเหตุผลและวิธีเล่นแก้ทาง
              </p>
            )}
          </>
        )}
      </section>

      {/* Mobile Sticky Bottom Counter Drawer (< 768px) */}
      {selectedEnemies.length > 0 && (
        <aside
          aria-label="สรุปตัวแก้ทางบนมือถือ"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 shadow-lg p-3"
        >
          {/* Selected enemy thumbnails + clear button */}
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
              <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap shrink-0">
                ศัตรู ({selectedEnemies.length}):
              </span>
              {selectedEnemies.map((enemy) => (
                <div
                  key={enemy.key}
                  className="shrink-0 rounded-full border border-[#60A5FA] p-0.5 bg-white"
                  title={enemy.name}
                >
                  <HeroPortrait
                    src={enemy.portrait}
                    name={enemy.name}
                    role={enemy.role}
                    className="w-6 h-6"
                    roundedClass="rounded-full"
                  />
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={onClearSelection}
              className="shrink-0 rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 whitespace-nowrap"
            >
              ล้างที่เลือก
            </button>
          </div>

          <p className="text-xs font-bold text-[#1E293B] mb-1.5">
            🎮 ควรหยิบตัวอะไรมาแก้ทางดี?
          </p>

          {activeRecommendation && (
            <div className="mb-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 text-xs">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-bold text-[#1E293B]">
                  {activeRecommendation.hero.name} ({activeRecommendation.hero.role})
                </span>
                <button
                  type="button"
                  onClick={() => setActiveCounterKey(null)}
                  aria-label="ซ่อนคำอธิบาย"
                  className="p-0.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <ul className="space-y-1 text-[11px] text-slate-700">
                {activeRecommendation.reasons.map((detail) => (
                  <li key={detail.enemyKey}>
                    <strong className="text-[#1E293B]">{detail.enemyName}:</strong> {detail.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {recommendations.length === 0 ? (
            <p className="text-xs text-slate-500 py-1">
              ยังไม่มีข้อมูลตัวแก้ทางสำหรับตัวละครที่เลือก
            </p>
          ) : (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {recommendations.map((rec) => {
                const isInspected = activeCounterKey === rec.hero.key;
                return (
                  <button
                    key={rec.hero.key}
                    type="button"
                    onClick={() => toggleCounterDetail(rec.hero.key)}
                    className={`inline-flex items-center gap-1.5 rounded-full pl-1 pr-2.5 py-1 text-xs font-bold text-white border shrink-0 transition-colors [text-shadow:0_1px_1px_rgba(15,23,42,0.22)] ${
                      isInspected
                        ? 'bg-[#60A5FA] border-[#3B82F6] ring-2 ring-[#3B82F6]/30'
                        : 'bg-[#93C5FD] border-[#60A5FA]/70'
                    }`}
                  >
                    <HeroPortrait
                      src={rec.hero.portrait}
                      name={rec.hero.name}
                      role={rec.hero.role}
                      className="w-6 h-6"
                      roundedClass="rounded-full"
                    />
                    <span className="whitespace-nowrap">{rec.hero.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      )}
    </>
  );
}
