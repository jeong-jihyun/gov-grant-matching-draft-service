'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../lib/core.js');

const P = () => Object.assign({}, C.SAMPLE_PROFILE);
const G = (o) => Object.assign({ id: 'T', name: 't', agency: 'a', deadline: '2026-12-31', amount: 100, focus: 'f' }, o);

test('날짜 읽기와 잘못된 날짜', () => {
  assert.strictEqual(C.parseDate('2026-02-30'), null);
  assert.strictEqual(C.parseDate('2026-1-5'), null);
  assert.strictEqual(C.parseDate(''), null);
  assert.strictEqual(C.parseDate('2024-02-29') !== null, true);
  assert.strictEqual(C.parseDate('2026-02-29'), null);
});
test('남은 날 계산: 월 경계·오늘·지남', () => {
  assert.strictEqual(C.daysLeft('2026-12-01', '2026-11-30'), 1);
  assert.strictEqual(C.daysLeft('2026-11-17', '2026-11-17'), 0);
  assert.strictEqual(C.daysLeft('2026-11-16', '2026-11-17'), -1);
  assert.strictEqual(C.daysLeft('2027-01-01', '2026-12-31'), 1);
  assert.strictEqual(C.daysLeft('x', '2026-12-31'), null);
});
test('D 표시', () => {
  assert.strictEqual(C.dLabel(3), 'D-3');
  assert.strictEqual(C.dLabel(0), '오늘 마감');
  assert.strictEqual(C.dLabel(-1), '마감 지남');
  assert.strictEqual(C.dLabel(null), '날짜 확인 필요');
});
test('입력 검증', () => {
  assert.deepStrictEqual(C.validateProfile(P()), []);
  assert.ok(C.validateProfile(Object.assign(P(), { industry: '' })).length);
  assert.ok(C.validateProfile(Object.assign(P(), { bizYears: -1 })).length);
  assert.ok(C.validateProfile(Object.assign(P(), { bizYears: '' })).length);
  assert.ok(C.validateProfile(Object.assign(P(), { employees: 1.5 })).length);
  assert.ok(C.validateProfile(Object.assign(P(), { repAge: 14 })).length);
  assert.ok(C.validateProfile(Object.assign(P(), { repAge: 101 })).length);
  assert.ok(C.validateProfile(Object.assign(P(), { today: '2026-13-01' })).length);
  assert.ok(C.validateProfile(Object.assign(P(), { region: '화성' })).length);
  assert.deepStrictEqual(C.validateProfile(Object.assign(P(), { bizYears: 0, employees: 0, repAge: 15 })), []);
  assert.ok(C.validateProfile(null).length);
});
test('업종 일치·불일치', () => {
  assert.strictEqual(C.evaluate(P(), G({ industries: ['음식점업'] })).status, 'eligible');
  const r = C.evaluate(P(), G({ industries: ['제조업'] }));
  assert.strictEqual(r.status, 'ineligible');
  assert.ok(r.reasons[0].includes('업종 불일치'));
});
test('빈 업종·지역 목록은 제한 없음', () => {
  assert.strictEqual(C.evaluate(P(), G({ industries: [], regions: [] })).status, 'eligible');
  assert.strictEqual(C.evaluate(P(), G({})).status, 'eligible');
});
test('지역 불일치', () => {
  const r = C.evaluate(P(), G({ regions: ['부산'] }));
  assert.strictEqual(r.status, 'ineligible');
  assert.ok(r.reasons[0].includes('지역 불일치'));
});
test('업력 경계값(포함)', () => {
  const p = P(); p.bizYears = 3;
  assert.strictEqual(C.evaluate(p, G({ maxBizYears: 3 })).status, 'eligible');
  p.bizYears = 3.5;
  assert.strictEqual(C.evaluate(p, G({ maxBizYears: 3 })).status, 'ineligible');
  p.bizYears = 1;
  assert.strictEqual(C.evaluate(p, G({ minBizYears: 1 })).status, 'eligible');
  p.bizYears = 0.5;
  const r = C.evaluate(p, G({ minBizYears: 1 }));
  assert.strictEqual(r.status, 'ineligible');
  assert.ok(r.reasons[0].includes('업력 부족'));
});
test('직원 수 경계값(포함)', () => {
  const p = P(); p.employees = 9;
  assert.strictEqual(C.evaluate(p, G({ maxEmployees: 9 })).status, 'eligible');
  p.employees = 10;
  assert.ok(C.evaluate(p, G({ maxEmployees: 9 })).reasons[0].includes('직원 수 초과'));
  p.employees = 2;
  assert.strictEqual(C.evaluate(p, G({ minEmployees: 2 })).status, 'eligible');
  p.employees = 1;
  assert.ok(C.evaluate(p, G({ minEmployees: 2 })).reasons[0].includes('직원 수 부족'));
  p.employees = 0;
  assert.strictEqual(C.evaluate(p, G({ maxEmployees: 0 })).status, 'eligible');
});
test('대표 나이 경계값(포함)', () => {
  const p = P(); p.repAge = 39;
  assert.strictEqual(C.evaluate(p, G({ minRepAge: 19, maxRepAge: 39 })).status, 'eligible');
  p.repAge = 40;
  assert.ok(C.evaluate(p, G({ maxRepAge: 39 })).reasons[0].includes('대표 나이 초과'));
  p.repAge = 19;
  assert.strictEqual(C.evaluate(p, G({ minRepAge: 19 })).status, 'eligible');
  p.repAge = 18;
  assert.ok(C.evaluate(p, G({ minRepAge: 19 })).reasons[0].includes('대표 나이 미달'));
});
test('불일치 사유가 여러 개면 모두 나온다', () => {
  const r = C.evaluate(P(), G({ industries: ['제조업'], regions: ['부산'], maxEmployees: 1 }));
  assert.strictEqual(r.reasons.length, 3);
});
test('마감: 오늘이면 아직 신청 가능, 어제면 마감', () => {
  assert.strictEqual(C.evaluate(P(), G({ deadline: '2026-11-17' })).status, 'eligible');
  assert.strictEqual(C.evaluate(P(), G({ deadline: '2026-11-16' })).status, 'closed');
  assert.strictEqual(C.evaluate(P(), G({ deadline: '잘못' })).status, 'closed');
});
test('임박 표시는 7일 이내', () => {
  assert.strictEqual(C.evaluate(P(), G({ deadline: '2026-11-24' })).urgent, true);
  assert.strictEqual(C.evaluate(P(), G({ deadline: '2026-11-25' })).urgent, false);
  assert.strictEqual(C.evaluate(P(), G({ deadline: '2026-11-16' })).urgent, false);
});
test('정렬: 일치 → 불일치 → 마감, 마감 임박순, 같은 날은 번호순', () => {
  const gs = [
    G({ id: 'A', deadline: '2026-12-20' }),
    G({ id: 'B', deadline: '2026-11-18' }),
    G({ id: 'C', deadline: '2026-11-18' }),
    G({ id: 'D', deadline: '2026-11-19', industries: ['제조업'] }),
    G({ id: 'E', deadline: '2026-11-01' }),
    G({ id: 'F', deadline: '2026-11-10' })
  ];
  const ids = C.rank(P(), gs).results.map(r => r.id);
  assert.deepStrictEqual(ids, ['B', 'C', 'A', 'D', 'F', 'E']);
});
test('rank는 잘못된 입력에 오류만 돌려준다', () => {
  const r = C.rank(Object.assign(P(), { repAge: '' }), C.SAMPLE_GRANTS);
  assert.ok(r.errors.length);
  assert.strictEqual(r.results.length, 0);
});
test('샘플 데이터 결과(샘플 조건)', () => {
  const r = C.rank(C.SAMPLE_PROFILE, C.SAMPLE_GRANTS);
  const by = {}; r.results.forEach(x => { by[x.id] = x.status; });
  assert.strictEqual(by.G01, 'eligible');
  assert.strictEqual(by.G02, 'eligible');
  assert.strictEqual(by.G03, 'ineligible');
  assert.strictEqual(by.G04, 'eligible');
  assert.strictEqual(by.G05, 'ineligible');
  assert.strictEqual(by.G06, 'ineligible');
  assert.strictEqual(by.G07, 'closed');
  assert.strictEqual(r.results[0].id, 'G01');
  const s = C.summarize(r.results);
  assert.strictEqual(s.eligible, 3);
  assert.strictEqual(s.closed, 1);
  assert.strictEqual(s.urgent, 1);
  assert.strictEqual(s.eligible + s.ineligible + s.closed, C.SAMPLE_GRANTS.length);
});
test('샘플 공고는 이름에 (예시)가 붙고 날짜가 올바르다', () => {
  C.SAMPLE_GRANTS.forEach(g => {
    assert.ok(g.name.startsWith('(예시)'));
    assert.notStrictEqual(C.parseDate(g.deadline), null);
  });
  assert.strictEqual(new Set(C.SAMPLE_GRANTS.map(g => g.id)).size, C.SAMPLE_GRANTS.length);
});
test('금액 표시', () => {
  assert.strictEqual(C.won(3000), '3,000만 원');
  assert.strictEqual(C.won(500), '500만 원');
});
test('초안: 문단 7개, 공고명·마감일·금액 포함, 빈칸 남김', () => {
  const g = C.SAMPLE_GRANTS[0];
  const d = C.draftApplication(C.SAMPLE_PROFILE, g);
  assert.deepStrictEqual(d.errors, []);
  assert.strictEqual(d.paragraphs.length, 7);
  assert.ok(d.text.includes(g.name));
  assert.ok(d.text.includes('2026-11-20'));
  assert.ok(d.text.includes('500만 원'));
  assert.ok(d.text.includes('[상호명]'));
  assert.strictEqual(d.warning, '');
});
test('초안: 자격 불일치·마감이면 경고', () => {
  const bad = C.draftApplication(C.SAMPLE_PROFILE, C.SAMPLE_GRANTS[2]);
  assert.ok(bad.warning.includes('자격 불일치'));
  const closed = C.draftApplication(C.SAMPLE_PROFILE, C.SAMPLE_GRANTS[6]);
  assert.ok(closed.warning.includes('마감'));
});
test('초안: 잘못된 입력·공고 없음은 오류', () => {
  assert.ok(C.draftApplication(Object.assign(P(), { industry: '' }), C.SAMPLE_GRANTS[0]).errors.length);
  assert.ok(C.draftApplication(P(), null).errors.length);
});
test('화면 파일: 계산 파일에 외부 주소 없음, 화면에 가상 예시 안내', () => {
  const root = path.join(__dirname, '..');
  const core = fs.readFileSync(path.join(root, 'lib', 'core.js'), 'utf8');
  assert.ok(!/https?:\/\//.test(core), 'core.js http 주소');
  const shell = fs.readFileSync(path.join(root, 'components', 'AppShell.js'), 'utf8');
  assert.ok(shell.includes('가상 예시'));
});

// ---- 2단계: 실제 공고(K-Startup) 변환·판정 ----
const KS = require('../lib/kstartup.js');
test('업력 미만 기준(maxBizYearsLt)은 경계값 불포함', () => {
  const g = G({ maxBizYearsLt: 3 });
  assert.strictEqual(C.evaluate(Object.assign(P(), { bizYears: 2.5 }), g).status, 'eligible');
  assert.strictEqual(C.evaluate(Object.assign(P(), { bizYears: 3 }), g).status, 'ineligible');
});
test('K-Startup 창업 기간 구간 읽기', () => {
  assert.deepStrictEqual(KS.parseBizEnyy('예비창업자,1년미만,2년미만,3년미만'), { known: true, maxBizYearsLt: 3 });
  assert.deepStrictEqual(KS.parseBizEnyy('3년미만,5년미만,7년미만'), { known: true, minBizYears: 2, maxBizYearsLt: 7 });
  assert.deepStrictEqual(KS.parseBizEnyy('예비창업자'), { known: true, maxBizYears: 0 });
  assert.deepStrictEqual(KS.parseBizEnyy('10년이상'), { known: true, minBizYears: 10 });
  assert.strictEqual(KS.parseBizEnyy('').known, false);
});
test('K-Startup 대상 연령 읽기', () => {
  assert.deepStrictEqual(KS.parseAge('만 20세 이상 ~ 만 39세 이하'), { known: true, minRepAge: 20, maxRepAge: 39 });
  assert.deepStrictEqual(KS.parseAge('만 20세 미만,만 20세 이상 ~ 만 39세 이하'), { known: true, maxRepAge: 39 });
  assert.deepStrictEqual(KS.parseAge('만 40세 이상'), { known: true, minRepAge: 40 });
  assert.deepStrictEqual(KS.parseAge('전체'), { known: true });
});
test('K-Startup 지역 읽기: 전국은 제한 없음, 긴 이름은 줄임', () => {
  assert.deepStrictEqual(KS.parseRegions('전국'), { regions: [], known: true });
  assert.deepStrictEqual(KS.parseRegions('서울특별시,경기'), { regions: ['서울', '경기'], known: true });
  assert.strictEqual(KS.parseRegions('').known, false);
});
test('K-Startup 공고 한 건 변환과 판정: 업종·직원 수는 원문 확인', () => {
  const g = KS.fromKStartup({ pbanc_sn: 123, biz_pbanc_nm: '청년 창업 지원', pbanc_ntrp_nm: '창업진흥원', supt_regin: '서울',
    biz_enyy: '예비창업자,1년미만,2년미만,3년미만', biz_trgt_age: '만 20세 이상 ~ 만 39세 이하', pbanc_rcpt_end_dt: '20261220',
    detl_pg_url: 'https://www.k-startup.go.kr/x', supt_biz_clsfc: '사업화' });
  assert.strictEqual(g.id, 'K123');
  assert.strictEqual(g.deadline, '2026-12-20');
  const r = C.evaluate(Object.assign(P(), { today: '2026-12-12' }), g);
  assert.strictEqual(r.status, 'eligible');
  assert.ok(r.needsCheck);
  assert.ok(r.unknown[0].includes('업종'));
  const old = C.evaluate(Object.assign(P(), { today: '2026-12-12', repAge: 45 }), g);
  assert.strictEqual(old.status, 'ineligible');
});
test('예시 공고 날짜를 오늘 기준으로 옮겨도 판정 결과는 같다', () => {
  const shifted = C.shiftSamples('2026-12-12');
  assert.strictEqual(shifted[0].deadline, '2026-12-15');
  const a = C.rank(C.SAMPLE_PROFILE, C.SAMPLE_GRANTS).results.map(x => x.id + x.status);
  const b = C.rank(Object.assign(P(), { today: '2026-12-12' }), shifted).results.map(x => x.id + x.status);
  assert.deepStrictEqual(a, b);
  assert.strictEqual(C.SAMPLE_GRANTS[0].deadline, '2026-11-20');
});

// ---- 나라장터 용역 입찰공고 ----
const NARA = require('../lib/nara.js');
test('나라장터 입찰공고 변환: 마감 시각·금액(만 원)·지역 제한', () => {
  const b = NARA.fromNara({ bidNtceNo: 'R26BK0001', bidNtceOrd: '000', bidNtceNm: '홈페이지 유지보수 용역', dminsttNm: '가나시청',
    bidClseDt: '2026-12-20 10:00:00', presmptPrce: '45000000', bidNtceDtlUrl: 'https://www.g2b.go.kr/x' }, ['서울특별시']);
  assert.strictEqual(b.deadline, '2026-12-20');
  assert.strictEqual(b.closeTime, '10:00');
  assert.strictEqual(b.amount, 4500);
  assert.deepStrictEqual(b.regions, ['서울']);
  assert.strictEqual(C.evaluate(Object.assign(P(), { today: '2026-12-12', region: '부산' }), b).status, 'ineligible');
  assert.strictEqual(C.evaluate(Object.assign(P(), { today: '2026-12-12' }), b).status, 'eligible');
});
test('나라장터: 지역 정보 없으면 원문 확인, 전국이면 제한 없음', () => {
  const none = NARA.fromNara({ bidNtceNo: 'A', bidNtceNm: 'x', bidClseDt: '202612201000' }, []);
  assert.ok(none.unknown.some(x => x.includes('지역')));
  assert.strictEqual(none.deadline, '2026-12-20');
  assert.deepStrictEqual(NARA.regionsFrom(['전국']), { regions: [], known: true });
});
test('업종 검색어 거르기', () => {
  assert.ok(NARA.matchKeywords({ name: '홈페이지 유지보수 용역' }, NARA.KEYWORDS['정보통신업']));
  assert.ok(!NARA.matchKeywords({ name: '청사 청소 용역' }, NARA.KEYWORDS['정보통신업']));
  assert.ok(NARA.matchKeywords({ name: '무엇이든' }, []));
});
test('나라장터: 참가 제한 여부 N이면 지역 제한 없음', () => {
  const b = NARA.fromNara({ bidNtceNo: 'B', bidNtceNm: 'x', bidClseDt: '2026-12-20 10:00:00', bidPrtcptLmtYn: 'N' }, []);
  assert.deepStrictEqual(b.regions, []);
  assert.ok(!b.unknown.some(x => x.includes('지역')));
});

// ---- 3단계: 안 맞는 이유 ----
test('안 맞는 이유 분류: 업력 부족은 시간이 지나면, 업종은 바꿀 수 없음, 직원 수는 바꿀 수 있음', () => {
  const p = Object.assign(P(), { today: '2026-12-12' });
  const ex = (g) => C.explain(C.evaluate(p, G(g)), p);
  const t = ex({ minBizYears: 3 });
  assert.strictEqual(t.worst, 'time'); assert.ok(t.almost);
  assert.strictEqual(t.items[0].when, '2027-12'); // 업력 2년 → 1년 뒤
  assert.strictEqual(ex({ industries: ['제조업'] }).worst, 'fixed');
  assert.ok(!ex({ industries: ['제조업'] }).almost);
  const a = ex({ minEmployees: 5 });
  assert.strictEqual(a.worst, 'adjust'); assert.ok(a.items[0].tip.includes('2명 더'));
  assert.strictEqual(ex({ maxRepAge: 30 }).worst, 'fixed');
  assert.strictEqual(ex({ minRepAge: 40, industries: ['제조업'] }).worst, 'fixed');
});
test('안 맞는 이유: 마감 전에 맞는지 안내', () => {
  const p = Object.assign(P(), { today: '2026-12-12', bizYears: 2.9 });
  const r = C.evaluate(p, G({ minBizYears: 3, deadline: '2027-03-31' }));
  assert.ok(C.explain(r, p).items[0].tip.includes('이번 마감 전에'));
});

// ---- 4단계: 신청서 초안 ----
test('초안 빈칸 세기·진행률·한 번에 채우기', () => {
  const d = C.draftApplication(C.SAMPLE_PROFILE, C.SAMPLE_GRANTS[0]);
  const total = d.paragraphs.reduce((n, p) => n + C.countBlanks(p.body), 0);
  assert.ok(total >= 10);
  const filled = C.fillCommon(d.paragraphs, { '상호명': '맛나식당', '성명': '홍길동' });
  assert.ok(filled[0].body.includes('맛나식당') && filled[0].body.includes('홍길동'));
  const pr = C.draftProgress(filled, total);
  assert.strictEqual(pr.left, total - 2);
  assert.ok(pr.percent > 0 && pr.percent < 100);
  assert.strictEqual(C.draftProgress([{ head: 'a', body: '다 채움' }], 3).percent, 100);
});
test('초안: 금액 없는 실제 공고는 지원 한도를 빈칸으로', () => {
  const g = { id: 'K1', name: '실제 공고', agency: '창업진흥원', industries: [], regions: [], deadline: '2026-12-30', focus: '사업화', real: true, unknown: ['x'] };
  const d = C.draftApplication(Object.assign(P(), { today: '2026-12-12' }), g);
  assert.ok(d.paragraphs[3].body.includes('[공고문의 지원 한도]'));
  assert.ok(!d.text.includes('공고문 확인이며'));
});

// ---- 표준 제안서 ----
const RULES = require('../lib/proposalRules.js');
const TPL = require('../lib/proposalTemplates.js');
test('제안서 응답 읽기: 코드블록·앞뒤 말 제거, 잘못된 블록 정리', () => {
  const raw = '여기 있습니다\n```json\n{"title":"T","sections":[{"no":0,"title":"개요(요약)","lead":"L","blocks":[{"type":"bullets","items":["a"]},{"type":"table","columns":["x"],"rows":[["1"]]},{"type":"zzz"}]}],"notes":["n"]}\n```';
  const d = RULES.parseDoc(raw);
  assert.strictEqual(d.sections[0].no, '0');
  assert.strictEqual(d.sections[0].blocks.length, 2);
  assert.throws(() => RULES.parseDoc('{"title":"x","sections":[]}'));
});
test('양식 10종과 번호 표기', () => {
  assert.strictEqual(TPL.TEMPLATES.length, 10);
  assert.strictEqual(TPL.label(TPL.byId('t03'), 1), 'Ⅱ.');
  assert.strictEqual(TPL.label(TPL.byId('t07'), 0), '①');
  assert.strictEqual(TPL.byId('없음').id, 't01');
  assert.ok(RULES.systemPrompt().includes('새로 만들거나 예시로 채우지 않는다'));
});

// ---- 5단계: 관심 공고 알림 ----
test('관심 공고 알림: 설정한 날 이내·마감 전만, 가까운 순', () => {
  const saved = { a: { deadline: '2026-12-14' }, b: { deadline: '2026-12-30' }, c: { deadline: '2026-12-10' }, d: { deadline: '2026-12-12' } };
  const r = C.dueAlerts(saved, '2026-12-12', [7, 3, 1]);
  assert.deepStrictEqual(r.map(x => x.id), ['d', 'a']);
  assert.strictEqual(r[0].dLabel, '오늘 마감');
  assert.strictEqual(C.alertStep(2, [7, 3, 1]), 3);
  assert.strictEqual(C.alertStep(0, [7, 3, 1]), 1);
  assert.strictEqual(C.alertStep(10, [7, 3, 1]), null);
});
