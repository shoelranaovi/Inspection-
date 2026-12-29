import { MAJOR_AQLS, MINOR_AQL, aqlPlan, total } from '../aql';
import './aql.css';

const KINDS = ['critical', 'major', 'minor'];
const COMMON = ['Broken stitch', 'Skip stitch', 'Uncut thread', 'Oil spot', 'Dirty spot', 'Fabric hole', 'Needle cut', 'Shade variation'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export default function AqlSection({ r, set }) {
  const p = aqlPlan(r);
  const tallies = KINDS.map((k) => {
    const limit = r[k + 'Limit'];
    const found = total(r, k);
    const known = limit !== '' && limit != null && !Number.isNaN(Number(limit));
    return { k, found, known, ac: Number(limit), over: known && found > Number(limit) };
  });
  const failed = tallies.some((t) => t.over);
  const ready = tallies.every((t) => t.known);
  const verdict = failed ? 'fail' : ready ? 'pass' : 'wait';
  const decision = failed ? 'rejected' : 'accepted';

  const change = (i, patch) => set('defects', r.defects.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  const add = (name) => set('defects', [...r.defects, { name, critical: 0, major: 0, minor: 0 }]);
  const full = r.defects.length >= 21;

  return (
    <section className="aql" aria-labelledby="aql-title">
      <header>
        <div>
          <h3 id="aql-title">AQL defect check</h3>
          <p>Single sampling, normal inspection, level II</p>
        </div>
        <output className={'verdict ' + verdict}>{{ pass: 'Pass', fail: 'Fail', wait: 'No result yet' }[verdict]}</output>
      </header>

      <div className="aql-setup">
        <div role="group" aria-label="Major AQL">
          <span>Major AQL</span>
          <div className="seg">
            {MAJOR_AQLS.map((v) => (
              <button type="button" key={v} aria-pressed={r.majorAql === v} onClick={() => set('majorAql', v)}>{v}</button>
            ))}
          </div>
        </div>
        <div><span>Minor AQL</span><strong>{MINOR_AQL}</strong></div>
        <label>Lot size (shipping qty)
          <input inputMode="numeric" value={r.shipQty || ''} placeholder={r.orderQty || 'e.g. 5000'} onChange={(e) => set('shipQty', e.target.value)} />
        </label>
        <div><span>Pull and inspect</span><strong>{p ? `${p.sample} pcs` : '—'}</strong>{p && <small>Code letter {p.code}</small>}</div>
      </div>
      {!r.majorAql && <p className="aql-note">This report uses typed limits. Choose a major AQL to calculate them.</p>}
      {r.majorAql && !p && <p className="aql-note">Enter the lot size to get the sample size and limits.</p>}
      {p && p.major.n !== p.minor.n && <p className="aql-note">The standard uses {p.major.n} pcs for major and {p.minor.n} pcs for minor at this lot size. Judge each on its own count.</p>}

      <div className="tallies">
        {tallies.map(({ k, found, known, ac, over }) => (
          <div key={k} className={`tally ${k}${over ? ' over' : ''}`}>
            <span>{cap(k)}</span>
            <b>{found}</b>
            <small>{known ? `Accept ${ac} · Reject ${ac + 1}` : 'No limit set'}</small>
            <progress max={known ? ac + 1 : 1} value={known ? Math.min(found, ac + 1) : 0} aria-label={`${k} defects against reject number`} />
          </div>
        ))}
      </div>

      <div className="chips" aria-label="Quick add">
        {COMMON.filter((n) => !r.defects.some((d) => d.name.toLowerCase() === n.toLowerCase())).map((n) => (
          <button type="button" key={n} disabled={full} onClick={() => add(n.toUpperCase())}>+ {n}</button>
        ))}
      </div>

      {r.defects.map((d, i) => (
        <div className="defect" key={i}>
          <input aria-label="Defect name" placeholder="Defect name" required value={d.name} onChange={(e) => change(i, { name: e.target.value })} />
          <button type="button" className="remove" aria-label={`Remove ${d.name || 'defect'}`} onClick={() => set('defects', r.defects.filter((_, j) => j !== i))}>✕</button>
          <div className="counts">
            {KINDS.map((k) => (
              <div className={'step ' + k} key={k}>
                <span>{cap(k)}</span>
                <button type="button" aria-label={`Less ${k}`} onClick={() => change(i, { [k]: Math.max(0, Number(d[k] || 0) - 1) })}>−</button>
                <input type="number" min="0" aria-label={`${k} count`} value={d[k]} onChange={(e) => change(i, { [k]: e.target.value })} />
                <button type="button" aria-label={`More ${k}`} onClick={() => change(i, { [k]: Number(d[k] || 0) + 1 })}>+</button>
              </div>
            ))}
          </div>
        </div>
      ))}
      {!r.defects.length && <p className="aql-note">No defects yet. Tap a common one above or add your own.</p>}

      <footer>
        <button type="button" disabled={full} onClick={() => add('')}>+ Add defect</button>
        <small>{r.defects.length} of 21</small>
        {ready && r.decision !== decision && <button type="button" className="apply" onClick={() => set('decision', decision)}>Mark report {decision}</button>}
      </footer>
    </section>
  );
}
