'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useProfile } from '@/lib/useProfile';
import { useGrants } from '@/lib/useGrants';
import GrantRow from '@/components/GrantRow';
import BidList from '@/components/BidList';
import { SkeletonRows } from '@/components/Loading';
import AutoMore from '@/components/AutoMore';

const FILTERS = [
  { key: 'all', label: '전체' },
  { key: 'eligible', label: '신청 가능' },
  { key: 'ineligible', label: '자격 안 맞음' },
  { key: 'closed', label: '마감' },
];

function timeLabel(iso) {
  if (!iso) return '';
  const d = new Date(new Date(iso).getTime() + 9 * 3600 * 1000);
  return d.toISOString().slice(5, 16).replace('T', ' ').replace('-', '.');
}

export default function GrantsPage() {
  const { ready, saved, profile } = useProfile();
  const g = useGrants(profile, ready);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('grants');
  const [shown, setShown] = useState(30);
  useEffect(() => { setShown(30); }, [filter, q]);
  useEffect(() => { if (new URLSearchParams(window.location.search).get('tab') === 'bids') setTab('bids'); }, []);
  const pickTab = (t) => { setTab(t); try { window.history.replaceState(null, '', t === 'bids' ? '/grants?tab=bids' : '/grants'); } catch (e) {} };

  const counts = { all: g.results.length, ...g.summary };
  const query = q.trim();
  const list = g.results.filter((r) =>
    (filter === 'all' || r.status === filter) &&
    (!query || (r.grant.name + ' ' + r.grant.agency + ' ' + (r.grant.focus || '')).includes(query)));

  return (
    <>
      <p className="eyebrow">SCR-02 · 공고 목록</p>
      <h1 className="page">공고</h1>
      <p className="lead">{tab === 'bids' ? '나라장터 용역 입찰공고 중 내 업종 검색어에 맞는 공고를 입찰 마감이 가까운 순서로 보여 드려요.' : '신청 가능 → 자격 안 맞음 → 마감 순서로, 같은 묶음 안에서는 마감이 가까운 공고부터 보여 드려요.'}</p>

      <div className="kind-tabs" role="tablist" aria-label="공고 종류">
        <button type="button" role="tab" aria-selected={tab === 'grants'} className={tab === 'grants' ? 'on' : ''} onClick={() => pickTab('grants')}>지원사업</button>
        <button type="button" role="tab" aria-selected={tab === 'bids'} className={tab === 'bids' ? 'on' : ''} onClick={() => pickTab('bids')}>용역 입찰</button>
      </div>

      {tab === 'bids' ? <BidList profile={profile} ready={ready} saved={saved} /> : <>
      <div className="card filter-card">
        <div className="filter-row">
          <div className="seg" role="tablist" aria-label="상태로 거르기">
            {FILTERS.map((f) => (
              <button key={f.key} type="button" role="tab" aria-selected={filter === f.key}
                className={filter === f.key ? 'on' : ''} onClick={() => setFilter(f.key)}>
                {f.label}<span>{g.loading ? "·" : counts[f.key] || 0}</span>
              </button>
            ))}
          </div>
          <input className="input search" type="search" placeholder="공고 이름·기관 검색" value={q} onChange={(e) => setQ(e.target.value)} aria-label="공고 검색" />
        </div>
        <p className="src-line">
          출처 <b>{g.source}</b>{g.isReal && g.fetchedAt ? ' · ' + timeLabel(g.fetchedAt) + ' 기준' : ''}
          {' · '}{saved ? '내 조건' : '샘플 조건'}({profile.industry}·{profile.region}·업력 {profile.bizYears}년) <Link href="/profile" className="text-link">바꾸기</Link>
        </p>
      </div>

      {!g.loading && g.summary.ineligible > 0 && (
        <Link href="/reasons" className="reason-link">자격이 안 맞는 공고 {g.summary.ineligible}건 · 이유 한눈에 보기<span aria-hidden="true">›</span></Link>
      )}
      {g.loading ? (
        <SkeletonRows label="지원사업 공고를 불러오는 중" />
      ) : g.errors.length ? (
        <div className="card empty" style={{ marginTop: 12 }}>
          <b>내 조건을 먼저 확인해 주세요</b>
          <p className="small">{g.errors[0]}</p>
          <Link href="/profile" className="btn ghost">내 조건 고치기</Link>
        </div>
      ) : list.length ? (
        <>
          <div className="grant-list">
            {list.slice(0, shown).map((r) => <GrantRow key={r.id} r={r} />)}
          </div>
          <AutoMore shown={Math.min(shown, list.length)} total={list.length} onMore={setShown} />
        </>
      ) : (
        <div className="card empty empty-art" style={{ marginTop: 12 }}>
          <img src="/img/empty-grants.webp" alt="" width="480" height="320" />
          <b>{query ? '검색어에 맞는 공고가 없어요' : filter === 'eligible' ? '지금 조건으로 신청 가능한 공고가 없어요' : '보여 드릴 공고가 없어요'}</b>
          <p className="small">{filter === 'eligible' ? '자격 안 맞음 탭에서 어떤 조건이 걸리는지 확인해 보세요.' : '검색어나 필터를 바꿔 보세요.'}</p>
          {filter !== 'all' && <button type="button" className="btn ghost" onClick={() => { setFilter('all'); setQ(''); }}>전체 공고 보기</button>}
        </div>
      )}
      </>}
    </>
  );
}
