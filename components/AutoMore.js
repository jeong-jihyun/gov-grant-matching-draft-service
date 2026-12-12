'use client';
import { useEffect, useRef } from 'react';
import { Spinner } from './Loading';

// 목록 끝에 닿으면 자동으로 다음 묶음을 보여 준다 (자동이 안 되는 기기는 버튼으로)
export default function AutoMore({ shown, total, onMore, step = 30 }) {
  const ref = useRef(null);
  const more = total > shown;
  useEffect(() => {
    if (!more || !ref.current || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) onMore(Math.min(total, shown + step));
    }, { rootMargin: '400px 0px' }); // 끝에 닿기 조금 전에 미리
    io.observe(ref.current);
    return () => io.disconnect();
  }, [more, shown, total, onMore, step]);
  if (!total) return null;
  return (
    <div ref={ref} className="auto-more">
      {more
        ? <><Spinner label={`다음 공고 불러오는 중 (${shown}/${total})`} /><button type="button" className="linkbtn" onClick={() => onMore(Math.min(total, shown + step))}>바로 더 보기</button></>
        : <span className="muted small">공고 {total}건을 모두 보여 드렸어요</span>}
    </div>
  );
}
