'use strict';
// K-Startup(창업진흥원) 지원사업 공고 → 알맞춤 공고 형식으로 바꾸기. 순수 함수 (node 시험 공용).
// 판정할 수 있는 칸: 지원 지역(supt_regin), 창업 기간(biz_enyy), 대상 연령(biz_trgt_age), 접수 마감(pbanc_rcpt_end_dt).
// 업종·직원 수는 API에 칸이 없어 '공고문에서 확인'으로 남긴다.

var REGION_MAP = {
  '서울': '서울', '서울특별시': '서울', '부산': '부산', '부산광역시': '부산', '대구': '대구', '대구광역시': '대구',
  '인천': '인천', '인천광역시': '인천', '광주': '광주', '광주광역시': '광주', '대전': '대전', '대전광역시': '대전',
  '울산': '울산', '울산광역시': '울산', '세종': '세종', '세종특별자치시': '세종', '경기': '경기', '경기도': '경기',
  '강원': '강원', '강원도': '강원', '강원특별자치도': '강원', '충북': '충북', '충청북도': '충북', '충남': '충남', '충청남도': '충남',
  '전북': '전북', '전라북도': '전북', '전북특별자치도': '전북', '전남': '전남', '전라남도': '전남',
  '경북': '경북', '경상북도': '경북', '경남': '경남', '경상남도': '경남', '제주': '제주', '제주특별자치도': '제주'
};

function tokens(s) {
  return String(s || '').split(/[,·\/]/).map(function (t) { return t.trim(); }).filter(Boolean);
}

function toIso(d) {
  var m = /^(\d{4})-?(\d{2})-?(\d{2})/.exec(String(d || '').trim());
  return m ? m[1] + '-' + m[2] + '-' + m[3] : '';
}

// 지원 지역: '전국'이면 제한 없음
function parseRegions(s) {
  var list = tokens(s);
  if (!list.length) return { regions: [], known: false };
  if (list.some(function (t) { return t.indexOf('전국') >= 0; })) return { regions: [], known: true };
  var out = [];
  list.forEach(function (t) { var k = REGION_MAP[t] || REGION_MAP[t.replace(/\s/g, '')]; if (k && out.indexOf(k) < 0) out.push(k); });
  return { regions: out, known: out.length > 0 };
}

// 창업 기간 구간 (K-Startup 표기: 예비창업자, 1년미만, 2년미만, 3년미만, 5년미만, 7년미만, 10년미만, 10년이상 …)
var LOWER = { 1: 0, 2: 1, 3: 2, 5: 3, 7: 5, 10: 7 };
function parseBizEnyy(s) {
  var list = tokens(s);
  if (!list.length) return { known: false };
  var min = Infinity, maxLt = -Infinity, open = false, ok = 0;
  list.forEach(function (t) {
    var x = t.replace(/\s/g, '');
    if (/예비/.test(x)) { min = Math.min(min, 0); maxLt = Math.max(maxLt, 0.000001); ok++; return; }
    if (/전체|제한없음/.test(x)) { min = 0; open = true; ok++; return; }
    var lt = /(\d+)년미만/.exec(x);
    if (lt) { var n = +lt[1]; min = Math.min(min, LOWER[n] !== undefined ? LOWER[n] : 0); maxLt = Math.max(maxLt, n); ok++; return; }
    var ge = /(\d+)년이상/.exec(x);
    if (ge) { min = Math.min(min, +ge[1]); open = true; ok++; }
  });
  if (!ok) return { known: false };
  var r = { known: true };
  if (min > 0 && isFinite(min)) r.minBizYears = min;
  if (!open && isFinite(maxLt) && maxLt > 0) {
    if (maxLt < 0.001) r.maxBizYears = 0; else r.maxBizYearsLt = maxLt;
  }
  return r;
}

// 대상 연령 (예: 만 20세 미만, 만 20세 이상 ~ 만 39세 이하, 만 40세 이상, 전체)
function parseAge(s) {
  var raw = String(s || '');
  var parts = raw.split(/,/).map(function (t) { return t.replace(/\s/g, ''); }).filter(Boolean);
  if (!parts.length) return { known: false };
  var lo = Infinity, hi = -Infinity, ok = 0;
  parts.forEach(function (x) {
    if (/전체|제한없음/.test(x)) { lo = 0; hi = 200; ok++; return; }
    var range = /만?(\d+)세이상~만?(\d+)세이하/.exec(x);
    if (range) { lo = Math.min(lo, +range[1]); hi = Math.max(hi, +range[2]); ok++; return; }
    var under = /만?(\d+)세미만/.exec(x);
    if (under) { lo = Math.min(lo, 0); hi = Math.max(hi, +under[1] - 1); ok++; return; }
    var over = /만?(\d+)세이상/.exec(x);
    if (over) { lo = Math.min(lo, +over[1]); hi = Math.max(hi, 200); ok++; }
  });
  if (!ok) return { known: false };
  var r = { known: true };
  if (lo > 15) r.minRepAge = lo;
  if (hi < 100) r.maxRepAge = hi;
  return r;
}

function clean(s, max) {
  var t = String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return max && t.length > max ? t.slice(0, max - 1) + '…' : t;
}

function fromKStartup(row) {
  var reg = parseRegions(row.supt_regin);
  var biz = parseBizEnyy(row.biz_enyy);
  var age = parseAge(row.biz_trgt_age);
  var unknown = ['업종·직원 수 조건은 공고문에서 확인'];
  if (!reg.known) unknown.push('지원 지역은 공고문에서 확인');
  if (!biz.known) unknown.push('창업 기간은 공고문에서 확인');
  if (!age.known) unknown.push('대표 나이 조건은 공고문에서 확인');
  var g = {
    id: 'K' + String(row.pbanc_sn || row.id || ''),
    name: clean(row.biz_pbanc_nm || row.intg_pbanc_biz_nm, 120) || '이름 없는 공고',
    agency: clean(row.pbanc_ntrp_nm || row.sprv_inst || row.biz_prch_dprt_nm, 60) || '기관 정보 없음',
    industries: [],
    regions: reg.regions,
    deadline: toIso(row.pbanc_rcpt_end_dt),
    start: toIso(row.pbanc_rcpt_bgng_dt),
    focus: clean(row.supt_biz_clsfc, 40) || '지원사업',
    target: clean(row.aply_trgt, 80),
    targetDetail: clean(row.aply_trgt_ctnt, 300),
    regionText: clean(row.supt_regin, 60),
    bizText: clean(row.biz_enyy, 80),
    ageText: clean(row.biz_trgt_age, 80),
    summary: clean(row.pbanc_ctnt, 400),
    url: /^https?:\/\//.test(String(row.detl_pg_url || '')) ? String(row.detl_pg_url) : '',
    source: 'K-Startup',
    real: true,
    unknown: unknown
  };
  ['minBizYears', 'maxBizYears', 'maxBizYearsLt'].forEach(function (k) { if (biz[k] !== undefined) g[k] = biz[k]; });
  ['minRepAge', 'maxRepAge'].forEach(function (k) { if (age[k] !== undefined) g[k] = age[k]; });
  return g;
}

module.exports = { fromKStartup: fromKStartup, parseRegions: parseRegions, parseBizEnyy: parseBizEnyy, parseAge: parseAge, toIso: toIso };
