'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useBids } from '@/lib/useGrants';
import { useKeywords } from '@/lib/useKeywords';
import GrantRow from './GrantRow';
import { SkeletonRows, Spinner } from './Loading';

const FILTERS = [
  { key: 'all', label: '전체' },
  { key: 'eligible', label: '참가 가능' },
  { key: 'ineligible', label: '지역 안 맞음' },
];

// 나라장터 용역 입찰공고 목록 (내 업종 검색어로 거르기)
export default function BidList({ profile, ready, saved }) {
  const { words, save, reset } = useKeywords(profile.industry);
  const [filter, setFilter] = useState('all');
  const [draft, setDraft] = useState('');
  const [useWords, setUseWords] = useState(true);
  const [shown, setShown] = useState(30);
  const [days, setDays] = useState(7);       // 공고 올라온 날 기준
  const [dueIn, setDueIn] = useState(0);     // 입찰 마감까지 (0 = 전체)
  const b = useBids(profile, ready, words, useWords, days);

  const byWords = b.results.filter((r) => !dueIn || (r.daysLeft !== null && r.daysLeft <= dueIn));
  const counts = { all: byWords.length, eligible: byWords.filter((r) => r.status === 'eligible').length, ineligible: byWords.filter((r) => r.status === 'ineligible').length };
  const list = byWords.filter((r) => filter === 'all' || r.status === filter);

  const add = (e) => {
    e.preventDefault();
    const w = draft.trim();
    if (w && !words.includes(w)) save([...words, w]);
    setDraft('');
  };

  return (
    <>
      <div className="card filter-card">
        <div className="kw-head">
          <b>{profile.industry} 관련 검색어</b>
          <label className="kw-toggle"><input type="checkbox" checked={useWords} onChange={(e) => setUseWords(e.target.checked)} /> 검색어로 거르기</label>
        </div>
        <div className="kw-list">
          {words.map((w) => (
            <button key={w} type="button" className="kw" onClick={() => save(words.filter((x) => x !== w))} aria-label={w + ' 빼기'}>{w}<span aria-hidden="true">×</span></button>
          ))}
          {!words.length && <span className="muted small">검색어가 없으면 용역 공고 전체를 보여 드려요.</span>}
        </div>
        <form className="kw-add" onSubmit={add}>
          <input className="input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="검색어 추가 (예: 홍보)" aria-label="검색어 추가" />
          <button type="submit" className="btn-outline">추가</button>
          <button type="button" className="linkbtn" onClick={reset}>기본값</button>
        </form>
        <div className="period-row">
          <label>
            <span>공고 올라온 날</span>
            <select className="input" value={days} onChange={(e) => { setDays(Number(e.target.value)); setShown(30); }}>
              {[3, 7, 14, 30].map((d) => <option key={d} value={d}>최근 {d}일</option>)}
            </select>
          </label>
          <label>
            <span>입찰 마감까지</span>
            <select className="input" value={dueIn} onChange={(e) => { setDueIn(Number(e.target.value)); setShown(30); }}>
              <option value={0}>전체</option>
              {[3, 7, 14, 30].map((d) => <option key={d} value={d}>{d}일 이내</option>)}
            </select>
          </label>
        </div>
        <div className="seg" role="tablist" aria-label="참가 가능 여부로 거르기" style={{ marginTop: 12 }}>
          {FILTERS.map((f) => (
            <button key={f.key} type="button" role="tab" aria-selected={filter === f.key} className={filter === f.key ? 'on' : ''} onClick={() => setFilter(f.key)}>
              {f.label}<span>{b.loading ? "·" : counts[f.key] || 0}</span>
            </button>
          ))}
        </div>
        <p className="src-line">{b.refreshing && <span className="refreshing"><Spinner size={12} label="새 공고 확인 중" /> · </span>}출처 <b>조달청 나라장터</b> · 최근 {days}일 게시·마감 전 용역 {b.total ? b.total.toLocaleString() + '건 중 ' + byWords.length + '건' : ''} · 내 지역 {profile.region} <Link href="/profile" className="text-link">바꾸기</Link></p>
      </div>

      {b.loading ? (
        <SkeletonRows label={'나라장터에서 최근 ' + days + '일 용역 공고를 찾는 중'} />
      ) : !b.ok ? (
        <div className="card empty empty-art" style={{ marginTop: 12 }}>
          <img src="/img/empty-grants.webp" alt="" width="480" height="320" />
          <b>나라장터 공고를 아직 불러오지 못했어요</b>
          <p className="small">공공데이터포털에서 '조달청_나라장터 입찰공고정보서비스' 활용신청이 승인되면 자동으로 보입니다.</p>
        </div>
      ) : list.length ? (
        <>
          <div className="grant-list">{list.slice(0, shown).map((r) => <GrantRow key={r.id} r={r} />)}</div>
          {list.length > shown && <button type="button" className="btn ghost" onClick={() => setShown(shown + 30)}>더 보기 ({shown}/{list.length})</button>}
        </>
      ) : (
        <div className="card empty empty-art" style={{ marginTop: 12 }}>
          <img src="/img/empty-grants.webp" alt="" width="480" height="320" />
          <b>검색어에 맞는 용역 공고가 없어요</b>
          <p className="small">검색어를 더하거나 '검색어로 거르기'를 꺼 보세요.</p>
        </div>
      )}
      {saved ? null : <p className="info">입찰은 업력·대표 나이가 아니라 참가 자격으로 판단해요. 업종 등록·중소기업 여부는 공고문에서 꼭 확인하세요.</p>}
    </>
  );
}
