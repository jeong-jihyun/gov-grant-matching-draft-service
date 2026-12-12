// 임시 진단용: 인증키·주소 형식별 응답 상태만 돌려준다 (키 값은 돌려주지 않음). 확인 후 삭제.
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export async function GET() {
  const raw = process.env.KSTARTUP_API_KEY || '';
  const dec = raw.includes('%') ? decodeURIComponent(raw) : raw;
  const enc = encodeURIComponent(dec);
  const hosts = ['https://apis.data.go.kr/B552735/kisedKstartupService01', 'http://apis.data.go.kr/B552735/kisedKstartupService01'];
  const ops = ['getAnnouncementInformation01', 'getBusinessInformation01'];
  const out = { keyLen: dec.length, keyEndsWithEq: dec.endsWith('=='), results: [] };
  for (const h of hosts) for (const op of ops) for (const [name, k] of [['serviceKey(enc)', enc], ['ServiceKey(enc)', enc]]) {
    const pn = name.startsWith('Service') ? 'ServiceKey' : 'serviceKey';
    const url = `${h}/${op}?${pn}=${k}&page=1&perPage=1&returnType=json`;
    try {
      const r = await fetch(url, { cache: 'no-store' });
      const t = await r.text();
      out.results.push({ host: h.slice(0, 5), op, name, status: r.status, body: t.replace(/\s+/g, ' ').slice(0, 160) });
    } catch (e) { out.results.push({ host: h.slice(0, 5), op, name, error: String(e).slice(0, 120) }); }
  }
  return NextResponse.json(out, { headers: { 'Cache-Control': 'no-store' } });
}
