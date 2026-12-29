const chunk = (a = [], n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const date = (d) => (/^\d{4}-\d\d-\d\d$/.test(d) ? d.split('-').reverse().join('/') : d);
const Box = ({ on }) => <span className="box">{on ? '✓' : ''}</span>;
const TOTAL_ROWS = 22;

function Summary({ r }) {
  const sum = (k) => r.defects.reduce((n, d) => n + (d[k] || 0), 0);
  // Rows the comment needs (typed lines plus wrapped ones, about 75 characters each), so fewer blank rows follow it.
  const commentRows = `Comments : ${r.comments || ''}`.split('\n').reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 75)), 0);
  const info = [
    ['Style no. :', r.styleNo, 'ATTN TO Buyer :', r.attnBuyer],
    ['Style name :', r.styleName, 'ATTN TO QA/QC', r.attnQA],
    ['Order no.:', r.orderNo, '', ''],
    ['TOTAL Order quantity:', r.orderQty, 'Inspector name :', r.inspector],
    ['TOTAL Shipping quantity:', r.shipQty, 'Inspection Date :', date(r.inspectionDate)],
    ['Shipment date :', date(r.shipmentDate), 'Re- inspection Date :', date(r.reInspectionDate)],
  ];
  return (
    <section className="sheet summary">
      <div className="note">{r.headerNote}</div>
      <h1>{r.company}</h1>
      <div className="address">{r.address}</div>
      <table>
        <colgroup>{[19, 11.7, 10.5, 13, 11.2, 10.6, 9.9, 14.1].map((w, i) => <col key={i} style={{ width: w + '%' }} />)}</colgroup>
        <tbody>
          <tr className="gap"><td colSpan="8" /></tr>
          <tr className="info"><th className="l">Supplier Name:</th><th colSpan="2">{r.supplier}</th><th className="l">Merchandier :</th><td>{r.merchandiser}</td><th colSpan="3">Board</th></tr>
          {info.map(([a, b, c, d], i) => (
            <tr className="info" key={a}>
              <td>{a}</td><td colSpan="2" className="c">{b}</td><td>{c}</td><td>{d}</td>
              {i === 0 && <td colSpan="3" rowSpan="8" className="board">{r.boardImage && <img src={r.boardImage} alt="Board" />}</td>}
            </tr>
          ))}
          <tr className="info"><td>Shipment mode</td><td>By Sea <Box on={r.bySea} /></td><td>By Air <Box on={r.byAir} /></td><td>Factory Name:</td><td>{r.factory}</td></tr>
          <tr className="info"><td>BRAND:</td><td colSpan="2" className="c">{r.brand}</td><td>Inspection Place :</td><td>{r.place}</td></tr>
          <tr className="band"><th colSpan="8">Conclusion and Inspectors Opinion (in comparison to principal instruction's and reference sample, as available)</th></tr>
          <tr><th className="l" colSpan="2">Product Appearance Conformity</th><th>Pass</th><th>Fail</th><th>Not Available</th><th colSpan="3">Comments if applicable</th></tr>
          {r.checks.map((c, i) => (
            <tr key={i}>
              <td colSpan="2">{c.name}</td>
              {['pass', 'fail', 'na'].map((v) => <td className="c" key={v}><Box on={c.result === v} /></td>)}
              <td colSpan="3">{c.comment}</td>
            </tr>
          ))}
          <tr className="band"><th colSpan="8">Inspection Method Applied -- AQL {r.majorAql || '2.5'}/4.0</th></tr>
          <tr><th colSpan="2">AQL Standard: {r.aqlStandard}</th><th colSpan="2">Critical Defects {r.criticalLimit}</th><th colSpan="2">Major Defect - {r.majorLimit}</th><th colSpan="2">Minor Defects - {r.minorLimit}</th></tr>
          <tr><td colSpan="2" className="r">PP sample :</td><td colSpan="2">{r.ppSample}</td><td colSpan="4" /></tr>
          <tr><td colSpan="2" className="r">Finished and packed %:</td><th colSpan="2">{r.finished}</th><td colSpan="3" className="c">Sample size (QTY) for Visual Inspection:</td><td className="c">{r.sampleSize}</td></tr>
          <tr className="band"><th colSpan="8">Defects (Description of Defects - refere to photos attached)</th></tr>
          <tr className="head"><th colSpan="5" className="l">Workmanship apperance / function inspection findings:</th><th>Critical</th><th>Major</th><th>Minor</th></tr>
          {r.defects.map((d, i) => (
            <tr className="defect" key={i}><td colSpan="5">{d.name}</td><td className="c">{d.critical || ''}</td><td className="c">{d.major || ''}</td><td className="c">{d.minor || ''}</td></tr>
          ))}
          <tr className="defect"><td colSpan="5" /><td /><td /><td /></tr>
          <tr className="defect comments"><td colSpan="5">Comments : {r.comments}</td><td /><td /><td /></tr>
          {Array.from({ length: Math.max(0, TOTAL_ROWS - 1 - commentRows - r.defects.length) }, (_, i) => (
            <tr className="defect" key={i}><td colSpan="5" /><td /><td /><td /></tr>
          ))}
          <tr className="total"><th colSpan="5" className="r">Total Defectives:</th>{['critical', 'major', 'minor'].map((k) => <th key={k}>{sum(k)}</th>)}</tr>
          <tr><th colSpan="5" className="r muted">AQL TABLE ACCEPT // REJECT</th><th>{r.criticalLimit}</th><th>{r.majorLimit}</th><th>{r.minorLimit}</th></tr>
          <tr className="band"><th colSpan="8">Measurement Check</th></tr>
          <tr className="peach"><th colSpan="2" className="l">Within tolerance <Box on={r.withinTolerance} /></th><th colSpan="2">beyond tolerance <Box on={r.beyondTolerance} /></th><td colSpan="3" className="r">Quantity for Measurement Check:</td><th>{r.measureQty}</th></tr>
          <tr><th colSpan="2">Measurement points:</th><th colSpan="4">measuremnt tolerances</th><th colSpan="2">% beyond tolerance</th></tr>
          <tr><td colSpan="2">{r.measurePoints}</td><td colSpan="4">{r.measureTolerance}</td><td colSpan="2">{r.pctBeyond}</td></tr>
          <tr className="band"><th colSpan="8">F. SHIPPING REMARKS</th></tr>
          <tr><th colSpan="4">INSPECTION ENVIRONMENT</th><th colSpan="4">Sufficient: <Box on={r.sufficient} /></th></tr>
          <tr className="peach decision"><td colSpan="8"><div>
            {[['accepted', 'Accepted'], ['rejected', 'Rejected'], ['hold', 'Hold'], ['rework', 'Rework'], ['sorting', 'Sorting out'], ['reinspection', 'Re- inspection']].map(([k, label]) => (
              <b key={k} className={k}>{label} <Box on={r.decision === k} /></b>
            ))}
          </div></td></tr>
          <tr className="sign"><td colSpan="2">Signature &amp; Chop Supplier</td><td colSpan="2">Signature Inspector</td><td colSpan="2" className="c">On behalf of</td>
            <th>Inspection starting time<br />↓<br />{r.startTime}</th><th>Inspection ending time<br />↓<br />{r.endTime}</th></tr>
        </tbody>
      </table>
      <p>This is to certify that the above merchandise has been inspected at random and found to be in general conformity and therefore is authorized to be shipped. Inspector is not responsible for 100 % quality of the goods. But responsibility on the part of the Vendor whose responsibility will continue until ultimate acceptance of the goods by our customers.</p>
      <p>This shipment Release/Inspection Certificate must be duly signed by Top-Notch Sourcing Ltd. Inspector and the Vendor. It must have to be submitted to Top-Notch Sourcing Ltd. designated freight forwarder, together with merchandise and shipping documents. The freight forwarder will authurise to reject any consignment without this Top-Notch Sourcing Ltd. Inspection Certificate.</p>
    </section>
  );
}

