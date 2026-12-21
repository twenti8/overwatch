import { useEffect, useState, type RefObject } from 'react';
import { Gamepad2, Info, X } from 'lucide-react';
import type { CounterRecommendation, Hero } from '../types/overwatch';
import { HeroPortrait } from './HeroPortrait';

interface CounterRecommendationsProps {
  counterBoxRef: RefObject<HTMLElement | null>;
  selectedEnemies: Hero[];
  recommendations: CounterRecommendation[];
  maxSelected: number;
  onClearSelection: () => void;
}

export function CounterRecommendations({
  counterBoxRef,
  selectedEnemies,
  recommendations,
  maxSelected,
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
    <section
      ref={counterBoxRef}
      aria-label="คำแนะนำตัวแก้ทาง"
      className="mt-6 bg-slate-100 rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 scroll-mt-20"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <Gamepad2 className="h-5 w-5 text-blue-600 shrink-0" aria-hidden="true" />
          <h2 className="text-sm sm:text-base font-bold text-[#1E293B]">
            ควรหยิบตัวอะไรมาแก้ทางดี?
          </h2>
        </div>

        {selectedEnemies.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>
              เลือกฝั่งตรงข้ามแล้ว{' '}
              <strong className="tabular-nums text-[#1E293B]">
                {selectedEnemies.length}/{maxSelected}
              </strong>{' '}
              ตัว
            </span>
            <button
              type="button"
              onClick={onClearSelection}
              className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
            >
              ล้างที่เลือก
            </button>
          </div>
        )}
      </div>

      {selectedEnemies.length === 0 ? (
        <p className="mt-3 text-xs sm:text-sm text-slate-500">
          คลิกเลือกฮีโร่ฝั่งตรงข้ามด้านบน 1 ตัวขึ้นไป เพื่อดูรายชื่อฮีโร่แก้ทางที่แนะนำในแพตช์ล่าสุด
        </p>
      ) : recommendations.length === 0 ? (
        <p className="mt-3 text-xs sm:text-sm text-slate-500">
          ยังไม่มีข้อมูลตัวแก้ทางเฉพาะเจาะจงสำหรับฮีโร่ที่เลือก สามารถเพิ่มได้ในเมนู &ldquo;อัปเดตแพตช์ / จัดการข้อมูล&rdquo;
        </p>
      ) : (
        <>
          <div className="mt-3.5 flex flex-wrap gap-2">
            {recommendations.map((rec) => {
              const isInspected = activeCounterKey === rec.hero.key;
              const isMultiCounter = rec.enemiesCounteredCount >= 2;
              return (
                <button
                  key={rec.hero.key}
                  type="button"
                  onClick={() => toggleCounterDetail(rec.hero.key)}
                  aria-expanded={isInspected}
                  className={`inline-flex items-center gap-2 rounded-full pl-1.5 pr-3.5 py-1.5 text-xs sm:text-sm font-bold border transition-shadow duration-150 cursor-pointer ${
                    isInspected
                      ? 'bg-blue-600 border-blue-700 text-white shadow-sm'
                      : isMultiCounter
                      ? 'bg-blue-100/90 border-blue-200 text-blue-950 hover:bg-blue-200/80'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-blue-300 hover:bg-slate-50'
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
                  {isMultiCounter && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                        isInspected
                          ? 'bg-white/20 text-white'
                          : 'bg-blue-200/80 text-blue-950'
                      }`}
                    >
                      แก้ {rec.enemiesCounteredCount} ตัว
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeRecommendation && (
            <div
              role="region"
              aria-label={`เหตุผลที่ ${activeRecommendation.hero.name} แก้ทางได้`}
              className="mt-4 rounded-xl bg-white border border-[#E2E8F0] p-3.5 sm:p-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2.5 min-w-0">
                  <HeroPortrait
                    src={activeRecommendation.hero.portrait}
                    name={activeRecommendation.hero.name}
                    role={activeRecommendation.hero.role}
                    className="w-8 h-8"
                    roundedClass="rounded-full"
                  />
                  <p className="text-xs sm:text-sm font-bold text-[#1E293B]">
                    ทำไม {activeRecommendation.hero.name} ({activeRecommendation.hero.role}) ถึงแก้ทางได้?
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveCounterKey(null)}
                  aria-label="ปิดคำอธิบายตัวแก้ทาง"
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ul className="mt-2.5 space-y-1.5">
                {activeRecommendation.reasons.map((detail) => (
                  <li key={detail.enemyKey} className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    <span className="font-bold text-[#1E293B]">
                      แก้ทาง {detail.enemyName}:
                    </span>{' '}
                    {detail.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
            <Info className="h-3.5 w-3.5 text-blue-600 shrink-0" aria-hidden="true" />
            <span>คลิกที่ชื่อฮีโร่แก้ทางด้านบนเพื่อดูเหตุผลและวิธีเล่นแก้ทาง</span>
          </p>
        </>
      )}
    </section>
  );
}
