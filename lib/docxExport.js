'use client';
// 표준 제안서를 Word(.docx)로 만든다. 글꼴·크기·줄간격·여백은 공통 규칙, 모양은 고른 양식대로.
import RULES from '@/lib/proposalRules';
import TPL from '@/lib/proposalTemplates';

export async function buildDocx(doc, t, meta = {}) {
  const D = await import('docx');
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, ShadingType, Header, PageBreak } = D;
  const S = RULES.STYLE;
  const mm = (v) => Math.round(v * 56.7); // mm → twip
  const pt = (v) => v * 2; // pt → half-point
  const line = Math.round(240 * S.lineSpacing);
  const run = (text, o = {}) => new TextRun({ text, font: S.font, size: pt(o.size || S.bodyPt), bold: !!o.bold, color: o.color || S.color });
  const para = (children, o = {}) => new Paragraph({ children, spacing: { line, before: o.before || 0, after: o.after || 80 }, alignment: o.align, ...o.extra });

  const headExtra = (() => {
    if (t.head === 'band') return { shading: { type: ShadingType.CLEAR, color: 'auto', fill: t.accent } };
    if (t.head === 'box') return { shading: { type: ShadingType.CLEAR, color: 'auto', fill: t.tableHead }, border: { top: { style: BorderStyle.SINGLE, size: 6, color: '000000' }, bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000' }, left: { style: BorderStyle.SINGLE, size: 6, color: '000000' }, right: { style: BorderStyle.SINGLE, size: 6, color: '000000' } } };
    if (t.head === 'underline') return { border: { bottom: { style: BorderStyle.SINGLE, size: 10, color: t.accent, space: 2 } } };
    if (t.head === 'leftbar') return { border: { left: { style: BorderStyle.SINGLE, size: 24, color: t.accent, space: 6 } } };
    return {};
  })();
  const headColor = t.head === 'band' ? 'FFFFFF' : S.color;

  const cell = (text, head) => new TableCell({
    children: [new Paragraph({ children: [run(text, { size: 10, bold: head })], alignment: head ? AlignmentType.CENTER : AlignmentType.LEFT, spacing: { line: 300 } })],
    shading: head ? { type: ShadingType.CLEAR, color: 'auto', fill: t.tableHead } : undefined,
  });
  const blocks = (list) => list.flatMap((k) => {
    if (k.type === 'bullets') return k.items.map((x) => para([run('• ' + x)], { extra: { indent: { left: mm(4), hanging: mm(3) } } }));
    if (k.type === 'table') {
      return [new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [new TableRow({ tableHeader: true, children: k.columns.map((c) => cell(c, true)) }), ...k.rows.map((r) => new TableRow({ children: k.columns.map((_, i) => cell(r[i] || '', false)) }))],
      }), para([run('')], { after: 60 })];
    }
    return [para([run(k.text)])];
  });

  const summary = t.summary ? doc.sections.find((s) => s.no === '0') : null;
  const sections = summary ? doc.sections.filter((s) => s !== summary) : doc.sections;
  const body = [];

  if (t.cover) {
    body.push(para([run(meta.grantName || '', { size: 12 })], { align: AlignmentType.CENTER, before: mm(70) }));
    body.push(para([run(doc.title, { size: 22, bold: true })], { align: AlignmentType.CENTER, before: mm(6) }));
    body.push(para([run((meta.company || '') + (meta.date ? ' · ' + meta.date : ''), { size: 12 })], { align: AlignmentType.CENTER, before: mm(40) }));
    body.push(new Paragraph({ children: [new PageBreak()] }));
  } else {
    body.push(para([run(doc.title, { size: S.titlePt, bold: true })], { align: AlignmentType.CENTER, after: mm(6) }));
  }
  if (summary) {
    const box = { style: BorderStyle.SINGLE, size: 12, color: t.accent, space: 4 };
    const border = { top: box, bottom: box, left: box, right: box };
    body.push(para([run('요약', { size: S.headingPt, bold: true })], { extra: { border } }));
    if (summary.lead) body.push(para([run(summary.lead, { bold: true })], { extra: { border } }));
    summary.blocks.forEach((k) => {
      if (k.type === 'bullets') k.items.forEach((x) => body.push(para([run('• ' + x)], { extra: { border } })));
      else if (k.type === 'p') body.push(para([run(k.text)], { extra: { border } }));
    });
    body.push(para([run('')]));
  }
  sections.forEach((s, i) => {
    body.push(para([run(TPL.label(t, i) + ' ' + s.title, { size: S.headingPt, bold: true, color: headColor })], { before: mm(5), after: 100, extra: headExtra }));
    if (s.lead) body.push(para([run(s.lead, { bold: true })]));
    body.push(...blocks(s.blocks));
  });

  const header = t.header ? { default: new Header({ children: [new Paragraph({ children: [run((meta.grantName || '') + '    ' + (meta.agency || ''), { size: 9, color: '333333' })], border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: t.accent, space: 2 } } })] }) } : undefined;

  const file = new Document({
    styles: { default: { document: { run: { font: S.font, size: pt(S.bodyPt) } } } },
    sections: [{
      properties: { page: { size: { width: mm(210), height: mm(297) }, margin: { top: mm(S.marginMm.top), bottom: mm(S.marginMm.bottom), left: mm(S.marginMm.left), right: mm(S.marginMm.right) } } },
      headers: header,
      children: body,
    }],
  });
  return Packer.toBlob(file);
}
