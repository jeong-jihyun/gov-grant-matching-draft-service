import RULES from '@/lib/proposalRules';
import TPL from '@/lib/proposalTemplates';

// 표준 제안서 A4 미리보기. 글꼴·크기·줄간격은 공통 규칙, 모양은 양식(t)에 따라.
export default function ProposalDoc({ doc, t, meta = {} }) {
  const S = RULES.STYLE;
  const acc = '#' + t.accent;
  const style = {
    '--doc-font': `"${S.font}", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`,
    '--doc-body': S.bodyPt + 'pt', '--doc-h1': S.titlePt + 'pt', '--doc-h2': S.headingPt + 'pt',
    '--doc-lh': S.lineSpacing, '--doc-acc': acc, '--doc-th': '#' + t.tableHead,
    '--doc-pad': `${S.marginMm.top}mm ${S.marginMm.right}mm ${S.marginMm.bottom}mm ${S.marginMm.left}mm`,
  };
  const summary = t.summary ? doc.sections.find((s) => s.no === '0') : null;
  const sections = summary ? doc.sections.filter((s) => s !== summary) : doc.sections;

  return (
    <div className={'doc doc-' + t.head} style={style}>
      {t.cover && (
        <section className="doc-page doc-cover">
          <p className="doc-cover-sub">{meta.grantName || '지원사업명'}</p>
          <h1>{doc.title}</h1>
          <p className="doc-cover-meta">{meta.company || '상호명'} · {meta.date || '작성일'}</p>
        </section>
      )}
      <section className="doc-page">
        {t.header && <div className="doc-header"><span>{meta.grantName || '지원사업명'}</span><span>{meta.agency || '기관'}</span></div>}
        {!t.cover && <h1 className="doc-title">{doc.title}</h1>}
        {summary && (
          <div className="doc-summary">
            <b>요약</b>
            {summary.lead && <p>{summary.lead}</p>}
            {summary.blocks.map((k, i) => <Block key={i} k={k} />)}
          </div>
        )}
        {sections.map((s, i) => (
          <div key={s.no + s.title} className="doc-sec">
            <h2 className="doc-h"><span className="doc-no">{TPL.label(t, summary ? i : i)}</span>{s.title}</h2>
            {s.lead && <p className="doc-lead">{s.lead}</p>}
            {s.blocks.map((k, j) => <Block key={j} k={k} />)}
          </div>
        ))}
      </section>
    </div>
  );
}

function Block({ k }) {
  if (k.type === 'bullets') return <ul className="doc-ul">{k.items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
  if (k.type === 'table') {
    return (
      <table className="doc-table">
        <thead><tr>{k.columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
        <tbody>{k.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    );
  }
  return <p className="doc-p">{k.text}</p>;
}
