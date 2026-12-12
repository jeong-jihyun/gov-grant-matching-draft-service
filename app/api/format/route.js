// 신청서 초안 → 표준 제안서 (Vercel AI Gateway, 배포 환경의 OIDC 토큰으로 인증)
import { NextResponse } from 'next/server';
import { getVercelOidcToken } from '@vercel/oidc';
import RULES from '@/lib/proposalRules';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MODEL = process.env.AI_MODEL || 'anthropic/claude-sonnet-5';

export async function POST(req) {
  let input;
  try { input = await req.json(); } catch (e) { return NextResponse.json({ error: '요청을 읽을 수 없어요.' }, { status: 400 }); }
  const paras = Array.isArray(input.paragraphs) ? input.paragraphs.slice(0, 12) : [];
  const size = paras.reduce((n, p) => n + String(p.body || '').length, 0);
  if (!paras.length || size < 50) return NextResponse.json({ error: '초안 내용이 너무 짧아요.' }, { status: 400 });
  if (size > 20000) return NextResponse.json({ error: '초안이 너무 길어요. 2만 자 이내로 줄여 주세요.' }, { status: 400 });

  let token = process.env.AI_GATEWAY_API_KEY || '';
  if (!token) {
    try { token = await getVercelOidcToken(); } catch (e) { return NextResponse.json({ error: 'AI 연결 정보가 없어요. (배포 환경에서만 동작)' }, { status: 503 }); }
  }

  try {
    const res = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 8000,
        temperature: 0.3,
        messages: [
          { role: 'system', content: RULES.systemPrompt() },
          { role: 'user', content: RULES.userPrompt({ grant: input.grant, profile: input.profile, paragraphs: paras }) },
        ],
      }),
    });
    const text = await res.text();
    if (!res.ok) {
      const setup = text.includes('customer_verification_required') || text.includes('credit');
      return NextResponse.json({ error: setup ? 'AI 기능을 준비하는 중이에요. 운영자 설정이 끝나면 쓸 수 있어요.' : 'AI 응답 오류 (' + res.status + ')', detail: text.slice(0, 300) }, { status: 502 });
    }
    const json = JSON.parse(text);
    const content = json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
    const doc = RULES.parseDoc(content);
    return NextResponse.json({ doc, model: MODEL, createdAt: new Date().toISOString() });
  } catch (e) {
    return NextResponse.json({ error: '문서를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.', detail: String(e.message || e).slice(0, 200) }, { status: 502 });
  }
}

// 배포 후 AI 연결 확인용 (아주 짧은 호출, 결과 내용은 돌려주지 않음)
export async function GET(req) {
  if (new URL(req.url).searchParams.get('check') !== '1') return NextResponse.json({ ok: true });
  let token = process.env.AI_GATEWAY_API_KEY || '';
  try { if (!token) token = await getVercelOidcToken(); } catch (e) { return NextResponse.json({ ok: false, step: 'oidc', error: String(e.message || e).slice(0, 160) }); }
  const res = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: 5, messages: [{ role: 'user', content: '답: OK' }] }) });
  const t = await res.text();
  return NextResponse.json({ ok: res.ok, status: res.status, model: MODEL, body: res.ok ? 'ok' : t.slice(0, 300) });
}
