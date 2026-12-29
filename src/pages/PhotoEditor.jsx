import { useEffect, useRef, useState } from 'react';

const MAX = 4096; // keeps HD detail within phone canvas limits
const TOOLS = [['crop', '✂ Crop'], ['erase', '🩹 Remove']];

function copy(src, x = 0, y = 0, w = src.width, h = src.height, dw = w, dh = h) {
  const c = document.createElement('canvas');
  c.width = dw; c.height = dh;
  c.getContext('2d').drawImage(src, x, y, w, h, 0, 0, dw, dh);
  return c;
}

// Fills the selection from the pixels around it. Best for small items on a plain background.
function erase(c, { x, y, w, h }) {
  const ctx = c.getContext('2d');
  const x0 = Math.max(0, x - 1), y0 = Math.max(0, y - 1);
  const W = Math.min(c.width, x + w + 1) - x0, H = Math.min(c.height, y + h + 1) - y0;
  const img = ctx.getImageData(x0, y0, W, H), d = img.data, src = d.slice();
  const left = x > 0, right = x + w < c.width, top = y > 0, bottom = y + h < c.height;
  for (let j = y - y0; j < y - y0 + h; j++) {
    for (let i = x - x0; i < x - x0 + w; i++) {
      const edges = [left && [0, j, i], right && [W - 1, j, W - 1 - i], top && [i, 0, j], bottom && [i, H - 1, H - 1 - j]].filter(Boolean);
      for (let k = 0; k < 3; k++) {
        let sum = 0, total = 0;
        for (const [px, py, dist] of edges) {
          const weight = 1 / (dist * dist + 1);
          sum += src[(py * W + px) * 4 + k] * weight; total += weight;
        }
        if (total) d[(j * W + i) * 4 + k] = sum / total;
      }
    }
  }
  ctx.putImageData(img, x0, y0);
}

export default function PhotoEditor({ url, onCancel, onSave }) {
  const view = useRef();
  const work = useRef();
  const original = useRef();
  const history = useRef([]);
  const start = useRef();
  const [tool, setTool] = useState('crop');
  const [sel, setSel] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [steps, setSteps] = useState(0);

  const paint = (box) => {
    const v = view.current, c = work.current;
    v.width = c.width; v.height = c.height;
    const ctx = v.getContext('2d');
    ctx.drawImage(c, 0, 0);
    if (box) {
      const line = Math.max(2, c.width / 300);
      ctx.lineWidth = line; ctx.strokeStyle = '#fff'; ctx.strokeRect(box.x, box.y, box.w, box.h);
      ctx.setLineDash([line * 4, line * 3]); ctx.strokeStyle = '#d00'; ctx.strokeRect(box.x, box.y, box.w, box.h);
    }
  };

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, MAX / Math.max(img.width, img.height));
      original.current = copy(img, 0, 0, img.width, img.height, Math.round(img.width * k), Math.round(img.height * k));
      work.current = copy(original.current);
      setStatus('ready');
    };
    img.onerror = () => { setError('Could not load the photo'); setStatus('failed'); };
    img.src = url;
  }, [url]);

  useEffect(() => { if (work.current) paint(sel); }, [status, sel, steps]);

  const point = (e) => {
    const v = view.current, r = v.getBoundingClientRect();
    const clamp = (n, max) => Math.round(Math.min(max, Math.max(0, n)));
    return { x: clamp((e.clientX - r.left) * v.width / r.width, v.width), y: clamp((e.clientY - r.top) * v.height / r.height, v.height) };
  };
  const down = (e) => { e.currentTarget.setPointerCapture(e.pointerId); start.current = point(e); setSel(null); };
  const move = (e) => {
    if (!start.current) return;
    const a = start.current, b = point(e);
    setSel({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
  };
  const up = () => { start.current = null; };

  const change = (fn) => {
    history.current = [...history.current.slice(-4), copy(work.current)];
    fn();
    setSel(null);
    setSteps((n) => n + 1);
  };
  const apply = () => change(() => {
    if (tool === 'crop') work.current = copy(work.current, sel.x, sel.y, sel.w, sel.h);
    else erase(work.current, sel);
  });
  const rotate = () => change(() => {
    const c = work.current, out = document.createElement('canvas');
    out.width = c.height; out.height = c.width;
    const ctx = out.getContext('2d');
    ctx.translate(out.width, 0); ctx.rotate(Math.PI / 2); ctx.drawImage(c, 0, 0);
    work.current = out;
  });
  const undo = () => { work.current = history.current.pop(); setSel(null); setSteps((n) => n + 1); };
  const reset = () => change(() => { work.current = copy(original.current); });

  const save = () => {
    setStatus('saving'); setError('');
    work.current.toBlob(async (blob) => {
      try { await onSave(new File([blob], 'edited.jpg', { type: 'image/jpeg' })); }
      catch (e) { setError(e.message); setStatus('ready'); }
    }, 'image/jpeg', 0.95);
  };

  const ready = status === 'ready';
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Edit photo">
      <div className="modal-bar">
        {TOOLS.map(([k, label]) => <button type="button" key={k} className={tool === k ? 'primary' : ''} onClick={() => setTool(k)}>{label}</button>)}
        <button type="button" onClick={rotate} disabled={!ready}>⟳ Rotate</button>
        <button type="button" onClick={undo} disabled={!ready || !history.current.length}>↶ Undo</button>
        <button type="button" onClick={reset} disabled={!ready}>Reset</button>
      </div>
      <div className="stage">
        {status === 'loading' && <div className="spinner" />}
        <canvas ref={view} hidden={status === 'loading' || status === 'failed'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      </div>
      <div className="modal-bar">
        <span>{error || 'Drag on the photo to select an area'}</span>
        <button type="button" className="primary" onClick={apply} disabled={!ready || !sel || sel.w < 5 || sel.h < 5}>Apply {tool === 'erase' ? 'remove' : tool}</button>
        <button type="button" onClick={onCancel}>Cancel</button>
        <button type="button" className="primary" onClick={save} disabled={!ready || !steps}>{status === 'saving' ? 'Saving…' : 'Done'}</button>
      </div>
    </div>
  );
}
