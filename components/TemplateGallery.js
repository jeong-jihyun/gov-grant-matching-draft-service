'use client';
import { useState } from 'react';
import TPL from '@/lib/proposalTemplates';
import ProposalDoc from './ProposalDoc';

const META = { grantName: '(견본) 소상공인 온라인 판로 개척', agency: '가상소상공인지원센터', company: '맛나식당', date: '2026. 12. 12.' };

// 10종 양식 견본 비교 (카드 목록 + 크게 보기)
export default function TemplateGallery({ picked, onChoose }) {
  const [open, setOpen] = useState(null);
  if (open) {
    const t = TPL.byId(open);
    return (
      <div>
        <div className="gallery-big-head">
          <button type="button" className="linkbtn" onClick={() => setOpen(null)}>‹ 10종 목록으로</button>
          <b>{t.name}</b>
          <button type="button" className={picked === t.id ? 'btn-outline picked' : 'btn-outline'} onClick={() => onChoose(t.id)}>{picked === t.id ? '선택됨' : '이 양식 선택'}</button>
        </div>
        <div className="gallery-big"><div className="doc-zoom"><ProposalDoc doc={TPL.SAMPLE_DOC} t={t} meta={META} /></div></div>
      </div>
    );
  }
  return (
    <div className="tpl-grid">
      {TPL.TEMPLATES.map((t, i) => (
        <div key={t.id} className={'tpl-card' + (picked === t.id ? ' on' : '')}>
          <button type="button" className="tpl-thumb" onClick={() => setOpen(t.id)} aria-label={t.name + ' 크게 보기'}>
            <div className="tpl-scale"><ProposalDoc doc={TPL.SAMPLE_DOC} t={t} meta={META} /></div>
          </button>
          <div className="tpl-info">
            <b>{i + 1}. {t.name}</b>
            <p>{t.desc}</p>
            <div className="tpl-actions">
              <button type="button" className="btn-outline" onClick={() => setOpen(t.id)}>크게 보기</button>
              <button type="button" className={picked === t.id ? 'btn-outline picked' : 'btn-outline'} onClick={() => onChoose(t.id)}>{picked === t.id ? '선택됨' : '이 양식 선택'}</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
