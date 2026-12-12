// 임시 진단용: 공고 조회 1건만 천천히 호출해 상태를 본다 (키 값은 돌려주지 않음). 확인 후 삭제.
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function GET() {
  const raw = process.env.KSTARTUP_API_KEY || '';
  const dec = raw.includes('%') ? decodeURIComponent(raw) : raw;
  const out = [];
  for (const withCond of [false, true]) {
    await sleep(1500);
    const q = new URLSearchParams({ serviceKey: dec, page: '1', perPage: '2', returnType: 'json' });
    if (withCond) { q.set('cond[rcrt_prgs_yn::EQ]', 'Y'); }
    const r = await fetch('https://apis.data.go.kr/B552735/kisedKstartupService01/getAnnouncementInformation01?' + q, { cache: 'no-store' });
    const t = await r.text();
    out.push({ withCond, status: r.status, body: t.replace(/\s+/g, ' ').slice(0, 1500) });
  }
  return NextResponse.json(out, { headers: { 'Cache-Control': 'no-store' } });
}
