import type { IncomingMessage, ServerResponse } from 'node:http';
import { fetchSteamPatch, validateAppId } from '../lib/steamPatch.js';

interface VercelLikeRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
}

interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (body: unknown) => void;
}

function sendJson(
  res: VercelLikeResponse,
  statusCode: number,
  body: unknown,
  extraHeaders: Record<string, string> = {}
) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  for (const [key, value] of Object.entries(extraHeaders)) {
    res.setHeader(key, value);
  }
  res.statusCode = statusCode;
  res.end(JSON.stringify(body));
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    sendJson(res, 405, {
      error: 'รองรับเฉพาะเมธอด GET และ HEAD เท่านั้น',
    });
    return;
  }

  let appId: string;
  try {
    const rawAppId =
      req.query?.appid ??
      new URL(req.url || '/api/patch', 'http://localhost').searchParams.get('appid');
    appId = validateAppId(rawAppId);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'พารามิเตอร์ appid ไม่ถูกต้อง';
    sendJson(res, 400, { error: message });
    return;
  }

  try {
    const patchData = await fetchSteamPatch(appId);
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (method === 'HEAD') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.statusCode = 200;
      res.end();
      return;
    }

    sendJson(res, 200, patchData);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อข้อมูลแพตช์จาก Steam ได้ในขณะนี้';
    sendJson(res, 502, {
      error: message,
      appId,
    });
  }
}
