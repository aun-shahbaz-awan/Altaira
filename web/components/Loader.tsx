'use client';
import { useEffect, useState } from 'react';
import { useUI } from '@/lib/store';

const LEVELS = 16;
const STEPS = ['Raising the tower', 'Lighting the creek', 'Furnishing the residences'];

/* The tower drawn as stacked floor plates that turn as they rise, the same move the building makes. */
function Stack({ small }: { small?: boolean }) {
  return (
    <div className={'ld-stack' + (small ? ' sm' : '')} aria-hidden="true">
      {Array.from({ length: LEVELS }, (_, i) => (
        <i key={i} style={{ '--i': i, '--turn': `${(i - LEVELS / 2) * 3.2}deg` } as React.CSSProperties} />
      ))}
      <b />
    </div>
  );
}

/* Full-screen loader until the first 3D frames are drawn, then a light veil whenever the engine is busy. */
export default function Loader({ done }: { done: boolean }) {
  const busy = useUI(s => s.busy);
  const [gone, setGone] = useState(false);
  useEffect(() => { if (done) { const t = setTimeout(() => setGone(true), 900); return () => clearTimeout(t); } }, [done]);
  return (
    <>
      {!gone && (
        <div id="loader" className={done ? 'out' : ''} role="status" aria-live="polite">
          <div className="ld-glow" aria-hidden="true" />
          <Stack />
          <p className="ld-name">ALTAIRA</p>
          <p className="ld-tag">Creekside Residences</p>
          <div className="ld-steps">{STEPS.map((s, i) => <span key={s} style={{ '--i': i } as React.CSSProperties}>{s}</span>)}</div>
          <div className="ld-bar" aria-hidden="true"><i /></div>
        </div>
      )}
      <div id="veil" className={busy ? 'on' : ''} role="status" aria-live="polite">
        <Stack small />
        <p>{busy}</p>
      </div>
    </>
  );
}
