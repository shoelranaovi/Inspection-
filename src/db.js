// Reports (with their photos) live in IndexedDB: localStorage only holds about 5 MB.
let opening;
const open = () => (opening ||= new Promise((done, fail) => {
  const req = indexedDB.open('inspection', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('reports', { keyPath: '_id' });
  req.onsuccess = () => done(req.result);
  req.onerror = () => { opening = null; fail(req.error); };
}));

async function run(mode, work) {
  const db = await open();
  return new Promise((done, fail) => {
    const tx = db.transaction('reports', mode);
    const req = work(tx.objectStore('reports'));
    tx.oncomplete = () => done(req?.result);
    tx.onabort = () => fail(new Error(tx.error?.name === 'QuotaExceededError' ? 'Browser storage is full. Delete old reports.' : 'Could not save in this browser.'));
  });
}

export const allReports = () => run('readonly', (s) => s.getAll());
export const getReport = (id) => run('readonly', (s) => s.get(id));
export const putReports = (list) => run('readwrite', (s) => { list.forEach((r) => s.put(r)); });
export const deleteReport = (id) => run('readwrite', (s) => s.delete(id));
