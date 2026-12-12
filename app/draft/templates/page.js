'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import TPL from '@/lib/proposalTemplates';
import ProposalDoc from '@/components/ProposalDoc';

const KEY = 'prj0092-template';

// 표준 제안서 10종 양식 견본 고르기
export default function TemplatesPage() {
  const [picked, setPicked] = useState('t01');
  const [open, setOpen] = useState(null);
  const [back, setBack] = useState('/draft');
  useEffect(() => {
    try { setPicked(window.localStorage.getItem(KEY) || 't01'); } catch (e) {}
    const id = new URLSearchParams(window.location.search).get('id');
    if (id) setBack('/draft?id=' + encodeURIComponent(id));
  }, []);
  const choose = (id) => { setPicked(id); try { window.localStorage.setItem(KEY, id); } catch (e) {} };
  const meta = { grantName: '(견본) 소상공인 온라인 판로 개척', agency: '가상소상공인지원센터', company: '맛나식당', date: '2026. 12. 12.' };
  const cur = open ? TPL.byId(open) : null;

  return (
    <>
      <Link href={back} className="back-link"><span className="flip">›</span> 초안으로 돌아가기</Link>
      <p className="eyebrow">SCR-08 · 제안서 양식</p>
      <h1 className="page">제안서 양식 10종</h1>
      <p className="lead">AI가 표준 제안서를 만들 때 쓸 양식을 골라 주세요. 글꼴(맑은 고딕 11pt)·줄간격 160%·검정 본문은 모두 같고, 장 번호·제목 모양·표·요약 상자·표지가 달라요. 아래 내용은 견본이에요.</p>

      <div className="tpl-grid">
        {TPL.TEMPLATES.map((t, i) => (
          <div key={t.id} className={'tpl-card' + (picked === t.id ? ' on' : '')}>
            <button type="button" className="tpl-thumb" onClick={() => setOpen(t.id)} aria-label={t.name + ' 크게 보기'}>
              <div className="tpl-scale"><ProposalDoc doc={TPL.SAMPLE_DOC} t={t} meta={meta} /></div>
            </button>
            <div className="tpl-info">
              <b>{i + 1}. {t.name}</b>
              <p>{t.desc}</p>
              <div className="tpl-actions">
                <button type="button" className="btn-outline" onClick={() => setOpen(t.id)}>크게 보기</button>
                <button type="button" className={picked === t.id ? 'btn-outline picked' : 'btn-outline'} onClick={() => choose(t.id)}>{picked === t.id ? '선택됨' : '이 양식 선택'}</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {cur && (
        <div className="tpl-modal" role="dialog" aria-modal="true" aria-label={cur.name + ' 견본'} onClick={() => setOpen(null)}>
          <div className="tpl-modal-in" onClick={(e) => e.stopPropagation()}>
            <div className="tpl-modal-head">
              <b>{cur.name}</b>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn-outline" onClick={() => { choose(cur.id); setOpen(null); }}>{picked === cur.id ? '선택됨' : '이 양식 선택'}</button>
                <button type="button" className="btn-outline" onClick={() => setOpen(null)}>닫기</button>
              </div>
            </div>
            <div className="tpl-modal-body"><ProposalDoc doc={TPL.SAMPLE_DOC} t={cur} meta={meta} /></div>
          </div>
        </div>
      )}
    </>
  );
}
