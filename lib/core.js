'use strict';
// 정부지원사업 공고 매칭·신청서 초안 계산기. 공고는 모두 직접 만든 가상 예시입니다.

var INDUSTRIES = ['음식점업', '도소매업', '제조업', '정보통신업', '서비스업', '농림어업'];
var REGIONS = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];

function parseDate(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
  if (!m) return null;
  var y = +m[1], mo = +m[2], d = +m[3];
  var t = Date.UTC(y, mo - 1, d);
  var c = new Date(t);
  if (c.getUTCFullYear() !== y || c.getUTCMonth() !== mo - 1 || c.getUTCDate() !== d) return null;
  return Math.round(t / 86400000);
}

function daysLeft(deadline, today) {
  var a = parseDate(deadline), b = parseDate(today);
  if (a === null || b === null) return null;
  return a - b;
}

function dLabel(n) {
  if (n === null) return '날짜 확인 필요';
  if (n < 0) return '마감 지남';
  if (n === 0) return '오늘 마감';
  return 'D-' + n;
}

function num(v) {
  if (v === '' || v === null || v === undefined) return NaN;
  return Number(v);
}

function validateProfile(p) {
  var errs = [];
  if (!p || typeof p !== 'object') return ['사업자 조건이 없습니다.'];
  if (!p.industry || INDUSTRIES.indexOf(p.industry) < 0) errs.push('업종을 골라 주세요.');
  var by = num(p.bizYears), em = num(p.employees), ra = num(p.repAge);
  if (!isFinite(by) || by < 0) errs.push('업력은 0 이상 숫자로 적어 주세요. (예비 창업자는 0)');
  if (!p.region || REGIONS.indexOf(p.region) < 0) errs.push('지역을 골라 주세요.');
  if (!isFinite(em) || em < 0 || Math.floor(em) !== em) errs.push('직원 수는 0 이상 정수로 적어 주세요.');
  if (!isFinite(ra) || ra < 15 || ra > 100 || Math.floor(ra) !== ra) errs.push('대표 나이는 15~100 사이 정수로 적어 주세요.');
  if (parseDate(p.today) === null) errs.push('오늘 날짜는 YYYY-MM-DD 형식으로 적어 주세요.');
  return errs;
}

