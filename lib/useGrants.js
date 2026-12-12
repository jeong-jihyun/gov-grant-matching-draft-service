'use client';
import { useEffect, useMemo, useState } from 'react';
import Core from '@/lib/core';

let cache = null; // 한 번 받은 목록은 화면을 옮겨도 다시 받지 않음

// 받아 온 원본 목록 (출처 안내 등에 사용)
export function useGrantData() {
  const [data, setData] = useState(cache);
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    if (cache) return;
    let alive = true;
    fetch('/api/grants')
      .then((r) => r.json())
      .then((j) => { cache = j; if (alive) { setData(j); setLoading(false); } })
      .catch(() => { cache = { source: 'sample', grants: null, error: '연결 실패' }; if (alive) { setData(cache); setLoading(false); } });
    return () => { alive = false; };
  }, []);
  return { data, loading };
}

// 공고 목록 + 내 조건 판정 결과
export function useGrants(profile, ready) {
  const { data, loading } = useGrantData();
  return useMemo(() => {
    const isReal = !!(data && data.source === 'kstartup' && Array.isArray(data.grants));
    const grants = isReal ? data.grants : Core.shiftSamples(profile.today);
    const ranked = ready ? Core.rank(profile, grants) : { errors: [], results: [] };
    return {
      loading: loading || !ready,
      isReal,
      source: isReal ? 'K-Startup' : '가상 예시',
      fetchedAt: data && data.fetchedAt,
      error: data && data.error,
      errors: ranked.errors,
      results: ranked.results,
      summary: Core.summarize(ranked.results),
    };
  }, [data, loading, profile, ready]);
}

// ---- 나라장터 용역 입찰공고 (검색어·게시 기간 조건으로 서버에서 거른 결과) ----
// 마지막으로 받은 목록은 기기에 저장해 다음에 바로 보여 주고, 새 목록은 뒤에서 받아 바꾼다.
const bidCache = new Map();
const LS = 'prj0092-bids-cache';
function readLocal(query) {
  try { const all = JSON.parse(window.localStorage.getItem(LS) || '{}'); return all[query] || null; } catch (e) { return null; }
}
function writeLocal(query, data) {
  try { window.localStorage.setItem(LS, JSON.stringify({ [query]: data })); } catch (e) { /* 용량 초과 등은 무시 */ }
}
export function bidQuery(words, useWords, days) {
  const q = new URLSearchParams();
  if (useWords && words.length) q.set('kw', words.join(','));
  if (days && days !== 7) q.set('days', String(days));
  const s = q.toString();
  return s ? '?' + s : '';
}
export function prefetchBids(query) {
  if (bidCache.has(query)) return Promise.resolve(bidCache.get(query));
  return fetch('/api/bids' + query).then((r) => r.json()).then((j) => {
    if (j && j.source === 'nara') { bidCache.set(query, j); writeLocal(query, j); }
    return j;
  });
}
export function useBidData(query, enabled) {
  const [state, setState] = useState({ data: bidCache.get(query) || null, loading: !bidCache.has(query), refreshing: false });
  useEffect(() => {
    if (!enabled) return;
    if (bidCache.has(query)) { setState({ data: bidCache.get(query), loading: false, refreshing: false }); return; }
    const local = readLocal(query);
    setState({ data: local, loading: !local, refreshing: !!local });
    let alive = true;
    const t = setTimeout(() => {
      prefetchBids(query)
        .then((j) => { if (alive) setState((s) => (j && j.source === 'nara') || !s.data ? { data: j, loading: false, refreshing: false } : { ...s, loading: false, refreshing: false }); })
        .catch(() => { if (alive) setState((s) => s.data ? { ...s, refreshing: false } : { data: { source: 'none', bids: null, error: '연결 실패' }, loading: false, refreshing: false }); });
    }, 250); // 검색어를 연달아 바꿀 때 한 번만 묻기
    return () => { alive = false; clearTimeout(t); };
  }, [query, enabled]);
  return state;
}

// 입찰공고 + 지역·마감 판정
export function useBids(profile, ready, words, useWords, days) {
  const query = bidQuery(words, useWords, days);
  const { data, loading, refreshing } = useBidData(query, ready && (!useWords || words.length > 0));
  return useMemo(() => {
    const ok = !!(data && data.source === 'nara' && Array.isArray(data.bids));
    const ranked = ready && ok ? Core.rank(profile, data.bids) : { errors: [], results: [] };
    return { loading: loading || !ready, refreshing, ok, error: data && data.error, total: data && data.total, fetchedAt: data && data.fetchedAt, errors: ranked.errors, results: ranked.results };
  }, [data, loading, refreshing, profile, ready]);
}
