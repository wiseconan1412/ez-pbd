// Segerak dengan satu Google Sheets dalam Drive guru. Skop drive.file: hanya fail ciptaan EZ-PBD boleh dicapai.
import { L } from './bahasa.js';
import { JADUAL, data, gabung } from './store.js';
const SKOP = 'https://www.googleapis.com/auth/drive.file';
const DRV = 'https://www.googleapis.com/drive/v3/files', SHT = 'https://sheets.googleapis.com/v4/spreadsheets';
let token = null;
const sesi = globalThis.sessionStorage;
try { token = JSON.parse(sesi?.getItem('ez-token') || 'null'); } catch { /* abaikan */ }
export const bersambung = () => !!token && token.tamat > Date.now() + 60000;
export const guna = t => { token = t; };

const muatGoogle = () => new Promise((ok, no) => {
  if (globalThis.google?.accounts?.oauth2) return ok();
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok;
  s.onerror = () => { s.remove(); no(Error(L('Tidak dapat menghubungi Google. Semak internet.', 'Cannot reach Google. Check your internet.'))); };
  document.head.append(s);
});
export const sediaGoogle = () => muatGoogle().catch(() => {});
export async function sambung(clientId, prompt = '') {
  await muatGoogle();
  const r = await new Promise((ok, no) => google.accounts.oauth2.initTokenClient({
    client_id: clientId, scope: SKOP, callback: ok,
    error_callback: e => no(Error(e.type === 'popup_closed' ? L('Tetingkap Google ditutup sebelum selesai.', 'The Google window was closed before finishing.')
      : e.type === 'popup_failed_to_open' ? L('Pelayar menyekat tetingkap Google. Benarkan pop-up dan cuba lagi.', 'The browser blocked the Google window. Allow pop-ups and try again.') : 'Google: ' + e.type)),
  }).requestAccessToken({ prompt }));
  if (r.error) throw Error(r.error === 'access_denied' || /admin/.test(r.error)
    ? L('Google tidak memberi kebenaran. Jika ini akaun moe-dl, pentadbir mungkin menyekat aplikasi luar.', 'Google did not give permission. If this is a moe-dl account, the administrator may be blocking outside apps.') : r.error_description || r.error);
  if (!google.accounts.oauth2.hasGrantedAllScopes(r, SKOP)) throw Error(L('Kebenaran Google Drive tidak ditanda. Sambung semula dan tandakan kotaknya.', 'Google Drive permission was not ticked. Connect again and tick the box.'));
  token = { t: r.access_token, tamat: Date.now() + r.expires_in * 1000 };
  try { sesi?.setItem('ez-token', JSON.stringify(token)); } catch { /* abaikan */ }
}
// Lupakan token tanpa menarik balik kebenaran akaun itu.
export function lepas() { token = null; sesi?.removeItem('ez-token'); }
export function putus() {
  if (token && globalThis.google?.accounts?.oauth2) google.accounts.oauth2.revoke(token.t, () => {});
  lepas();
}
async function api(url, method = 'GET', body) {
  const r = await fetch(url, { method, headers: { Authorization: 'Bearer ' + token.t, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) });
  if (r.status === 401) { token = null; sesi?.removeItem('ez-token'); throw Error(L('Sesi Google tamat. Tekan Sambung semula.', 'The Google session has ended. Tap Connect again.')); }
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw Error(`Google Drive (${r.status}): ${e.error?.message || L('ralat tidak diketahui', 'unknown error')}`);
  }
  return r.json();
}
const cari = async jenis => (await api(`${DRV}?${new URLSearchParams({
  q: `appProperties has { key='ezpbd' and value='${jenis}' } and trashed=false`, orderBy: 'createdTime', fields: 'files(id)', spaces: 'drive' })}`)).files[0]?.id;
