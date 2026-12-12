'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon from './Icon';
import { useGrantData } from '@/lib/useGrants';

// 화면은 '가상 예시' 안내를 항상 보여 준다 (시험에서 확인)
const GROUPS = [
  { label: '서비스', tabs: [
    { href: '/', label: '홈', icon: 'home' },
    { href: '/grants', label: '공고', icon: 'list' },
    { href: '/profile', label: '내 조건', icon: 'user' },
    { href: '/draft', label: '신청서 초안', short: '초안', icon: 'doc' },
  ] },
  { label: '내 정보', tabs: [
    { href: '/my', label: '마이', icon: 'my' },
  ] },
];
const TABS = GROUPS.flatMap((g) => g.tabs);

function isActive(path, href) {
  return href === '/' ? path === '/' : path.startsWith(href);
}

export default function AppShell({ children }) {
  const path = usePathname() || '/';
  const { data } = useGrantData();
  const real = !!(data && data.source === 'kstartup' && Array.isArray(data.grants));
  return (
    <div className="shell">
      <header className="top">
        <div className="top-in">
          <Link href="/" className="logo"><img src="/logo.png" alt="" className="mark" width="32" height="32" />알맞춤<small>지원사업 매칭</small></Link>
          <div className="top-actions">
            <Link href="/profile" className="btn-outline">내 조건 입력</Link>
          </div>
        </div>
      </header>

      <aside className="side" aria-label="주 메뉴">
        {GROUPS.map((g) => (
          <nav key={g.label} aria-label={g.label}>
            <p className="side-label">{g.label}</p>
            {g.tabs.map((t) => (
              <Link key={t.href} href={t.href} className={isActive(path, t.href) ? 'on' : ''}>
                <Icon name={t.icon} size={20} />{t.label}
              </Link>
            ))}
          </nav>
        ))}
        <p className="side-note">공고 판정은 참고용입니다. 자격·서류는 꼭 공고문 원문으로 확인하세요.</p>
      </aside>

      <div className="body">
        <div className="notice" role="note">
          <Icon name="info" size={16} />
          {real
            ? <span>공고 출처: <b>K-Startup(창업진흥원)</b>. 판정은 참고용이니 신청 전 공고문 원문을 꼭 확인하세요.</span>
            : <span>공고는 <b>가상 예시</b>이며 실제 공고가 아닙니다.</span>}
        </div>
        <main className="main">{children}</main>
      </div>

      <nav className="tabbar" aria-label="하단 메뉴">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} className={isActive(path, t.href) ? 'on' : ''}>
            <Icon name={t.icon} size={22} />
            <span>{t.short || t.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
