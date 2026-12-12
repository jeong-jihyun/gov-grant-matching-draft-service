// 공고 목록 API: K-Startup 키(KSTARTUP_API_KEY)가 있으면 실제 공고, 없으면 예시 공고를 돌려준다.
import { NextResponse } from 'next/server';
import KS from '@/lib/kstartup';

export const revalidate = 1800; // 30분마다 새로 가져옴
export const preferredRegion = 'icn1';

const BASE = 'https://apis.data.go.kr/B552735/kisedKstartupService01/getAnnouncementInformation01';

function seoulToday() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

async function fetchPage(key, page, withCond, today) {
  const q = new URLSearchParams({ serviceKey: key, page: String(page), perPage: '100', returnType: 'json' });
  if (withCond) {
    q.set('cond[rcrt_prgs_yn::EQ]', 'Y');
    q.set('cond[pbanc_rcpt_end_dt::GTE]', today.replace(/-/g, ''));
  }
  const res = await fetch(BASE + '?' + q.toString(), { next: { revalidate } });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch (e) { throw new Error('응답을 읽을 수 없음 (' + res.status + '): ' + text.slice(0, 120)); }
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
    return NextResponse.json({ source: 'kstartup', fetchedAt: new Date().toISOString(), grants });
  } catch (e) {
    return NextResponse.json({ source: 'sample', error: String(e.message || e), fetchedAt: new Date().toISOString(), grants: null });
  }
}
