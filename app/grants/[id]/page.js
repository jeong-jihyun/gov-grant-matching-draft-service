'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Core from '@/lib/core';
import { useProfile } from '@/lib/useProfile';
import { useGrants, useBids } from '@/lib/useGrants';
import { statusOf, DdayChip } from '@/components/GrantRow';
import Icon from '@/components/Icon';
import { SkeletonBlock } from '@/components/Loading';
import SaveButton from '@/components/SaveButton';

function range(min, max, unit, lt) {
  if (min === undefined && max === undefined && lt === undefined) return '제한 없음';
  if (lt !== undefined) return (min !== undefined ? min + unit + ' 이상 ' : '') + lt + unit + ' 미만';
  if (min !== undefined && max !== undefined) return min + '~' + max + unit;
  if (min !== undefined) return min + unit + ' 이상';
  return max + unit + ' 이하';
}

// 조건별 판정 표의 한 줄
function rowsFor(g, p, r) {
  const has = (word) => r.reasons.some((x) => x.startsWith(word));
  const rows = [];
  const unknownJoined = r.unknown.join(' ');
  rows.push({ k: '업종', std: g.industries && g.industries.length ? g.industries.join('·') : (g.real ? '공고문 확인' : '제한 없음'), mine: p.industry,
    v: g.real && !(g.industries && g.industries.length) ? 'check' : has('업종') ? 'bad' : 'ok' });
  rows.push({ k: '지역', std: g.regions && g.regions.length ? g.regions.join('·') : (g.real && unknownJoined.includes('지역') ? '공고문 확인' : '전국'), mine: p.region,
    v: unknownJoined.includes('지역') ? 'check' : has('지역') ? 'bad' : 'ok' });
  rows.push({ k: '업력', std: unknownJoined.includes('창업 기간') ? '공고문 확인' : range(g.minBizYears, g.maxBizYears, '년', g.maxBizYearsLt), mine: p.bizYears + '년',
    v: unknownJoined.includes('창업 기간') ? 'check' : has('업력') ? 'bad' : 'ok' });
  rows.push({ k: '직원 수', std: g.real ? '공고문 확인' : range(g.minEmployees, g.maxEmployees, '명'), mine: p.employees + '명',
    v: g.real ? 'check' : has('직원') ? 'bad' : 'ok' });
  rows.push({ k: '대표 나이', std: unknownJoined.includes('나이') ? '공고문 확인' : range(g.minRepAge, g.maxRepAge, '세'), mine: p.repAge + '세',
    v: unknownJoined.includes('나이') ? 'check' : has('대표 나이') ? 'bad' : 'ok' });
  return rows;
}

// 입찰공고 판정 표: 참가 지역·참가 자격·입찰 마감
function bidRows(g, p, r) {
  const regionUnknown = r.unknown.some((x) => x.includes('지역'));
  return [
    { k: '참가 지역', std: regionUnknown ? '공고문 확인' : (g.regions.length ? g.regions.join('·') : '전국'), mine: p.region,
      v: regionUnknown ? 'check' : r.reasons.some((x) => x.startsWith('지역')) ? 'bad' : 'ok' },
    { k: '참가 자격', std: '공고문 확인', mine: '—', v: 'check' },
    { k: '입찰 마감', std: g.deadline + (g.closeTime ? ' ' + g.closeTime : ''), mine: r.dLabel, v: r.status === 'closed' ? 'bad' : 'ok' },
  ];
}

const V = { ok: { t: '맞음', c: 'ok' }, bad: { t: '안 맞음', c: 'bad' }, check: { t: '원문 확인', c: 'warn' } };

