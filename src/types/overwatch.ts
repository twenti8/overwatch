export type HeroRole = 'Tank' | 'Damage' | 'Support';
export type RoleFilter = 'ทั้งหมด' | HeroRole;

export interface CounterMatchup {
  key: string;
  score: number;
  reason: string;
}

export interface HeroMeta {
  key: string;
  name: string;
  role: HeroRole;
  aliases?: string[];
  portrait: string;
  counteredBy: CounterMatchup[];
}

export interface OverFastHero {
  key: string;
  name: string;
  role: string;
  portrait?: string;
}

export interface Hero extends HeroMeta {
  fromLiveApi?: boolean;
}

export interface CounterReasonDetail {
  enemyKey: string;
  enemyName: string;
  score: number;
  reason: string;
}

export interface CounterRecommendation {
  hero: Hero;
  totalScore: number;
  enemiesCounteredCount: number;
  reasons: CounterReasonDetail[];
}

export interface PatchHistoryItem {
  gid: string;
  title: string;
  date: string;
  thaiDate: string;
  summary: string;
  contents: string;
  url: string;
}

export interface PatchData {
  title: string;
  date: string;
  thaiDate: string;
  summary: string;
  contents: string;
  url: string;
  appId: string;
  fetchedAt: string;
  fetchedAtThai: string;
  history: PatchHistoryItem[];
  isFallback?: boolean;
}

export type SyncIntervalMinutes = 1 | 5 | 15 | 30;

export interface AdminSettings {
  appId: string;
  pollingMinutes: SyncIntervalMinutes;
  customOverrides: Record<string, CounterMatchup[]>;
}
