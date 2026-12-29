import { useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, useFetch } from '../api';
import { Empty, Failed, Loading } from '../ui';
import { withAql } from '../aql';
import AqlSection from './AqlSection';
import PhotoEditor from './PhotoEditor';
import Viewer from './Viewer';

const CHECKS = ['Workmanship:', 'Style/Material/Colour:', 'Packing/ Folding', 'Weaight /GSM', 'Labeling:', 'Shipping Marking', 'Trims/Accessoriese', 'Safety Hazard:', 'CTN measurement', 'Ratio'];
const blank = {
  company: 'Tex Point Sourcing', address: 'Main Road, House # F/34, Eastern Housing Ltd. Pallabi 2nd Phase, Mirpur, DHAKA-1216.',
  majorAql: '2.5', aqlStandard: '', criticalLimit: '0', majorLimit: '', minorLimit: '', styleNo: '',
  checks: CHECKS.map((name) => ({ name, result: '', comment: '' })),
  defects: [], measureImages: [], packingImages: [], photos: [], faults: [],
};
const FIELDS = [
  ['headerNote', 'Top note'], ['supplier', 'Supplier Name'], ['merchandiser', 'Merchandiser'], ['styleNo', 'Style no. *'], ['styleName', 'Style name'],
  ['orderNo', 'Order no.'], ['attnBuyer', 'ATTN TO Buyer'], ['attnQA', 'ATTN TO QA/QC'], ['orderQty', 'Order quantity'], ['shipQty', 'Shipping quantity'],
  ['inspector', 'Inspector name'], ['inspectionDate', 'Inspection Date', 'date'], ['shipmentDate', 'Shipment date', 'date'], ['reInspectionDate', 'Re-inspection Date', 'date'],
  ['factory', 'Factory Name'], ['brand', 'Brand'], ['place', 'Inspection Place'], ['aqlStandard', 'AQL Standard'], ['criticalLimit', 'Critical limit'],
  ['majorLimit', 'Major limit'], ['minorLimit', 'Minor limit'], ['ppSample', 'PP sample'], ['finished', 'Finished and packed %'], ['sampleSize', 'Sample size'],
  ['measureQty', 'Measurement Check qty'], ['measurePoints', 'Measurement points'], ['measureTolerance', 'Tolerances'], ['pctBeyond', '% beyond tolerance'],
  ['startTime', 'Start time', 'time'], ['endTime', 'End time', 'time'], ['comments', 'Comments', 'textarea'], ['company', 'Company'], ['address', 'Address'],
];

// Sent a few at a time so that many HD photos do not go in one huge request.
async function upload(files) {
  const list = [...files], urls = [];
  for (let i = 0; i < list.length; i += 5) {
    const form = new FormData();
    for (const f of list.slice(i, i + 5)) form.append('files', f);
    urls.push(...await api('/upload', 'POST', form));
  }
  return urls;
}

const SECTIONS = ['Carton Lot View', 'Selected Carton', 'Shipping Mark', 'Carton Weight', 'Open Carton View', 'Sticker View', 'Folding View', 'Main Label', 'Care Label View', 'Hangtag View', 'Barcode Scan View', 'Bulk Garments and PPS Compare', 'Styling Compare', 'Garments Weight and GSM'];

const PICK = 'image/jpeg,image/png,image/webp';
const urlOf = (x) => x.url || x;

function AddButton({ label, multiple = true, busy, onFiles }) {
  return (
    <label className={busy ? 'btn add off' : 'btn add'}>
      {label}
      <input type="file" accept={PICK} multiple={multiple} disabled={busy}
        onChange={(e) => { if (e.target.files.length) onFiles([...e.target.files]); e.target.value = ''; }} />
    </label>
  );
}

