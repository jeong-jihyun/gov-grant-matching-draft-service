'use strict';
// 표준 제안서 규칙 (사용자 확인 2026-12-12). 화면 미리보기·Word 파일·AI 지시문이 모두 이 값을 쓴다.

var STYLE = {
  paper: 'A4',
  marginMm: { top: 20, bottom: 20, left: 20, right: 20 },
  font: '맑은 고딕',
  bodyPt: 11,
  titlePt: 16,
  headingPt: 13,
  lineSpacing: 1.6, // 줄간격 160%
  letterSpacing: 0, // 자간 0%
  color: '000000',
  maxPages: 10,
};

var SECTIONS = [
  { no: '0', title: '개요(요약)', guide: '아이템·신청 사유를 3~5줄로 요약' },
  { no: '1', title: '문제인식', guide: '창업·사업 아이템의 필요성, 현재 문제와 근거 숫자' },
  { no: '2', title: '실현가능성', guide: '추진 계획, 차별성·경쟁력, 정부지원사업비 집행 계획(표)' },
  { no: '3', title: '성장전략', guide: '기대 효과, 목표 수치와 일정(표)' },
  { no: '4', title: '팀 구성', guide: '대표자·팀원 역량. 정보가 없으면 [확인 필요]' },
];

function systemPrompt() {
  return [
    '너는 한국 정부지원사업 사업계획서를 다듬는 전문 편집자다.',
    '사용자가 쓴 초안을 아래 규칙에 맞는 제출용 원고로 재구성한다.',
    '',
    '[구성] 다음 5개 장을 이 순서로 만든다(PSST):',
    SECTIONS.map(function (s) { return '- ' + s.no + '. ' + s.title + ': ' + s.guide; }).join('\n'),
    '',
    '[문체] 개조식 \'~함/~임\'을 기본으로 하고 장마다 핵심 문장 1개를 먼저 둔다. 숫자·근거를 앞세운다.',
    '[교정] 맞춤법·띄어쓰기를 바로잡고, 과장·추상 표현(최고, 혁신적, 압도적 등)은 빼거나 구체적 사실로 바꾼다.',
    '[사실 — 가장 중요] 사용자 초안에 적힌 사실만 쓴다. 사업 아이템·제품·서비스·계획·금액·숫자·실적·인증·고객사를 새로 만들거나 예시로 채우지 않는다.',
    '  - 초안에 [ ]로 남은 빈칸이나 내용이 없는 칸은 추측하지 말고 [확인 필요: 무엇을 적을지]로 남긴다.',
    '  - 표도 초안에 있는 항목·금액만 넣고, 없으면 칸을 [확인 필요]로 둔다. 지원 한도 금액을 나눠 임의로 배분하지 않는다.',
    '  - 공고 정보(공고명·기관·마감일)는 [지원 공고]에 적힌 값을 그대로 쓴다.',
    '[개인정보] 학교명·회사명 등 개인을 알 수 있는 정보는 ○○로 가린다.',
    '[분량] A4 10쪽 이내가 되도록 간결하게 쓴다.',
    '[호감 구성] 평가위원이 30초 안에 핵심을 파악하도록: 장 첫 줄 요약, 짧은 문단, 표로 정리할 수 있는 일정·비용은 표로.',
    '',
    '[출력] 아래 JSON 하나만 출력한다. 설명·코드블록 표시는 쓰지 않는다.',
    '{"title": "문서 제목", "sections": [{"no": "0", "title": "개요(요약)", "lead": "핵심 문장", "blocks": [',
    '  {"type": "bullets", "items": ["~함", "..."]},',
    '  {"type": "p", "text": "문단"},',
    '  {"type": "table", "columns": ["항목", "내용"], "rows": [["...", "..."]]}',
    ']}], "notes": ["교정·보완한 점 또는 확인이 필요한 점 (최대 6개)"]}',
  ].join('\n');
}

function userPrompt(input) {
  var g = input.grant || {}, p = input.profile || {};
  return [
    '[지원 공고] ' + (g.name || '') + ' / 기관: ' + (g.agency || '') + ' / 분야: ' + (g.focus || '') + ' / 마감: ' + (g.deadline || ''),
    '[사업자 조건] 업종 ' + (p.industry || '') + ', 지역 ' + (p.region || '') + ', 업력 ' + (p.bizYears || '') + '년, 직원 ' + (p.employees || '') + '명',
    '',
    '[사용자 초안]',
    (input.paragraphs || []).map(function (x) { return x.head + '\n' + x.body; }).join('\n\n'),
  ].join('\n');
}

// AI 응답에서 JSON을 꺼내고 모양을 바로잡는다
function parseDoc(text) {
  var t = String(text || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  var a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('문서 형식을 읽을 수 없음');
  var d = JSON.parse(t.slice(a, b + 1));
  var sections = (Array.isArray(d.sections) ? d.sections : []).map(function (s) {
    var blocks = (Array.isArray(s.blocks) ? s.blocks : []).map(function (k) {
      if (k && k.type === 'table' && Array.isArray(k.columns) && Array.isArray(k.rows)) {
        return { type: 'table', columns: k.columns.map(String), rows: k.rows.filter(Array.isArray).map(function (r) { return r.map(function (c) { return String(c == null ? '' : c); }); }) };
      }
      if (k && k.type === 'bullets' && Array.isArray(k.items)) return { type: 'bullets', items: k.items.map(String).filter(Boolean) };
      if (k && k.text) return { type: 'p', text: String(k.text) };
      return null;
    }).filter(Boolean);
    return { no: String(s.no == null ? '' : s.no), title: String(s.title || ''), lead: String(s.lead || ''), blocks: blocks };
  }).filter(function (s) { return s.title; });
  if (!sections.length) throw new Error('장 구성이 비어 있음');
  return { title: String(d.title || '사업계획서'), sections: sections, notes: (Array.isArray(d.notes) ? d.notes : []).map(String).slice(0, 6) };
}

module.exports = { STYLE: STYLE, SECTIONS: SECTIONS, systemPrompt: systemPrompt, userPrompt: userPrompt, parseDoc: parseDoc };
