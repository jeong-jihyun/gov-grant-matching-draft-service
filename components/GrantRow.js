import Link from 'next/link';
import Core from '@/lib/core';
import Icon from './Icon';
import SaveButton from './SaveButton';

export const BID_STATUS = {
  eligible: { label: '참가 가능', cls: 'ok' },
  ineligible: { label: '지역 안 맞음', cls: 'bad' },
  closed: { label: '마감', cls: 'off' },
};
export const statusOf = (r) => (r.grant.kind === 'bid' ? BID_STATUS : STATUS)[r.status];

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
  const s = statusOf(r);
  return (
    <Link href={'/grants/' + encodeURIComponent(r.id)} className={'grant-row' + (r.status === 'closed' ? ' is-closed' : '')}>
      <div className="grant-chips">
        <span className={'chip ' + s.cls}>{s.label}</span>
        <DdayChip r={r} />
        {r.grant.kind === 'bid' && r.status !== 'closed' && r.grant.closeTime && <span className="chip off">{r.grant.closeTime} 마감</span>}
        {r.status === 'eligible' && r.needsCheck && <span className="chip warn">원문 확인</span>}
      </div>
      <b className="grant-name">{r.grant.name}</b>
      <p className="grant-meta ellipsis">{r.grant.agency} · {r.grant.kind === 'bid' ? (r.grant.amount ? '추정 ' + Core.won(r.grant.amount) : '금액 공고문 확인') : r.grant.real ? r.grant.focus : '최대 ' + Core.won(r.grant.amount)}</p>
      <p className={'grant-reason ellipsis ' + s.cls}>{Core.reasonLine(r)}</p>
      <span className="grant-save"><SaveButton id={r.id} grant={r.grant} /></span>
    </Link>
  );
}
