import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRecommendedCounters,
  filterHeroes,
  mergeHeroSources,
} from './counterEngine';
import type { Hero, HeroMeta } from '../types/overwatch';

const sampleMeta: HeroMeta[] = [
  {
    key: 'dva',
    name: 'D.Va',
    role: 'Tank',
    aliases: ['ดีว่า'],
    portrait: 'https://example.com/dva.png',
    counteredBy: [
      { key: 'zarya', score: 3, reason: 'บีมทะลุ Matrix' },
      { key: 'symmetra', score: 2, reason: 'ชาร์จบีมไว' },
    ],
  },
  {
    key: 'pharah',
    name: 'Pharah',
    role: 'Damage',
    aliases: ['ฟาร่าห์'],
    portrait: 'https://example.com/pharah.png',
    counteredBy: [
      { key: 'soldier-76', score: 3, reason: 'Hitscan ยิงกลางอากาศแม่น' },
      { key: 'dva', score: 2, reason: 'บินชนพร้อมดูดจรวด' },
    ],
  },
  {
    key: 'zarya',
    name: 'Zarya',
    role: 'Tank',
    aliases: ['ซาร์ย่า'],
    portrait: 'https://example.com/zarya.png',
    counteredBy: [],
  },
  {
    key: 'symmetra',
    name: 'Symmetra',
    role: 'Damage',
    aliases: ['ซิมเมทรา'],
    portrait: 'https://example.com/sym.png',
    counteredBy: [],
  },
  {
    key: 'soldier-76',
    name: 'Soldier: 76',
    role: 'Damage',
    aliases: ['โซลเจอร์'],
    portrait: 'https://example.com/s76.png',
    counteredBy: [],
  },
];

test('mergeHeroSources merges OverFast portraits and adds new heroes without duplicates', () => {
  const merged = mergeHeroSources(sampleMeta, [
    { key: 'dva', name: 'D.Va', role: 'tank', portrait: 'https://live.example/dva.png' },
    { key: 'juno', name: 'Juno', role: 'support', portrait: 'https://live.example/juno.png' },
  ]);

  assert.equal(merged.length, 6);
  const dva = merged.find((h) => h.key === 'dva');
  assert.equal(dva?.portrait, 'https://live.example/dva.png');
  assert.equal(dva?.counteredBy.length, 2);
  const juno = merged.find((h) => h.key === 'juno');
  assert.equal(juno?.role, 'Support');
});

test('filterHeroes filters by role and English/Thai search queries', () => {
  const heroes = mergeHeroSources(sampleMeta, []);
  assert.equal(filterHeroes(heroes, 'Tank', '').length, 2);
  assert.equal(filterHeroes(heroes, 'ทั้งหมด', 'ดีว่า').map((h) => h.key).join(','), 'dva');
  assert.equal(filterHeroes(heroes, 'Damage', '76').map((h) => h.key).join(','), 'soldier-76');
});

test('computeRecommendedCounters aggregates scores across multiple selected enemy heroes', () => {
  const heroes: Hero[] = mergeHeroSources(sampleMeta, []);
  const picks = computeRecommendedCounters(['dva', 'pharah'], heroes);
  assert.equal(picks.length, 4);
  assert.equal(picks[0].hero.key, 'soldier-76');
  assert.equal(picks[1].hero.key, 'zarya');
  assert.equal(picks[0].reasons[0].enemyName, 'Pharah');
});

test('computeRecommendedCounters provides role-based fallback for new heroes without explicit matchups', () => {
  const heroes: Hero[] = mergeHeroSources(sampleMeta, [
    { key: 'new-tank', name: 'New Tank', role: 'tank', portrait: '' },
    { key: 'ana', name: 'Ana', role: 'support', portrait: '' },
  ]);
  const picks = computeRecommendedCounters(['new-tank'], heroes);
  assert.ok(picks.some((p) => p.hero.key === 'ana'));
});
