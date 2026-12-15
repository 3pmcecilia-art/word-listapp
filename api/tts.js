// 화면 꺼도 듣기용 음성(mp3). 구글 번역 음성을 받아 그대로 돌려줌
// GET /api/tts?tl=en&q=Hello
export default async function handler(req, res) {
  const tl = /^(en|ko|en-GB|en-AU)$/.test(req.query.tl) ? req.query.tl : 'en';
  const q = String(req.query.q || '').slice(0, 200);
  if (!q.trim()) return res.status(400).end();

  const url = `https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=${tl}&q=${encodeURIComponent(q)}`;
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) return res.status(r.status).end();
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    // 같은 단어는 다시 받지 않게 오래 저장
    res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
    res.end(buf);
  } catch (e) {
    res.status(502).end();
  }
}
