import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useFetch } from '../api';
import { Empty, Failed, Loading } from '../ui';
import ReportDocument from './ReportDocument';
import Viewer from './Viewer';

export default function ReportView() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(`/reports/${id}`);
  const [preparing, setPreparing] = useState(false);
  const box = useRef();
  const [view, setView] = useState(null);
  const [exporting, setExporting] = useState(false);

  // shrink pages to fit phone screens (print is unaffected)
  useLayoutEffect(() => {
    const fit = () => {
      if (!box.current) return;
      const width = box.current.clientWidth, zoom = Math.min(1, width / 816);
      box.current.style.setProperty('--zoom', zoom);
      box.current.style.setProperty('--wide', Math.min(1, width / 1056) / zoom); // landscape pages are wider
    };
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [data]);

  if (loading) return <Loading label="Preparing report…" />;
  if (error) return <Failed error={error} retry={reload} />;

  // wait for all images, otherwise the PDF can have blank boxes
  const print = async () => {
    setPreparing(true);
    await Promise.all([...box.current.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
    setPreparing(false);
    const old = document.title;
    document.title = data.styleNo;
    window.print();
    document.title = old;
  };

  const excel = async () => {
    setExporting(true);
    try {
      const missing = await (await import('../excel')).exportExcel(data); // loaded only when needed
      if (missing) alert(`Excel saved, but ${missing} photo(s) could not be loaded.`);
    } catch (e) { alert(`Excel export failed: ${e.message}`); }
    setExporting(false);
  };

  const open = (e) => {
    if (e.target.tagName !== 'IMG') return;
    const all = [...e.currentTarget.querySelectorAll('img')];
    setView({ images: all.map((i) => ({ url: i.getAttribute('src'), caption: i.alt })), start: all.indexOf(e.target) });
  };

  return (
    <div ref={box}>
      <div className="toolbar no-print">
        <button className="primary" onClick={print} disabled={preparing}>{preparing ? 'Loading photos…' : 'Export PDF'}</button>
        <button className="excel" onClick={excel} disabled={exporting || !data}>{exporting ? 'Building Excel…' : 'Export Excel'}</button>
        <Link className="btn" to={`/edit/${id}`}>Edit</Link>
      </div>
      {data ? <div onClick={open}><ReportDocument r={data} /></div> : <Empty title="Report is empty" />}
      {view && <Viewer {...view} onClose={() => setView(null)} />}
    </div>
  );
}
