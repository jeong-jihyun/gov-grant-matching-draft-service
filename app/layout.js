import 'pretendard-gov/dist/web/variable/pretendardvariable-gov-dynamic-subset.css';
import './globals.css';
import AppShell from '@/components/AppShell';

export const metadata = {
  metadataBase: new URL('https://gov-grant-matching-draft-service.vercel.app'),
  openGraph: { title: '알맞춤 — 내 조건에 맞는 지원사업 공고', description: '내 조건에 맞는 지원사업 공고만, 안 맞는 이유까지 알려 드려요.', locale: 'ko_KR', type: 'website' },
  title: '알맞춤 — 내 조건에 맞는 지원사업 공고',
  description: '사업자 조건으로 정부지원사업 공고 자격을 이유와 함께 판정하고, 마감 임박순으로 보여 주며 신청서 초안 틀을 만들어 줍니다.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
