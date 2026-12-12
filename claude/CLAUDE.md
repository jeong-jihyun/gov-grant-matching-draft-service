# CLAUDE.md
- 항목: PRJ-0092 정부지원사업 공고 매칭·신청서 초안 서비스 '알맞춤'. Next.js(App Router, JS) + Vercel.
- 핵심 판정은 lib/core.js(순수 함수, node 시험 공용). 화면은 app/ 아래 페이지, 공용은 components/.
- 사용자 결정(2026-12-12): Next.js로 재구성, 실제 공고 연결(2단계, 공공데이터 API 키 필요), Vercel 정식 주소로 단계별 배포.
- 가상 예시 공고(SAMPLE_GRANTS)는 이름 앞 (예시)를 지우지 않는다. 실제 공고는 출처·원문 링크와 함께 구분해 보여 준다.
- 저장은 localStorage(prj0092-v1, try/catch). 결제·신청서 제출 없음.
- 시험: `npm test` (node --test tests/test_all.js). 기준값 경계는 포함(이상/이하), 마감일 당일은 신청 가능.
- 진행 상황은 docs/인수인계.md 참고.
