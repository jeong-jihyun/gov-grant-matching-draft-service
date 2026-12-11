# 설계 요약
알맞춤(ALMATCHUM) — 내 조건에 맞는 공고만, 안 맞는 이유까지. 사업자 조건(업종·지역·업력·직원 수·대표 나이)으로 공고 자격을 이유와 함께 판정하고, 마감 임박순으로 알려 주며 신청서 문단 틀을 만들어 주는 모바일 서비스.

## 기존 코드 (변경 없음)
- core.js: 순수 함수. 브라우저(window.Core)와 node(module.exports) 양쪽에서 쓴다.
- 입력: 업종, 지역(목록에서 선택), 업력(년, 0 이상), 직원 수(0 이상 정수), 대표 나이(15~100 정수), 오늘 날짜(YYYY-MM-DD). 오늘 날짜를 입력으로 받아 시험이 날짜에 흔들리지 않게 한다.
- 공고: id, name, agency, industries[], regions[](빈 목록 = 제한 없음), minBizYears/maxBizYears, minEmployees/maxEmployees, minRepAge/maxRepAge(없으면 제한 없음), deadline, amount(만 원), focus. 모두 가상 예시.
- 판정: 조건별로 일치 사유/불일치 사유를 모은다. 불일치가 하나라도 있으면 ineligible, 마감일이 지났거나 읽을 수 없으면 closed. 경계값은 포함.
- 마감: 남은 날 = 마감일 − 오늘 (UTC 일 수). 0이면 '오늘 마감'으로 아직 신청 가능. 7일 이내는 임박 표시.
- 정렬: eligible → ineligible → closed. 각 안에서 남은 날 오름차순, 같으면 id순. closed는 최근 마감 먼저.
- 초안: 7개 문단(개요, 자격 충족 사유, 동기, 추진 계획, 지원금 사용 계획, 기대 효과, 제출 전 확인). 모르는 값은 [ ] 빈칸. 자격 불일치·마감이면 경고 문구.
- 저장: localStorage 키 prj0092-v1, 읽기·쓰기 모두 try/catch.

## 모바일 확장 설계 (docs 산출물)
- 기존 app/core.js 엔진은 그대로 두고 화면·API로 감싼다.
- 디자인: 주요색 #8B2635 + 강조색 #9BE7C4, Pretendard, 카드 18px, 하단 탭 5개(홈 / 공고 / 내 조건 / 초안 / 마이).
- 자세한 내용: UI·기능정의서·API·디자인시스템 docx 4종, 모바일 프로토타입 html, 디자인 이미지 3장.