// 한 공고에 대한 판정. 경계값은 모두 "이상/이하"(포함)입니다.
function evaluate(profile, grant) {
  var reasons = [], matched = [], issues = [];
  var n = daysLeft(grant.deadline, profile.today);
  var by = num(profile.bizYears), em = num(profile.employees), ra = num(profile.repAge);

  // issue: 안 맞는 조건을 화면에서 분류하기 위한 정보 (field, kind, need, mine)
  // kind: time(시간이 지나면 맞음) / adjust(직원 수처럼 바꿀 수 있음) / fixed(바꿀 수 없음)
  function chk(ok, okMsg, badMsg, issue) {
    if (ok) matched.push(okMsg);
    else { reasons.push(badMsg); if (issue) { issue.text = badMsg; issues.push(issue); } }
  }

  if (grant.industries && grant.industries.length) {
    chk(grant.industries.indexOf(profile.industry) >= 0,
      '업종 일치 (' + profile.industry + ')',
      '업종 불일치: 공고 대상은 ' + grant.industries.join('·') + ', 내 업종은 ' + profile.industry,
      { field: '업종', kind: 'fixed' });
  }
  if (grant.minBizYears !== undefined) {
    chk(by >= grant.minBizYears, '업력 ' + by + '년 (최소 ' + grant.minBizYears + '년 충족)',
      '업력 부족: 최소 ' + grant.minBizYears + '년 필요, 내 업력 ' + by + '년',
      { field: '업력', kind: 'time', gapYears: grant.minBizYears - by });
  }
  if (grant.maxBizYears !== undefined) {
    chk(by <= grant.maxBizYears, '업력 ' + by + '년 (최대 ' + grant.maxBizYears + '년 이내)',
      '업력 초과: 최대 ' + grant.maxBizYears + '년까지, 내 업력 ' + by + '년',
      { field: '업력', kind: 'fixed' });
  }
  if (grant.maxBizYearsLt !== undefined) {
    chk(by < grant.maxBizYearsLt, '업력 ' + by + '년 (' + grant.maxBizYearsLt + '년 미만 충족)',
      '업력 초과: ' + grant.maxBizYearsLt + '년 미만 대상, 내 업력 ' + by + '년',
      { field: '업력', kind: 'fixed' });
  }
  if (grant.regions && grant.regions.length) {
    chk(grant.regions.indexOf(profile.region) >= 0, '지역 일치 (' + profile.region + ')',
      '지역 불일치: 공고 대상은 ' + grant.regions.join('·') + ', 내 지역은 ' + profile.region,
      { field: '지역', kind: 'fixed' });
  }
  if (grant.minEmployees !== undefined) {
    chk(em >= grant.minEmployees, '직원 ' + em + '명 (최소 ' + grant.minEmployees + '명 충족)',
      '직원 수 부족: 최소 ' + grant.minEmployees + '명 필요, 현재 ' + em + '명',
      { field: '직원 수', kind: 'adjust', need: grant.minEmployees - em, dir: 'more' });
  }
  if (grant.maxEmployees !== undefined) {
    chk(em <= grant.maxEmployees, '직원 ' + em + '명 (최대 ' + grant.maxEmployees + '명 이내)',
      '직원 수 초과: 최대 ' + grant.maxEmployees + '명까지, 현재 ' + em + '명',
      { field: '직원 수', kind: 'adjust', need: em - grant.maxEmployees, dir: 'less' });
  }
  if (grant.minRepAge !== undefined) {
    chk(ra >= grant.minRepAge, '대표 나이 ' + ra + '세 (최소 ' + grant.minRepAge + '세 충족)',
      '대표 나이 미달: ' + grant.minRepAge + '세 이상 대상, 현재 ' + ra + '세',
      { field: '대표 나이', kind: 'time', gapYears: grant.minRepAge - ra });
  }
  if (grant.maxRepAge !== undefined) {
    chk(ra <= grant.maxRepAge, '대표 나이 ' + ra + '세 (' + grant.maxRepAge + '세 이하 충족)',
      '대표 나이 초과: ' + grant.maxRepAge + '세 이하 대상, 현재 ' + ra + '세',
      { field: '대표 나이', kind: 'fixed' });
  }

  var closed = n === null || n < 0;
  if (closed) reasons.push(n === null ? '마감일을 읽을 수 없음' : '마감일(' + grant.deadline + ')이 지났음');
  var status = closed ? 'closed' : (reasons.length ? 'ineligible' : 'eligible');
  var unknown = (grant.unknown || []).slice();
  return { id: grant.id, grant: grant, status: status, daysLeft: n, dLabel: dLabel(n),
    reasons: reasons, matched: matched, issues: issues, unknown: unknown, needsCheck: unknown.length > 0,
    urgent: !closed && n <= 7 };
}

var ORDER = { eligible: 0, ineligible: 1, closed: 2 };

