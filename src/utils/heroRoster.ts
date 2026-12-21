import type { Hero, HeroMeta, OverFastHero } from '../types/overwatch';
import { mergeHeroSources } from './counterEngine';

export interface LoadedRosterResult {
  heroes: Hero[];
  metaVersion: string;
  liveApiSynced: boolean;
}

const BASELINE_FALLBACK_HEROES: HeroMeta[] = [
  {
    key: 'dva',
    name: 'D.Va',
    role: 'Tank',
    aliases: ['ดีว่า'],
    portrait: '',
    counteredBy: [
      { key: 'zarya', score: 3, reason: 'ลำแสงเลเซอร์ของ Zarya ทะลุ Defense Matrix ได้ 100%' },
    ],
  },
  {
    key: 'zarya',
    name: 'Zarya',
    role: 'Tank',
    aliases: ['ซาร์ย่า'],
    portrait: '',
    counteredBy: [
      { key: 'reinhardt', score: 3, reason: 'ตั้งโล่กันบีมและเข้าประชิดได้เปรียบ' },
    ],
  },
  {
    key: 'reinhardt',
    name: 'Reinhardt',
    role: 'Tank',
    aliases: ['ไรน์ฮาร์ด'],
    portrait: '',
    counteredBy: [
      { key: 'bastion', score: 3, reason: 'ยิงทำลายโล่ของ Reinhardt แตกอย่างรวดเร็ว' },
    ],
  },
  {
    key: 'bastion',
    name: 'Bastion',
    role: 'Damage',
    aliases: ['บาสเตียน'],
    portrait: '',
    counteredBy: [
      { key: 'ana', score: 3, reason: 'Sleep Dart และ Anti-Heal หยุด Bastion ได้ทันที' },
    ],
  },
  {
    key: 'ana',
    name: 'Ana',
    role: 'Support',
    aliases: ['แอนนา'],
    portrait: '',
    counteredBy: [
      { key: 'kiriko', score: 3, reason: 'Protection Suzu ล้างผล Anti-Heal และ Sleep Dart ได้' },
    ],
  },
  {
    key: 'kiriko',
    name: 'Kiriko',
    role: 'Support',
    aliases: ['คิริโกะ'],
    portrait: '',
    counteredBy: [
      { key: 'tracer', score: 2, reason: 'บีบให้ Kiriko ต้องรีบใช้ Suzu เพื่อเอาตัวรอด' },
    ],
  },
];

export async function loadMergedHeroRoster(): Promise<LoadedRosterResult> {
  let metaHeroes: HeroMeta[] = BASELINE_FALLBACK_HEROES;
  let metaVersion = 'SEA Meta';

  try {
    const metaRes = await fetch(`./meta.json?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (metaRes.ok) {
      const metaJson = (await metaRes.json()) as {
        metaVersion?: string;
        heroes?: HeroMeta[];
      };
      if (Array.isArray(metaJson.heroes) && metaJson.heroes.length > 0) {
        metaHeroes = metaJson.heroes;
      }
      if (metaJson.metaVersion) {
        metaVersion = metaJson.metaVersion;
      }
    }
  } catch {
    // Fallback to BASELINE_FALLBACK_HEROES
  }

  let overfastHeroes: OverFastHero[] = [];
  let liveApiSynced = false;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const liveRes = await fetch('https://overfast-api.tekrop.fr/heroes?locale=en-us', {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (liveRes.ok) {
      const liveJson = (await liveRes.json()) as unknown;
      if (Array.isArray(liveJson)) {
        overfastHeroes = liveJson as OverFastHero[];
        liveApiSynced = true;
      }
    }
  } catch {
    // OverFast optional live sync failure does not block meta.json roster
  }

  return {
    heroes: mergeHeroSources(metaHeroes, overfastHeroes),
    metaVersion,
    liveApiSynced,
  };
}
