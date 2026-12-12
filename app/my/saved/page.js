'use client';
import { useState } from 'react';
import Link from 'next/link';
import Core from '@/lib/core';
import { useSaved } from '@/lib/useSaved';
import { seoulToday } from '@/lib/useProfile';
import { SkeletonRows } from '@/components/Loading';

// SCR-09 관심 공고: 마감 가까운 순, 마감 지난 공고는 아래로
export default function SavedPage() {
  const { saved, ready, remove } = useSaved();
  const [toast, setToast] = useState('');
  const today = seoulToday();
  if (!ready) return <SkeletonRows count={3} label="관심 공고를 불러오는 중" />;
  const list = Object.entries(saved).map(([id, s]) => ({ id, s, n: Core.daysLeft(s.deadline, today) }))
    .sort((a, b) => ((a.n < 0) - (b.n < 0)) || (a.n - b.n));
  const del = (id) => { remove(id); setToast('관심 공고에서 뺐어요'); setTimeout(() => setToast(''), 2000); };

  return (
    <>
      <Link href="/my" className="back-link"><span className="flip">›</span> 마이</Link>
      <div className="page-head">
        <div>
          <p className="eyebrow">SCR-09 · 관심 공고</p>
          <h1 className="page">관심 공고</h1>
          <p className="lead">공고 목록이나 상세 화면의 별을 눌러 담아요. 마감이 가까운 순서로 보여 드려요.</p>
        </div>
        <img className="page-img" src="/img/empty-saved.webp" alt="" width="480" height="380" />
      </div>
      {!list.length ? (
        <div className="card empty">
          <b>아직 담은 공고가 없어요</b>
          <p className="small">마음에 드는 공고의 별(☆)을 눌러 보세요. 마감이 다가오면 앱을 열 때 알려 드려요.</p>
          <Link href="/grants" className="btn ghost">공고 보러 가기</Link>
        </div>
      ) : (
        <div className="grant-list">
          {list.map(({ id, s, n }) => {
            const closed = n !== null && n < 0;
            return (
              <div key={id} className={'grant-row saved-row' + (closed ? ' is-closed' : '')}>
                <div className="grant-chips">
                  <span className={'chip ' + (closed ? 'off' : n <= 7 ? 'warn' : 'blue')}>{Core.dLabel(n)}</span>
                  <span className="chip off">{s.kind === 'bid' ? '용역 입찰' : '지원사업'} · {s.source}</span>
                </div>
                <Link href={'/grants/' + encodeURIComponent(id)} className="grant-name">{s.name}</Link>
                <p className="grant-meta ellipsis">{s.agency} · 마감 {s.deadline}{s.closeTime ? ' ' + s.closeTime : ''}</p>
                <div className="para-tools">
                  {s.url && <a className="tool-btn" href={s.url} target="_blank" rel="noopener noreferrer" onClick={(e) => { if (window.open(s.url, '_blank', 'noopener,noreferrer')) e.preventDefault(); }}>원문 (새 창)</a>}
                  {s.kind !== 'bid' && !closed && <Link className="tool-btn" href={'/draft?id=' + encodeURIComponent(id)}>초안 쓰기</Link>}
                  <button type="button" className="tool-btn" onClick={() => del(id)}>빼기</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
