'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Core from '@/lib/core';
import { useProfile } from '@/lib/useProfile';
import { useGrants } from '@/lib/useGrants';
import { useDrafts } from '@/lib/useDrafts';
import { DdayChip, statusOf } from '@/components/GrantRow';
import { SkeletonRows, SkeletonBlock, Spinner } from '@/components/Loading';
import TemplateSelect from '@/components/TemplateSelect';

function stamp(iso) {
  if (!iso) return '';
  const d = new Date(new Date(iso).getTime() + 9 * 3600 * 1000);
  return d.toISOString().slice(5, 16).replace('T', ' ').replace('-', '.');
}

// 글자 수에 맞춰 늘어나는 입력칸
function AutoText({ value, onChange, label }) {
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; } }, [value]);
  return <textarea ref={ref} className="input draft-text" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} rows={3} />;
}

// 공고 고르기 (초안이 없을 때)
function Picker({ g, drafts, onPick }) {
  const [q, setQ] = useState('');
  const saved = Object.entries(drafts.all).sort((a, b) => String(b[1].updatedAt).localeCompare(String(a[1].updatedAt)));
  const list = g.results.filter((r) => r.status === 'eligible' && (!q.trim() || (r.grant.name + r.grant.agency).includes(q.trim()))).slice(0, 30);
  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">SCR-06 · 신청서 초안</p>
          <h1 className="page">신청서 초안</h1>
          <p className="lead">공고를 고르면 7개 문단 틀을 만들어 드려요. [ ] 빈칸만 채우면 초안이 완성돼요. 내용은 이 기기에만 저장됩니다.</p>
        </div>
        <img className="page-img" src="/img/draft-start.webp" alt="" width="480" height="380" />
      </div>

      {saved.length > 0 && (
        <section className="card">
          <div className="card-head"><b>쓰던 초안</b><span className="muted small">{saved.length}개</span></div>
          <div className="saved-list">
            {saved.map(([id, d]) => {
              const pr = Core.draftProgress(d.paragraphs || [], d.initialBlanks);
              return (
                <button key={id} type="button" className="saved-item" onClick={() => onPick(id)}>
                  <span className="ellipsis"><b>{d.name}</b></span>
                  <span className="saved-meta"><span className="mini-bar"><i style={{ width: pr.percent + '%' }} /></span>{pr.percent}% · {stamp(d.updatedAt)}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <h2>신청 가능한 공고에서 고르기</h2>
      <input className="input" type="search" placeholder="공고 이름·기관 검색" value={q} onChange={(e) => setQ(e.target.value)} aria-label="공고 검색" />
      {g.loading ? <SkeletonRows count={3} label="신청 가능한 공고를 찾는 중" /> : list.length ? (
        <div className="grant-list">
          {list.map((r) => (
            <button key={r.id} type="button" className="grant-row pick-row" onClick={() => onPick(r.id)}>
              <div className="grant-chips"><span className="chip ok">신청 가능</span><DdayChip r={r} />{drafts.all[r.id] && <span className="chip blue">쓰는 중</span>}</div>
              <b className="grant-name">{r.grant.name}</b>
              <p className="grant-meta ellipsis">{r.grant.agency}</p>
              <span className="pick-cta">이 공고로 초안 만들기 ›</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="card empty" style={{ marginTop: 12 }}>
          <b>신청 가능한 공고가 없어요</b>
          <p className="small">내 조건을 바꾸거나 공고 목록에서 다른 공고를 찾아보세요.</p>
          <Link href="/grants" className="btn ghost">공고 목록 보기</Link>
        </div>
      )}
    </>
  );
}

export default function DraftPage() {
  const { ready, profile } = useProfile();
  const g = useGrants(profile, ready);
  const drafts = useDrafts();
  const [id, setId] = useState('');
  const [paras, setParas] = useState(null);
  const [common, setCommon] = useState({ '상호명': '', '성명': '' });
  const [toast, setToast] = useState('');
  const [tpl, setTpl] = useState('t01');
  const [making, setMaking] = useState(false);
  useEffect(() => { try { setTpl(window.localStorage.getItem('prj0092-template') || 't01'); } catch (e) {} }, []);

  useEffect(() => { const q = new URLSearchParams(window.location.search).get('id'); if (q) setId(q); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t); }, [toast]);

  const result = g.results.find((r) => r.id === id);
  const grant = result ? result.grant : null;
  const base = useMemo(() => (grant && ready ? Core.draftApplication(profile, grant) : null), [grant, ready, profile]);
  const initialBlanks = base ? base.paragraphs.reduce((n, p) => n + Core.countBlanks(p.body), 0) : 0;

  // 저장된 초안이 있으면 이어서, 없으면 새 틀
  useEffect(() => {
    if (!id || !drafts.ready || !base || paras) return;
    const saved = drafts.all[id];
    setParas(saved && saved.paragraphs ? saved.paragraphs : base.paragraphs);
  }, [id, drafts.ready, drafts.all, base, paras]);

  // 고칠 때마다 자동 저장
  useEffect(() => {
    if (!id || !paras || !grant) return;
    const t = setTimeout(() => drafts.save(id, { name: grant.name, paragraphs: paras, initialBlanks }), 400);
    return () => clearTimeout(t);
  }, [paras]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (nextId) => {
    setParas(null); setId(nextId);
    try { window.history.replaceState(null, '', nextId ? '/draft?id=' + encodeURIComponent(nextId) : '/draft'); } catch (e) {}
    window.scrollTo(0, 0);
  };

  if (!ready || !drafts.ready) return <SkeletonBlock lines={5} label="초안을 불러오는 중" />;
  if (!id) return <Picker g={g} drafts={drafts} onPick={pick} />;
  if (g.loading) return <SkeletonBlock lines={6} label="공고를 불러오는 중" />;

  if (!result) {
    const saved = drafts.all[id];
    return (
      <div className="card empty empty-art" style={{ marginTop: 24 }}>
        <img src="/img/empty-grants.webp" alt="" width="480" height="320" />
        <b>공고를 찾을 수 없어요</b>
        <p className="small">마감되어 목록에서 빠졌을 수 있어요.{saved ? ' 저장된 초안은 아래에서 복사할 수 있어요.' : ''}</p>
        {saved && <button type="button" className="btn" onClick={() => { navigator.clipboard && navigator.clipboard.writeText(Core.toText({ title: saved.name + ' 신청서 초안', paragraphs: saved.paragraphs })); setToast('저장된 초안을 복사했어요'); }}>저장된 초안 복사</button>}
        <button type="button" className="btn ghost" onClick={() => pick('')}>다른 공고 고르기</button>
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    );
  }

  if (!paras) return <SkeletonBlock lines={6} label="초안을 만드는 중" />;
  const pr = Core.draftProgress(paras, initialBlanks);
  const text = Core.toText({ title: grant.name + ' 신청서 초안', paragraphs: paras });
  const s = statusOf(result);

  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setToast('초안 전체를 복사했어요'); }
    catch (e) { setToast('복사가 막혀 있어요. 아래 내용을 길게 눌러 복사해 주세요'); }
  };
  const download = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (grant.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 40) || '신청서') + ' 초안.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const applyCommon = () => {
    if (!common['상호명'].trim() && !common['성명'].trim()) { setToast('상호명이나 대표자 성명을 적어 주세요'); return; }
    setParas(Core.fillCommon(paras, common));
    setToast('빈칸에 한 번에 채웠어요');
  };
  const pickTpl = (v) => { setTpl(v); try { window.localStorage.setItem('prj0092-template', v); } catch (e) {} };
  const makeProposal = async () => {
    if (pr.left > 0) { setToast('빈칸 ' + pr.left + '개를 먼저 채워 주세요'); return; }
    setMaking(true);
    try {
      const res = await fetch('/api/format', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ grant: { name: grant.name, agency: grant.agency, focus: grant.focus, deadline: grant.deadline }, profile, paragraphs: paras }) });
      const j = await res.json();
      if (!res.ok || !j.doc) throw new Error(j.error || '문서를 만들지 못했어요');
      const all = JSON.parse(window.localStorage.getItem('prj0092-proposals') || '{}');
      all[id] = { doc: j.doc, template: tpl, grantName: grant.name, agency: grant.agency, company: common['상호명'] || '', createdAt: j.createdAt };
      window.localStorage.setItem('prj0092-proposals', JSON.stringify(all));
      window.location.href = '/draft/result?id=' + encodeURIComponent(id);
    } catch (e) {
      setToast(String(e.message || e));
      setMaking(false);
    }
  };
  const resetDraft = () => {
    if (!window.confirm('처음 틀로 되돌릴까요? 고친 내용이 지워져요.')) return;
    setParas(base.paragraphs);
  };

  return (
    <>
      <button type="button" className="back-link linkish" onClick={() => pick('')}>‹ 다른 공고 고르기</button>
      <p className="eyebrow">SCR-07 · 초안 작성</p>
      <div className="grant-chips" style={{ marginBottom: 8 }}>
        <span className={'chip ' + s.cls}>{s.label}</span><DdayChip r={result} />{grant.real && <span className="chip blue">{grant.source}</span>}
      </div>
      <h1 className="page detail-title">{grant.name}</h1>
      <p className="lead">{grant.agency} · 마감 {grant.deadline}</p>
      {base.warning && <p className="info warn-box">{base.warning}</p>}

      <div className="draft-layout">
        <div>
          <section className="card progress-card">
            {pr.left === 0 ? (
              <div className="done-row">
                <img src="/img/draft-done.webp" alt="" width="480" height="380" />
                <div><b>빈칸을 모두 채웠어요</b><p className="small muted">복사해서 신청서 양식에 붙여 넣으세요. 제출 전 공고문 원문을 꼭 다시 확인하세요.</p></div>
              </div>
            ) : (
              <>
                <div className="progress-head"><b>빈칸 {pr.left}개 남음</b><span className="num">{pr.percent}%</span></div>
                <div className="bar" role="progressbar" aria-valuenow={pr.percent} aria-valuemin={0} aria-valuemax={100}><i style={{ width: pr.percent + '%' }} /></div>
                <p className="small muted" style={{ margin: '8px 0 0' }}>[ ] 안의 안내를 지우고 내용을 적으면 진행률이 올라가요. 자동으로 저장돼요.</p>
              </>
            )}
          </section>

          <section className="card quick-fill">
            <div className="card-head"><b>자주 나오는 빈칸 한 번에 채우기</b></div>
            <div className="row2">
              <div><label className="f" htmlFor="c1">상호명</label><input id="c1" className="input" value={common['상호명']} onChange={(e) => setCommon({ ...common, '상호명': e.target.value })} placeholder="예: 맛나식당" /></div>
              <div><label className="f" htmlFor="c2">대표자 성명</label><input id="c2" className="input" value={common['성명']} onChange={(e) => setCommon({ ...common, '성명': e.target.value })} placeholder="예: 홍길동" /></div>
            </div>
            <button type="button" className="btn ghost" onClick={applyCommon}>빈칸에 채우기</button>
          </section>

          {paras.map((p, i) => {
            const n = Core.countBlanks(p.body);
            return (
              <section key={p.head} className="card para-card">
                <div className="card-head"><b>{p.head}</b>{n ? <span className="chip warn">빈칸 {n}</span> : <span className="chip ok">완료</span>}</div>
                <AutoText label={p.head} value={p.body} onChange={(v) => setParas(paras.map((x, j) => (j === i ? { ...x, body: v } : x)))} />
              </section>
            );
          })}
        </div>

        <aside className="draft-side">
          <section className="card next-card">
            <div className="card-head"><b>표준 제안서 만들기</b><span className="muted small">AI</span></div>
            <TemplateSelect value={tpl} onChange={pickTpl} />
            <Link href={'/draft/templates?id=' + encodeURIComponent(id)} className="text-link">10종 크게 비교하기</Link>
            <button type="button" className="btn" onClick={makeProposal} disabled={making || pr.left > 0}>
              {making ? <Spinner label="AI가 문서를 다듬는 중 (30초 안팎)" /> : '다음: 이 양식으로 만들기'}
            </button>
            {pr.left > 0 && <p className="hint">빈칸 {pr.left}개를 모두 채우면 누를 수 있어요.</p>}
          </section>
          <section className="card">
            <div className="card-head"><b>내보내기</b></div>
            <button type="button" className="btn ghost" onClick={copy}>초안 전체 복사</button>
            <button type="button" className="btn ghost" onClick={download}>텍스트 파일로 받기</button>
            <button type="button" className="linkbtn" style={{ marginTop: 12 }} onClick={resetDraft}>처음 틀로 되돌리기</button>
          </section>
          <section className="card preview-card">
            <div className="card-head"><b>미리보기</b></div>
            <pre className="preview">{text}</pre>
          </section>
        </aside>
      </div>

      <div className="sticky-actions">
        <button type="button" className="btn" onClick={copy}>초안 전체 복사</button>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
