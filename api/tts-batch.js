// 화면 꺼도 듣기: 여러 문장의 구글 음성 + 쉬는 시간(무음)을 mp3 하나로 이어 붙여 돌려줌
// POST { items: [ { t: 'en'|'ko', q: '...' } | { s: 밀리초 } ] }
// 응답 헤더 X-Dur: 각 조각 길이(초)를 쉼표로
const SR = 24000, FRAME_SEC = 576 / SR;
// 24kHz 모노 64kbps 무음 프레임 (구글 음성과 같은 형식, 비트 저장소 안 씀)
const SILENT = Buffer.from('//OExAAAAANIAAAAAExBTUUzLjEwMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', 'base64');
const BR = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const cache = new Map();

function silence(ms) {
  const n = Math.max(1, Math.round(ms / 1000 / FRAME_SEC));
  return Buffer.concat(Array(n).fill(SILENT));
}
// 구글 음성과 같은 형식(MPEG2 L3 24kHz)의 프레임만 골라 냄
function frames(buf) {
  const out = []; let i = 0;
  while (i + 4 <= buf.length) {
    const h = buf.readUInt32BE(i);
    if ((h >>> 21) !== 0x7ff) { i++; continue; }
    const ver = (h >>> 19) & 3, layer = (h >>> 17) & 3, br = (h >>> 12) & 15, sr = (h >>> 10) & 3, pad = (h >>> 9) & 1;
    if (ver !== 2 || layer !== 1 || sr !== 1 || !BR[br]) { i++; continue; }
    const size = Math.floor(72 * BR[br] * 1000 / SR) + pad;
    if (i + size > buf.length) break;
    out.push(buf.subarray(i, i + size)); i += size;
  }
  return out;
}
async function tts(tl, q) {
  const key = tl + '|' + q;
  if (cache.has(key)) return cache.get(key);
  const url = `https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=${tl}&q=${encodeURIComponent(q)}`;
  for (let k = 0; k < 2; k++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (r.ok) {
        const f = frames(Buffer.from(await r.arrayBuffer()));
        if (f.length) { const b = Buffer.concat(f); if (cache.size > 500) cache.clear(); cache.set(key, b); return b; }
      }
    } catch (e) {}
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const items = (req.body && Array.isArray(req.body.items) ? req.body.items : []).slice(0, 120);
  if (!items.length) return res.status(400).end();

  // 동시에 최대 8개씩 받아 오기
  const parts = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const k = next++, it = items[k] || {};
      if (it.q) {
        const q = String(it.q).slice(0, 200), tl = it.t === 'ko' ? 'ko' : 'en';
        parts[k] = (await tts(tl, q)) || silence(300);
      } else {
        parts[k] = silence(Math.min(Number(it.s) || 300, 10000));
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));

  const durs = parts.map(b => (frames(b).length * FRAME_SEC).toFixed(3));
  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('X-Dur', durs.join(','));
  res.setHeader('Access-Control-Expose-Headers', 'X-Dur');
  res.setHeader('Cache-Control', 'no-store');
  res.end(Buffer.concat(parts));
}
