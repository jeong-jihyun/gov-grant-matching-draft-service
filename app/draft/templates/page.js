'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import TemplateGallery from '@/components/TemplateGallery';

const KEY = 'prj0092-template';

// 표준 제안서 10종 양식 견본 (주소로 바로 들어온 경우)
export default function TemplatesPage() {
  const [picked, setPicked] = useState('t01');
  const [back, setBack] = useState('/draft');
  useEffect(() => {
    try { setPicked(window.localStorage.getItem(KEY) || 't01'); } catch (e) {}
    const id = new URLSearchParams(window.location.search).get('id');
    if (id) setBack('/draft?id=' + encodeURIComponent(id));
  }, []);
  const choose = (id) => { setPicked(id); try { window.localStorage.setItem(KEY, id); } catch (e) {} };
  return (
    <>
      <Link href={back} className="back-link"><span className="flip">›</span> 초안으로 돌아가기</Link>
      <p className="eyebrow">SCR-08 · 제안서 양식</p>
      <h1 className="page">제안서 양식 10종</h1>
      <p className="lead">글꼴(맑은 고딕 11pt)·줄간격 160%·검정 본문은 모두 같고, 장 번호·제목 모양·표·요약 상자·표지가 달라요. 아래 내용은 견본이에요.</p>
      <TemplateGallery picked={picked} onChoose={choose} />
    </>
  );
}
