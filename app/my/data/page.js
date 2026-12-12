'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useGrantData } from '@/lib/useGrants';
import { clearAllLocal, exportLocal } from '@/lib/useSaved';

// SCR-11 공고 데이터 안내 + 기기 저장 데이터 관리
export default function DataPage() {
  const { data } = useGrantData();
  const [toast, setToast] = useState('');
  const real = !!(data && data.source === 'kstartup');
  const show = (m) => { setToast(m); setTimeout(() => setToast(''), 2400); };
  const download = () => {
    const blob = new Blob([JSON.stringify(exportLocal(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '알맞춤 저장 데이터.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500); show('저장 데이터를 파일로 받았어요');
  };
  const wipe = () => {
    if (!window.confirm('이 기기에 저장된 내 조건·관심 공고·초안·제안서·알림 설정을 모두 지울까요? 되돌릴 수 없어요.')) return;
    clearAllLocal(); show('모두 지웠어요');
  };
  return (
    <>
      <Link href="/my" className="back-link"><span className="flip">›</span> 마이</Link>
      <p className="eyebrow">SCR-11 · 공고 데이터 안내</p>
      <h1 className="page">공고 데이터 안내</h1>
      <p className="lead">알맞춤의 공고는 공공데이터포털에서 받아 오고, 판정은 공고에 적힌 조건으로 계산한 참고 정보예요.</p>

      <section className="card">
        <div className="card-head"><b>공고 출처</b></div>
        <table className="cond-table">
          <tbody>
            <tr><th scope="row">지원사업</th><td>창업진흥원 K-Startup 사업공고 (공공데이터포털){real ? '' : ' · 지금은 가상 예시로 보이는 중'}</td></tr>
            <tr><th scope="row">용역 입찰</th><td>조달청 나라장터 입찰공고정보서비스 (공공데이터포털)</td></tr>
            <tr><th scope="row">갱신</th><td>지원사업 30분마다, 입찰 오늘 공고 30분·지난 날짜 하루마다</td></tr>
            <tr><th scope="row">판정 기준</th><td>지원사업: 지역·창업 기간·대표 나이·마감 / 입찰: 참가 지역·마감. 업종·직원 수·참가 자격은 공고문 원문 확인</td></tr>
          </tbody>
        </table>
        <p className="info" style={{ marginBottom: 0 }}>판정은 참고용이에요. 공고 내용이 바뀌거나 조건이 문장으로만 적힌 경우가 있으니, 신청 전 반드시 공고문 원문을 확인하세요.</p>
      </section>

      <section className="card">
        <div className="card-head"><b>내 데이터</b></div>
        <p className="small muted" style={{ marginTop: 0 }}>내 조건·관심 공고·초안·제안서·알림 설정은 서버로 보내지 않고 이 기기(브라우저)에만 저장돼요. 표준 제안서를 만들 때만 초안 내용이 AI(Google Gemini)로 보내져 문서를 만든 뒤 저장되지 않아요.</p>
        <div className="help-actions">
          <button type="button" className="btn ghost" onClick={download}>파일로 받기</button>
          <button type="button" className="btn ghost danger" onClick={wipe}>모두 지우기</button>
        </div>
      </section>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