export async function akaun() {
  const { user } = await api('https://www.googleapis.com/drive/v3/about?fields=user(permissionId,emailAddress,photoLink)');
  if (!user?.permissionId) throw Error(L('Akaun Google tidak dapat disahkan. Cuba sambung semula.', 'The Google account could not be verified. Try connecting again.'));
  return { id: user.permissionId, emel: user.emailAddress || '', foto: (user.photoLink || '').replace(/^(http:)?\/\//, 'https://') };
}
export const failData = () => cari('data');
async function sediaFail() {
  let id = await cari('data');
  if (!id) {
    const folder = await cari('folder') || (await api(DRV + '?fields=id', 'POST', { name: 'EZ-PBD', mimeType: 'application/vnd.google-apps.folder', appProperties: { ezpbd: 'folder' } })).id;
    id = (await api(DRV + '?fields=id', 'POST', { name: 'EZ-PBD Data', mimeType: 'application/vnd.google-apps.spreadsheet', parents: [folder], appProperties: { ezpbd: 'data' } })).id;
  }
  return id;
}
const LAJUR = t => ['id', 'u', 'd', ...JADUAL[t], ...(t === 'tp' ? ['murid', 'kod_sp'] : t === 'token' || t === 'ujian' ? ['murid'] : [])];
const sel = (t, r, k) => k === 'murid' ? data.murid.get(r.muridId)?.nama ?? '' : k === 'kod_sp' ? data.sp.get(r.spId)?.kod ?? '' : r[k] ?? '';

export function urai(t, values = []) {
  const [kepala = [], ...rows] = values;
  return rows.map(v => Object.fromEntries(kepala.map((k, i) => [k, v[i] ?? '']))).filter(r => r.id).map(r => ({
    id: String(r.id), u: Number(r.u) || 0, d: Number(r.d) || 0, ...Object.fromEntries(JADUAL[t].map(k => [k, r[k] ?? ''])),
  }));
}
let sedang = null;
export const segerak = () => sedang ||= jalan().finally(() => { sedang = null; });
async function jalan() {
  const id = await sediaFail(), url = `${SHT}/${id}`, nama = Object.keys(JADUAL);
  let helaian = (await api(url + '?fields=sheets.properties')).sheets.map(s => s.properties);
  const tiada = nama.filter(n => !helaian.some(h => h.title === n));
  if (tiada.length) {
    await api(url + ':batchUpdate', 'POST', { requests: tiada.map(title => ({ addSheet: { properties: { title, gridProperties: { frozenRowCount: 1, rowCount: 1000, columnCount: 12 } } } })) });
    helaian = (await api(url + '?fields=sheets.properties')).sheets.map(s => s.properties);
  }
  const q = new URLSearchParams({ valueRenderOption: 'UNFORMATTED_VALUE' }); nama.forEach(n => q.append('ranges', `'${n}'!A:Z`));
  const jauh = (await api(`${url}/values:batchGet?${q}`)).valueRanges;
  let masuk = 0; const tolak = [], besar = [];
  // Terima semua dahulu supaya lajur nama dalam helaian tp/token lengkap.
  const jauhBaris = nama.map((t, i) => { const b = urai(t, jauh[i].values); masuk += gabung(t, b); return b; });
  nama.forEach((t, i) => {
    const ada = new Map(jauhBaris[i].map(r => [r.id, r.u]));
    if (jauh[i].values?.length && ![...data[t].values()].some(r => r.u > (ada.get(r.id) ?? -1))) return;
    const lajur = LAJUR(t), susun = [...ada.keys(), ...[...data[t].keys()].filter(k => !ada.has(k))];
    const values = [lajur, ...susun.map(k => lajur.map(c => sel(t, data[t].get(k), c)))];
    while (values.length < (jauh[i].values?.length || 0)) values.push(lajur.map(() => ''));
    const h = helaian.find(h => h.title === t);
    if (values.length > h.gridProperties.rowCount) besar.push({ updateSheetProperties: { properties: { sheetId: h.sheetId, gridProperties: { rowCount: values.length + 1000 } }, fields: 'gridProperties.rowCount' } });
    tolak.push({ range: `'${t}'!A1`, values });
  });
  if (besar.length) await api(url + ':batchUpdate', 'POST', { requests: besar });
  if (tolak.length) await api(url + '/values:batchUpdate', 'POST', { valueInputOption: 'RAW', data: tolak });
  return { id, masuk, keluar: tolak.length };
}
