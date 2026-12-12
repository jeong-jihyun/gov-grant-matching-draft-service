'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useBids } from '@/lib/useGrants';
import { useKeywords } from '@/lib/useKeywords';
import GrantRow from './GrantRow';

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
  const b = useBids(profile, ready, words, useWords);

  const byWords = b.results;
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
        <div className="seg" role="tablist" aria-label="참가 가능 여부로 거르기" style={{ marginTop: 12 }}>
          {FILTERS.map((f) => (
            <button key={f.key} type="button" role="tab" aria-selected={filter === f.key} className={filter === f.key ? 'on' : ''} onClick={() => setFilter(f.key)}>
              {f.label}<span>{counts[f.key] || 0}</span>
            </button>
          ))}
        </div>
        <p className="src-line">출처 <b>조달청 나라장터</b> · 최근 7일 게시·마감 전 용역 {b.total ? b.total.toLocaleString() + '건 중 ' + byWords.length + '건' : ''} · 내 지역 {profile.region} <Link href="/profile" className="text-link">바꾸기</Link></p>
      </div>

      {b.loading ? (
        <p className="muted" style={{ marginTop: 16 }}>입찰공고를 불러오는 중…</p>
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
