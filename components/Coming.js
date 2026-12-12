import Link from 'next/link';

// 아직 만들지 않은 화면 자리
export default function Coming({ title, stage, desc }) {
  return (
    <>
      <p className="eyebrow">{stage}단계에서 열림</p>
      <h1 className="page">{title}</h1>
      <div className="card empty">
        <b>{stage}단계에서 열려요</b>
        <p className="small" style={{ margin: 0 }}>{desc}</p>
      </div>
      <Link href="/profile" className="btn ghost">내 조건 입력하러 가기</Link>
    </>
  );
}
