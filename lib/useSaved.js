'use client';
import { useCallback, useEffect, useState } from 'react';

// 관심 공고·알림 설정을 이 기기에 저장 (서버로 보내지 않음). 여러 화면이 같은 값을 보도록 이벤트로 알림.
const SAVED = 'prj0092-saved';
const ALERTS = 'prj0092-alerts';
const EVT = 'prj0092-store';

function read(key, fallback) {
  try { const v = JSON.parse(window.localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch (e) { return fallback; }
}
function write(key, v) {
  try { window.localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* 저장 실패는 무시 */ }
  window.dispatchEvent(new Event(EVT));
}
function useStore(key, fallback) {
  const [v, setV] = useState(fallback);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const load = () => { setV(read(key, fallback)); setReady(true); };
    load();
    window.addEventListener(EVT, load);
    window.addEventListener('storage', load);
    return () => { window.removeEventListener(EVT, load); window.removeEventListener('storage', load); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return [v, ready];
}

// 공고 정보 중 목록에서 사라져도 보여 줄 수 있는 것만 남긴다
function snapshot(g) {
  return { name: g.name, agency: g.agency, deadline: g.deadline, closeTime: g.closeTime || '', kind: g.kind || 'grant', source: g.source || '가상 예시', url: g.url || '', savedAt: new Date().toISOString() };
}

export function useSaved() {
  const [saved, ready] = useStore(SAVED, {});
  const isSaved = useCallback((id) => !!saved[id], [saved]);
  const toggle = useCallback((id, grant) => {
    const all = read(SAVED, {});
    if (all[id]) delete all[id]; else all[id] = snapshot(grant);
    write(SAVED, all);
    return !!all[id];
  }, []);
  const remove = useCallback((id) => { const all = read(SAVED, {}); delete all[id]; write(SAVED, all); }, []);
  // 여러 개 빼기: 뺀 항목을 돌려줘서 '되돌리기'에 씀
  const removeMany = useCallback((ids) => {
    const all = read(SAVED, {}), out = {};
    ids.forEach((id) => { if (all[id]) { out[id] = all[id]; delete all[id]; } });
    write(SAVED, all); return out;
  }, []);
  const restore = useCallback((items) => write(SAVED, { ...read(SAVED, {}), ...items }), []);
  return { saved, ready, isSaved, toggle, remove, removeMany, restore };
}

export const DEFAULT_ALERTS = { on: true, days: [7, 3, 1], notify: false };
export function useAlerts() {
  const [alerts, ready] = useStore(ALERTS, DEFAULT_ALERTS);
  const save = useCallback((next) => write(ALERTS, { ...read(ALERTS, DEFAULT_ALERTS), ...next }), []);
  return { alerts: { ...DEFAULT_ALERTS, ...alerts }, ready, save };
}

export function clearAllLocal() {
  ['prj0092-v1', SAVED, ALERTS, 'prj0092-drafts', 'prj0092-proposals', 'prj0092-template', 'prj0092-bid-keywords', 'prj0092-bids-cache', 'prj0092-notified']
    .forEach((k) => { try { window.localStorage.removeItem(k); } catch (e) {} });
  window.dispatchEvent(new Event(EVT));
}
export function exportLocal() {
  const out = {};
  ['prj0092-v1', SAVED, ALERTS, 'prj0092-drafts', 'prj0092-proposals', 'prj0092-template', 'prj0092-bid-keywords']
    .forEach((k) => { const v = read(k, null); if (v != null) out[k] = v; });
  return out;
}
