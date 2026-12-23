'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Mark } from '../../../../lib/diagram-marks';
import { saveDiagram } from '../../diagram-actions';

type Point = { x:number; y:number };

export default function DiagramEditor({ id, initial }: { id:string; initial:Mark[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const source = useRef<HTMLImageElement | null>(null);
  const pointer = useRef<number | null>(null);
  const [marks,setMarks] = useState(initial);
  const [draft,setDraft] = useState<Mark | null>(null);
  const [mode,setMode] = useState<'pen'|'highlight'|'label'>('pen');
  const [label,setLabel] = useState('');
  const [ready,setReady] = useState(false);
  const [status,setStatus] = useState('');
  const [saving,setSaving] = useState(false);

  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      source.current = image;
      const scale = Math.min(1,1600 / Math.max(image.naturalWidth,image.naturalHeight));
      if (canvas.current) {
        canvas.current.width = Math.max(1,Math.round(image.naturalWidth * scale));
        canvas.current.height = Math.max(1,Math.round(image.naturalHeight * scale));
      }
      setReady(true);
    };
    image.onerror = () => setStatus('The diagram could not be loaded.');
    image.src = `/courses/files/${id}?view=image`;
    return () => { image.onload = null; image.onerror = null; };
  },[id]);

  useEffect(() => {
    const area = canvas.current;
    const context = area?.getContext('2d');
    const image = source.current;
    if (!ready || !area || !context || !image) return;
    const { width,height } = area;
    const scale = Math.max(1,width / 900);
    context.clearRect(0,0,width,height);
    context.drawImage(image,0,0,width,height);
    for (const mark of draft ? [...marks,draft] : marks) {
      context.save();
      if (mark.kind === 'label') {
        context.font = `600 ${17 * scale}px sans-serif`;
        context.lineWidth = 4 * scale;
        context.strokeStyle = 'white';
        context.fillStyle = '#143337';
        const x = Math.max(0,Math.min(mark.point.x * width,width - context.measureText(mark.text).width));
        const y = Math.max(17 * scale,mark.point.y * height);
        context.strokeText(mark.text,x,y);
        context.fillText(mark.text,x,y);
      } else {
        context.beginPath();
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.strokeStyle = mark.kind === 'pen' ? '#ba213a' : 'rgba(255,204,0,.55)';
        context.lineWidth = (mark.kind === 'pen' ? 4 : 19) * scale;
        const [first,...rest] = mark.points;
        context.moveTo(first.x * width,first.y * height);
        if (!rest.length) context.lineTo(first.x * width + .1,first.y * height);
        for (const point of rest) context.lineTo(point.x * width,point.y * height);
        context.stroke();
      }
      context.restore();
    }
  },[marks,draft,ready]);

  function position(event: PointerEvent<HTMLCanvasElement>): Point {
    const box = event.currentTarget.getBoundingClientRect();
    return { x:Math.max(0,Math.min(1,(event.clientX-box.left)/box.width)),
      y:Math.max(0,Math.min(1,(event.clientY-box.top)/box.height)) };
  }

  async function save() {
    setSaving(true);
    setStatus('');
    try {
      const result = await saveDiagram(id,marks);
      setStatus(result.error ?? 'Annotations saved.');
    } catch {
      setStatus('Saving failed. Try again.');
    } finally {
      setSaving(false);
    }
  }

  function download() {
    canvas.current?.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'saint-alice-annotated-diagram.png';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url),1000);
    });
  }

  return <section className="panel diagram-editor">
    <div className="diagram-controls" aria-label="Annotation tools">
      {(['pen','highlight','label'] as const).map(tool => <button key={tool} type="button"
        className={mode === tool ? 'capitalize' : 'secondary capitalize'} aria-pressed={mode===tool}
        onClick={() => { setMode(tool);setStatus(''); }}>{tool}</button>)}
      <button type="button" className="secondary" disabled={!marks.length}
        onClick={() => { setMarks(current => current.slice(0,-1));setStatus(''); }}>Undo last mark</button>
    </div>
    {mode === 'label' && <label className="mb-3">Label text<input value={label} maxLength={80} onChange={event => setLabel(event.target.value)} /></label>}
    <canvas ref={canvas} className="diagram-canvas" aria-label="Diagram annotation surface"
      onPointerDown={event => {
        if (!ready || marks.length >= 100 || pointer.current !== null) return;
        setStatus('');
        const point = position(event);
        if (mode === 'label') {
          if (label.trim()) setMarks(current => [...current,{kind:'label',point,text:label.trim()}]);
          else setStatus('Enter label text first.');
          return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        pointer.current = event.pointerId;
        setDraft({kind:mode,points:[point]});
      }}
      onPointerMove={event => {
        if (pointer.current !== event.pointerId) return;
        const point = position(event);
        setDraft(current => current && current.kind !== 'label' && current.points.length < 500
          ? { ...current, points:[...current.points,point] } : current);
      }}
      onPointerUp={event => {
        if (pointer.current !== event.pointerId) return;
        pointer.current = null;
        if (draft) setMarks(current => [...current,draft]);
        setDraft(null);
      }}
      onPointerCancel={() => { pointer.current = null;setDraft(null); }}
    />
    <div className="diagram-controls">
      <button type="button" disabled={!ready || saving || !!draft} onClick={save}>Save annotations</button>
      <button type="button" disabled={!ready || !!draft} className="secondary" onClick={download}>Download annotated image</button>
      <span role="status">{status}</span>
    </div>
  </section>;
}
