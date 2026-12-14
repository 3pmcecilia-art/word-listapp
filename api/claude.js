// 앞 모델이 없거나(종료) 안 되면 다음 모델로 넘어감
const MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-sonnet-4-20250514'];

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { prompt, maxTokens = 512 } = req.body;
  let last = { status: 500, error: 'no model' };

  for (const model of MODELS) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (response.ok) return res.json(await response.json());

    const err = await response.json().catch(() => ({}));
    last = { status: response.status, error: err.error?.message || `HTTP ${response.status}` };
    // 키 문제(401/403)는 다른 모델로 바꿔도 소용없음
    if (response.status === 401 || response.status === 403) break;
  }
  return res.status(last.status).json({ error: last.error });
}
