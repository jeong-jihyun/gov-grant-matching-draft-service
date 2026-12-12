// 공고 목록 API: K-Startup 키(KSTARTUP_API_KEY)가 있으면 실제 공고, 없으면 예시 공고를 돌려준다.
import { NextResponse } from 'next/server';
import KS from '@/lib/kstartup';

export const dynamic = 'force-dynamic'; // 오류 결과가 굳어 버리지 않게 요청마다 판단
const revalidate = 1800; // 성공한 공고 목록은 30분 동안 재사용
export const preferredRegion = 'icn1';

// 공공데이터포털 End Point (2026-11 개정: Service02). 공고 조회 기능 이름은 버전에 따라 01/02 둘 다 시도.
const BASE = 'https://apis.data.go.kr/B552735/kisedKstartupService02/';
const OPS = ['getAnnouncementInformation02', 'getAnnouncementInformation01', 'getAnnouncementInformation'];
let opIndex = 0;

function seoulToday() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

let keyParam = 'serviceKey'; // 일부 안내서는 ServiceKey(대문자)를 씀 — 등록 오류면 한 번 바꿔 시도

async function fetchPage(key, page, withCond, today, retried) {
  const q = new URLSearchParams({ [keyParam]: key, page: String(page), perPage: '100', returnType: 'json' });
  if (withCond) {
    q.set('cond[rcrt_prgs_yn::EQ]', 'Y');
    q.set('cond[pbanc_rcpt_end_dt::GTE]', today.replace(/-/g, ''));
  }
  const res = await fetch(BASE + OPS[opIndex] + '?' + q.toString(), { cache: 'no-store' }); // 성공 결과는 아래 Cache-Control로 30분 재사용
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch (e) { throw new Error('응답을 읽을 수 없음 (' + res.status + '): ' + text.slice(0, 120)); }
  if ((res.status === 404 || text.includes('NO_OPENAPI_SERVICE') || text.includes('API not found')) && opIndex < OPS.length - 1) {
    opIndex++;
    return fetchPage(key, page, withCond, today, retried);
  }
  if (!retried && text.includes('SERVICE_KEY_IS_NOT_REGISTERED')) {
    keyParam = keyParam === 'serviceKey' ? 'ServiceKey' : 'serviceKey';
    return fetchPage(key, page, withCond, today, true);
  }
  if (!res.ok || !Array.isArray(json.data)) throw new Error('공고를 받지 못함 (' + res.status + '): ' + text.slice(0, 120));
  return json;
}

async function loadReal(key, today) {
  let withCond = true;
  let first;
  try { first = await fetchPage(key, 1, true, today); } catch (e) { withCond = false; first = await fetchPage(key, 1, false, today); }
  const rows = [...first.data];
  const total = Number(first.totalCount || first.matchCount || rows.length);
  const pages = Math.min(5, Math.ceil(total / 100));
  for (let p = 2; p <= pages; p++) {
    const more = await fetchPage(key, p, withCond, today);
    rows.push(...more.data);
  }
  const seen = new Set();
  return rows.map(KS.fromKStartup).filter((g) => {
    if (!g.deadline || g.deadline < today) return false; // 마감 지난 공고는 빼기
    if (seen.has(g.id)) return false;
    seen.add(g.id);
    return true;
  });
}

export async function GET() {
  const today = seoulToday();
  const raw = process.env.KSTARTUP_API_KEY || '';
  const key = raw.includes('%') ? decodeURIComponent(raw) : raw;
  if (!key) {
    return NextResponse.json({ source: 'sample', fetchedAt: new Date().toISOString(), grants: null });
  }
  try {
    const grants = await loadReal(key, today);
    return NextResponse.json({ source: 'kstartup', fetchedAt: new Date().toISOString(), grants },
      { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=600' } });
  } catch (e) {
    return NextResponse.json({ source: 'sample', error: String(e.message || e), fetchedAt: new Date().toISOString(), grants: null },
      { headers: { 'Cache-Control': 'no-store' } });
  }
}
