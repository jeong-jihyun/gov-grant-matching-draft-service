// 임시 진단용: 나라장터 검색조건 조회 기능 확인 (키 값은 돌려주지 않음). 확인 후 삭제.
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
const kst = (d = 0) => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString();
const ymdhm = (iso) => iso.slice(0, 16).replace(/[-T:]/g, '');
export async function GET() {
  const raw = process.env.KSTARTUP_API_KEY || '';
  const key = raw.includes('%') ? decodeURIComponent(raw) : raw;
  const base = 'https://apis.data.go.kr/1230000/ad/BidPublicInfoService02/';
  const tries = [
    ['getBidPblancListInfoServcPPSSrch02', { inqryBgnDt: ymdhm(kst(-30)), inqryEndDt: ymdhm(kst(0)), bidNtceNm: '시스템' }],
    ['getBidPblancListInfoServcPPSSrch', { inqryBgnDt: ymdhm(kst(-30)), inqryEndDt: ymdhm(kst(0)), bidNtceNm: '시스템' }],
    ['getBidPblancListInfoServcPPSSrch02', { inqryBgnDt: ymdhm(kst(-7)), inqryEndDt: ymdhm(kst(0)), bidNtceNm: '시스템', prtcptLmtRgnCd: '11' }],
    ['getBidPblancListInfoServc02', { inqryBgnDt: ymdhm(kst(-7)), inqryEndDt: ymdhm(kst(0)) }],
    ['getBidPblancListInfoServc02', { inqryBgnDt: ymdhm(kst(-1)), inqryEndDt: ymdhm(kst(0)) }],
  ];
  const out = [];
  for (const [op, extra] of tries) {
    const q = new URLSearchParams({ serviceKey: key, pageNo: '1', numOfRows: '3', inqryDiv: '1', type: 'json', ...extra });
    const t0 = Date.now();
    try {
      const r = await fetch(base + op + '?' + q, { cache: 'no-store' });
      const t = await r.text();
      let info = t.replace(/\s+/g, ' ').slice(0, 220);
      try { const j = JSON.parse(t); const b = j.response && j.response.body; if (b) { let it = b.items; if (it && !Array.isArray(it)) it = it.item || []; info = { total: b.totalCount, n: (it || []).length, first: it && it[0] ? it[0].bidNtceNm : null, keys: it && it[0] ? Object.keys(it[0]).filter((k) => /rgn|Rgn|Lmt|indstryty|Indstryty|prce|Prce|Amt/.test(k)) : [] }; } } catch (e) {}
      out.push({ op, extra: Object.keys(extra).join(','), status: r.status, ms: Date.now() - t0, info });
    } catch (e) { out.push({ op, error: String(e).slice(0, 120) }); }
  }
  return NextResponse.json(out, { headers: { 'Cache-Control': 'no-store' } });
}
