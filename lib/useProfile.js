'use client';
import { useEffect, useState, useCallback } from 'react';

const KEY = 'prj0092-v1';

// 한국 시간 기준 오늘 날짜 (YYYY-MM-DD)
export function seoulToday() {
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

export const DEFAULT_PROFILE = { industry: '음식점업', region: '서울', bizYears: 2, employees: 3, repAge: 34 };

function read() {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function write(data) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    return false;
  }
}

// 사업자 조건을 이 기기에 저장·불러오기. 기준일은 저장하지 않으면 늘 오늘.
export function useProfile() {
  const [state, setState] = useState({ ready: false, saved: false, profile: { ...DEFAULT_PROFILE, today: '' } });

  useEffect(() => {
    const data = read();
    const p = data && data.profile ? data.profile : null;
    setState({
      ready: true,
      saved: !!p,
      profile: { ...DEFAULT_PROFILE, ...(p || {}), today: (p && p.fixedToday) || seoulToday() },
    });
  }, []);

  const save = useCallback((profile) => {
    const data = read() || {};
    const fixed = profile.today && profile.today !== seoulToday() ? profile.today : '';
    const { today, ...rest } = profile;
    const ok = write({ ...data, profile: { ...rest, fixedToday: fixed } });
    setState({ ready: true, saved: true, profile: { ...profile } });
    return ok;
  }, []);

  const reset = useCallback(() => {
    const data = read() || {};
    delete data.profile;
    write(data);
    setState({ ready: true, saved: false, profile: { ...DEFAULT_PROFILE, today: seoulToday() } });
  }, []);

  return { ...state, save, reset };
}
