import ExcelJS from 'exceljs';

const thin = { style: 'thin' };
const border = { top: thin, left: thin, bottom: thin, right: thin };
const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const setup = { paperSize: 1, fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

// Excel cannot show WEBP and HD photos make huge files, so each picture becomes a small JPEG.
async function jpeg(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status);
  const img = await createImageBitmap(await res.blob());
  const k = Math.min(1, 700 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return { base64: c.toDataURL('image/jpeg', 0.8), w: c.width, h: c.height };
}

export async function exportExcel(r) {
  const book = new ExcelJS.Workbook();
  const ws = book.addWorksheet('Report', { pageSetup: setup });
  ws.columns = [34, 24, 16, 16, 30].map((width) => ({ width }));
  const row = (values, { bold, band } = {}) => {
    const line = ws.addRow(values);
    for (let i = 1; i <= 5; i++) {
      const cell = line.getCell(i);
      Object.assign(cell, { border, font: { name: 'Arial', size: 10, bold: bold || band }, alignment: { vertical: 'middle', wrapText: true } });
      if (band) cell.fill = fill('FFD9D9D9');
    }
    return line;
  };
  const band = (title) => { const line = row([title], { band: true }); ws.mergeCells(line.number, 1, line.number, 5); };

  band(`${r.company || ''} – Inspection Report`);
  [['Style no.', r.styleNo], ['Style name', r.styleName], ['Order no.', r.orderNo], ['Supplier', r.supplier], ['Factory', r.factory], ['Brand', r.brand],
    ['Merchandiser', r.merchandiser], ['ATTN Buyer', r.attnBuyer], ['ATTN QA/QC', r.attnQA], ['Inspector', r.inspector], ['Inspection place', r.place],
    ['Inspection date', r.inspectionDate], ['Shipment date', r.shipmentDate], ['Re-inspection date', r.reInspectionDate], ['Order quantity', r.orderQty],
    ['Shipping quantity', r.shipQty], ['Shipment mode', [r.bySea && 'Sea', r.byAir && 'Air'].filter(Boolean).join(', ')], ['PP sample', r.ppSample],
    ['Finished and packed %', r.finished], ['Start / end time', [r.startTime, r.endTime].filter(Boolean).join(' – ')],
  ].forEach(([k, v]) => {
    const line = row([k, v || '']);
    ws.mergeCells(line.number, 2, line.number, 5);
    if (k !== 'Comments') return;
    const cell = line.getCell(2);
    cell.font = { ...cell.font, bold: true, color: { argb: 'FFDD0000' } };
    cell.alignment = { ...cell.alignment, vertical: 'top' };
    line.height = 15 * String(v || '').split('\n').reduce((n, t) => n + Math.max(1, Math.ceil(t.length / 60)), 0);
  });

  band('Conformity');
  const note = (line) => ws.mergeCells(line.number, 3, line.number, 5);
  note(row(['Check', 'Result', 'Comment'], { bold: true }));
  r.checks.forEach((c) => note(row([c.name, { pass: 'Pass', fail: 'Fail', na: 'Not available' }[c.result] || '', c.comment])));

  band(`Defects – AQL ${r.majorAql || '2.5'} / 4.0`);
  row(['AQL standard', r.aqlStandard, 'Sample size', r.sampleSize]);
  row(['Defect', '', 'Critical', 'Major', 'Minor'], { bold: true });
  const first = ws.rowCount + 1;
  r.defects.forEach((d) => row([d.name, '', d.critical || 0, d.major || 0, d.minor || 0]));
  const last = ws.rowCount;
  const sum = (k, col) => (r.defects.length ? { formula: `SUM(${col}${first}:${col}${last})`, result: r.defects.reduce((n, d) => n + Number(d[k] || 0), 0) } : 0);
  const total = row(['Total defects', '', sum('critical', 'C'), sum('major', 'D'), sum('minor', 'E')], { bold: true }).number;
  const limits = [r.criticalLimit, r.majorLimit, r.minorLimit].map((v) => (v === '' || v == null ? '' : Number(v)));
  const accept = row(['Accept limit', '', ...limits]).number;
  const verdict = ['C', 'D', 'E'].map((c) => {
    const i = c.charCodeAt(0) - 67;
    const found = sum(['critical', 'major', 'minor'][i], c).result || 0;
    return { formula: `IF(${c}${accept}="","",IF(${c}${total}>${c}${accept},"FAIL","PASS"))`, result: limits[i] === '' ? '' : found > limits[i] ? 'FAIL' : 'PASS' };
  });
  row(['Result', '', ...verdict], { bold: true });

  band('Measurement and remarks');
  [['Measurement check qty', r.measureQty], ['Measurement points', r.measurePoints], ['Tolerances', r.measureTolerance], ['% beyond tolerance', r.pctBeyond],
    ['Tolerance result', [r.withinTolerance && 'Within', r.beyondTolerance && 'Beyond'].filter(Boolean).join(', ')],
    ['Environment sufficient', r.sufficient ? 'Yes' : 'No'], ['Comments', r.comments], ['Decision', (r.decision || '').toUpperCase()],
  ].forEach(([k, v]) => { const line = row([k, v || '']); ws.mergeCells(line.number, 2, line.number, 5); });

  const groups = [
    ['Board', r.boardImage ? [{ url: r.boardImage }] : []],
    ['Measurement', r.measureImages.map((url) => ({ url }))],
    ['Packing list', r.packingImages.map((url) => ({ url }))],
    ['Inspection photos', r.photos],
    ['Fault photos', r.faults],
  ];
  let missing = 0;
  for (const [name, items] of groups) {
    if (!items.length) continue;
    const orientation = name === 'Measurement' || name === 'Packing list' ? 'landscape' : 'portrait';
    const sheet = book.addWorksheet(name, { pageSetup: { ...setup, orientation } });
    sheet.columns = [{ width: 45 }, { width: 45 }];
    for (let i = 0; i < items.length; i += 2) {
      const pair = items.slice(i, i + 2);
      const head = sheet.addRow(pair.map((p, j) => p.caption || `${name} ${i + j + 1}`));
      head.font = { name: 'Arial', bold: true };
      const pic = sheet.addRow([]);
      pic.height = 230; // points
      for (const [j, p] of pair.entries()) {
        try {
          const { base64, w, h } = await jpeg(p.url);
          const k = Math.min(310 / w, 300 / h);
          sheet.addImage(book.addImage({ base64, extension: 'jpeg' }), { tl: { col: j + 0.02, row: pic.number - 1 + 0.01 }, ext: { width: w * k, height: h * k } });
        } catch { missing++; pic.getCell(j + 1).value = 'Photo could not be loaded'; }
      }
    }
  }

  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  link.download = `${String(r.styleNo || 'report').replace(/[\\/:*?"<>|]/g, '-')}.xlsx`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return missing;
}
