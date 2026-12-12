'use strict';
// 표준 제안서 10종 양식. 글꼴·크기·줄간격·검정 본문은 공통 규칙(proposalRules.STYLE)을 따르고,
// 장 번호·제목 모양·표 머리·요약 상자·표지만 다르게 한다.

var TEMPLATES = [
  { id: 't01', name: '기본 공문형', desc: '□ 번호와 밑줄 제목, 회색 표 머리. 가장 무난함', numbering: 'square', head: 'underline', accent: '1E2124', tableHead: 'E6E8EA', summary: false, cover: false, header: false },
  { id: 't02', name: '남색 띠 제목형', desc: '장 제목을 남색 띠로 구분해 한눈에 보임', numbering: 'arabic', head: 'band', accent: '063A74', tableHead: 'DCE4EF', summary: false, cover: false, header: false },
  { id: 't03', name: '로마숫자 정통형', desc: 'Ⅰ·Ⅱ·Ⅲ 장 번호, 굵은 제목. 보고서 느낌', numbering: 'roman', head: 'plain', accent: '1E2124', tableHead: 'EEEEEE', summary: false, cover: false, header: false },
  { id: 't04', name: '요약 상자 강조형', desc: '맨 앞 개요를 상자로 강조, 평가위원이 30초 안에 파악', numbering: 'arabic', head: 'underline', accent: '0B50D0', tableHead: 'ECF2FE', summary: true, cover: false, header: false },
  { id: 't05', name: '표 중심형', desc: '장마다 핵심 문장을 표 머리처럼 보여 주는 정리형', numbering: 'arabic', head: 'box', accent: '1E2124', tableHead: 'D9D9D9', summary: false, cover: false, header: false },
  { id: 't06', name: '왼쪽 세로선형', desc: '제목 왼쪽 굵은 선, 깔끔한 현대식', numbering: 'arabic', head: 'leftbar', accent: '256EF4', tableHead: 'F4F5F6', summary: false, cover: false, header: false },
  { id: 't07', name: '원문자 번호형', desc: '①②③ 번호, 부드러운 회색 구분선', numbering: 'circle', head: 'underline', accent: '6D7882', tableHead: 'F4F5F6', summary: false, cover: false, header: false },
  { id: 't08', name: '여백 미니멀형', desc: '선과 색을 최소화, 글 위주', numbering: 'arabic', head: 'plain', accent: '1E2124', tableHead: 'FFFFFF', summary: false, cover: false, header: false },
  { id: 't09', name: '표지 포함형', desc: '첫 장에 표지(공고명·제목·작성일) 추가', numbering: 'square', head: 'band', accent: '1E2124', tableHead: 'E6E8EA', summary: false, cover: true, header: false },
  { id: 't10', name: '머리말 포함형', desc: '쪽 위에 공고명·기관 머리말, 공식 문서 느낌', numbering: 'roman', head: 'underline', accent: '063A74', tableHead: 'E6E8EA', summary: true, cover: false, header: true },
];

var ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ'];
var CIRCLE = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];

// 장 번호 표기 (i: 0부터)
function label(t, i) {
  if (t.numbering === 'roman') return ROMAN[i] + '.';
  if (t.numbering === 'circle') return CIRCLE[i];
  if (t.numbering === 'square') return '□';
  return (i + 1) + '.';
}

function byId(id) {
  for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === id) return TEMPLATES[i];
  return TEMPLATES[0];
}

// 견본 내용 (실제 문서가 아님)
var SAMPLE_DOC = {
  title: '(견본) 동네 음식점 온라인 판로 개척 사업계획서',
  sections: [
    { no: '0', title: '개요(요약)', lead: '배달 의존도를 낮추고 자체 주문 채널을 만들어 매출 구조를 안정화하고자 함', blocks: [
      { type: 'bullets', items: ['업종: 음식점업(서울, 업력 2년, 직원 3명)', '신청 사유: 배달앱 수수료 부담으로 영업이익률 하락', '목표: 자체 주문 비중 30% 달성'] } ] },
    { no: '1', title: '문제인식', lead: '배달앱 수수료가 매출의 약 18%를 차지해 이익이 줄고 있음', blocks: [
      { type: 'bullets', items: ['월 매출 [확인 필요: 금액] 중 배달 주문 비중 70%', '단골 고객과 직접 소통할 채널이 없음'] } ] },
    { no: '2', title: '실현가능성', lead: '3단계로 자체 주문 채널을 구축함', blocks: [
      { type: 'table', columns: ['단계', '기간', '할 일'], rows: [['1단계', '1~2개월', '주문 페이지 제작'], ['2단계', '3~4개월', '단골 대상 쿠폰 운영'], ['3단계', '5~6개월', '리뷰·재주문 관리']] },
      { type: 'table', columns: ['항목', '금액(원)', '비고'], rows: [['주문 페이지 제작', '1,500,000', '외주'], ['홍보물', '800,000', '전단·현수막'], ['합계', '2,300,000', '지원 한도 이내']] } ] },
    { no: '3', title: '성장전략', lead: '6개월 안에 자체 주문 비중 30%, 수수료 지출 20% 절감', blocks: [
      { type: 'p', text: '재주문 고객 데이터를 바탕으로 메뉴와 운영 시간을 조정하고, 절감한 수수료로 인력 1명을 추가 채용할 계획임.' } ] },
    { no: '4', title: '팀 구성', lead: '대표자가 운영·조리를 총괄하고 직원 3명이 주문·서빙을 맡음', blocks: [
      { type: 'bullets', items: ['대표: 외식업 경력 [확인 필요: 연수]', '직원: 주방 1명, 홀 2명'] } ] },
  ],
  notes: [],
};

module.exports = { TEMPLATES: TEMPLATES, byId: byId, label: label, SAMPLE_DOC: SAMPLE_DOC };
