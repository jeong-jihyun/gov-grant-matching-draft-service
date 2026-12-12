'use strict';
// 조달청 나라장터 용역 입찰공고 → 알맞춤 공고 형식. 순수 함수 (node 시험 공용).
// 판정: 참가 가능 지역 + 입찰 마감만. 업종 등록·중소기업 여부 등은 '공고문 확인'.
var KS = require('./kstartup.js');

function pick(row, names) {
  for (var i = 0; i < names.length; i++) {
    var v = row[names[i]];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
  }
  return '';
}

// '2026-12-20 10:00:00' / '202612201000' → { date: '2026-12-20', time: '10:00' }
function parseDateTime(s) {
  var t = String(s || '').trim();
  var m = /^(\d{4})-?(\d{2})-?(\d{2})[ T]?(\d{2})?:?(\d{2})?/.exec(t);
  if (!m) return { date: '', time: '' };
  return { date: m[1] + '-' + m[2] + '-' + m[3], time: m[4] ? m[4] + ':' + (m[5] || '00') : '' };
}

// 참가 가능 지역 문자열 목록 → 줄인 광역 이름 (전국/빈 값이면 제한 없음)
function regionsFrom(list) {
  var names = (list || []).map(function (x) { return String(x || '').trim(); }).filter(Boolean);
  if (!names.length || names.some(function (n) { return n.indexOf('전국') >= 0; })) return { regions: [], known: names.length > 0 };
  var out = [];
  names.forEach(function (n) {
    var first = n.split(/\s+/)[0];
    var r = KS.parseRegions(first).regions[0];
    if (r && out.indexOf(r) < 0) out.push(r);
  });
  return { regions: out, known: out.length > 0 };
}

function amount(row) {
  var v = pick(row, ['presmptPrce', 'asignBdgtAmt', 'bdgtAmt']);
  var n = Number(String(v).replace(/[^\d.]/g, ''));
  return isFinite(n) && n > 0 ? Math.round(n / 10000) : undefined; // 원 → 만 원
}

function fromNara(row, regionNames) {
  var no = pick(row, ['bidNtceNo']);
  var ord = pick(row, ['bidNtceOrd']) || '0';
  var close = parseDateTime(pick(row, ['bidClseDt', 'bidClseDate']));
  var reg = regionsFrom(regionNames);
  // 참가 지역 목록이 없고 '참가 제한 여부'가 N이면 지역 제한 없음으로 본다
  if (!reg.known && String(row.bidPrtcptLmtYn || '').toUpperCase() === 'N') reg = { regions: [], known: true };
  var unknown = ['업종 등록·중소기업 여부 등 참가 자격은 공고문에서 확인'];
  if (!reg.known) unknown.push('참가 가능 지역은 공고문에서 확인');
  var url = pick(row, ['bidNtceDtlUrl', 'bidNtceUrl']);
  return {
    id: 'N' + no + '-' + ord,
    bidNo: no,
    bidOrd: ord,
    name: pick(row, ['bidNtceNm']) || '이름 없는 입찰공고',
    agency: pick(row, ['dminsttNm', 'ntceInsttNm']) || '기관 정보 없음',
    noticeAgency: pick(row, ['ntceInsttNm']),
    industries: [],
    regions: reg.regions,
    regionText: (regionNames || []).join(', ') || (reg.known && !reg.regions.length ? '제한 없음' : ''),
    deadline: close.date,
    closeTime: close.time,
    posted: parseDateTime(pick(row, ['bidNtceDt', 'rgstDt'])).date,
    openAt: pick(row, ['opengDt']),
    amount: amount(row),
    method: pick(row, ['cntrctCnclsMthdNm', 'bidMethdNm']),
    focus: pick(row, ['srvceDivNm', 'pubPrcrmntClsfcNm']) || '용역',
    url: /^https?:\/\//.test(url) ? url : '',
    source: '나라장터',
    kind: 'bid',
    real: true,
    unknown: unknown,
  };
}

// 업종별 기본 검색어 (사용자가 화면에서 바꿀 수 있음)
var KEYWORDS = {
  '음식점업': ['급식', '식자재', '도시락', '케이터링', '식당', '구내식당'],
  '도소매업': ['구매', '납품', '유통', '판매', '물품'],
  '제조업': ['제작', '제조', '시제품', '금형', '설비'],
  '정보통신업': ['시스템', '개발', '구축', '유지보수', '소프트웨어', '홈페이지', '플랫폼', '정보화', '데이터'],
  '서비스업': ['청소', '경비', '시설관리', '교육', '행사', '컨설팅', '홍보', '디자인', '운영'],
  '농림어업': ['조경', '산림', '방제', '농업', '수산', '수목'],
};

function matchKeywords(bid, words) {
  var list = (words || []).map(function (w) { return String(w).trim(); }).filter(Boolean);
  if (!list.length) return true;
  return list.some(function (w) { return bid.name.indexOf(w) >= 0; });
}

module.exports = { fromNara: fromNara, parseDateTime: parseDateTime, regionsFrom: regionsFrom, KEYWORDS: KEYWORDS, matchKeywords: matchKeywords };
