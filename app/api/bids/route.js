// 나라장터 용역 입찰공고 API: 같은 공공데이터포털 키(KSTARTUP_API_KEY 또는 DATA_GO_KR_API_KEY)로 조회.
import { NextResponse } from 'next/server';
import NARA from '@/lib/nara';

export const dynamic = 'force-dynamic';
export const preferredRegion = 'icn1';

const BASE = 'https://apis.data.go.kr/1230000/ad/BidPublicInfoService02/'; // 2026-11 개정 End Point
// 새 버전(Service02)은 기능 이름 뒤에 02가 붙을 수 있어 후보를 차례로 시도하고, 맞는 이름을 기억한다.
const LIST_OP = ['getBidPblancListInfoServc02', 'getBidPblancListInfoServc'];
const REGION_OP = ['getBidPblancListInfoPrtcptPsblRgn02', 'getBidPblancListInfoPrtcptPsblRgn'];

function kst(offsetDays = 0) {
  const d = new Date(Date.now() + 9 * 3600 * 1000 + offsetDays * 86400000);
  return d.toISOString();
}
const ymdhm = (iso) => iso.slice(0, 16).replace(/[-T:]/g, '');

function itemsOf(json) {
  const body = json && json.response && json.response.body;
  if (!body) return { items: [], total: 0 };
  let items = body.items;
  if (items && !Array.isArray(items)) items = items.item || [];
  if (items && !Array.isArray(items)) items = [items];
  return { items: items || [], total: Number(body.totalCount || 0) };
}

async function call(ops, key, page, rows, from, to) {
  let lastErr;
  for (const op of ops) {
    try { const r = await callOne(op, key, page, rows, from, to); if (ops[0] !== op) { ops.splice(ops.indexOf(op), 1); ops.unshift(op); } return r; }
    catch (e) { lastErr = e; if (!String(e.message).includes('NO_OPENAPI_SERVICE')) throw e; }
  }
  throw lastErr;
}

async function callOne(op, key, page, rows, from, to) {
  const q = new URLSearchParams({ serviceKey: key, pageNo: String(page), numOfRows: String(rows), inqryDiv: '1', inqryBgnDt: from, inqryEndDt: to, type: 'json' });
  const res = await fetch(BASE + op + '?' + q.toString(), { cache: 'no-store' });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch (e) { throw new Error(op + ' 응답을 읽을 수 없음 (' + res.status + '): ' + text.replace(/\s+/g, ' ').slice(0, 160)); }
  const head = json.response && json.response.header;
  if (!res.ok || (head && head.resultCode && head.resultCode !== '00')) {
    throw new Error(op + ' 오류 (' + res.status + '): ' + JSON.stringify(head || json).slice(0, 200));
  }
  const out = itemsOf(json);
  if (!out.items.length) out.raw = text.replace(/\s+/g, ' ').slice(0, 600); // 0건일 때 원인 확인용
  return out;
}

export async function GET() {
  const raw = process.env.DATA_GO_KR_API_KEY || process.env.KSTARTUP_API_KEY || '';
  const key = raw.includes('%') ? decodeURIComponent(raw) : raw;
  if (!key) return NextResponse.json({ source: 'none', bids: null, error: '인증키 없음' });

  const from = ymdhm(kst(-14)); // 최근 2주 동안 게시된 공고
  const to = ymdhm(kst(0));
  const today = kst(0).slice(0, 10);
  try {
    const first = await call(LIST_OP, key, 1, 100, from, to);
    const rows = [...first.items];
    const pages = Math.min(6, Math.ceil(first.total / 100));
    for (let p = 2; p <= pages; p++) rows.push(...(await call(LIST_OP, key, p, 100, from, to)).items);

    // 참가 가능 지역 (따로 조회, 실패해도 목록은 보여 줌)
    const regionMap = new Map();
    let regionError = '';
    try {
      const r1 = await call(REGION_OP, key, 1, 500, from, to);
      const rr = [...r1.items];
      const rp = Math.min(4, Math.ceil(r1.total / 500));
      for (let p = 2; p <= rp; p++) rr.push(...(await call(REGION_OP, key, p, 500, from, to)).items);
      rr.forEach((x) => {
        const k = String(x.bidNtceNo || '') + '-' + String(x.bidNtceOrd || '0');
        const name = x.prtcptPsblRgnNm || x.rgnNm || '';
        if (!regionMap.has(k)) regionMap.set(k, []);
        if (name) regionMap.get(k).push(name);
      });
    } catch (e) { regionError = String(e.message || e); }

    const seen = new Map();
    rows.forEach((row) => {
      const k = String(row.bidNtceNo || '') + '-' + String(row.bidNtceOrd || '0');
      const b = NARA.fromNara(row, regionMap.get(k));
      if (!b.deadline || b.deadline < today) return;
      const prev = seen.get(b.bidNo);
      if (!prev || Number(b.bidOrd) > Number(prev.bidOrd)) seen.set(b.bidNo, b); // 같은 공고는 최신 차수만
    });
    const bids = [...seen.values()];
    return NextResponse.json({
      source: 'nara', fetchedAt: new Date().toISOString(), bids, regionError,
      fieldSample: rows[0] ? Object.keys(rows[0]).slice(0, 60) : [],
      rawWhenEmpty: rows.length ? undefined : first.raw,
    }, { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=600' } });
  } catch (e) {
    return NextResponse.json({ source: 'none', bids: null, error: String(e.message || e) }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