const Scan = ({ src, title }) => (
  <section className="sheet scan"><div className="frame">{title && <h2>{title}</h2>}<img src={src} alt={title || 'Scan'} /></div></section>
);

export default function ReportDocument({ r }) {
  return (
    <div className="document">
      <Summary r={r} />
      {r.measureImages.map((src, i) => <Scan key={src + i} src={src} title={i === 0 ? 'Measurement Audit Report' : ''} />)}
      {r.packingImages.map((src, i) => <Scan key={src + i} src={src} />)}
      {chunk(r.photos, 10).map((page, n) => (
        <section className="sheet photos" key={n}>
          {n === 0 && <h3>Inspection record picture</h3>}
          <div className="grid">{page.map((p, i) => <figure key={i}><figcaption>{p.caption}</figcaption><img src={p.url} alt={p.caption} /></figure>)}</div>
        </section>
      ))}
      {chunk(r.faults, 8).map((page, n) => (
        <section className="sheet faults" key={n}>
          <table>
            <colgroup><col style={{ width: '18%' }} /><col /><col /></colgroup>
            <tbody>
              {n === 0 && <><tr><th colSpan="3" className="title">AQL Audit Report</th></tr><tr><th>Description of issue</th><td /><td /></tr></>}
              {chunk(page, 2).flatMap((pair, i) => [
                <tr key={'i' + i} className="pic"><th>Image</th>{[0, 1].map((j) => <td key={j}>{pair[j] && <img src={pair[j].url} alt={pair[j].caption} />}</td>)}</tr>,
                <tr key={'d' + i}><th>Description</th>{[0, 1].map((j) => <td key={j}>{pair[j]?.caption}</td>)}</tr>,
              ])}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
