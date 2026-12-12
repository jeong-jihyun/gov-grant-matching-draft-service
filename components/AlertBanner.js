'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import Core from '@/lib/core';
import { useSaved, useAlerts } from '@/lib/useSaved';
import { seoulToday } from '@/lib/useProfile';
import Icon from './Icon';

// 앱을 열 때: 마감이 가까운 관심 공고 배너 + (허락했다면) 휴대폰 알림 1회
export default function AlertBanner() {
  const { saved, ready } = useSaved();
  const { alerts, ready: aReady } = useAlerts();
  const today = seoulToday();
  const due = ready && aReady && alerts.on ? Core.dueAlerts(saved, today, alerts.days) : [];

  useEffect(() => {
    if (!due.length || !alerts.notify || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    let sent = {};
    try { sent = JSON.parse(window.localStorage.getItem('prj0092-notified') || '{}'); } catch (e) {}
    const fresh = due.filter((x) => { const step = Core.alertStep(x.daysLeft, alerts.days); return step !== null && !sent[x.id + ':' + step]; });
    if (!fresh.length) return;
    const first = fresh[0];
    try {
      new Notification('알맞춤 · 마감 임박 관심 공고 ' + fresh.length + '건', { body: first.item.name + ' (' + first.dLabel + ')' + (fresh.length > 1 ? ' 외 ' + (fresh.length - 1) + '건' : ''), icon: '/icon.png', tag: 'prj0092-due' });
      fresh.forEach((x) => { sent[x.id + ':' + Core.alertStep(x.daysLeft, alerts.days)] = today; });
      window.localStorage.setItem('prj0092-notified', JSON.stringify(sent));
    } catch (e) { /* 일부 브라우저는 페이지 알림을 막음 */ }
  }, [due.length, alerts.notify]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!due.length) return null;
  return (
    <Link href="/my/saved" className="alert-banner">
      <Icon name="bell" size={20} />
      <span><b>마감 임박 관심 공고 {due.length}건</b> · {due[0].item.name.slice(0, 24)} {due[0].dLabel}{due.length > 1 ? ' 외' : ''}</span>
      <span aria-hidden="true">›</span>
    </Link>
  );
}
