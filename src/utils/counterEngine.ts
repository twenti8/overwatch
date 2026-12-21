import type {
  CounterMatchup,
  CounterReasonDetail,
  CounterRecommendation,
  Hero,
  HeroMeta,
  HeroRole,
  OverFastHero,
  RoleFilter,
} from '../types/overwatch';

export function normalizeHeroKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/[:']/g, '')
    .replace(/\s+/g, '-');
}

export function normalizeRole(rawRole: string): HeroRole {
  const lower = rawRole.trim().toLowerCase();
  if (lower === 'tank') return 'Tank';
  if (lower === 'support') return 'Support';
  return 'Damage';
}

export function mergeHeroSources(
  metaHeroes: HeroMeta[],
  overfastHeroes: OverFastHero[]
): Hero[] {
  const heroMap = new Map<string, Hero>();

  for (const meta of metaHeroes) {
    const key = normalizeHeroKey(meta.key);
    heroMap.set(key, {
      ...meta,
      key,
      aliases: meta.aliases || [],
      counteredBy: Array.isArray(meta.counteredBy) ? meta.counteredBy : [],
      fromLiveApi: false,
    });
  }

  for (const live of overfastHeroes) {
    const key = normalizeHeroKey(live.key);
    const existing = heroMap.get(key);
    if (existing) {
      heroMap.set(key, {
        ...existing,
        name: live.name || existing.name,
        role: normalizeRole(live.role || existing.role),
        portrait: live.portrait && live.portrait.startsWith('http') ? live.portrait : existing.portrait,
        fromLiveApi: true,
      });
    } else {
      heroMap.set(key, {
        key,
        name: live.name,
        role: normalizeRole(live.role),
        aliases: [],
        portrait: live.portrait || '',
        counteredBy: [],
        fromLiveApi: true,
      });
    }
  }

  const roleOrder: Record<HeroRole, number> = {
    Tank: 0,
    Damage: 1,
    Support: 2,
  };

  return Array.from(heroMap.values()).sort((a, b) => {
    const roleDiff = roleOrder[a.role] - roleOrder[b.role];
    if (roleDiff !== 0) return roleDiff;
    return a.name.localeCompare(b.name);
  });
}

export function applyCustomCounterOverrides(
  heroes: Hero[],
  overrides: Record<string, CounterMatchup[]>
): Hero[] {
  if (!overrides || Object.keys(overrides).length === 0) {
    return heroes;
  }
  return heroes.map((hero) => {
    const custom = overrides[hero.key];
    if (!Array.isArray(custom) || custom.length === 0) {
      return hero;
    }
    return {
      ...hero,
      counteredBy: custom,
    };
  });
}

export function filterHeroes(
  heroes: Hero[],
  roleFilter: RoleFilter,
  query: string
): Hero[] {
  const normalizedQuery = query.trim().toLowerCase();
  return heroes.filter((hero) => {
    if (roleFilter !== 'ทั้งหมด' && hero.role !== roleFilter) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    if (hero.name.toLowerCase().includes(normalizedQuery)) {
      return true;
    }
    if (hero.key.includes(normalizedQuery)) {
      return true;
    }
    return (hero.aliases || []).some((alias) =>
      alias.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function computeRecommendedCounters(
  selectedEnemyKeys: string[],
  heroes: Hero[],
  limit = 10
): CounterRecommendation[] {
  if (!selectedEnemyKeys.length || !heroes.length) {
    return [];
  }

  const heroByKey = new Map<string, Hero>();
  for (const h of heroes) {
    heroByKey.set(h.key, h);
  }

  const counterScores = new Map<
    string,
    {
      hero: Hero;
      totalScore: number;
      enemyKeysSet: Set<string>;
      reasons: CounterReasonDetail[];
    }
  >();

  const roleFallbackCounters: Record<HeroRole, CounterMatchup[]> = {
    Tank: [
      { key: 'ana', score: 2, reason: 'Biotic Grenade ตัดการฮีลและ Sleep Dart หยุดการบุกของ Tank ฝั่งตรงข้ามได้ชะงัด' },
      { key: 'zenyatta', score: 2, reason: 'Discord Orb ช่วยให้ทีมละลาย Tank เป้าหมายใหญ่ได้เร็วขึ้นมาก' },
      { key: 'reaper', score: 2, reason: 'ลูกซองระยะประชิดกดดัน Tank ในระยะเข้าปะทะได้ดี' },
    ],
    Damage: [
      { key: 'dva', score: 2, reason: 'Defense Matrix ดูดกระสุนและไล่กดดันตัวทำดาเมจจากมุมสูงได้ตลอด' },
      { key: 'winston', score: 2, reason: 'กระโดดเข้าประชิดพร้อม Bubble ตัดพื้นที่ยิงของ Damage ฝั่งตรงข้าม' },
      { key: 'kiriko', score: 2, reason: 'Protection Suzu ช่วยกันเบิร์สดาเมจและช่วยเหลือเพื่อนแนวหลังได้ทันท่วงที' },
    ],
    Support: [
      { key: 'sombra', score: 2, reason: 'ลอบล้วงแนวหลังและ Hack ตัดสกิลช่วยเหลือของ Support ได้อย่างรวดเร็ว' },
      { key: 'tracer', score: 2, reason: 'กดดันแนวหลังต่อเนื่อง บังคับให้ Support ต้องเสียสกิลเอาตัวรอด' },
      { key: 'winston', score: 2, reason: 'กระโดดตัดมุมฮีลด้วย Bubble และไล่จี้ Support ที่ไม่มีสกิลหนี' },
    ],
  };

  for (const rawEnemyKey of selectedEnemyKeys) {
    const enemyKey = normalizeHeroKey(rawEnemyKey);
    const enemyHero = heroByKey.get(enemyKey);
    if (!enemyHero) continue;

    const matchups =
      enemyHero.counteredBy.length > 0
        ? enemyHero.counteredBy
        : roleFallbackCounters[enemyHero.role];

    for (const matchup of matchups) {
      const counterKey = normalizeHeroKey(matchup.key);
      const counterHero = heroByKey.get(counterKey);
      if (!counterHero) continue;

      const existing = counterScores.get(counterKey) || {
        hero: counterHero,
        totalScore: 0,
        enemyKeysSet: new Set<string>(),
        reasons: [],
      };

      existing.totalScore += matchup.score;
      existing.enemyKeysSet.add(enemyKey);
      existing.reasons.push({
        enemyKey,
        enemyName: enemyHero.name,
        score: matchup.score,
        reason: matchup.reason,
      });

      counterScores.set(counterKey, existing);
    }
  }

  const results: CounterRecommendation[] = Array.from(counterScores.values()).map(
    (entry) => ({
      hero: entry.hero,
      totalScore: entry.totalScore,
      enemiesCounteredCount: entry.enemyKeysSet.size,
      reasons: entry.reasons.sort((a, b) => b.score - a.score),
    })
  );

  results.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.enemiesCounteredCount !== a.enemiesCounteredCount) {
      return b.enemiesCounteredCount - a.enemiesCounteredCount;
    }
    return a.hero.name.localeCompare(b.hero.name);
  });

  return results.slice(0, limit);
}
