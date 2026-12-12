'use client';
import { useEffect } from 'react';

// 공통 팝업: 바깥 누르기·Esc·닫기 버튼으로 닫힘, 뒤 화면 스크롤 잠금
export default function Modal({ title, onClose, children, wide = false, actions = null }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className={'modal-in' + (wide ? ' wide' : '')} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <b>{title}</b>
          <div className="modal-actions">{actions}<button type="button" className="btn-outline" onClick={onClose}>닫기</button></div>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
