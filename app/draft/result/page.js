'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import TPL from '@/lib/proposalTemplates';
import ProposalDoc from '@/components/ProposalDoc';
import TemplateSelect from '@/components/TemplateSelect';
import { SkeletonBlock, Spinner } from '@/components/Loading';
import { buildDocx } from '@/lib/docxExport';

const KEY = 'prj0092-proposals';
const TKEY = 'prj0092-template';

function today() {
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  return d.getUTCFullYear() + '. ' + (d.getUTCMonth() + 1) + '. ' + d.getUTCDate() + '.';
}

// AI가 만든 표준 제안서: 양식 바꾸기·Word 받기·PDF 저장
export default function ResultPage() {
  const [id, setId] = useState('');
  const [item, setItem] = useState(undefined);
  const [tpl, setTpl] = useState('t01');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('id') || '';
    setId(q);
    try {
      const all = JSON.parse(window.localStorage.getItem(KEY) || '{}');
      setItem(all[q] || null);
      setTpl((all[q] && all[q].template) || window.localStorage.getItem(TKEY) || 't01');
    } catch (e) { setItem(null); }
  }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2400); return () => clearTimeout(t); }, [toast]);

  const changeTpl = (v) => {
    setTpl(v);
    try {
      window.localStorage.setItem(TKEY, v);
      const all = JSON.parse(window.localStorage.getItem(KEY) || '{}');
      if (all[id]) { all[id].template = v; window.localStorage.setItem(KEY, JSON.stringify(all)); }
    } catch (e) {}
  };

  if (item === undefined) return <SkeletonBlock lines={6} label="문서를 불러오는 중" />;
  if (!item) {
    return (
      <div className="card empty empty-art" style={{ marginTop: 24 }}>
        <img src="/img/draft-start.webp" alt="" width="480" height="380" />
        <b>만든 제안서가 없어요</b>
        <p className="small">신청서 초안을 쓴 뒤 아래쪽에서 양식을 고르고 '다음'을 눌러 주세요. 빈칸이 남아 있어도 만들 수 있어요.</p>
        <Link href={id ? '/draft?id=' + encodeURIComponent(id) : '/draft'} className="btn ghost">신청서 초안으로</Link>
      </div>
    );
  }

  const t = TPL.byId(tpl);
  const meta = { grantName: item.grantName, agency: item.agency, company: item.company || '', date: today() };
  const fileBase = (item.doc.title || '사업계획서').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 40) || '사업계획서';

  const downloadDocx = async () => {
    setBusy(true);
    try {
      const blob = await buildDocx(item.doc, t, meta);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileBase + '.docx';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      setToast('Word 파일을 받았어요. 한글(HWP)에서도 열 수 있어요');
    } catch (e) { setToast('Word 파일을 만들지 못했어요'); }
    setBusy(false);
  };
  const savePdf = () => { setToast("인쇄 창에서 'PDF로 저장'을 골라 주세요"); setTimeout(() => window.print(), 300); };

  return (
    <>
      <Link href={'/draft?id=' + encodeURIComponent(id)} className="back-link no-print"><span className="flip">›</span> 초안으로 돌아가기</Link>
      <p className="eyebrow no-print">SCR-09 · 표준 제안서</p>
      <h1 className="page no-print">표준 제안서</h1>
      <p className="lead no-print">AI가 표준 규칙(맑은 고딕 11pt·줄간격 160%·PSST 구성)에 맞춰 다듬은 원고예요. 공고에 지정 양식이 있으면 그 양식에 옮겨 붙여 제출하세요.</p>

      <div className="result-layout">
        <aside className="no-print">
          <section className="card">
            <TemplateSelect value={tpl} onChange={changeTpl} preview={false} />
            <button type="button" className="btn" onClick={downloadDocx} disabled={busy}>{busy ? <Spinner label="Word 만드는 중" /> : 'Word(.docx) 받기'}</button>
            <button type="button" className="btn ghost" onClick={savePdf}>PDF로 저장</button>
          </section>
          {item.doc.notes && item.doc.notes.length > 0 && (
            <section className="card">
              <div className="card-head"><b>AI가 고친 점·확인할 점</b></div>
              <ul className="note-list">{item.doc.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
              <p className="small muted" style={{ margin: '8px 0 0' }}>[확인 필요]로 표시된 곳은 사실을 직접 채워 주세요. AI는 없는 숫자를 지어내지 않도록 했어요.</p>
            </section>
          )}
        </aside>
        <div className="result-doc">
          <div className="doc-zoom"><ProposalDoc doc={item.doc} t={t} meta={meta} /></div>
        </div>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
