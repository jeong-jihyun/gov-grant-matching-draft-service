'use client';
import { useSaved } from '@/lib/useSaved';
import Icon from './Icon';

// 관심 공고 저장(별). 목록 안(링크 안)에서도 눌리도록 이동을 막는다.
export default function SaveButton({ id, grant, big = false, onToast }) {
  const { isSaved, toggle, ready } = useSaved();
  const on = ready && isSaved(id);
  const click = (e) => {
    e.preventDefault(); e.stopPropagation();
    const now = toggle(id, grant);
    if (onToast) onToast(now ? '관심 공고에 담았어요' : '관심 공고에서 뺐어요');
  };
  if (big) {
    return (
      <button type="button" className={'btn ghost save-big' + (on ? ' on' : '')} onClick={click} aria-pressed={on}>
        <Icon name="star" size={18} fill={on ? 'currentColor' : 'none'} />{on ? '관심 공고에 담김' : '관심 공고 담기'}
      </button>
    );
  }
  return (
    <button type="button" className={'save-btn' + (on ? ' on' : '')} onClick={click} aria-pressed={on} aria-label={on ? '관심 공고에서 빼기' : '관심 공고 담기'}>
      <Icon name="star" size={20} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}
