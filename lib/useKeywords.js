'use client';
import { useEffect, useState, useCallback } from 'react';
import NARA from '@/lib/nara';

const KEY = 'prj0092-bid-keywords';

// 업종별 입찰 검색어 (이 기기에 저장, 업종을 바꾸면 그 업종의 저장값 또는 기본값)
export function useKeywords(industry) {
  const [words, setWords] = useState([]);
  useEffect(() => {
    let saved = null;
    try { saved = JSON.parse(window.localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
    setWords((saved && saved[industry]) || NARA.KEYWORDS[industry] || []);
  }, [industry]);
  const save = useCallback((next) => {
    setWords(next);
    try {
      const all = JSON.parse(window.localStorage.getItem(KEY) || '{}');
      all[industry] = next;
      window.localStorage.setItem(KEY, JSON.stringify(all));
    } catch (e) { /* 저장 실패해도 화면에는 반영 */ }
  }, [industry]);
  const reset = useCallback(() => save(NARA.KEYWORDS[industry] || []), [industry, save]);
  return { words, save, reset };
}
