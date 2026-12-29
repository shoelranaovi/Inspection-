import { useCallback, useEffect, useState } from 'react';
import { allReports, getReport, putReports, deleteReport } from './db';

// The pages' report calls, answered inside the browser (works offline).
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Photos are shrunk and kept inside the report, so deleting a photo or report frees its space.
async function photo(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
}

const clean = (r) => ({ ...r, defects: r.defects.map((d) => ({ ...d, critical: Number(d.critical) || 0, major: Number(d.major) || 0, minor: Number(d.minor) || 0 })) });

export async function api(url, method = 'GET', body) {
  const [, area, id] = url.split('/');
  if (area === 'upload') {
    const out = [];
    for (const file of body.getAll('files')) out.push(await photo(file));
    return out;
  }
  if (area === 'reports') {
    if (method === 'DELETE') { await deleteReport(id); return {}; }
    if (method === 'POST' || method === 'PUT') {
      const now = new Date().toISOString();
      const report = { ...clean(body), _id: id || newId(), createdAt: body.createdAt || now, updatedAt: now };
      await putReports([report]);
      navigator.storage?.persist?.(); // ask the browser not to clear our data
      return report;
    }
    if (!id) return (await allReports()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const report = await getReport(id);
    if (!report) throw new Error('Report not found');
    return report;
  }
  throw new Error('Unknown request');
}

export function useFetch(url) {
  const [state, set] = useState({ loading: true });
  const load = useCallback(() => {
    set({ loading: true });
    api(url).then((data) => set({ data }), (e) => set({ error: e.message }));
  }, [url]);
  useEffect(load, [load]);
  return { ...state, reload: load };
}