// 자격 일치 먼저, 그 안에서 마감 임박순. 같은 날이면 공고 번호순.
function rank(profile, grants) {
  var errs = validateProfile(profile);
  if (errs.length) return { errors: errs, results: [] };
  var res = grants.map(function (g) { return evaluate(profile, g); });
  res.sort(function (a, b) {
    if (ORDER[a.status] !== ORDER[b.status]) return ORDER[a.status] - ORDER[b.status];
    if (a.status === 'closed') {
      var x = a.daysLeft === null ? -Infinity : a.daysLeft, y = b.daysLeft === null ? -Infinity : b.daysLeft;
      if (x !== y) return y - x; // 최근에 끝난 것 먼저
    } else if (a.daysLeft !== b.daysLeft) return a.daysLeft - b.daysLeft;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  return { errors: [], results: res };
}

function summarize(results) {
  var s = { eligible: 0, ineligible: 0, closed: 0, urgent: 0 };
  results.forEach(function (r) { s[r.status]++; if (r.status === 'eligible' && r.urgent) s.urgent++; });
  return s;
}

function won(man) {
  if (man === undefined || man === null || man === '' || !isFinite(Number(man))) return '공고문 확인';
  var m = Math.round(Number(man));
  if (m >= 10000) {
    var eok = Math.floor(m / 10000), rest = m % 10000;
    return eok + '억' + (rest ? ' ' + String(rest).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '만' : '') + ' 원';
  }
  return String(Math.round(man)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '만 원';
}

// 신청서 초안(문단 틀). 빈칸은 [  ]로 남겨 직접 채우게 합니다.
function draftApplication(profile, grant) {
  var errs = validateProfile(profile);
  if (errs.length) return { errors: errs, title: '', paragraphs: [] };
  if (!grant) return { errors: ['공고를 선택해 주세요.'], title: '', paragraphs: [] };
  var ev = evaluate(profile, grant);
  var hasAmt = grant.amount !== undefined && grant.amount !== null && isFinite(Number(grant.amount));
  var biz = profile.industry + ' 분야 ' + profile.region + ' 소재 사업체(업력 ' + profile.bizYears + '년, 직원 ' + profile.employees + '명)';
  var paras = [
    { head: '1. 신청 개요', body: '본 사업체는 [상호명]으로, ' + biz + '입니다. 대표자 [성명]은 「' + grant.name + '」(' + grant.agency + ')에 신청하고자 합니다.' },
    { head: '2. 신청 자격 충족 사유', body: ev.matched.length ? ev.matched.map(function (m) { return '- ' + m; }).join('\n') : '- [충족 사유를 적어 주세요]' },
    { head: '3. 신청 동기와 필요성', body: '[현재 겪는 어려움 1~2가지]를 해결하기 위해 본 사업의 지원 분야(' + grant.focus + ')가 필요합니다. [근거가 되는 매출·고객 수 등 숫자]를 함께 적습니다.' },
    { head: '4. 사업 추진 계획', body: '[1단계: 시기와 할 일] → [2단계: 시기와 할 일] → [3단계: 시기와 할 일]. ' + (hasAmt ? '최대 지원 규모는 ' + won(grant.amount) + '이며 계획은 그 범위 안에서 세웁니다.' : '지원 규모는 [공고문의 지원 한도]이며 계획은 그 범위 안에서 세웁니다.') },
    { head: '5. 지원금 사용 계획', body: '[항목 1] [금액]원, [항목 2] [금액]원, [항목 3] [금액]원. 합계는 지원 한도 ' + (hasAmt ? won(grant.amount) : '[공고문의 지원 한도]') + ' 이내로 맞춥니다.' },
    { head: '6. 기대 효과', body: '지원 후 [매출·고용·비용 절감 등 목표 수치]를 [시기]까지 달성하겠습니다.' },
    { head: '7. 제출 전 확인', body: '마감일 ' + grant.deadline + '(' + ev.dLabel + '). 제출 서류와 자격은 실제 공고문 원문으로 다시 확인합니다.' }
  ];
  var warn = ev.status === 'eligible' ? '' : (ev.status === 'closed' ? '이 공고는 마감되어 초안만 참고용입니다.' : '자격 불일치 사유가 있어 신청이 어려울 수 있습니다: ' + ev.reasons.join(' / '));
  return { errors: [], title: grant.name + ' 신청서 초안', warning: warn, paragraphs: paras,
    text: toText({ title: grant.name + ' 신청서 초안', paragraphs: paras }) };
}

// 초안 속 빈칸([ … ]) 세기와 진행률
function countBlanks(text) {
  var m = String(text || '').match(/\[[^\]\n]{1,60}\]/g);
  return m ? m.length : 0;
}
function draftProgress(paragraphs, initialBlanks) {
  var left = paragraphs.reduce(function (n, p) { return n + countBlanks(p.body); }, 0);
  var total = Math.max(initialBlanks || 0, left);
  return { left: left, total: total, percent: total ? Math.round((total - left) / total * 100) : 100 };
}
// 상호명·대표자 성명처럼 여러 번 나오는 빈칸을 한 번에 채운다
function fillCommon(paragraphs, values) {
  return paragraphs.map(function (p) {
    var b = p.body;
    Object.keys(values || {}).forEach(function (k) {
      var v = String(values[k] || '').trim();
      if (v) b = b.split('[' + k + ']').join(v);
    });
    return { head: p.head, body: b };
  });
}

function toText(d) {
  return '[' + d.title + ']\n\n' + d.paragraphs.map(function (p) { return p.head + '\n' + p.body; }).join('\n\n') + '\n';
}

// 직접 만든 가상 예시 공고입니다. 실제 공고가 아닙니다.
var SAMPLE_GRANTS = [
  { id: 'G01', name: '(예시) 동네 음식점 위생 개선 지원', agency: '가상시청 경제과', industries: ['음식점업'], regions: ['서울', '경기', '인천'],
    maxBizYears: 7, maxEmployees: 9, deadline: '2026-11-20', amount: 500, focus: '주방 위생·설비 개선' },
  { id: 'G02', name: '(예시) 청년 대표 첫걸음 창업 자금', agency: '가상창업진흥원', industries: [], regions: [],
    maxBizYears: 3, minRepAge: 19, maxRepAge: 39, deadline: '2026-12-05', amount: 3000, focus: '청년 창업 초기 자금' },
  { id: 'G03', name: '(예시) 소공인 스마트 장비 도입', agency: '가상중소벤처청', industries: ['제조업'], regions: [],
    minBizYears: 1, minEmployees: 2, maxEmployees: 9, deadline: '2026-11-30', amount: 2000, focus: '스마트 장비 도입' },
  { id: 'G04', name: '(예시) 소상공인 온라인 판로 개척', agency: '가상소상공인지원센터', industries: ['도소매업', '음식점업', '서비스업'], regions: [],
    maxEmployees: 4, deadline: '2026-12-15', amount: 300, focus: '온라인 판매 채널 구축' },
  { id: 'G05', name: '(예시) 지역 농가 가공 창업 지원', agency: '가상도청 농정과', industries: ['농림어업'], regions: ['강원', '충북', '충남', '전북', '전남', '경북', '경남'],
    deadline: '2026-11-25', amount: 1500, focus: '농산물 가공 시설' },
  { id: 'G06', name: '(예시) 중장년 재도약 컨설팅', agency: '가상고용센터', industries: [], regions: [],
    minRepAge: 40, minBizYears: 3, deadline: '2026-11-17', amount: 400, focus: '경영 컨설팅' },
  { id: 'G07', name: '(예시) 소프트웨어 초기기업 바우처', agency: '가상정보진흥원', industries: ['정보통신업'], regions: [],
    maxBizYears: 5, deadline: '2026-11-10', amount: 1000, focus: '개발·마케팅 바우처' }
];

var SAMPLE_PROFILE = { industry: '음식점업', bizYears: 2, region: '서울', employees: 3, repAge: 34, today: '2026-11-17' };

var SAMPLE_BASE = '2026-11-17';
// 예시 공고의 마감일을 '기준일과의 간격'을 유지한 채 오늘 기준으로 옮긴다 (화면용).
function shiftSamples(today) {
  var t = parseDate(today), b = parseDate(SAMPLE_BASE);
  if (t === null) return SAMPLE_GRANTS.slice();
  return SAMPLE_GRANTS.map(function (g) {
    var d = parseDate(g.deadline) - b + t;
    var iso = new Date(d * 86400000).toISOString().slice(0, 10);
    var c = {}; for (var k in g) c[k] = g[k]; c.deadline = iso; return c;
  });
}

// 목록에 보여 줄 한 줄 이유
function reasonLine(r) {
  if (r.status === 'closed') return r.reasons[r.reasons.length - 1] || '마감';
  if (r.reasons.length) return r.reasons[0];
  if (r.needsCheck) return '읽을 수 있는 조건은 모두 맞음 · ' + r.unknown[0];
  return r.matched.length ? '조건 ' + r.matched.length + '개 모두 맞음' : '제한 조건 없음';
}

// 안 맞는 조건 하나를 '언제·어떻게 하면 맞는지' 문장으로 바꾼다.
// 업력·나이는 연 단위로 늘어난다고 보고, 기준일에서 부족한 만큼 더한 날짜를 알려 준다.
function addYears(today, years) {
  var t = parseDate(today); if (t === null) return '';
  var months = Math.ceil(years * 12 - 1e-9);
  var d = new Date(t * 86400000); d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 7);
}
function explainIssue(issue, profile, grant) {
  var dl = daysLeft(grant.deadline, profile.today);
  if (issue.kind === 'time') {
    var when = addYears(profile.today, issue.gapYears);
    var ym = when ? when.replace('-', '년 ') + '월' : '';
    var beforeDeadline = dl !== null && issue.gapYears * 365 <= dl;
    return { tag: '시간이 지나면 맞음', cls: 'time', when: when,
      tip: (issue.field === '업력' ? '업력이 ' : '대표 나이가 ') + '약 ' + fmtYears(issue.gapYears) + ' 뒤(' + ym + '쯤)부터 맞아요.' +
        (beforeDeadline ? ' 이번 마감 전에 맞을 수 있어요.' : ' 이번 공고 마감에는 맞추기 어려워요. 다음 회차를 기다려 보세요.') };
  }
  if (issue.kind === 'adjust') {
    return { tag: '바꿀 수 있음', cls: 'adjust',
      tip: issue.dir === 'more' ? '직원이 ' + issue.need + '명 더 있으면 맞아요.' : '직원이 ' + issue.need + '명 적으면 맞아요.' };
  }
  return { tag: '바꿀 수 없음', cls: 'fixed', tip: issue.field + ' 조건은 바꿀 수 없어 이 공고는 신청이 어려워요.' };
}
function fmtYears(y) {
  if (y < 1) return Math.max(1, Math.ceil(y * 12 - 1e-9)) + '개월';
  var whole = Math.floor(y), m = Math.ceil((y - whole) * 12 - 1e-9);
  return whole + '년' + (m ? ' ' + m + '개월' : '');
}
// 공고 하나의 안 맞는 이유를 묶어서: 바꿀 수 없는 조건이 하나라도 있으면 'fixed'
function explain(result, profile) {
  var items = (result.issues || []).map(function (i) { var e = explainIssue(i, profile, result.grant); e.field = i.field; e.text = i.text; e.kind = i.kind; return e; });
  var worst = items.some(function (x) { return x.kind === 'fixed'; }) ? 'fixed' : items.some(function (x) { return x.kind === 'adjust'; }) ? 'adjust' : items.length ? 'time' : 'none';
  return { items: items, worst: worst, count: items.length, almost: items.length === 1 && worst !== 'fixed' };
}

// 관심 공고 중 알림을 띄울 것: 남은 날이 설정한 날(예: 7·3·1일) 이하이고 마감 전
function dueAlerts(savedMap, today, days) {
  var max = Math.max.apply(null, (days && days.length ? days : [7]));
  return Object.keys(savedMap || {}).map(function (id) {
    var s = savedMap[id], n = daysLeft(s.deadline, today);
    return { id: id, item: s, daysLeft: n, dLabel: dLabel(n) };
  }).filter(function (x) { return x.daysLeft !== null && x.daysLeft >= 0 && x.daysLeft <= max; })
    .sort(function (a, b) { return a.daysLeft - b.daysLeft; });
}
// 오늘 휴대폰 알림을 보낼 단계: 남은 날이 설정한 날 중 하나 이하가 된 가장 가까운 값 (같은 단계는 한 번만)
function alertStep(n, days) {
  var list = (days || []).slice().sort(function (a, b) { return a - b; });
  for (var i = 0; i < list.length; i++) if (n <= list[i]) return list[i];
  return null;
}

var api = { INDUSTRIES: INDUSTRIES, REGIONS: REGIONS, parseDate: parseDate, daysLeft: daysLeft, dLabel: dLabel,
  validateProfile: validateProfile, evaluate: evaluate, rank: rank, summarize: summarize, won: won,
  draftApplication: draftApplication, toText: toText, shiftSamples: shiftSamples, dueAlerts: dueAlerts, alertStep: alertStep, countBlanks: countBlanks, draftProgress: draftProgress, fillCommon: fillCommon, explain: explain, explainIssue: explainIssue, addYears: addYears, reasonLine: reasonLine, SAMPLE_BASE: SAMPLE_BASE, SAMPLE_GRANTS: SAMPLE_GRANTS, SAMPLE_PROFILE: SAMPLE_PROFILE };
if (typeof module !== 'undefined') module.exports = api;