// One grid of photos. "at" holds the positions (in the full list) of the photos shown.
function Thumbs({ title, items, at, captioned, onChange }) {
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const swap = (i, j) => {
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const replace = async (file) => {
    const [url] = await upload([file]);
    onChange(items.map((x, j) => (j !== editing ? x : captioned ? { ...x, url } : url)));
    setEditing(null);
  };
  return (
    <div className="thumbs">
      {at.map((i, n) => (
        <div key={urlOf(items[i]) + i}>
          <img src={urlOf(items[i])} alt={title} loading="lazy" onClick={() => setViewing(n)} />
          <div>
            <button type="button" onClick={() => setEditing(i)}>✏ Edit</button>
            <button type="button" disabled={n === 0} onClick={() => swap(i, at[n - 1])} aria-label="Move earlier">←</button>
            <button type="button" disabled={n === at.length - 1} onClick={() => swap(i, at[n + 1])} aria-label="Move later">→</button>
            <button type="button" className="danger" onClick={() => onChange(items.filter((_, j) => j !== i))}>Delete</button>
          </div>
        </div>
      ))}
      {viewing !== null && <Viewer images={at.map((i) => ({ url: urlOf(items[i]), caption: title }))} start={viewing} onClose={() => setViewing(null)} />}
      {editing !== null && <PhotoEditor url={urlOf(items[editing])} onSave={replace} onCancel={() => setEditing(null)} />}
    </div>
  );
}

function Images({ title, items, single, onAdd, onChange, busy }) {
  return (
    <fieldset>
      <legend>{title} ({items.length})</legend>
      <AddButton label={single ? '+ Add photo' : '+ Add photos'} multiple={!single} busy={busy} onFiles={onAdd} />
      {!items.length && <p className="muted">No photos yet.</p>}
      <Thumbs title={title} items={items} at={items.map((_, i) => i)} onChange={onChange} />
    </fieldset>
  );
}

// Photos collected under a name. Every photo gets its own box in the report, headed by that name.
// "names" is the section list shown; "locked" names come from the defect table and cannot be removed.
function Sections({ title, items, names, locked = [], onAdd, onChange, onSections, onRename, busy }) {
  const [name, setName] = useState('');
  const create = () => {
    const n = name.trim();
    if (n && !names.includes(n)) onSections([...names, n]);
    setName('');
  };
  const rename = (old) => {
    const n = prompt('New name for this section', old)?.trim();
    if (!n || n === old) return;
    if (names.includes(n)) return alert('A section with that name already exists.');
    onRename(old, n, names.map((x) => (x === old ? n : x)));
  };
  const remove = (section, count) => {
    if (count && !confirm(`Delete "${section}" and its ${count} photo(s)?`)) return;
    onSections(names.filter((x) => x !== section));
    onChange(items.filter((x) => x.caption !== section));
  };
  return (
    <fieldset>
      <legend>{title} ({items.length})</legend>
      {names.map((section) => {
        const at = items.flatMap((x, i) => (x.caption === section ? [i] : []));
        return (
          <div className="section" key={section} data-section={section}>
            <div className="section-head">
              <b>{section || '(no name)'} ({at.length})</b>
              <AddButton label="+ Add photos" busy={busy} onFiles={(files) => onAdd(files, section, names)} />
            </div>
            <div className="section-tools">
              <button type="button" onClick={() => rename(section)}>✏ Rename</button>
              {!locked.includes(section) && <button type="button" className="danger" onClick={() => remove(section, at.length)}>Delete section</button>}
            </div>
            <Thumbs title={section} items={items} at={at} captioned onChange={onChange} />
          </div>
        );
      })}
      <div className="inline">
        <input placeholder="New section name" value={name} onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); create(); } }} />
        <button type="button" onClick={create}>+ New section</button>
      </div>
    </fieldset>
  );
}

// New photos join their own section; an empty section takes its place in the list's order.
function place(list, added, section, order) {
  let at = list.findLastIndex((x) => x.caption === section) + 1;
  if (!at) {
    const later = new Set(order.slice(order.indexOf(section) + 1));
    const i = list.findIndex((x) => later.has(x.caption));
    at = i < 0 ? list.length : i;
  }
  return [...list.slice(0, at), ...added, ...list.slice(at)];
}

