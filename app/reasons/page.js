'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import Core from '@/lib/core';
import { useProfile } from '@/lib/useProfile';
import { useGrants } from '@/lib/useGrants';
import { DdayChip } from '@/components/GrantRow';
import { SkeletonRows } from '@/components/Loading';
import AutoMore from '@/components/AutoMore';

const GROUPS = [
  { key: 'almost', title: '조건 하나만 맞추면 되는 공고', desc: '시간이 지나거나 직원 수를 바꾸면 맞는 조건이 딱 하나예요.' },
  { key: 'time', title: '시간이 지나면 맞는 공고', desc: '업력이나 대표 나이가 차면 신청할 수 있어요. 다음 회차를 노려 보세요.' },
  { key: 'adjust', title: '직원 수를 바꾸면 맞는 공고', desc: '채용 계획이 있다면 참고하세요.' },
  { key: 'fixed', title: '바꿀 수 없는 조건이 있는 공고', desc: '업종·지역처럼 바꾸기 어려운 조건이 걸려 있어요.' },
];

function groupOf(ex) {
  if (ex.almost) return 'almost';
  return ex.worst;
}

export default function ReasonsPage() {
  const { ready, saved, profile } = useProfile();
  const g = useGrants(profile, ready);
  const [open, setOpen] = useState('almost');
  const [shown, setShown] = useState(20);

  const data = useMemo(() => {
    const items = g.results.filter((r) => r.status === 'ineligible').map((r) => ({ r, ex: Core.explain(r, profile) }));
    const by = { almost: [], time: [], adjust: [], fixed: [] };
    items.forEach((x) => { (by[groupOf(x.ex)] || by.fixed).push(x); });
    // 가장 많이 걸리는 조건
    const count = {};
    items.forEach((x) => x.ex.items.forEach((i) => { count[i.field] = (count[i.field] || 0) + 1; }));
    const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return { items, by, top };
  }, [g.results, profile]);

  const firstOpen = GROUPS.find((x) => data.by[x.key].length);
  const active = data.by[open] && data.by[open].length ? open : firstOpen ? firstOpen.key : open;
  const list = data.by[active] || [];

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">SCR-05 · 안 맞는 이유</p>
          <h1 className="page">안 맞는 이유</h1>
          <p className="lead">자격이 안 맞는 공고를 이유별로 묶었어요. 언제부터, 무엇을 바꾸면 맞는지도 알려 드려요.</p>
        </div>
        <img className="page-img" src="/img/reason-check.webp" alt="" width="480" height="401" />
      </div>

      {g.loading ? <SkeletonRows count={3} label="안 맞는 이유를 정리하는 중" /> : !data.items.length ? (
        <div className="card empty empty-art">
          <img src="/img/empty-grants.webp" alt="" width="480" height="320" />
          <b>자격이 안 맞는 공고가 없어요</b>
          <p className="small">지금 조건으로는 마감 전 공고가 모두 신청 가능하거나 원문 확인만 남았어요.</p>
          <Link href="/grants" className="btn ghost">공고 목록 보기</Link>
        </div>
      ) : (
        <>
          <section className="card reason-summary">
            <div className="card-head"><b>한눈에 보기</b><span className="muted small">{saved ? '내 조건' : '샘플 조건'} 기준 · 안 맞는 공고 {data.items.length}건</span></div>
            <ul className="top-reasons">
              {data.top.map(([field, n]) => (
                <li key={field}><b>{field}</b> 조건 때문에 <b className="num">{n}건</b>이 안 맞아요</li>
              ))}
            </ul>
            <Link href="/profile" className="text-link">내 조건 다시 확인하기</Link>
          </section>

          <div className="seg reason-seg" role="tablist" aria-label="이유 묶음">
            {GROUPS.map((x) => (
              <button key={x.key} type="button" role="tab" aria-selected={active === x.key} className={active === x.key ? 'on' : ''}
                onClick={() => { setOpen(x.key); setShown(20); }} disabled={!data.by[x.key].length}>
                {x.title.replace(' 공고', '').replace('조건 하나만 맞추면 되는', '하나만 맞추면').replace('시간이 지나면 맞는', '시간이 지나면').replace('직원 수를 바꾸면 맞는', '직원 수').replace('바꿀 수 없는 조건이 있는', '바꿀 수 없음')}
                <span>{data.by[x.key].length}</span>
              </button>
            ))}
          </div>
          <p className="group-desc">{(GROUPS.find((x) => x.key === active) || GROUPS[0]).desc}</p>

          <div className="grant-list">
            {list.slice(0, shown).map(({ r, ex }) => (
              <Link key={r.id} href={'/grants/' + encodeURIComponent(r.id)} className="grant-row reason-card">
                <div className="grant-chips">
                  <DdayChip r={r} />
                  {r.grant.real && <span className="chip blue">{r.grant.source}</span>}
                </div>
                <b className="grant-name">{r.grant.name}</b>
                <p className="grant-meta ellipsis">{r.grant.agency}</p>
                <ul className="issue-list">
                  {ex.items.map((i) => (
                    <li key={i.text}>
                      <span className={'chip issue-' + i.cls}>{i.tag}</span>
                      <p className="issue-text">{i.text}</p>
                      <p className="issue-tip">{i.tip}</p>
                    </li>
                  ))}
                </ul>
              </Link>
            ))}
          </div>
          <AutoMore shown={Math.min(shown, list.length)} total={list.length} onMore={setShown} step={20} />
        </>
      )}
    </>
  );
}
