'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Core from '@/lib/core';
import { useSaved } from '@/lib/useSaved';
import { seoulToday } from '@/lib/useProfile';
import { SkeletonRows } from '@/components/Loading';

// SCR-09 관심 공고: 마감 가까운 순, 마감 지난 공고는 아래로. 하나·여러 개·마감 지난 것 한 번에 빼기 + 되돌리기
export default function SavedPage() {
  const { saved, ready, removeMany, restore } = useSaved();
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState({});
  const [undo, setUndo] = useState(null); // { items, msg }
  const timer = useRef(null);
  const today = seoulToday();
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!ready) return <SkeletonRows count={3} label="관심 공고를 불러오는 중" />;

  const list = Object.entries(saved).map(([id, s]) => ({ id, s, n: Core.daysLeft(s.deadline, today) }))
    .sort((a, b) => ((a.n < 0) - (b.n < 0)) || (a.n - b.n));
  const closedIds = list.filter((x) => x.n !== null && x.n < 0).map((x) => x.id);
  const pickedIds = Object.keys(picked).filter((id) => picked[id] && saved[id]);

  const drop = (ids, label) => {
    const items = removeMany(ids);
    const n = Object.keys(items).length;
    if (!n) return;
    setPicked({});
    setUndo({ items, msg: label.replace('N', n) });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setUndo(null), 6000);
  };
  const doUndo = () => { restore(undo.items); setUndo(null); clearTimeout(timer.current); };
  const togglePick = (id) => setPicked((p) => ({ ...p, [id]: !p[id] }));
  const allPicked = list.length > 0 && pickedIds.length === list.length;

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
        <>
          <div className="saved-bar">
            {picking ? (
              <>
                <label className="pick-all"><input type="checkbox" checked={allPicked} onChange={() => setPicked(allPicked ? {} : Object.fromEntries(list.map((x) => [x.id, true])))} /> 모두 고르기</label>
                <span className="saved-bar-gap" />
                <button type="button" className="tool-btn danger" disabled={!pickedIds.length} onClick={() => drop(pickedIds, '관심 공고 N건을 뺐어요')}>고른 {pickedIds.length}건 빼기</button>
                <button type="button" className="tool-btn plain" onClick={() => { setPicking(false); setPicked({}); }}>끝내기</button>
              </>
            ) : (
              <>
                <span className="muted small">모두 {list.length}건{closedIds.length ? ' · 마감 지남 ' + closedIds.length + '건' : ''}</span>
                <span className="saved-bar-gap" />
                {closedIds.length > 0 && <button type="button" className="tool-btn danger" onClick={() => drop(closedIds, '마감 지난 공고 N건을 지웠어요')}>마감 지난 {closedIds.length}건 지우기</button>}
                <button type="button" className="tool-btn plain" onClick={() => setPicking(true)}>골라서 빼기</button>
              </>
            )}
          </div>

          <div className="grant-list">
            {list.map(({ id, s, n }) => {
              const closed = n !== null && n < 0;
              const on = !!picked[id];
              return (
                <div key={id} className={'grant-row saved-row' + (closed ? ' is-closed' : '') + (picking ? ' picking' : '') + (on ? ' picked' : '')} onClick={picking ? () => togglePick(id) : undefined}>
                  {picking && <input type="checkbox" className="pick-box" checked={on} onChange={() => togglePick(id)} onClick={(e) => e.stopPropagation()} aria-label={s.name + ' 고르기'} />}
                  <div className="grant-chips">
                    <span className={'chip ' + (closed ? 'off' : n <= 7 ? 'warn' : 'blue')}>{closed ? '마감 지남' : Core.dLabel(n)}</span>
                    <span className="chip off">{s.kind === 'bid' ? '용역 입찰' : '지원사업'} · {s.source}</span>
                  </div>
                  {picking ? <b className="grant-name">{s.name}</b> : <Link href={'/grants/' + encodeURIComponent(id)} className="grant-name">{s.name}</Link>}
                  <p className="grant-meta ellipsis">{s.agency} · 마감 {s.deadline}{s.closeTime ? ' ' + s.closeTime : ''}</p>
                  {!picking && (
                    <div className="para-tools">
                      {s.url && <a className="tool-btn" href={s.url} target="_blank" rel="noopener noreferrer" onClick={(e) => { if (window.open(s.url, '_blank', 'noopener,noreferrer')) e.preventDefault(); }}>원문 (새 창)</a>}
                      {s.kind !== 'bid' && !closed && <Link className="tool-btn" href={'/draft?id=' + encodeURIComponent(id)}>초안 쓰기</Link>}
                      <button type="button" className="tool-btn plain" onClick={() => drop([id], '관심 공고에서 뺐어요')}>빼기</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
      {undo && (
        <div className="toast toast-undo" role="status">
          <span>{undo.msg}</span>
          <button type="button" onClick={doUndo}>되돌리기</button>
        </div>
      )}
    </>
  );
}
