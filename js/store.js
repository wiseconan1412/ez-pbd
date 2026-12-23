// Simpanan peranti: semua rekod dalam memori, disalin ke IndexedDB. Setiap baris ada id, u (masa ubah), d (dipadam).
export const JADUAL = {
  tetapan: ['nilai'],
  kelas: ['nama', 'tahun', 'sesi'],
  subjek: ['nama', 'kod'],
  ajar: ['kelasId', 'subjekId'],
  murid: ['kelasId', 'nama', 'jantina', 'keluar', 'asal'],
  kecuali: ['ajarId', 'muridId'],
  sp: ['subjekId', 'tahun', 'kod', 'teks', 'mula', 'tamat'],
  tp: ['muridId', 'spId', 'nilai', 'catatan', 'tarikh'],
  ujian: ['muridId', 'subjekId', 'jenis', 'nilai', 'tarikh'],
  tahunan: ['muridId', 'subjekId', 'nilai'],
  token: ['muridId', 'nilai', 'sebab', 'tarikh'],
};
export const data = Object.fromEntries(Object.keys(JADUAL).map(t => [t, new Map()]));
let db = null, pendengar = () => {}, ralat = () => {};
export const bilaUbah = f => { pendengar = f; };
export const bilaRalat = f => { ralat = f; };

export async function buka() {
  db = await new Promise((ok, no) => {
    const r = indexedDB.open('ez-pbd', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('baris', { keyPath: ['t', 'id'] });
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const semua = await new Promise((ok, no) => {
    const r = db.transaction('baris').objectStore('baris').getAll();
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  for (const { t, ...b } of semua) data[t]?.set(b.id, b);
}
function tulis(t, rows) {
  if (!db || !rows.length) return;
  const x = db.transaction('baris', 'readwrite'), s = x.objectStore('baris');
  for (const r of rows) s.put({ ...r, t });
  x.onerror = x.onabort = () => ralat(x.error);
}
export const idBaru = () => crypto.randomUUID().replace(/-/g, '').slice(0, 14);

export function simpan(t, rows) {
  const out = [].concat(rows).map(r => {
    const lama = r.id ? data[t].get(r.id) : null;
    const b = { ...lama, ...r, id: r.id || idBaru(), d: r.d || 0, u: Math.max(Date.now(), (lama?.u || 0) + 1) };
    data[t].set(b.id, b); return b;
  });
  tulis(t, out); if (out.length) pendengar(); return out;
}
export const ambil = (t, id) => { const r = data[t].get(id); return r && !r.d ? r : null; };
export const senarai = (t, f) => [...data[t].values()].filter(r => !r.d && (!f || f(r)));

// Padam bersama rekod yang bergantung padanya.
const ANAK = {
  kelas: [['murid', 'kelasId'], ['ajar', 'kelasId']],
  subjek: [['ajar', 'subjekId'], ['sp', 'subjekId'], ['tahunan', 'subjekId'], ['ujian', 'subjekId']],
  ajar: [['kecuali', 'ajarId']],
  murid: [['tp', 'muridId'], ['tahunan', 'muridId'], ['ujian', 'muridId'], ['token', 'muridId'], ['kecuali', 'muridId']],
  sp: [['tp', 'spId']],
};
export function padam(t, ids) {
  const set = new Set([].concat(ids));
  for (const [anak, k] of ANAK[t] || []) {
    const a = senarai(anak, r => set.has(r[k])).map(r => r.id);
    if (a.length) padam(anak, a);
  }
  simpan(t, [...set].filter(id => data[t].has(id)).map(id => ({ id, d: 1 })));
}
// Terima baris daripada Drive atau sandaran: yang terkini menang.
export function gabung(t, rows) {
  const baru = rows.filter(r => r.id && r.u > (data[t].get(r.id)?.u || 0));
  for (const r of baru) data[t].set(r.id, r);
  tulis(t, baru); return baru.length;
}
export async function kosongkan() {
  for (const m of Object.values(data)) m.clear();
  if (db) await new Promise((ok, no) => {
    const x = db.transaction('baris', 'readwrite'); x.objectStore('baris').clear();
    x.oncomplete = ok; x.onerror = () => no(x.error);
  });
}
