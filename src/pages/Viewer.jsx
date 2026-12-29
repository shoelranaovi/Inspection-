import { useEffect, useState } from 'react';

export default function Viewer({ images, start, onClose }) {
  const [i, setI] = useState(start);
  const [full, setFull] = useState(false);
  const go = (step) => { setI((n) => (n + step + images.length) % images.length); setFull(false); };
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });
  const { url, caption } = images[i];
  return (
    <div className="modal no-print" role="dialog" aria-modal="true" aria-label="Photo view">
      <div className="modal-bar"><span>{caption || 'Photo'} ({i + 1}/{images.length})</span></div>
      <div className={full ? 'stage full' : 'stage'}><img src={url} alt={caption} onClick={() => setFull(!full)} /></div>
      <div className="modal-bar">
        <button type="button" onClick={() => go(-1)}>← Previous</button>
        <button type="button" onClick={() => setFull(!full)}>{full ? 'Fit screen' : 'Full size'}</button>
        <button type="button" onClick={() => go(1)}>Next →</button>
        <button type="button" className="primary" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
