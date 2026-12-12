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
