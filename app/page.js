'use client';
import Link from 'next/link';
import Core from '@/lib/core';
import { useProfile } from '@/lib/useProfile';
import { useGrants } from '@/lib/useGrants';
import GrantRow from '@/components/GrantRow';
import { SkeletonRows, SkeletonBlock, Spinner } from '@/components/Loading';
import Icon from '@/components/Icon';
import AlertBanner from '@/components/AlertBanner';

export default function HomePage() {
  const { ready, saved, profile } = useProfile();
  const g = useGrants(profile, ready);
  if (!ready) return <SkeletonBlock lines={4} label="불러오는 중" />;

  const s = g.summary;
  const urgent = g.results.filter((x) => x.status === 'eligible' && x.urgent).slice(0, 3);

  return (
    <>
      <AlertBanner />
      <p className="eyebrow">SCR-01 · 홈</p>
      <h1 className="page">지원사업 한눈에 보기</h1>
      <p className="lead">내 조건으로 신청할 수 있는 공고와 마감이 가까운 공고를 모아 보여 드려요.</p>
      <div className="grid-2">
        <section className="hero" aria-label="요약">
          <div className="hero-text">
          <p>{saved ? '내 조건으로 지금 신청할 수 있는 공고' : '샘플 조건으로 본 신청 가능 공고'}</p>
          <div className="big">{g.loading ? <Spinner size={28} /> : s.eligible}<small>건</small></div>
          <div>
            <Link href="/grants" className="cta">공고 보기 <Icon name="arrow" size={18} /></Link>
          </div>
          </div>
          <img className="hero-img" src="/img/home-hero.webp" alt="" width="640" height="467" />
        </section>

        <section className="card" aria-label="내 사업체">
          <div className="card-head">
            <b>{saved ? '내 사업체' : '샘플 조건'}</b>
            <Link href="/profile" className="text-link">조건 바꾸기</Link>
          </div>
          <dl className="kv">
            <dt>업종·지역</dt><dd className="ellipsis">{profile.industry} · {profile.region}</dd>
            <dt>업력</dt><dd>{profile.bizYears}년</dd>
            <dt>직원 수</dt><dd>{profile.employees}명</dd>
            <dt>대표 나이</dt><dd>{profile.repAge}세</dd>
            <dt>기준일</dt><dd>{profile.today}</dd>
          </dl>
        </section>
      </div>

      <div className="counts">
        <div><b style={{ color: 'var(--ok)' }}>{g.loading ? <span className="sk sk-num" /> : s.eligible}</b><span>신청 가능</span></div>
        <div><b style={{ color: 'var(--bad)' }}>{g.loading ? <span className="sk sk-num" /> : s.ineligible}</b><span>자격 안 맞음</span></div>
        <div><b style={{ color: 'var(--off)' }}>{g.loading ? <span className="sk sk-num" /> : s.closed}</b><span>마감</span></div>
      </div>

      <h2>마감 임박 <span className="muted small">신청 가능 · 7일 이내</span></h2>
      {g.loading ? <SkeletonRows count={2} label="마감 임박 공고를 찾는 중" /> : urgent.length ? (
        <div className="grant-list" style={{ marginTop: 0 }}>{urgent.map((x) => <GrantRow key={x.id} r={x} />)}</div>
      ) : (
        <p className="info" style={{ margin: 0 }}>7일 안에 마감되는 신청 가능 공고는 없어요.</p>
      )}

      <h2>빠른 메뉴</h2>
      <nav className="quick">
        <Link href="/profile"><Icon name="user" /><span>조건 입력</span></Link>
        <Link href="/grants"><Icon name="list" /><span>공고 목록</span></Link>
        <Link href="/draft"><Icon name="doc" /><span>신청서 초안</span></Link>
      </nav>

      {!saved && (
        <p className="info">아직 내 조건을 넣지 않아 샘플 조건(음식점업·서울·업력 2년·직원 3명·대표 34세)으로 보여 드려요.</p>
      )}
    </>
  );
}
