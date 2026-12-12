import Coming from '@/components/Coming';
export const metadata = { title: '신청서 초안 — 알맞춤' };
export default function Page() {
  return <Coming title="신청서 초안" stage={4} desc="공고를 고르면 7개 문단 틀을 만들고, [ ] 빈칸을 채우며 진행률을 보여 줍니다." />;
}
