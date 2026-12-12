'use client';
import { useCallback, useEffect, useState } from 'react';

const KEY = 'prj0092-drafts';

function readAll() {
  try { return JSON.parse(window.localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
}
function writeAll(all) {
  try { window.localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch (e) { return false; }
}

// 공고별 초안을 이 기기에 저장 (서버로 보내지 않음)
export function useDrafts() {
  const [all, setAll] = useState({});
  const [ready, setReady] = useState(false);
  useEffect(() => { setAll(readAll()); setReady(true); }, []);

  const save = useCallback((id, draft) => {
    const next = { ...readAll(), [id]: { ...draft, updatedAt: new Date().toISOString() } };
    const ok = writeAll(next);
    setAll(next);
    return ok;
  }, []);
  const remove = useCallback((id) => {
    const next = readAll();
    delete next[id];
    writeAll(next);
    setAll(next);
  }, []);

  return { ready, all, save, remove };
}
