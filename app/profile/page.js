'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Core from '@/lib/core';
import { useProfile, seoulToday } from '@/lib/useProfile';
import { SkeletonBlock } from '@/components/Loading';

const FIELD_OF = [['업종', 'industry'], ['업력', 'bizYears'], ['지역', 'region'], ['직원', 'employees'], ['대표', 'repAge'], ['오늘', 'today']];

function fieldErrors(p) {
  const out = {};
  Core.validateProfile(p).forEach((m) => {
    const hit = FIELD_OF.find(([k]) => m.startsWith(k));
    if (hit) out[hit[1]] = m;
  });
  return out;
}

export default function ProfilePage() {
  const { ready, profile, save, reset } = useProfile();
  const router = useRouter();
  const [form, setForm] = useState(null);
  const [errs, setErrs] = useState({});
  const [toast, setToast] = useState('');

  useEffect(() => { if (ready) setForm({ ...profile }); }, [ready, profile]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t); }, [toast]);

  if (!form) return <SkeletonBlock lines={6} label="내 조건을 불러오는 중" />;

  const set = (k) => (e) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    if (errs[k]) setErrs((x) => ({ ...x, [k]: '' }));
  };

  const toNum = (v) => (v === '' ? '' : Number(v));
  const submit = (e) => {
    e.preventDefault();
    const p = { ...form, bizYears: toNum(form.bizYears), employees: toNum(form.employees), repAge: toNum(form.repAge) };
    const fe = fieldErrors(p);
    setErrs(fe);
    if (Object.keys(fe).length) { setToast('입력값을 확인해 주세요'); return; }
    save(p);
    router.push('/grants');
  };

  const field = (k) => ({ className: 'input' + (errs[k] ? ' err' : ''), value: form[k], onChange: set(k), 'aria-invalid': !!errs[k] });
  const Err = ({ k }) => (errs[k] ? <p className="field-err">{errs[k]}</p> : null);

  return (
    <form onSubmit={submit} noValidate className="narrow">
      <div className="page-head">
        <div>
          <p className="eyebrow">SCR-04 · 사업자 조건</p>
          <h1 className="page">내 조건</h1>
          <p className="lead">사업자 조건을 넣으면 공고마다 자격이 맞는지, 안 맞으면 왜인지 알려 드려요. 입력값은 이 기기에만 저장됩니다.</p>
        </div>
        <img className="page-img" src="/img/profile-intro.webp" alt="" width="640" height="467" />
      </div>

      <div className="card">
        <div className="row2">
          <div>
            <label className="f" htmlFor="industry">업종</label>
            <select id="industry" {...field('industry')}>
              {Core.INDUSTRIES.map((x) => <option key={x}>{x}</option>)}
            </select>
            <Err k="industry" />
          </div>
          <div>
            <label className="f" htmlFor="region">지역</label>
            <select id="region" {...field('region')}>
              {Core.REGIONS.map((x) => <option key={x}>{x}</option>)}
            </select>
            <Err k="region" />
          </div>
        </div>

        <label className="f" htmlFor="bizYears">업력</label>
        <div className="unit">
          <input id="bizYears" type="number" inputMode="decimal" min="0" step="0.5" {...field('bizYears')} />
          <em>년</em>
        </div>
        {errs.bizYears ? <Err k="bizYears" /> : <p className="hint">예비 창업자는 0, 반년은 0.5처럼 적어요.</p>}

        <div className="row2">
          <div>
            <label className="f" htmlFor="employees">직원 수</label>
            <div className="unit">
              <input id="employees" type="number" inputMode="numeric" min="0" step="1" {...field('employees')} />
              <em>명</em>
            </div>
            <Err k="employees" />
          </div>
          <div>
            <label className="f" htmlFor="repAge">대표 나이</label>
            <div className="unit">
              <input id="repAge" type="number" inputMode="numeric" min="15" max="100" step="1" {...field('repAge')} />
              <em>세</em>
            </div>
            <Err k="repAge" />
          </div>
        </div>

        <label className="f" htmlFor="today">기준일</label>
        <input id="today" type="date" {...field('today')} />
        {errs.today ? <Err k="today" /> : (
          <p className="hint">
            보통은 오늘({seoulToday()})로 두세요. 상담·시험용으로만 바꿉니다.
            {form.today !== seoulToday() && (
              <> <button type="button" className="linkbtn" onClick={() => setForm((f) => ({ ...f, today: seoulToday() }))}>오늘로 되돌리기</button></>
            )}
          </p>
        )}
      </div>

      <button className="btn" type="submit">저장하고 공고 찾기</button>
      <button className="btn ghost" type="button" onClick={() => { reset(); setErrs({}); setToast('처음 값으로 되돌렸어요'); }}>처음 값으로</button>
      {toast && <div className="toast" role="status">{toast}</div>}
    </form>
  );
}