export default function GrantDetailPage() {
  const params = useParams();
  const id = decodeURIComponent(String(params.id || ''));
  const { ready, profile } = useProfile();
  const isBid = id.startsWith('N');
  const gAll = useGrants(profile, ready);
  const bAll = useBids(profile, ready);
  const g = isBid ? bAll : gAll;

  if (g.loading) return (<><div style={{ height: 24 }} /><SkeletonBlock lines={4} label="공고를 불러오는 중" /><SkeletonBlock lines={5} /></>);
  const r = g.results.find((x) => x.id === id);
  if (!r) {
    return (
      <div className="card empty empty-art" style={{ marginTop: 24 }}>
        <img src="/img/empty-grants.webp" alt="" width="480" height="320" />
        <b>공고를 찾을 수 없어요</b>
        <p className="small">마감되어 목록에서 빠졌거나 주소가 바뀌었을 수 있어요.</p>
        <Link href={isBid ? '/grants?tab=bids' : '/grants'} className="btn ghost">공고 목록으로</Link>
      </div>
    );
  }
  const gr = r.grant;
  const s = statusOf(r);
  const rows = isBid ? bidRows(gr, profile, r) : rowsFor(gr, profile, r);

  return (
    <>
      <Link href={isBid ? '/grants?tab=bids' : '/grants'} className="back-link"><span className="flip"><Icon name="arrow" size={18} /></span>공고 목록</Link>
      <p className="eyebrow">SCR-03 · 공고 상세</p>
      <div className="grant-chips" style={{ marginBottom: 8 }}>
        <span className={'chip ' + s.cls}>{s.label}</span>
        <DdayChip r={r} />
        {gr.real && <span className="chip blue">{gr.source}</span>}
      </div>
      <h1 className="page detail-title">{gr.name}</h1>
      <p className="lead">{gr.agency}</p>

      <div className="detail-grid">
        <section className="card">
          <div className="card-head"><b>공고 요약</b></div>
          <dl className="kv">
            <dt>{isBid ? '용역 구분' : '지원 분야'}</dt><dd>{gr.focus}</dd>
            {!gr.real && <><dt>지원 규모</dt><dd>최대 {Core.won(gr.amount)}</dd></>}
            {isBid && <><dt>추정 금액</dt><dd>{gr.amount ? Core.won(gr.amount) : '공고문 확인'}</dd></>}
            {isBid && gr.method && <><dt>계약 방법</dt><dd>{gr.method}</dd></>}
            {isBid && gr.noticeAgency && gr.noticeAgency !== gr.agency && <><dt>공고 기관</dt><dd>{gr.noticeAgency}</dd></>}
            {gr.start && <><dt>접수 시작</dt><dd>{gr.start}</dd></>}
            <dt>{isBid ? '입찰 마감' : '접수 마감'}</dt><dd>{gr.deadline}{gr.closeTime ? ' ' + gr.closeTime : ''} <span className="muted small">({r.dLabel})</span></dd>
            {gr.target && <><dt>신청 대상</dt><dd>{gr.target}</dd></>}
          </dl>
          {gr.summary && <p className="detail-summary">{gr.summary}</p>}
        </section>

        <section className="card">
          <div className="card-head"><b>조건별 판정</b><span className="muted small">공고 기준 / 내 값</span></div>
          <table className="cond-table">
            <thead><tr><th>조건</th><th>공고 기준</th><th>내 값</th><th>판정</th></tr></thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.k}>
                  <th scope="row">{x.k}</th>
                  <td>{x.std}</td>
                  <td>{x.mine}</td>
                  <td><span className={'chip ' + V[x.v].c}>{V[x.v].t}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {r.status === 'ineligible' && (
            <ul className="issue-list">
              {Core.explain(r, profile).items.map((i) => (
                <li key={i.text}>
                  <span className={'chip issue-' + i.cls}>{i.tag}</span>
                  <p className="issue-text">{i.text}</p>
                  <p className="issue-tip">{i.tip}</p>
                </li>
              ))}
            </ul>
          )}
          {r.status === 'ineligible' && !isBid && <Link href="/reasons" className="text-link" style={{ display: 'inline-block', marginTop: 12 }}>다른 공고의 안 맞는 이유도 보기</Link>}
        </section>
      </div>

      <p className="info">판정은 참고용이에요. 자격·제출 서류는 반드시 공고문 원문으로 다시 확인하세요.</p>

      <div className="detail-actions">
        <SaveButton id={r.id} grant={gr} big />
        {gr.url
          ? <a className="btn" href={gr.url} target="_blank" rel="noopener noreferrer"
              onClick={(e) => {
                // 일부 휴대폰 앱 안 브라우저는 target 을 무시하므로 새 창을 직접 연다
                const w = window.open(gr.url, '_blank', 'noopener,noreferrer');
                if (w) e.preventDefault();
              }}>공고문 원문 보기 (새 창) ↗</a>
          : <span className="btn is-disabled" aria-disabled="true">원문 없음 (가상 예시)</span>}
        {isBid
          ? <Link className="btn ghost" href="/grants?tab=bids">다른 입찰공고 보기</Link>
          : <Link className="btn ghost" href={'/draft?id=' + encodeURIComponent(r.id)}>신청서 초안 만들기</Link>}
      </div>
    </>
  );
}
