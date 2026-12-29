import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useFetch } from '../api';
import { Empty, Failed, Loading } from '../ui';

export default function Reports() {
  const { data, loading, error, reload } = useFetch('/reports');
  const [q, setQ] = useState('');
  if (loading) return <Loading />;
  if (error) return <Failed error={error} retry={reload} />;
  if (!data.length) return (
    <Empty title="No reports yet" hint="Reports are saved in this browser and work offline.">
      <Link className="btn primary" to="/edit/new">Create the first report</Link>
    </Empty>
  );
  const remove = async (r) => {
    if (!confirm(`${r.styleNo} report: delete it?`)) return;
    await api(`/reports/${r._id}`, 'DELETE').catch((e) => alert(e.message));
    reload();
  };
  const list = data.filter((r) => `${r.styleNo} ${r.styleName} ${r.supplier}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="card">
      <h2>Reports</h2>
      <p><Link className="btn primary" to="/edit/new">+ New report</Link></p>
      <input type="search" placeholder="Search by style no, name or supplier" value={q} onChange={(e) => setQ(e.target.value)} />
      {list.length ? list.map((r) => (
        <div className="report" key={r._id}>
          <Link to={`/reports/${r._id}`}><b>{r.styleNo}</b><small>{[r.styleName, r.supplier, r.inspectionDate].filter(Boolean).join(' · ')}</small></Link>
          <Link className="btn" to={`/edit/${r._id}`}>Edit</Link>
          <button className="danger" onClick={() => remove(r)}>Delete</button>
        </div>
      )) : <Empty title="Nothing found" hint="Try a different search." />}
    </div>
  );
}
