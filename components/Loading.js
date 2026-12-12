// 불러오는 중 표시: 스피너 + 공고 카드 모양 스켈레톤
export function Spinner({ size = 16, label }) {
  return (
    <span className="spinner-wrap" role="status" aria-live="polite">
      <span className="spinner" style={{ width: size, height: size }} aria-hidden="true" />
      {label && <span>{label}</span>}
    </span>
  );
}

export function SkeletonRows({ count = 4, label = '공고를 불러오는 중' }) {
  return (
    <div className="grant-list" aria-busy="true">
      <div className="loading-line"><Spinner label={label} /></div>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="grant-row sk-row" aria-hidden="true">
          <div className="grant-chips"><span className="sk sk-chip" /><span className="sk sk-chip short" /></div>
          <span className="sk sk-title" />
          <span className="sk sk-line" />
          <span className="sk sk-line short" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonBlock({ lines = 3, label }) {
  return (
    <div className="card sk-card" aria-busy="true">
      {label && <div className="loading-line"><Spinner label={label} /></div>}
      <span className="sk sk-title" />
      {Array.from({ length: lines }).map((_, i) => <span key={i} className={'sk sk-line' + (i === lines - 1 ? ' short' : '')} />)}
    </div>
  );
}
