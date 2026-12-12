import Link from 'next/link';

// 없는 주소 (또는 새 화면이 배포되기 직전에 연 경우)
export default function NotFound() {
  return (
    <div className="card empty empty-art" style={{ marginTop: 24 }}>
      <img src="/img/empty-grants.webp" alt="" width="480" height="320" />
      <b>화면을 찾을 수 없어요</b>
      <p className="small">주소가 바뀌었거나, 새 화면이 막 올라가는 중일 수 있어요. 잠시 뒤 새로고침해 주세요.</p>
      <Link href="/" className="btn ghost">홈으로</Link>
    </div>
  );
}
