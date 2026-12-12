---
name: gov-grant-matching-draft-service
description: 사업자 조건(업종·업력·지역·직원 수·대표 나이)으로 지원사업 공고 자격을 이유와 함께 판정하고 마감 임박순으로 보여 주며, 신청서 초안(문단 틀)을 만드는 Next.js 웹앱 '알맞춤'. 공고 매칭·초안 규칙을 고칠 때 사용.
---
# 사용
- 계산: lib/core.js (`validateProfile`, `evaluate`, `rank`, `summarize`, `draftApplication`, `daysLeft`).
- 화면: app/ (홈 / 공고 / 내 조건 / 초안 / 마이), 공용 components/, 저장 lib/useProfile.js.
- 실행: `npm install && npm run dev`, 시험: `npm test`
- 한계: 예시 공고는 가상이며 (예시)가 붙는다. 신청서 제출·결제 없음.
