// 신청서 초안 → 표준 제안서.
// AI: GEMINI_API_KEY 가 있으면 Google Gemini(무료 등급), 없으면 Vercel AI Gateway(OIDC, 카드 등록 필요).
import { NextResponse } from 'next/server';
import { getVercelOidcToken } from '@vercel/oidc';
import RULES from '@/lib/proposalRules';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const GW_MODEL = process.env.AI_MODEL || 'anthropic/claude-sonnet-5';
// 무료 등급 Flash 계열을 차례로 시도 (없는 모델이면 다음 것)
const GEMINI_MODELS = (process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : []).concat(['gemini-3.5-flash', 'gemini-3-flash', 'gemini-2.5-flash']);
let geminiPick = 0;

async function callGemini(system, user, maxTokens) {
  const key = process.env.GEMINI_API_KEY;
  let last = '', thinkOff = false;
  for (let i = geminiPick; i < GEMINI_MODELS.length; i++) {
    const model = GEMINI_MODELS[i];
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: Object.assign({ temperature: 0.3, maxOutputTokens: maxTokens, responseMimeType: maxTokens > 50 ? 'application/json' : 'text/plain' },
          thinkOff ? {} : { thinkingConfig: model.startsWith('gemini-2') ? { thinkingBudget: 0 } : { thinkingLevel: 'low' } }),
      }),
    });
    const text = await res.text();
    if (res.status === 400 && !thinkOff && /thinking/i.test(text)) { thinkOff = true; i--; continue; } // 생각 설정을 모르는 모델이면 빼고 다시
    if (res.status === 404) { last = text; continue; }
    if (!res.ok) return { ok: false, status: res.status, body: text, model };
    geminiPick = i;
    const j = JSON.parse(text);
    const out = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts || []).map((p) => p.text || '').join('');
    return { ok: true, content: out, model };
  }
  return { ok: false, status: 404, body: last, model: 'gemini' };
}

async function callGateway(system, user, maxTokens) {
  let token = process.env.AI_GATEWAY_API_KEY || '';
  if (!token) token = await getVercelOidcToken();
  const res = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: GW_MODEL, max_tokens: maxTokens, temperature: 0.3, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
  });
  const text = await res.text();
  if (!res.ok) return { ok: false, status: res.status, body: text, model: GW_MODEL };
  const j = JSON.parse(text);
  return { ok: true, content: j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content, model: GW_MODEL };
}

function callAI(system, user, maxTokens) {
  return process.env.GEMINI_API_KEY ? callGemini(system, user, maxTokens) : callGateway(system, user, maxTokens);
}

export async function POST(req) {
  let input;
  try { input = await req.json(); } catch (e) { return NextResponse.json({ error: '요청을 읽을 수 없어요.' }, { status: 400 }); }
  const paras = Array.isArray(input.paragraphs) ? input.paragraphs.slice(0, 12) : [];
  const size = paras.reduce((n, p) => n + String(p.body || '').length, 0);
  if (!paras.length || size < 50) return NextResponse.json({ error: '초안 내용이 너무 짧아요.' }, { status: 400 });
  if (size > 20000) return NextResponse.json({ error: '초안이 너무 길어요. 2만 자 이내로 줄여 주세요.' }, { status: 400 });
  try {
    const r = await callAI(RULES.systemPrompt(), RULES.userPrompt({ grant: input.grant, profile: input.profile, paragraphs: paras }), 8000);
    if (!r.ok) {
      const busy = r.status === 429;
      const setup = /customer_verification_required|credit|API_KEY_INVALID|PERMISSION_DENIED/.test(r.body || '');
      return NextResponse.json({ error: busy ? '지금 AI 사용량이 많아요. 1분 뒤 다시 눌러 주세요.' : setup ? 'AI 기능을 준비하는 중이에요. 운영자 설정이 끝나면 쓸 수 있어요.' : 'AI 응답 오류 (' + r.status + ')', detail: String(r.body || '').slice(0, 300) }, { status: 502 });
    }
    const doc = RULES.parseDoc(r.content);
    return NextResponse.json({ doc, model: r.model, createdAt: new Date().toISOString() });
  } catch (e) {
    return NextResponse.json({ error: '문서를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.', detail: String(e.message || e).slice(0, 200) }, { status: 502 });
  }
}

// 배포 후 AI 연결 확인용 (아주 짧은 호출, 결과 내용은 돌려주지 않음)
export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  if (sp.get('sample') === '1') { // 견본 초안으로 끝까지 만들어 보기 (구성만 돌려줌)
    const Core = (await import('@/lib/core')).default;
    const g = Core.SAMPLE_GRANTS[3];
    const p = { industry: '음식점업', region: '서울', bizYears: 2, employees: 3, repAge: 34, today: '2026-12-12' };
    const paras = Core.fillCommon(Core.draftApplication(p, Object.assign({}, g, { deadline: '2027-01-09' })).paragraphs, { '상호명': '맛나식당', '성명': '홍길동' });
    const t0 = Date.now();
    const r = await callAI(RULES.systemPrompt(), RULES.userPrompt({ grant: g, profile: p, paragraphs: paras }), 8000);
    if (!r.ok) return NextResponse.json({ ok: false, status: r.status, body: String(r.body).slice(0, 300) });
    try { const d = RULES.parseDoc(r.content); return NextResponse.json({ ok: true, ms: Date.now() - t0, model: r.model, title: d.title, sections: d.sections.map((x) => x.no + '.' + x.title + ' (' + x.blocks.length + ')'), notes: d.notes, first: d.sections[0] }); }
    catch (e) { return NextResponse.json({ ok: false, parse: String(e.message), len: (r.content || '').length, tail: String(r.content || '').slice(-200) }); }
  }
  if (sp.get('check') !== '1') return NextResponse.json({ ok: true });
  try {
    const r = await callAI('짧게 답한다.', '답: OK', 20);
    return NextResponse.json({ ok: r.ok, provider: process.env.GEMINI_API_KEY ? 'gemini' : 'gateway', model: r.model, status: r.status, body: r.ok ? 'ok' : String(r.body || '').slice(0, 300) });
  } catch (e) { return NextResponse.json({ ok: false, error: String(e.message || e).slice(0, 200) }); }
}
