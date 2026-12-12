'use client';
import TPL from '@/lib/proposalTemplates';
import ProposalDoc from './ProposalDoc';

// 양식 선택 상자 + 작은 미리보기
export default function TemplateSelect({ value, onChange, preview = true }) {
  const t = TPL.byId(value);
  return (
    <div className="tpl-select">
      <label className="f" htmlFor="tpl">제안서 양식</label>
      <select id="tpl" className="input" value={t.id} onChange={(e) => onChange(e.target.value)}>
        {TPL.TEMPLATES.map((x, i) => <option key={x.id} value={x.id}>{i + 1}. {x.name}</option>)}
      </select>
      <p className="hint">{t.desc}</p>
      {preview && (
        <div className="tpl-mini" aria-hidden="true">
          <div className="tpl-mini-scale"><ProposalDoc doc={TPL.SAMPLE_DOC} t={t} meta={{ grantName: '(견본) 지원사업', agency: '기관', company: '상호명', date: '작성일' }} /></div>
        </div>
      )}
    </div>
  );
}
