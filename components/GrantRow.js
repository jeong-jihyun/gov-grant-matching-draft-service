import Link from 'next/link';
import Core from '@/lib/core';
import Icon from './Icon';

export const STATUS = {
  eligible: { label: '신청 가능', cls: 'ok' },
  ineligible: { label: '자격 안 맞음', cls: 'bad' },
  closed: { label: '마감', cls: 'off' },
};

export function DdayChip({ r }) {
  if (r.status === 'closed') return null;
  const cls = r.daysLeft !== null && r.daysLeft <= 7 ? 'warn' : 'blue';
  return <span className={'chip ' + cls}>{r.dLabel}</span>;
}

// 공고 목록 한 줄
export default function GrantRow({ r }) {
  const s = STATUS[r.status];
  return (
    <Link href={'/grants/' + encodeURIComponent(r.id)} className={'grant-row' + (r.status === 'closed' ? ' is-closed' : '')}>
      <div className="grant-chips">
        <span className={'chip ' + s.cls}>{s.label}</span>
        <DdayChip r={r} />
        {r.status === 'eligible' && r.needsCheck && <span className="chip warn">원문 확인</span>}
      </div>
      <b className="grant-name">{r.grant.name}</b>
      <p className="grant-meta ellipsis">{r.grant.agency} · {r.grant.real ? r.grant.focus : '최대 ' + Core.won(r.grant.amount)}</p>
      <p className={'grant-reason ellipsis ' + s.cls}>{Core.reasonLine(r)}</p>
      <span className="grant-arrow"><Icon name="arrow" size={20} /></span>
    </Link>
  );
}
