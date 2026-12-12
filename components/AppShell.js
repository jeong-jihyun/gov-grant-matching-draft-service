'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon from './Icon';

const TABS = [
  { href: '/', label: '홈', icon: 'home' },
  { href: '/grants', label: '공고', icon: 'list' },
  { href: '/profile', label: '내 조건', icon: 'user' },
  { href: '/draft', label: '초안', icon: 'doc' },
  { href: '/my', label: '마이', icon: 'my' },
];

function isActive(path, href) {
  return href === '/' ? path === '/' : path.startsWith(href);
}

export default function AppShell({ children }) {
  const path = usePathname() || '/';
  return (
    <div className="shell">
      <aside className="side" aria-label="주 메뉴">
        <Link href="/" className="logo"><img src="/logo.png" alt="" className="mark" width="32" height="32" />알맞춤<small>지원사업 매칭</small></Link>
        <nav>
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} className={isActive(path, t.href) ? 'on' : ''}>
              <Icon name={t.icon} size={20} />{t.label}
            </Link>
          ))}
        </nav>
        <p className="side-note">공고 판정은 참고용입니다. 자격·서류는 꼭 공고문 원문으로 확인하세요.</p>
      </aside>

      <header className="top">
        <div className="top-in">
          <Link href="/" className="logo"><img src="/logo.png" alt="" className="mark" width="32" height="32" />알맞춤<small>지원사업 매칭</small></Link>
        </div>
      </header>

      <div className="body">
        <div className="notice" role="note">
          <Icon name="info" size={16} />
          <span>공고는 <b>가상 예시</b>이며 실제 공고가 아닙니다.</span>
        </div>
        <main className="main">{children}</main>
      </div>

      <nav className="tabbar" aria-label="하단 메뉴">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} className={isActive(path, t.href) ? 'on' : ''}>
            <Icon name={t.icon} size={22} />
            <span>{t.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