function Form({ initial, id, onSaved }) {
  const [savedId, setSavedId] = useState(id);
  const [notice, setNotice] = useState('');
  // A report without photo sections or photos starts with the default sections. Keeping them in the report
  // means they stay after the first upload, and each one can be renamed or deleted.
  const [r, setR] = useState(() => (initial.photoSections?.length || initial.photos?.length ? initial : { ...initial, photoSections: SECTIONS }));
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const go = useNavigate();
  const data = withAql(r); // limits and sample size follow the chosen AQL
  const set = (k, v) => setR((old) => ({ ...old, [k]: v }));
  const row = (key, i, patch) => setR((old) => ({ ...old, [key]: old[key].map((x, j) => (j === i ? { ...x, ...patch } : x)) }));

  const add = async (key, files, kind, section, order) => {
    setBusy('Uploading photos…'); setError('');
    try {
      const urls = await upload(files);
      setR((old) => ({
        ...old,
        [key]: kind === 'single' ? urls[0]
          : kind === 'section' ? place(old[key], urls.map((url) => ({ url, caption: section })), section, order)
          : [...old[key], ...urls],
      }));
    } catch (e) { setError(e.message); }
    setBusy('');
  };
  const save = async (e) => {
    e.preventDefault();
    const preview = e.nativeEvent.submitter?.value === 'preview';
    setBusy('Saving…'); setError(''); setNotice('');
    try {
      const saved = await api(savedId ? `/reports/${savedId}` : '/reports', savedId ? 'PUT' : 'POST', data);
      if (preview) return go(`/reports/${saved._id}`);
      // Stay on this page. Later saves must update this same report and keep its creation date.
      setSavedId(saved._id);
      setR((old) => ({ ...old, createdAt: saved.createdAt }));
      if (!savedId) {
        window.history.replaceState(window.history.state, '', `/edit/${saved._id}`); // a reload reopens this report
        onSaved?.();
      }
      setNotice('Saved ✓');
      setTimeout(() => setNotice(''), 3000);
    } catch (err) { setError(err.message); }
    setBusy('');
  };
  const unique = (list) => [...new Set(list)];
  const captions = (key) => r[key].map((x) => x.caption);
  const defectNames = r.defects.map((d) => d.name).filter(Boolean);
  const photoNames = unique([...(r.photoSections || []), ...captions('photos')]);
  const faultNames = unique([...(r.faultSections || []), ...defectNames, ...captions('faults')]);
  // Renaming a section renames its photos (and, for faults, the matching defect).
  const rename = (key, listKey) => (from, to, list) => setR((old) => ({
    ...old,
    [listKey]: list,
    [key]: old[key].map((x) => (x.caption === from ? { ...x, caption: to } : x)),
    defects: key === 'faults' ? old.defects.map((d) => (d.name === from ? { ...d, name: to } : d)) : old.defects,
  }));

  return (
    <form className="card" onSubmit={save}>
      <h2>{id ? 'Edit report' : 'New report'}</h2>
      <p><button type="button" className="btn" onClick={() => document.getElementById('photos').scrollIntoView()}>📷 Add photos ↓</button></p>
      <div className="fields">
        {FIELDS.map(([k, label, type]) => (
          type === 'textarea'
            ? <label key={k} className="wide">{label}<textarea rows="4" value={data[k] || ''} onChange={(e) => set(k, e.target.value)} /></label>
            : <label key={k}>{label}<input type={type || 'text'} value={data[k] || ''} readOnly={!!r.majorAql && ['aqlStandard', 'majorLimit', 'minorLimit', 'sampleSize'].includes(k)} required={k === 'styleNo'} onChange={(e) => set(k, e.target.value)} /></label>
        ))}
        <label>Decision
          <select value={r.decision || ''} onChange={(e) => set('decision', e.target.value)}>
            {['', 'accepted', 'rejected', 'hold', 'rework', 'sorting', 'reinspection'].map((v) => <option key={v} value={v}>{v || '—'}</option>)}
          </select>
        </label>
      </div>
      <div className="inline">
        {[['bySea', 'By Sea'], ['byAir', 'By Air'], ['sufficient', 'Environment sufficient'], ['withinTolerance', 'Within tolerance'], ['beyondTolerance', 'Beyond tolerance']].map(([k, l]) => (
          <label key={k} className="tick"><input type="checkbox" checked={!!r[k]} onChange={(e) => set(k, e.target.checked)} />{l}</label>
        ))}
      </div>

      <fieldset>
        <legend>Conformity</legend>
        {r.checks.map((c, i) => (
          <div className="inline" key={i}>
            <span className="name">{c.name}</span>
            <select aria-label={c.name} value={c.result} onChange={(e) => row('checks', i, { result: e.target.value })}>
              <option value="">—</option><option value="pass">Pass</option><option value="fail">Fail</option><option value="na">Not Available</option>
            </select>
            <input placeholder="Comment" value={c.comment} onChange={(e) => row('checks', i, { comment: e.target.value })} />
          </div>
        ))}
      </fieldset>

      <AqlSection r={data} set={set} />

      <h3 id="photos">Photos</h3>
      <Images title="Board photo" single busy={!!busy} items={r.boardImage ? [r.boardImage] : []} onAdd={(f) => add('boardImage', f, 'single')} onChange={(v) => set('boardImage', v[0] || '')} />
      <Images title="Measurement sheet" busy={!!busy} items={r.measureImages} onAdd={(f) => add('measureImages', f)} onChange={(v) => set('measureImages', v)} />
      <Images title="Packing list" busy={!!busy} items={r.packingImages} onAdd={(f) => add('packingImages', f)} onChange={(v) => set('packingImages', v)} />
      <Sections title="Inspection photos" names={photoNames} busy={!!busy} items={r.photos}
        onAdd={(files, sec, order) => add('photos', files, 'section', sec, order)} onChange={(v) => set('photos', v)}
        onSections={(v) => set('photoSections', v)} onRename={rename('photos', 'photoSections')} />
      <Sections title="Fault photos" names={faultNames} locked={defectNames} busy={!!busy} items={r.faults}
        onAdd={(files, sec, order) => add('faults', files, 'section', sec, order)} onChange={(v) => set('faults', v)}
        onSections={(v) => set('faultSections', v)} onRename={rename('faults', 'faultSections')} />

      <div className="savebar">
        {error && <div className="error" role="alert">{error}</div>}
        <div className="inline">
          <button className="primary" disabled={!!busy}>{busy || 'Save report'}</button>
          <button value="preview" disabled={!!busy}>Preview</button>
          <span role="status">{notice}</span>
        </div>
      </div>
    </form>
  );
}

function Existing({ id }) {
  const { data, loading, error, reload } = useFetch(`/reports/${id}`);
  if (loading) return <Loading />;
  if (error) return <Failed error={error} retry={reload} />;
  return data ? <Form initial={data} id={id} /> : <Empty title="No report" />;
}

export default function Editor() {
  const { id } = useParams();
  const location = useLocation();
  const form = useRef({ key: location.key, saved: false });
  // After a saved new report, "+ New report" must open an empty form again.
  if (form.current.saved && location.key !== form.current.key) form.current = { key: location.key, saved: false };
  return id === 'new'
    ? <Form key={form.current.key} initial={blank} onSaved={() => { form.current.saved = true; }} />
    : <Existing key={id} id={id} />;
}
