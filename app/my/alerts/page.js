'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Core from '@/lib/core';
import { useAlerts, useSaved } from '@/lib/useSaved';
import { seoulToday } from '@/lib/useProfile';
import { SkeletonBlock } from '@/components/Loading';

const DAY_OPTIONS = [14, 7, 3, 1];

// SCR-12 알림 설정: 앱을 열 때 마감 임박 관심 공고 알림 (서버·로그인 없음)
export default function AlertsPage() {
  const { alerts, ready, save } = useAlerts();
  const { saved } = useSaved();
  const [perm, setPerm] = useState('default');
  const [toast, setToast] = useState('');
  useEffect(() => { setPerm(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2400); return () => clearTimeout(t); }, [toast]);
  if (!ready) return <SkeletonBlock lines={5} label="알림 설정을 불러오는 중" />;

  const toggleDay = (d) => {
    const days = alerts.days.includes(d) ? alerts.days.filter((x) => x !== d) : [...alerts.days, d].sort((a, b) => b - a);
    if (!days.length) { setToast('하루 이상은 골라 주세요'); return; }
    save({ days });
  };
  const askNotify = async () => {
    if (perm === 'unsupported') { setToast('이 브라우저는 휴대폰 알림을 지원하지 않아요'); return; }
    const p = perm === 'granted' ? 'granted' : await Notification.requestPermission();
    setPerm(p);
    if (p === 'granted') { save({ notify: true }); setToast('휴대폰 알림을 켰어요'); }
    else setToast('알림이 막혀 있어요. 브라우저 설정에서 허용해 주세요');
  };
  const test = () => {
    try { new Notification('알맞춤 시험 알림', { body: '마감이 가까운 관심 공고가 있으면 이렇게 알려 드려요.', icon: '/icon.png' }); }
    catch (e) { setToast('이 화면에서는 시험 알림을 띄울 수 없어요'); }
  };
  const due = Core.dueAlerts(saved, seoulToday(), alerts.days);

  return (
    <>
      <Link href="/my" className="back-link"><span className="flip">›</span> 마이</Link>
      <div className="page-head">
        <div>
          <p className="eyebrow">SCR-12 · 알림 설정</p>
          <h1 className="page">알림 설정</h1>
          <p className="lead">앱을 열 때 마감이 가까운 관심 공고를 알려 드려요. 앱을 열지 않으면 알림이 오지 않아요.</p>
        </div>
        <img className="page-img" src="/img/notify.webp" alt="" width="480" height="380" />
      </div>

      <section className="card">
        <label className="switch-row">
          <span><b>마감 임박 알림</b><small>홈 위쪽에 알림 띠로 보여 드려요</small></span>
          <input type="checkbox" className="switch" checked={alerts.on} onChange={(e) => save({ on: e.target.checked })} />
        </label>
      </section>

      <section className={'card' + (alerts.on ? '' : ' is-off')}>
        <div className="card-head"><b>언제 알려 드릴까요</b><span className="muted small">여러 개 고를 수 있어요</span></div>
        <div className="day-chips">
          {DAY_OPTIONS.map((d) => (
            <button key={d} type="button" className={'day-chip' + (alerts.days.includes(d) ? ' on' : '')} onClick={() => toggleDay(d)} disabled={!alerts.on} aria-pressed={alerts.days.includes(d)}>마감 {d}일 전</button>
          ))}
        </div>
        <p className="hint">가장 긴 날({Math.max(...alerts.days)}일) 안으로 들어온 관심 공고부터 알려 드리고, 휴대폰 알림은 고른 날마다 한 번씩만 보내요.</p>
      </section>

      <section className={'card' + (alerts.on ? '' : ' is-off')}>
        <div className="card-head"><b>휴대폰 알림</b><span className={'chip ' + (alerts.notify && perm === 'granted' ? 'ok' : 'off')}>{alerts.notify && perm === 'granted' ? '켜짐' : '꺼짐'}</span></div>
        <p className="small muted" style={{ margin: 0 }}>앱을 열었을 때 휴대폰 알림창에도 한 번 띄워 드려요. 브라우저가 허락을 물어보면 "허용"을 눌러 주세요.</p>
        {alerts.notify && perm === 'granted' ? (
          <div className="help-actions">
            <button type="button" className="btn ghost" onClick={test}>시험 알림 보내기</button>
            <button type="button" className="btn ghost" onClick={() => { save({ notify: false }); setToast('휴대폰 알림을 껐어요'); }}>휴대폰 알림 끄기</button>
          </div>
        ) : (
          <button type="button" className="btn" onClick={askNotify} disabled={!alerts.on}>휴대폰 알림 켜기</button>
        )}
        {perm === 'denied' && <p className="hint">알림이 막혀 있어요. 브라우저 주소창 왼쪽 자물쇠 → 알림 → 허용으로 바꿔 주세요.</p>}
      </section>

      <section className="card">
        <div className="card-head"><b>지금 알림 대상</b><span className="muted small">관심 공고 {Object.keys(saved).length}건 중</span></div>
        {due.length ? (
          <ul className="due-list">{due.map((x) => <li key={x.id}><span className={'chip ' + (x.daysLeft <= 3 ? 'warn' : 'blue')}>{x.dLabel}</span><Link href={'/grants/' + encodeURIComponent(x.id)} className="ellipsis">{x.item.name}</Link></li>)}</ul>
        ) : <p className="small muted" style={{ margin: 0 }}>지금은 알림을 띄울 관심 공고가 없어요.</p>}
      </section>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
