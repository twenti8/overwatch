import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_OVERWATCH_APP_ID,
  formatThaiDate,
  sanitizeHttpUrl,
  sanitizeSteamText,
  transformSteamNewsResponse,
  validateAppId,
} from './steamPatch';

test('validateAppId validates digits and defaults to Overwatch 2 App ID', () => {
  assert.equal(validateAppId(undefined), DEFAULT_OVERWATCH_APP_ID);
  assert.equal(validateAppId(''), DEFAULT_OVERWATCH_APP_ID);
  assert.equal(validateAppId(' 2357570 '), '2357570');
  assert.throws(() => validateAppId('abc123'), /ตัวเลข/);
  assert.throws(() => validateAppId('2357570;DROP'), /ตัวเลข/);
});

test('sanitizeSteamText strips HTML and BBCode cleanly', () => {
  const raw =
    '[b]Patch Notes[/b][img src="{STEAM_CLAN_IMAGE}/443/abc.png"]<br>[img]https://example.com/img.png[/img][url=https://overwatch.blizzard.com]อ่านเพิ่มเติม[/url]<p>ปรับสมดุล &amp; แก้บั๊ก</p>';
  const cleaned = sanitizeSteamText(raw);
  assert.equal(cleaned, 'Patch Notes\n\nอ่านเพิ่มเติม\nปรับสมดุล & แก้บั๊ก');
});

test('sanitizeHttpUrl rejects javascript and non-http protocols', () => {
  assert.equal(sanitizeHttpUrl('https://store.steampowered.com/news/1'), 'https://store.steampowered.com/news/1');
  assert.equal(sanitizeHttpUrl('http://example.com/test'), 'http://example.com/test');
  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeHttpUrl('data:text/html,hi'), '');
});

test('transformSteamNewsResponse formats Thai date and builds patch history', () => {
  const payload = {
    appnews: {
      appid: 2357570,
      newsitems: [
        {
          gid: '999',
          title: 'Overwatch 2 Retail Patch Notes – December 2026',
          url: 'https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/999',
          contents: '<p>Hero balance updates for D.Va and Juno.</p>',
          date: 1766304000,
        },
      ],
    },
  };

  const result = transformSteamNewsResponse(payload, '2357570', new Date('2026-12-21T08:00:00Z'));
  assert.equal(result.title, 'Overwatch 2 Retail Patch Notes – December 2026');
  assert.equal(result.appId, '2357570');
  assert.equal(result.history.length, 1);
  assert.equal(result.thaiDate, formatThaiDate(1766304000 * 1000));
  assert.ok(result.fetchedAtThai.includes('เวลา'));
});
