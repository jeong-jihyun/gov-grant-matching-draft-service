'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useProfile } from '@/lib/useProfile';
import { useSaved, useAlerts } from '@/lib/useSaved';
import { useDrafts } from '@/lib/useDrafts';
import Icon from '@/components/Icon';
import { SkeletonBlock } from '@/components/Loading';

// SCR-10 마이: 내 조건 요약, 관심 공고·초안·제안서 수, 설정 메뉴
export default function MyPage() {
  const { ready, saved: hasProfile, profile } = useProfile();
  const { saved, ready: sReady } = useSaved();
  const { alerts } = useAlerts();
  const drafts = useDrafts();
  const [proposals, setProposals] = useState(0);
  useEffect(() => { try { setProposals(Object.keys(JSON.parse(window.localStorage.getItem('prj0092-proposals') || '{}')).length); } catch (e) {} }, []);
  if (!ready || !sReady || !drafts.ready) return <SkeletonBlock lines={5} label="마이 화면을 불러오는 중" />;

  const menu = [
    { href: '/my/saved', icon: 'star', title: '관심 공고', desc: '담아 둔 공고와 마감일', badge: Object.keys(saved).length + '건' },
    { href: '/my/alerts', icon: 'bell', title: '알림 설정', desc: '마감 임박 관심 공고 알림', badge: alerts.on ? '켜짐' : '꺼짐' },
    { href: '/draft', icon: 'doc', title: '쓰던 초안·제안서', desc: '신청서 초안과 AI 표준 제안서', badge: Object.keys(drafts.all).length + '개' },
    { href: '/my/data', icon: 'data', title: '공고 데이터 안내·저장 관리', desc: '공고 출처, 갱신 주기, 기기 저장 데이터', badge: '' },
  ];
  return (
    <>
      <p className="eyebrow">SCR-10 · 마이</p>
      <h1 className="page">마이</h1>
      <p className="lead">로그인 없이 쓰는 앱이에요. 아래 내용은 모두 이 기기에만 저장돼요.</p>

      <section className="card">
        <div className="card-head"><b>{hasProfile ? '내 사업체' : '샘플 조건'}</b><Link href="/profile" className="text-link">조건 바꾸기</Link></div>
        <dl className="kv">
          <dt>업종·지역</dt><dd className="ellipsis">{profile.industry} · {profile.region}</dd>
          <dt>업력·직원</dt><dd>{profile.bizYears}년 · {profile.employees}명</dd>
          <dt>대표 나이</dt><dd>{profile.repAge}세</dd>
        </dl>
      </section>

      <div className="counts" style={{ marginTop: 12 }}>
        <div><b>{Object.keys(saved).length}</b><span>관심 공고</span></div>
        <div><b>{Object.keys(drafts.all).length}</b><span>쓰던 초안</span></div>
        <div><b>{proposals}</b><span>만든 제안서</span></div>
      </div>

      <nav className="my-menu card">
        {menu.map((m) => (
          <Link key={m.href} href={m.href} className="my-item">
            <span className="my-icon"><Icon name={m.icon} size={20} /></span>
            <span className="my-text"><b>{m.title}</b><small>{m.desc}</small></span>
            {m.badge && <span className="chip blue">{m.badge}</span>}
            <span aria-hidden="true" className="my-arrow">›</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
