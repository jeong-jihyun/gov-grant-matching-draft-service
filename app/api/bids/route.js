// 나라장터 용역 입찰공고 API — 내 조건(검색어·게시 기간 ?days=3|7|14|30)으로 거른 결과만 돌려준다.
// 나라장터는 하루치씩만 조회할 수 있어(입력범위 초과 07) 최근 7일을 날짜별로 동시에 받고,
// 지난 날짜는 하루, 오늘은 30분 동안 서버에 저장해 다시 쓴다. 오류 결과는 저장하지 않는다.
import { NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import NARA from '@/lib/nara';

export const dynamic = 'force-dynamic';
export const preferredRegion = 'icn1';
export const maxDuration = 30;

const BASE = 'https://apis.data.go.kr/1230000/ad/BidPublicInfoService02/'; // 2026-11 개정 End Point
const LIST_OP = 'getBidPblancListInfoServc02';
const REGION_OP = 'getBidPblancListInfoPrtcptPsblRgn02';
const DAY_OPTIONS = [3, 7, 14, 30]; // 공고 올라온 날 기준 조회 기간

const kst = (d = 0) => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString();
const ymdhm = (iso) => iso.slice(0, 16).replace(/[-T:]/g, '');

function getKey() {
  const raw = process.env.DATA_GO_KR_API_KEY || process.env.KSTARTUP_API_KEY || '';
  return raw.includes('%') ? decodeURIComponent(raw) : raw;
}

async function callOne(op, page, rows, from, to) {
  const q = new URLSearchParams({ serviceKey: getKey(), pageNo: String(page), numOfRows: String(rows), inqryDiv: '1', inqryBgnDt: from, inqryEndDt: to, type: 'json' });
  const res = await fetch(BASE + op + '?' + q.toString(), { cache: 'no-store' });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch (e) { throw new Error(op + ' 응답을 읽을 수 없음 (' + res.status + ')'); }
  const errBox = Object.keys(json).find((k) => /ResponseError|OpenAPI_ServiceResponse/i.test(k));
  const head = (json.response && json.response.header) || (errBox && (json[errBox].header || json[errBox].cmmMsgHeader));
  if (!res.ok || errBox || (head && head.resultCode && head.resultCode !== '00')) {
    throw new Error(op + ' 오류 (' + res.status + '): ' + JSON.stringify(head || {}).slice(0, 160));
  }
  const body = json.response && json.response.body;
  let items = body && body.items;
  if (items && !Array.isArray(items)) items = items.item || [];
  if (items && !Array.isArray(items)) items = [items];
  return { items: items || [], total: Number((body && body.totalCount) || 0) };
}

// 하루치 전체: 한 번에 999건, 거절되면 100건씩 동시에
async function fetchDay(op, day, isToday) {
  const from = day + '0000';
  const to = isToday ? ymdhm(kst(0)) : day + '2359';
  let first;
  try { first = await callOne(op, 1, 999, from, to); } catch (e) {
    if (!String(e.message).includes('"07"')) throw e;
    first = await callOne(op, 1, 100, from, to);
    const pages = Math.min(8, Math.ceil(first.total / 100));
    const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => callOne(op, i + 2, 100, from, to)));
    return [...first.items, ...rest.flatMap((r) => r.items)];
  }
  return first.items;
}

const KEEP = ['bidNtceNo', 'bidNtceOrd', 'bidNtceNm', 'ntceInsttNm', 'dminsttNm', 'bidClseDt', 'bidNtceDt', 'opengDt',
  'presmptPrce', 'asignBdgtAmt', 'bidNtceDtlUrl', 'bidNtceUrl', 'cntrctCnclsMthdNm', 'srvceDivNm', 'bidPrtcptLmtYn'];

// 날짜별 저장 (오류는 throw → 저장되지 않음)
function cachedDay(op, day, isToday) {
  return unstable_cache(async () => {
    const items = await fetchDay(op, day, isToday);
    if (op === REGION_OP) {
      return items.map((x) => [String(x.bidNtceNo || '') + '-' + String(x.bidNtceOrd || '0'), x.prtcptPsblRgnNm || x.rgnNm || '']);
    }
    return items.map((x) => Object.fromEntries(KEEP.filter((k) => x[k] !== undefined).map((k) => [k, x[k]])));
  }, ['nara-v2', op, day, isToday ? 'today' : 'past'], { revalidate: isToday ? 1800 : 86400 })();
}

export async function GET(req) {
  if (!getKey()) return NextResponse.json({ source: 'none', bids: null, error: '인증키 없음' });
  const url = new URL(req.url);
  const words = (url.searchParams.get('kw') || '').split(',').map((w) => w.trim()).filter(Boolean).slice(0, 20);
  const today = kst(0).slice(0, 10);
  const n = DAY_OPTIONS.includes(Number(url.searchParams.get('days'))) ? Number(url.searchParams.get('days')) : 7;
  const days = Array.from({ length: n }, (_, d) => kst(-d).slice(0, 10).replace(/-/g, ''));

  try {
    const [lists, regions] = await Promise.all([
      Promise.all(days.map((day, i) => cachedDay(LIST_OP, day, i === 0))),
      Promise.all(days.map((day, i) => cachedDay(REGION_OP, day, i === 0).catch(() => []))),
    ]);
    const regionMap = new Map();
    regions.flat().forEach(([k, name]) => { if (!regionMap.has(k)) regionMap.set(k, []); if (name) regionMap.get(k).push(name); });

    const seen = new Map();
    let total = 0;
    lists.flat().forEach((row) => {
      const k = String(row.bidNtceNo || '') + '-' + String(row.bidNtceOrd || '0');
      const b = NARA.fromNara(row, regionMap.get(k));
      if (!b.deadline || b.deadline < today) return;
      total++;
      if (words.length && !NARA.matchKeywords(b, words)) return;
      const prev = seen.get(b.bidNo);
      if (!prev || Number(b.bidOrd) > Number(prev.bidOrd)) seen.set(b.bidNo, b); // 같은 공고는 최신 차수만
    });
    return NextResponse.json({ source: 'nara', fetchedAt: new Date().toISOString(), days: n, total, filtered: words.length > 0, bids: [...seen.values()] },
      { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=600' } });
  } catch (e) {
    return NextResponse.json({ source: 'none', bids: null, error: String(e.message || e) }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
