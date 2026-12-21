export interface PatchHistoryItem {
  gid: string;
  title: string;
  date: string;
  thaiDate: string;
  summary: string;
  contents: string;
  url: string;
}

export interface PatchResponse {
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
}

interface SteamNewsItem {
  gid?: string;
  title?: string;
  url?: string;
  contents?: string;
  date?: number;
}

interface SteamNewsPayload {
  appnews?: {
    appid?: number;
    newsitems?: SteamNewsItem[];
  };
}

export const DEFAULT_OVERWATCH_APP_ID = '2357570';

export function validateAppId(raw?: string | string[] | null): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) {
    return DEFAULT_OVERWATCH_APP_ID;
  }
  const trimmed = value.trim();
  if (!/^\d{1,10}$/.test(trimmed)) {
    throw new Error('รหัส App ID ต้องเป็นตัวเลขเท่านั้น');
  }
  return trimmed;
}

export function sanitizeHttpUrl(rawUrl?: string | null): string {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return '';
  }
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeSteamText(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') {
    return '';
  }

  let text = raw
    // Remove Steam BBCode image/video/preview tags (paired and self-closing)
    .replace(/\[img\][\s\S]*?\[\/img\]/gi, '')
    .replace(/\[img\s+[^\]]*\]/gi, '\n')
    .replace(/\[previewyoutube=[^\]]*\][\s\S]*?\[\/previewyoutube\]/gi, '')
    // Convert [url=...]label[/url] to label
    .replace(/\[url=[^\]]*\]([\s\S]*?)\[\/url\]/gi, '$1')
    .replace(/\[url\]([\s\S]*?)\[\/url\]/gi, '$1')
    // Replace list items with bullet points
    .replace(/\[\*\]/g, '• ')
    // Strip remaining BBCode tags (including attributes with URLs/braces)
    .replace(/\[\/?[a-z0-9*_=:"'\s{}/.?&-]+\]/gi, '')
    // Convert block HTML tags to line breaks before stripping HTML
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<(p|div|h[1-6]|tr)[^>]*>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    // Strip HTML tags
    .replace(/<[^>]+>/g, '');

  // Decode common HTML entities
  text = text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");

  // Normalize excessive blank lines and trailing whitespace per line
  return text
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function formatThaiDate(dateInput: Date | number | string): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return 'ไม่ทราบวันที่';
  }
  return new Intl.DateTimeFormat('th-TH', {
    timeZone: 'Asia/Bangkok',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatThaiDateTime(dateInput: Date | number | string): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return 'ไม่ทราบเวลา';
  }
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

function buildSummary(cleanText: string): string {
  if (!cleanText) {
    return 'อัปเดตข่าวสารและบันทึกการปรับสมดุลล่าสุดจากประกาศทางการบน Steam';
  }
  const singleLine = cleanText.replace(/\s+/g, ' ').trim();
  if (singleLine.length <= 220) {
    return singleLine;
  }
  return `${singleLine.slice(0, 217).trim()}...`;
}

export function transformSteamNewsResponse(
  payload: unknown,
  appId: string,
  now: Date = new Date()
): PatchResponse {
  const typed = payload as SteamNewsPayload | null;
  const items = typed?.appnews?.newsitems;
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('ไม่พบข้อมูลข่าวสารแพตช์จาก Steam สำหรับ App ID นี้');
  }

  const history: PatchHistoryItem[] = items.map((item, index) => {
    const unixSeconds = typeof item.date === 'number' ? item.date : 0;
    const itemDate = unixSeconds > 0 ? new Date(unixSeconds * 1000) : now;
    const cleanContents = sanitizeSteamText(item.contents);
    const cleanTitle = sanitizeSteamText(item.title) || `อัปเดตแพตช์ #${index + 1}`;
    return {
      gid: String(item.gid || `${appId}-${index}`),
      title: cleanTitle,
      date: itemDate.toISOString(),
      thaiDate: formatThaiDate(itemDate),
      summary: buildSummary(cleanContents),
      contents: cleanContents || cleanTitle,
      url: sanitizeHttpUrl(item.url),
    };
  });

  const latest = history[0];
  return {
    title: latest.title,
    date: latest.date,
    thaiDate: latest.thaiDate,
    summary: latest.summary,
    contents: latest.contents,
    url: latest.url,
    appId,
    fetchedAt: now.toISOString(),
    fetchedAtThai: formatThaiDateTime(now),
    history,
  };
}

export async function fetchSteamPatch(appId: string): Promise<PatchResponse> {
  const validAppId = validateAppId(appId);
  const endpoint = `https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${validAppId}&count=5&feeds=steam_community_announcements`;

  const response = await fetch(endpoint, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'User-Agent': 'OW2-Meta-Thai-Tracker/1.0',
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Steam API ตอบกลับสถานะ HTTP ${response.status}`);
  }

  const json = (await response.json()) as unknown;
  return transformSteamNewsResponse(json, validAppId, new Date());
}
