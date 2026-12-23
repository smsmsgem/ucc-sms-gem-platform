'use client';

import { useEffect, useState } from 'react';

export default function StudyTimer() {
  const [minutes, setMinutes] = useState(25);
  const [end, setEnd] = useState<number | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (end === null) return;
    const update = () => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) setEnd(null);
    };
    const timer = window.setInterval(update, 250);
    return () => window.clearInterval(timer);
  }, [end]);
  const seconds = left ?? minutes * 60;
  return <section className="panel">
    <h2>Study timer</h2>
    <p className="muted">Keep this page open during your session.</p>
    <p className="timer-readout">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</p>
    {left === 0 && end === null && <p role="status">Session complete.</p>}
    <label>Minutes<select value={minutes} disabled={end !== null} onChange={event => {
      setMinutes(Number(event.target.value));
      setLeft(null);
    }}><option value={15}>15</option><option value={25}>25</option><option value={45}>45</option><option value={60}>60</option></select></label>
    <div className="timer-controls">
      <button onClick={() => {
        if (end !== null) return setEnd(null);
        const remaining = left || minutes * 60;
        setLeft(remaining);
        setEnd(Date.now() + remaining * 1000);
      }}>{end !== null ? 'Pause' : left ? 'Resume' : 'Start timer'}</button>
      <button className="secondary" onClick={() => { setEnd(null); setLeft(null); }}>Reset</button>
    </div>
  </section>;
}
