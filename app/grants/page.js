import Coming from '@/components/Coming';
export const metadata = { title: '공고 — 알맞춤' };
export default function Page() {
  return <Coming title="공고" stage={2} desc="신청 가능 → 자격 안 맞음 → 마감 순으로 공고를 보여 주고, 누르면 조건별 판정 표가 나옵니다." />;
}
