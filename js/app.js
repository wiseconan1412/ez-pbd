import { data, buka, simpan, padam, ambil, senarai, bilaUbah, bilaRalat, gabung, kosongkan, JADUAL } from './store.js';
import { L, inggeris, lokasi, tukarBahasa } from './bahasa.js';
import * as drive from './drive.js';
import { agihTp } from './agih.js';
import { pasangBorang } from './cetak.js';
import { bacaPdf, bacaTeks, bandingKod } from './dskp.js';

/* ---------- Bantuan ---------- */
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const h = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const main = $('#main');
let dlg = $('#dlg');
const hariIni = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tarikhMs = s => { const [y, m, d] = String(s).split('-').map(Number); return y ? new Date(y, m - 1, d).toLocaleDateString(lokasi(), { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
const lokal = { get: k => localStorage.getItem('ez-' + k), set: (k, v) => v == null ? localStorage.removeItem('ez-' + k) : localStorage.setItem('ez-' + k, v) };
// Client ID ialah pengenal awam aplikasi, bukan kata laluan. Hanya alamat yang didaftarkan di Google boleh menggunakannya.
const CLIENT = '796365866906-i0kc74f8ffkm8jarenja5muc0j38j7s7.apps.googleusercontent.com';
const idKlien = () => lokal.get('client') || CLIENT;
const IK = {
  utama: 'M3 11 12 4l9 7v9H3zM9 20v-6h6v6', rekod: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3', token: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.500l-5.400 3 1.200-6L3.300 9.300l6.100-.7z',
  cadangan: 'M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l8-8', ringkasan: 'M4 20V10M10 20V4M16 20v-7M21 20H3', kelas: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.300.8 3.500 2.700 3.500 5.500',
  cetak: 'M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z', sp: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14', tetapan: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.500v5M8 14.500v5', lagi: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', nota: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5', kiri: 'M15 5l-7 7 7 7', kanan: 'M9 5l7 7-7 7',
};
// Ikon jantina: bentuk dan warna berbeza, dengan label untuk pembaca skrin.
const ikJantina = j => j === 'L' || j === 'P' ? `<svg class="jan j${j}" viewBox="0 0 24 24" role="img" aria-label="${j === 'L' ? L('Lelaki', 'Male') : L('Perempuan', 'Female')}"><title>${j === 'L' ? L('Lelaki', 'Male') : L('Perempuan', 'Female')}</title><path d="${j === 'L' ? 'M10 8.500a5.700 5.700 0 1 0 0 11.400a5.700 5.700 0 0 0 0-11.400M14.200 10L20 4M14.800 4H20v5.200' : 'M12 3a5.700 5.700 0 1 0 0 11.400A5.700 5.700 0 0 0 12 3M12 14.400V22M8.500 18.500h7'}"/></svg>` : '';
const namaIkon = m => ikJantina(m.jantina) + h(m.nama);
const ik = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IK[n]}"/></svg>`;
let masaToast;
// "1 pupils" dipaparkan sebagai "1 pupil". Paparan sahaja.
const satu = t => inggeris() ? t.replace(/(^|\D)1 ((?:more )?(?:pupil|mark|class|name|line|row|blank))(es|s)\b/g, (_, x, k) => `${x}1 ${k}`) : t;
const satuPapar = el => { if (inggeris()) for (const x of $$('h1,h2,p,.pudar,#bilisi', el)) for (const n of x.childNodes) if (n.nodeType === 3 && satu(n.data) !== n.data) n.data = satu(n.data); };
function toast(teks, label, fn) {
  teks = satu(teks);
  const t = $('#toast'); t.innerHTML = `<span>${h(teks)}</span>${label ? `<button>${h(label)}</button>` : ''}`;
  if (label) $('button', t).onclick = () => { t.classList.remove('buka'); fn(); };
  t.classList.add('buka'); clearTimeout(masaToast); masaToast = setTimeout(() => t.classList.remove('buka'), label ? 8000 : 3800);
}
// Dialog borang: pulangkan FormData atau null.
function dialog(html, { ok = L('Simpan', 'Save'), lebar, bahaya, sedia } = {}) {
  // Elemen baharu setiap kali: peristiwa "close" dialog lama tidak boleh mengganggu dialog baharu.
  if (dlg.open) dlg.close();
  const d = document.createElement('dialog'); d.id = 'dlg'; dlg.replaceWith(d); dlg = d;
  dlg.className = lebar ? 'lebar' : '';
  dlg.innerHTML = `<form method="dialog">${html}<div class="kaki"><button class="btn" value="batal" formnovalidate>${ok ? L('Batal', 'Cancel') : L('Tutup', 'Close')}</button>${ok ? `<button class="btn ${bahaya ? 'bahaya' : 'utama'}" value="ok">${h(ok)}</button>` : ''}</div></form>`;
  // Enter dalam medan menghantar borang sebagai "ok", bukan "Batal".
  $('form', dlg).addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input') && ok) { e.preventDefault(); $('button[value=ok]', dlg).click(); } });
  dlg.returnValue = 'batal'; sedia?.(d); satuPapar(d); d.showModal();
  return new Promise(r => { d.onclose = () => r(d.returnValue === 'ok' ? new FormData($('form', d)) : null); });
}
const pasti = (tajuk, teks, ok = L('Padam', 'Delete')) => dialog(`<h2>${h(tajuk)}</h2><p>${h(teks)}</p>`, { ok, bahaya: true });
const medan = (label, dalam) => `<label class="medan">${label}${dalam}</label>`;
const pilih = (senarai, kini) => senarai.map(([v, t]) => `<option value="${h(v)}" ${String(v) === String(kini) ? 'selected' : ''}>${h(t)}</option>`).join('');

/* ---------- Data ---------- */
const abjad = (a, b) => a.nama.localeCompare(b.nama, 'ms', { numeric: true });
// Selepas Oktober, lalai kepada sesi tahun hadapan.
const sesi = () => Number(ambil('tetapan', 'sesi')?.nilai) || Math.max(0, ...senarai('kelas').map(k => Number(k.sesi))) || new Date().getFullYear() + (new Date().getMonth() >= 10 ? 1 : 0);
const kelasSesi = () => senarai('kelas', k => Number(k.sesi) === sesi()).sort((a, b) => a.tahun - b.tahun || abjad(a, b));
// murid.keluar = tarikh pindah keluar; rekodnya kekal tetapi tidak dipaparkan dalam kelas.
const muridKelas = id => senarai('murid', m => m.kelasId === id && !m.keluar).sort(abjad);
const muridKeluar = id => senarai('murid', m => m.kelasId === id && m.keluar).sort(abjad);
const senaraiAjar = () => senarai('ajar').map(a => ({ ...a, kelas: ambil('kelas', a.kelasId), subjek: ambil('subjek', a.subjekId) }))
  .filter(a => a.kelas && a.subjek && Number(a.kelas.sesi) === sesi()).sort((a, b) => a.kelas.tahun - b.kelas.tahun || abjad(a.kelas, b.kelas) || abjad(a.subjek, b.subjek));
const muridAjar = a => { const k = new Set(senarai('kecuali', x => x.ajarId === a.id).map(x => x.muridId)); return muridKelas(a.kelasId).filter(m => !k.has(m.id)); };
// SP sah dari sesi "mula" hingga "tamat", supaya DSKP baharu tidak mengubah rekod sesi lama.
const spUntuk = (s, t) => senarai('sp', x => x.subjekId === s && Number(x.tahun) === Number(t) && (!x.mula || x.mula <= sesi()) && (!x.tamat || x.tamat >= sesi())).sort((a, b) => bandingKod(a.kod, b.kod));
const spAjar = a => spUntuk(a.subjekId, a.kelas.tahun);
// Kemahiran: nama daripada DSKP, atau nama lazim KSSR bagi SP yang dimuat naik sebelum ciri ini ada.
const KEM_LAZIM = [[/inggeris|english/i, ['Listening Skills', 'Speaking Skills', 'Reading Skills', 'Writing Skills', 'Language Arts']], [/melayu/i, ['Kemahiran Mendengar dan Bertutur', 'Kemahiran Membaca', 'Kemahiran Menulis', 'Aspek Seni Bahasa', 'Aspek Tatabahasa']]];
const noKem = kod => String(kod).split('.')[0];
function ikutKem(sps) {
  const m = new Map(); for (const s of sps) { const k = noKem(s.kod); if (!m.has(k)) m.set(k, []); m.get(k).push(s); }
  return [...m].map(([no, sp]) => { const penuh = sp.find(s => s.bidang)?.bidang || KEM_LAZIM.find(x => x[0].test(ambil('subjek', sp[0].subjekId)?.nama || ''))?.[1][no - 1] || '', nama = penuh.replace(/ Skills$/i, ''); return { no, sp, penuh, nama, tajuk: `${no}.0${nama ? ' ' + nama : ''}` }; });
}
const pilihSp = (sps, kini) => ikutKem(sps).map(k => `<optgroup label="${h(k.tajuk)}">${pilih(k.sp.map(s => [s.id, `${s.kod} ${s.teks}`]), kini)}</optgroup>`).join('');
const tpId = (m, s) => `${m}.${s}`, tpNilai = (m, s) => ambil('tp', tpId(m, s))?.nilai ?? '';
function purata(muridId, sps) {
  const n = sps.map(s => tpNilai(muridId, s.id)).filter(v => v !== '' && v !== 'TD').map(Number);
  return { n: n.length, avg: n.length ? n.reduce((a, b) => a + b, 0) / n.length : null };
}
const cadang = avg => avg == null ? null : Math.min(6, Math.max(1, Math.round(avg)));
const lencana = v => v === '' || v == null ? '<span class="pudar">–</span>' : `<span class="lencana v${h(v)}">${v === 'TD' ? 'TD' : 'TP' + h(v)}</span>`;
const pilihanAjar = (list, kini) => pilih(list.map(a => [a.id, `${a.kelas.nama} · ${a.subjek.nama}`]), kini);
const JENIS_SAH = new Set(['UPSA', 'PBD', 'UASA']);
const st = { jenis: JENIS_SAH.has(lokal.get('jenis')) ? lokal.get('jenis') : 'PBD', tarikh: null, tkhUjian: {}, pilihM: new Set(), ajar: lokal.get('ajar'), sp: {}, tapis: 'semua', kelasTok: null, tok: new Set(), sebab: { 1: '', '-1': '' }, subjek: null, tahun: null };
const ajarKini = () => { const l = senaraiAjar(), a = l.find(a => a.id === st.ajar) || l[0]; st.ajar = a?.id; return a; };
const pukul = t => new Date(t).toLocaleTimeString(lokasi(), { hour: '2-digit', minute: '2-digit' });

/* ---------- Segerak ---------- */
const contoh = () => lokal.get('contoh') === '1';
let keadaan = '', masaSegerak;
const belumSegerak = () => Number(lokal.get('ubah') || 0) > Number(lokal.get('segerak') || 0);
const akaunLama = () => { try { return JSON.parse(lokal.get('akaun')); } catch { return null; } };
// Gambar profil Google; huruf pertama e-mel kelihatan jika gambar tiada atau tiada internet.
let fotoGagal = '';
const adaFoto = a => /^https:\/\/[\w.-]+\.googleusercontent\.com\//.test(a.foto || '');
const avatar = a => `<span class="avatar ${drive.bersambung() ? '' : 'putus'}" aria-hidden="true">${h((a.emel[0] || '?').toUpperCase())}${a.foto !== fotoGagal && adaFoto(a) ? `<img src="${h(a.foto)}" alt="" referrerpolicy="no-referrer">` : ''}</span>`;
document.addEventListener('error', e => { if (e.target.matches?.('.avatar img')) { const url = e.target.getAttribute('src'); e.target.remove(); if (fotoGagal !== url && navigator.onLine) { fotoGagal = url; if (location.hash === '#/tetapan' && !dlg.open) lukis(); } } }, true);
function lukisAtas() {
  const ak = contoh() ? null : akaunLama();
  const c = contoh() ? ['tunggu', L('Data contoh', 'Sample data')] : keadaan === 'jalan' ? ['tunggu', L('Menyegerak…', 'Syncing…')] : keadaan === 'ralat' ? ['ralat', L('Gagal segerak', 'Sync failed')] : keadaan === 'akaun' ? ['ralat', L('Akaun berbeza · Semak', 'Different account · Check')]
    : !idKlien() ? ['', L('Drive belum disediakan', 'Drive not set up')] : !drive.bersambung() ? ['tunggu', belumSegerak() ? L('Belum ke Drive · Sambung', 'Not in Drive yet · Connect') : L('Sambung Drive', 'Connect Drive')]
      : belumSegerak() ? ['tunggu', L('Menunggu segerak', 'Waiting to sync')] : ['ok', `${L('Disimpan ke Drive', 'Saved to Drive')} ${lokal.get('segerak') ? pukul(Number(lokal.get('segerak'))) : ''}`];
  $('#atas').innerHTML = `<div class="jenama kecil"><b>EZ</b>PBD@FH</div><button class="bahasa" data-a="bahasa" aria-label="${L('Tukar ke bahasa Inggeris', 'Switch to Malay')}"><span class="${inggeris() ? '' : 'kini'}">BM</span><span class="${inggeris() ? 'kini' : ''}">EN</span></button><button class="segerak ${ak ? 'berakaun' : ''}" data-a="segerak">${ak ? avatar(ak) : ''}<span class="akteks">${ak ? `<span class="emel">${h(ak.emel)}</span>` : ''}<span class="status"><span class="titik ${c[0]}"></span><span class="stteks">${h(c[1])}</span></span></span></button>`;
}
let akaunDisahkan = false, pilihAkaun = false, semakan = null;
const semakAkaun = () => semakan ||= semakAkaunIni().finally(() => { semakan = null; });
// Pulangkan true hanya jika rekod dalam peranti ini milik akaun yang disambungkan. Tiada apa-apa dihantar sebelum itu.
async function semakAkaunIni() {
  if (akaunDisahkan) return true;
  const kini = await drive.akaun(), lama = akaunLama(), fail = lokal.get('fail'), ada = Object.values(data).some(m => m.size);
  const terima = () => { lokal.set('akaun', JSON.stringify(kini)); return akaunDisahkan = true; };
  if (!ada || (lama ? lama.id === kini.id : !fail || await drive.failData() === fail)) return terima();
  if (dlg.open) { keadaan = 'akaun'; return false; }
  const pilihanA = (v, tajuk, nota, tanda) => `<label class="barisk"><input type="radio" name="cara" value="${v}" ${tanda ? 'checked' : ''}><span><strong>${tajuk}</strong><br><span class="pudar">${nota}</span></span></label>`;
  const f = await dialog(`<div><h2>${L('Akaun Google berbeza', 'Different Google account')}</h2><p>${L('Belum ada rekod dihantar.', 'No records have been sent.')}</p></div>
    <div class="amaran borang"><span>${L('Rekod dalam peranti ini milik', 'Records on this device belong to')} <strong class="emel">${h(lama?.emel || L('akaun lain', 'another account'))}</strong></span><span>${L('Akaun yang baru disambungkan', 'Account just connected')} <strong class="emel">${h(kini.emel)}</strong></span></div>
    <div class="borang">${pilihanA('asal', L('Kembali ke akaun asal', 'Go back to the original account'), L('Rekod dalam peranti ini tidak berubah.', 'Records on this device do not change.'), true)}
    ${pilihanA('buka', L('Buka rekod akaun baharu', 'Open the new account’s records'), L('Rekod sekarang dikeluarkan daripada peranti ini. Salinan dalam Drive akaun asal kekal.', 'The current records are removed from this device. The copy in the original account’s Drive is kept.'))}
    ${pilihanA('salin', L('Ini juga akaun saya. Salin rekod ke sini', 'This is also my account. Copy the records here'), L('Jangan pilih jika akaun ini milik orang lain. Semua nama dan rekod murid akan disalin ke Drive akaun ini.', 'Do not choose this if the account belongs to someone else. All pupil names and records will be copied to this account’s Drive.'))}</div>`, { ok: L('Teruskan', 'Continue') });
  const cara = f?.get('cara');
  if (cara === 'salin') return terima();
  if (cara === 'buka' && (!belumSegerak() || await pasti(L('Rekod belum disimpan', 'Unsaved records'), L('AMARAN: ada rekod yang belum disimpan ke Drive akaun asal dan ia akan hilang. Batalkan dan sambung ke akaun asal dahulu untuk menyimpannya.', 'WARNING: some records are not saved to the original account’s Drive yet and will be lost. Cancel and connect to the original account first to save them.'), L('Buang dan teruskan', 'Discard and continue')))) {
    clearTimeout(masaSegerak); await kosongkan(); ['ubah', 'segerak', 'ajar', 'fail'].forEach(k => lokal.set(k, null)); st.ajar = null; st.pilihM.clear(); st.tok.clear(); terima(); location.hash = '#/utama'; lukis(); return true;
  }
  drive.lepas(); keadaan = ''; pilihAkaun = true;
  if (cara === 'asal') setTimeout(() => jalanSegerak(true));
  else toast(L('Google Drive diputuskan. Rekod dalam peranti ini tidak berubah.', 'Google Drive is disconnected. Records on this device did not change.'));
  return false;
}
async function jalanSegerak(manual) {
  if (contoh()) return manual && toast(L('Data contoh tidak dihantar ke Drive. Padam data contoh dalam Tetapan dahulu.', 'Sample data is not sent to Drive. Delete the sample data in Settings first.'));
  if (!idKlien()) { if (manual) location.hash = '#/tetapan'; return; }
  try {
    if (!drive.bersambung()) { if (!manual) return lukisAtas(); akaunDisahkan = false; await drive.sambung(idKlien(), pilihAkaun ? 'select_account' : ''); pilihAkaun = false; }
    if (!await semakAkaun()) return lukisAtas();
    keadaan = 'jalan'; lukisAtas();
    const mula = Date.now(), r = await drive.segerak();
    lokal.set('segerak', mula); lokal.set('fail', r.id); keadaan = '';
    if (r.masuk && !dlg.open && !main.contains(document.activeElement?.closest('input,textarea'))) lukis();
    if (!dlg.open && location.hash === '#/tetapan' && !main.contains(document.activeElement?.closest('input,textarea,select'))) lukis();
    if (manual) { toast(L('Semua rekod sudah disimpan ke Google Drive.', 'All records are saved to Google Drive.')); }
    if (belumSegerak()) jadualSegerak();
  } catch (e) { keadaan = drive.bersambung() ? 'ralat' : ''; if (manual || keadaan) toast(e.message === 'Failed to fetch' ? L('Tiada internet. Rekod selamat dalam peranti ini.', 'No internet. Your records are safe on this device.') : e.message); }
  lukisAtas();
}
const jadualSegerak = () => { clearTimeout(masaSegerak); masaSegerak = setTimeout(jalanSegerak, 4000); };
bilaUbah(() => { lokal.set('ubah', Date.now()); lukisAtas(); jadualSegerak(); });
bilaRalat(() => toast(L('Rekod GAGAL disimpan dalam peranti ini. Semak ruang storan telefon atau laptop.', 'Records were NOT saved on this device. Check the storage space on your phone or laptop.')));

/* ---------- Skrin ---------- */
const kosong = (tajuk, teks, pautan, label) => `<section class="kad borang"><h2>${h(tajuk)}</h2><p class="pudar">${h(teks)}</p><div><a class="btn utama" href="${pautan}">${h(label)}</a></div></section>`;
const tiadaAjar = () => kosong(L('Belum ada kelas', 'No classes yet'), L('Tambah subjek, kelas dan murid dahulu.', 'Add subjects, classes and pupils first.'), '#/utama', L('Lihat langkah persediaan', 'See the setup steps'));

/* ---------- 3D ---------- */
const gerak = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
// Tangga TP: tinggi setiap blok ialah bilangan TP sebenar.
function tangga(kira, label) {
  const maks = Math.max(...kira), kosongT = !maks;
  return `<div class="tangga" role="img" aria-label="${h(label)}: ${kira.map((n, i) => `TP${i + 1} ${n}`).join(', ')}"><div class="lantai" aria-hidden="true"><div class="petakan"></div>${kira.map((n, i) => `<div class="blok v${i + 1} ${kosongT || n ? '' : 'sifar'}" style="--i:${i};--t:${Math.round(kosongT ? 24 + i * 22 : n ? 26 + n / maks * 114 : 3)}px"><i class="dp"><b>${i + 1}</b></i><i class="ka"></i><i class="kr"></i><i class="at"></i>${kosongT ? '' : `<span>${n}</span>`}</div>`).join('')}</div></div>`;
}
let masaRaikan;
function raikan(besar, kecil, merah) {
  $('#raikan')?.remove(); clearTimeout(masaRaikan); if (!gerak()) return;
  const e = document.createElement('div'); e.id = 'raikan'; e.className = merah ? 'merah' : ''; e.setAttribute('aria-hidden', 'true');
  e.innerHTML = `<div class="syiling"><div class="muka"><b>${h(besar)}</b><span>${h(kecil)}</span></div><div class="muka blk"><b>EZ</b></div></div>${Array.from({ length: merah ? 0 : 18 }, (_, i) => `<i class="v${i % 6 + 1}" style="--s:${i * 20}deg;--r:${120 + i * 37 % 90}px"></i>`).join('')}`;
  document.body.append(e); masaRaikan = setTimeout(() => e.remove(), 1700);
}
// Seret untuk memusing tangga; kad condong mengikut tetikus.
let seret = null;
document.addEventListener('pointerdown', e => { const t = e.target.closest('.tangga'); if (t) { seret = { t, x: e.clientX, r: parseFloat(t.style.getPropertyValue('--ry')) || -28 }; t.setPointerCapture(e.pointerId); } });
document.addEventListener('pointermove', e => {
  if (seret) return seret.t.style.setProperty('--ry', Math.max(-62, Math.min(62, seret.r + (e.clientX - seret.x) * .45)) + 'deg');
  if (e.pointerType !== 'mouse' || !gerak()) return;
  const k = e.target.closest?.('.condong'); if (!k) return; const b = k.getBoundingClientRect();
  k.style.setProperty('--x', ((e.clientY - b.top) / b.height - .5) * -9 + 'deg'); k.style.setProperty('--y', ((e.clientX - b.left) / b.width - .5) * 11 + 'deg');
});
document.addEventListener('pointerout', e => { const k = e.target.closest?.('.condong'); if (k && !k.contains(e.relatedTarget)) { k.style.removeProperty('--x'); k.style.removeProperty('--y'); } });
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => { seret = null; });

// Satu tindakan paling berguna sekarang: sambung SP yang separuh siap dahulu, kemudian SP yang belum bermula.
function seterusnya(list) {
  let mula = null;
  for (const a of list) { const m = muridAjar(a); if (!m.length) continue; for (const s of spAjar(a)) { const n = m.filter(x => tpNilai(x.id, s.id) === '').length; if (n && n < m.length) return { a, s, n }; if (n && !mula) mula = { a, s, n, baru: true }; } }
  return mula;
}
// Graf Utama: semua rekod, atau ditapis mengikut kelas dan subjek.
const graf = { kelas: lokal.get('graf-kelas'), subjek: lokal.get('graf-subjek') };
function grafUtama(list) {
  const unik = k => [...new Map(list.map(a => [a[k].id, a[k]])).values()], kelas = unik('kelas'), subjek = unik('subjek').sort(abjad);
  if (!kelas.some(k => k.id === graf.kelas)) graf.kelas = null;
  if (!subjek.some(s => s.id === graf.subjek)) graf.subjek = null;
  const pilihan = list.filter(a => (!graf.kelas || a.kelasId === graf.kelas) && (!graf.subjek || a.subjekId === graf.subjek)), kira = [0, 0, 0, 0, 0, 0];
  for (const a of pilihan) { const sps = spAjar(a); for (const m of muridAjar(a)) for (const s of sps) { const v = tpNilai(m.id, s.id); if (v !== '' && v !== 'TD') kira[v - 1]++; } }
  const jum = kira.reduce((p, q) => p + q, 0), nama = `${kelas.find(k => k.id === graf.kelas)?.nama || L('Semua kelas', 'All classes')} · ${subjek.find(s => s.id === graf.subjek)?.nama || L('Semua subjek', 'All subjects')}`;
  // Butang yang tiada padanan dengan pilihan satu lagi dimalapkan; menekannya membuka semula pilihan itu.
  const butir = (k, label, senarai, ada) => `<div class="grafbaris"><span id="gl-${k}">${label}</span><div class="grafpil" role="group" aria-labelledby="gl-${k}">${[{ id: '', nama: L('Semua', 'All') }, ...senarai].map(x => `<button type="button" data-a="graf" data-k="${k}" data-id="${x.id}" class="${!x.id || ada(x.id) ? '' : 'malap'}" aria-pressed="${(graf[k] || '') === x.id}">${h(x.nama)}</button>`).join('')}</div></div>`;
  return `${list.length ? `<div class="grafpilih">${butir('kelas', L('Kelas', 'Class'), kelas, id => !graf.subjek || list.some(a => a.kelasId === id && a.subjekId === graf.subjek))}${butir('subjek', L('Subjek', 'Subject'), subjek, id => !graf.kelas || list.some(a => a.subjekId === id && a.kelasId === graf.kelas))}</div>` : ''}${tangga(kira, `${L('Taburan TP', 'TP distribution')} ${nama}`)}
    <div class="grafrumus" aria-live="polite">${list.length ? `<strong>${h(nama)}</strong>` : ''}${jum ? `<div class="grafangka"><span><b>${jum}</b>${L('TP direkod', 'TP recorded')}</span><span><b>${(kira.reduce((p, n, i) => p + n * (i + 1), 0) / jum).toFixed(1)}</b>${L('Purata TP', 'Average TP')}</span><span><b>${Math.round((jum - kira[0] - kira[1]) / jum * 100)}%</b>${L('TP3 ke atas', 'TP3 and above')}</span></div>` : `<p class="kapsyen">${list.length ? L('Belum ada TP direkod untuk pilihan ini.', 'No TP recorded for this choice yet.') : L('Seret untuk pusing', 'Drag to rotate')}</p>`}</div>`;
}
// Tangga kecil pada kad kelas: taburan TP sebenar, atau tangga kelabu jika belum ada TP.
function tanggaMini(a) {
  const kira = [0, 0, 0, 0, 0, 0], sps = spAjar(a); for (const m of muridAjar(a)) for (const s of sps) { const v = tpNilai(m.id, s.id); if (v !== '' && v !== 'TD') kira[v - 1]++; }
  const maks = Math.max(...kira);
  return `<span class="mini ${maks ? '' : 'kosong'}" aria-hidden="true">${kira.map((n, i) => `<i class="v${i + 1}" style="height:${maks ? (n ? Math.round(6 + n / maks * 38) : 3) : 8 + i * 6}px"></i>`).join('')}</span>`;
}
function sUtama() {
  const list = senaraiAjar(), adaS = senarai('subjek').length, adaM = kelasSesi().some(k => muridKelas(k.id).length), adaSp = list.some(a => spAjar(a).length);
  const langkah = [[adaSp, L('Muat naik DSKP. Subjek dan SP dikesan sendiri', 'Upload your DSKP. Subjects and SP are detected for you'), '#/sp', 'DSKP'], [adaM && list.length, L('Tambah kelas, tampal nama murid dan tanda subjeknya', 'Add classes, paste pupil names and tick their subjects'), '#/kelas', L('Kelas', 'Class')], [lokal.get('fail'), L('Sambungkan Google Drive', 'Connect Google Drive'), '#/tetapan', 'Drive']];
  const x = seterusnya(list);
  const [tajuk, nota, butang] = x ? [L('Jom Rekod PBD!', 'Let’s Record PBD!'), '', `<button class="btn aksen" data-a="sambung" data-id="${x.a.id}" data-s="${x.s.id}">${x.baru ? L('Mula rekod', 'Start recording') : L('Sambung rekod', 'Continue recording')}</button>`]
    : adaSp && adaM && list.length ? [L('Semua SP sudah lengkap', 'Every SP is complete'), L('Semak cadangan dan sahkan TP akhir murid.', 'Review the suggestions and confirm each final TP.'), ('<a class="btn aksen" href="#/cadangan">' + L('Sahkan TP akhir', 'Confirm final TP') + '</a>')]
      : [L('Setiap murid ada tangganya', 'Every pupil has a staircase'), L('Rekod TP dan markah ujian, dan lihat kelas cikgu naik setingkat demi setingkat.', 'Record TP and test marks, and watch your class climb step by step.'), `<a class="btn aksen" href="${langkah.find(l => !l[0])?.[2] || '#/sp'}">${L('Mula sediakan kelas', 'Set up my class')}</a>${adaS || kelasSesi().length ? '' : ('<button class="btn telus" data-a="contoh">' + L('Cuba data contoh', 'Try sample data') + '</button>')}`];
  return `<section class="pentas"><div class="kata"><p>${new Date().toLocaleDateString(lokasi(), { weekday: 'long', day: 'numeric', month: 'long' })}${L(' · Sesi ', ' · Session ')}${sesi()}</p><h1>${h(tajuk)}</h1>${nota ? `<p class="huraian">${h(nota)}</p>` : ''}<div class="baris">${butang}</div></div><div id="graf">${grafUtama(list)}</div></section>
  ${langkah.every(l => l[0]) ? '' : `<section class="kad"><h2>${L('Persediaan', 'Setup')}</h2><ol class="langkah">${langkah.map(([s, t, p, l]) => `<li class="${s ? 'siap' : ''}"><span class="tumbuh">${t}</span>${s ? '' : `<a class="btn" href="${p}">${l}</a>`}</li>`).join('')}</ol></section>`}
  ${list.length ? `<section><h2 style="margin-bottom:12px">${L('Kelas saya', 'My classes')}</h2><div class="grid">${list.map(a => {
    const s = statPbd(a), p = s.jum ? Math.round(s.isi / s.jum * 100) : 0, u = statUjian(a, 'UPSA'), w = statUjian(a, 'UASA'), t = u => u.avg == null ? '–' : u.avg.toFixed(0);
    return `<a class="kad petak condong kelaskad" href="#/rekod" data-a="bukaAjar" data-id="${a.id}"><span class="kelasatas"><span><strong class="nk">${h(a.kelas.nama)}</strong><span class="subjek">${h(a.subjek.nama)}</span></span>${tanggaMini(a)}</span><span class="bar"><i style="width:${p}%"></i></span><span class="tigas"><span><b>${p}%</b>PBD</span><span><b>${t(u)}</b>UPSA</span><span><b>${t(w)}</b>UASA</span></span></a>`;
  }).join('')}</div></section>` : ''}`;
}

/* ---------- Tiga jenis rekod ---------- */
const buatJenis = () => ({ UPSA: [L('Ujian Pertengahan Sesi Akademik', 'Mid-Year Test'), L('Markah 0–100', 'Marks 0–100')], PBD: [L('Penilaian Berterusan', 'Continuous Assessment'), L('TP1–TP6 mengikut SP', 'TP1–TP6 for each SP')], UASA: [L('Ujian Akhir Sesi Akademik', 'End-of-Year Test'), L('Markah 0–100', 'Marks 0–100')] });
let JENIS = buatJenis();
const GRED_ASAL = '82,66,50,35,20';
const had = () => String(ambil('tetapan', 'gred')?.nilai || GRED_ASAL).split(',').map(Number);
const gred = v => { if (v === '' || v == null || v === 'TH') return ''; const i = had().findIndex(x => Number(v) >= x); return 'ABCDEF'[i < 0 ? 5 : i]; };
const ujianId = (m, s, j) => `${m}.${s}.${j}`, markah = (m, s, j) => ambil('ujian', ujianId(m, s, j))?.nilai ?? '';
function statUjian(a, j) {
  const murid = muridAjar(a), v = murid.map(m => markah(m.id, a.subjekId, j)), n = v.filter(x => x !== '' && x !== 'TH').map(Number), g = Object.fromEntries([...'ABCDEF'].map(x => [x, 0]));
  n.forEach(x => g[gred(x)]++);
  return { murid: murid.length, isi: v.filter(x => x !== '').length, n: n.length, th: v.filter(x => x === 'TH').length, avg: n.length ? n.reduce((x, y) => x + y, 0) / n.length : null, lulus: n.filter(x => x >= had()[3]).length, g };
}
function statPbd(a) {
  const m = muridAjar(a), sp = spAjar(a), jum = m.length * sp.length;
  return { murid: m, sp, jum, isi: m.reduce((n, x) => n + sp.filter(s => tpNilai(x.id, s.id) !== '').length, 0) };
}
const tarikhTp = () => st.tarikh || hariIni();
const anjakHari = n => { const d = new Date(); d.setDate(d.getDate() + n); return hariIni(d); };

function pilihJenis(a) {
  return `<div class="jenis" role="group" aria-label="${L('Jenis rekod', 'Record type')}">${Object.entries(JENIS).map(([k, [nama, nota]]) => {
    const s = k === 'PBD' ? statPbd(a) : statUjian(a, k), jum = k === 'PBD' ? s.jum : s.murid, p = jum ? Math.round(s.isi / jum * 100) : 0;
    return `<button data-a="jenis" data-v="${k}" aria-pressed="${st.jenis === k}"><strong>${nama}</strong><span class="nota2">${nota}</span><span class="bar"><i style="width:${p}%"></i></span><span class="pc">${p}${L('% diisi', '% filled')}</span></button>`;
  }).join('')}</div>`;
}
function sRekod() {
  const a = ajarKini(); if (!a) return `<h1>${L('Rekod', 'Records')}</h1>${tiadaAjar()}`;
  const atas = `<div class="baris antara"><h1>${L('Rekod', 'Records')}</h1><div class="pilkelas"><select data-c="ajar" aria-label="${L('Kelas dan subjek', 'Class and subject')}">${pilihanAjar(senaraiAjar(), a.id)}</select></div></div>${pilihJenis(a)}`;
  if (!muridAjar(a).length) return atas + kosong(L('Belum ada murid', 'No pupils yet'), L('Tampal senarai nama untuk kelas ini.', 'Paste the name list for this class.'), '#/kelas/' + a.kelasId, L('Tambah murid', 'Add pupils'));
  return atas + (st.jenis === 'PBD' ? rekodPbd(a) : rekodUjian(a, st.jenis));
}
function rekodPbd(a) {
  const sps = spAjar(a), sp = sps.find(s => s.id === st.sp[a.id]) || sps[0], murid = muridAjar(a);
  if (!sp) return kosong(`${L('Belum ada SP', 'No SP yet for')} ${a.subjek.nama} ${L('Tahun ', 'Year ')}${a.kelas.tahun}`, L('Muat naik DSKP dan EZ-PBD akan mengambil SP daripadanya.', 'Upload the DSKP and EZ-PBD will take the SP from it.'), '#/sp', L('Muat naik DSKP', 'Upload DSKP'));
  st.sp[a.id] = sp.id;
  const isi = murid.filter(m => tpNilai(m.id, sp.id) !== '').length, belum = murid.length - isi, tk = tarikhTp(), undur = tk !== hariIni();
  const papar = st.tapis === 'belum' ? murid.filter(m => tpNilai(m.id, sp.id) === '' || st.baruIsi?.has(m.id)) : murid;
  return `<section class="kad borang"><div><label for="pilsp" class="lab">${L('Standard Pembelajaran', 'Learning Standard (SP)')}</label><div class="spnav"><button class="btn" data-a="spGerak" data-g="-1" aria-label="${L('SP sebelum', 'Previous SP')}" ${sps[0] === sp ? 'disabled' : ''}>${ik('kiri')}</button><select id="pilsp" data-c="sp">${pilihSp(sps, sp.id)}</select><button class="btn" data-a="spGerak" data-g="1" aria-label="${L('SP seterusnya', 'Next SP')}" ${sps.at(-1) === sp ? 'disabled' : ''}>${ik('kanan')}</button></div></div>
    <p class="spteks"><span class="kemlabel">${h(ikutKem(sps).find(k => k.sp.includes(sp)).tajuk)}</span><strong>${h(sp.kod)}</strong> ${h(sp.teks)}</p>
    <div class="tarikh ${undur ? 'undur' : ''}"><label for="tkh" class="lab">${L('Tarikh penilaian', 'Assessment date')}</label><div class="baris"><div class="pil"><button data-a="tarikh" data-v="0" aria-pressed="${!undur}">${L('Hari ini', 'Today')}</button><button data-a="tarikh" data-v="-1" aria-pressed="${tk === anjakHari(-1)}">${L('Semalam', 'Yesterday')}</button></div><input type="date" id="tkh" data-c="tarikh" value="${tk}" max="${hariIni()}"></div>${undur ? `<p><strong>${L('TP akan direkod pada', 'TP will be recorded on')} ${tarikhMs(tk)}.</strong> ${L('Tekan Hari ini apabila selesai.', 'Tap Today when you are done.')}</p>` : ''}<div id="tukartkh">${tukarTarikh(murid, sp, tk)}</div></div>
    <div><div class="baris antara pudar" style="margin-bottom:6px"><span id="kira">${isi} / ${murid.length} ${L('direkod', 'recorded')}</span><span class="lp">${L('1–6 untuk TP, T untuk TD, anak panah untuk bergerak', '1–6 for TP, T for TD, arrow keys to move')}</span></div><div class="bar"><i id="kirabar" style="width:${isi / murid.length * 100}%"></i></div></div></section>
  <div class="baris antara"><div class="pil"><button data-a="tapis" data-v="semua" aria-pressed="${st.tapis === 'semua'}">${L('Semua', 'All')}</button><button data-a="tapis" data-v="belum" aria-pressed="${st.tapis === 'belum'}">${L('Belum (', 'Not yet (')}<span id="belum">${belum}</span>)</button></div>
    <a class="btn" href="#/cetak">${ik('cetak')} ${L('Cetak', 'Print')}</a><button class="btn utama" data-a="isiBanyak">${L('Isi banyak SP', 'Fill several SP')}</button></div>
  <section class="kad senarai" id="senarai">${papar.map(m => barisMurid(m, sp, murid.indexOf(m) + 1)).join('') || ('<p style="padding:20px">' + L('Semua murid sudah direkod untuk SP ini.', 'Every pupil is recorded for this SP.') + '</p>')}</section>`;
}
const tarikhLain = (murid, sp, tk) => murid.map(m => ambil('tp', tpId(m.id, sp.id))).filter(r => r && r.nilai !== '' && r.tarikh !== tk);
const tukarTarikh = (murid, sp, tk) => { const n = tarikhLain(murid, sp, tk).length; return n && st.tarikh ? `<button class="btn" data-a="tarikhSemua">${L('Tukar tarikh', 'Change the date of')} ${n} ${L('TP yang sudah diisi kepada', 'TP already filled to')} ${tarikhMs(tk)}</button>` : ''; };
const infoTp = r => r && r.nilai !== '' && r.tarikh ? tarikhMs(r.tarikh) : '';
function barisMurid(m, sp, no) {
  const r = ambil('tp', tpId(m.id, sp.id)), v = r?.nilai ?? '';
  return `<div class="murid" data-m="${m.id}"><span class="no">${no}</span><span class="nama">${namaIkon(m)}<small>${infoTp(r)}</small></span><div class="tps" role="group" aria-label="TP ${h(m.nama)}">${[1, 2, 3, 4, 5, 6, 'TD'].map(n => `<button class="tp v${n}" data-a="tp" data-v="${n}" aria-pressed="${String(v) === String(n)}" ${n === 'TD' ? ('title="' + L('Tidak ditaksir', 'Not assessed') + '"') : ''}>${n}</button>`).join('')}</div>
    <textarea class="ulas" rows="1" maxlength="500" placeholder="${L('Ulasan (pilihan)', 'Comment (optional)')}" aria-label="${L('Ulasan ', 'Comment for ')}${h(m.nama)}">${h(r?.catatan)}</textarea></div>`;
}
function setTp(el, v) {
  const a = ajarKini(), spId = st.sp[a.id], row = el.closest('.murid'), mId = row.dataset.m, lama = tpNilai(mId, spId);
  const nilai = String(lama) === String(v) ? '' : v === 'TD' ? 'TD' : Number(v);
  const [r] = simpan('tp', { id: tpId(mId, spId), muridId: mId, spId, nilai, tarikh: tarikhTp(), catatan: ambil('tp', tpId(mId, spId))?.catatan || '' });
  (st.baruIsi ||= new Set()).add(mId);
  $$('.tp', row).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(nilai))); $('small', row).textContent = infoTp(r);
  const mu = muridAjar(a), n = mu.filter(m => tpNilai(m.id, spId) !== '').length, sps = spAjar(a), i = sps.findIndex(s => s.id === spId);
  $('#kira').textContent = `${n} / ${mu.length} ${L('direkod', 'recorded')}`; $('#kirabar').style.width = n / mu.length * 100 + '%'; $('#belum').textContent = mu.length - n;
  $('#tukartkh').innerHTML = tukarTarikh(mu, sps[i], tarikhTp());
  if (lama === '' && nilai !== '' && n === mu.length) raikanSp(a, sps, i);
}
function raikanSp(a, sps, i) {
  raikan(sps[i].kod, L('SP lengkap', 'SP complete'));
  toast(`SP ${sps[i].kod} ${L('lengkap untuk', 'is complete for')} ${a.kelas.nama}.`, ...(sps[i + 1] ? [`${L('Ke SP', 'Go to SP')} ${sps[i + 1].kod}`, () => { st.ajar = a.id; st.sp[a.id] = sps[i + 1].id; st.baruIsi = null; lukis(); }] : []));
}

/* ---------- Ujian bermarkah ---------- */
const tarikhUjian = (a, j) => st.tkhUjian[`${a.id}.${j}`] || muridAjar(a).map(m => ambil('ujian', ujianId(m.id, a.subjekId, j))?.tarikh).find(Boolean) || hariIni();
function rekodUjian(a, j) {
  const murid = muridAjar(a);
  return `<section class="kad borang"><div class="baris antara"><h2>${JENIS[j][0]}</h2><button class="btn utama" data-a="tampalMarkah">${L('Tampal markah dari Excel', 'Paste marks from Excel')}</button></div>
    <div class="dua">${medan(L('Tarikh ujian', 'Test date'), `<input type="date" data-c="tkhUjian" value="${tarikhUjian(a, j)}" max="${hariIni()}">`)}<div id="statu">${kadStat(a, j)}</div></div></section>
  <p class="pudar">${L('Taip markah 0 hingga 100, kemudian Enter untuk murid seterusnya. TH bermaksud tidak hadir.', 'Type a mark from 0 to 100, then press Enter for the next pupil. TH means absent.')}</p>
  <section class="kad senarai">${murid.map((m, i) => { const v = markah(m.id, a.subjekId, j); return `<div class="murid uji" data-m="${m.id}"><span class="no">${i + 1}</span><span class="nama">${namaIkon(m)}</span><input class="mk" inputmode="decimal" autocomplete="off" maxlength="5" value="${v === 'TH' ? '' : h(v)}" placeholder="${v === 'TH' ? 'TH' : '–'}" aria-label="${L('Markah ', 'Mark for ')}${h(m.nama)}"><span class="gred g${gred(v)}">${gred(v) || (v === 'TH' ? 'TH' : '–')}</span><button class="tp vTD" data-a="th" aria-pressed="${v === 'TH'}" aria-label="${L('Tidak hadir, ', 'Absent, ')}${h(m.nama)}">TH</button></div>`; }).join('')}</section>`;
}
function kadStat(a, j) {
  const s = statUjian(a, j);
  return `<div class="stat3"><div><b>${s.isi}/${s.murid}</b><span${L('>diisi<', '>filled<')}/span></div><div><b>${s.avg == null ? '–' : s.avg.toFixed(1)}</b><span${L('>purata<', '>average<')}/span></div><div><b>${s.n ? Math.round(s.lulus / s.n * 100) + '%' : '–'}</b><span${L('>capai minimum<', '>reached minimum<')}/span></div></div>`;
}
function setMarkah(row, nilai) {
  const a = ajarKini(), j = st.jenis, id = ujianId(row.dataset.m, a.subjekId, j), lama = markah(row.dataset.m, a.subjekId, j);
  if (String(lama) !== String(nilai)) simpan('ujian', { id, muridId: row.dataset.m, subjekId: a.subjekId, jenis: j, nilai, tarikh: tarikhUjian(a, j) });
  const g = $('.gred', row), inp = $('.mk', row); g.className = 'gred g' + gred(nilai); g.textContent = gred(nilai) || (nilai === 'TH' ? 'TH' : '–');
  $('.tp', row).setAttribute('aria-pressed', nilai === 'TH'); inp.placeholder = nilai === 'TH' ? 'TH' : '–'; if (nilai === 'TH') inp.value = '';
  $('#statu').innerHTML = kadStat(a, j);
}
const bacaMarkah = t => { t = String(t).trim().replace(',', '.'); if (t === '') return ''; if (/^TH$/i.test(t)) return 'TH'; return /^\d{1,3}(\.\d+)?$/.test(t) && Number(t) <= 100 ? Number(t) : null; };
function uraiMarkah(teks, murid) {
  const baris = teks.split(/\r?\n/).map(b => b.trim()).filter(Boolean), r = { padan: new Map(), salah: [], ikut: false };
  const tunggal = baris.every(b => bacaMarkah(b) !== null);
  if (baris.length && tunggal) { if (baris.length === murid.length) { r.ikut = true; baris.forEach((b, i) => r.padan.set(murid[i].id, bacaMarkah(b))); } else r.salah.push(`${baris.length} ${L('markah tanpa nama, tetapi kelas ada', 'marks without names, but the class has')} ${murid.length}${L(' murid', ' pupils')}`); return r; }
  for (const b of baris) {
    const m = b.match(/^(.*?)[\s,;]+(\d{1,3}(?:\.\d+)?|TH)$/i), v = m && bacaMarkah(m[2]), nama = m && uraiNama(m[1])[0]?.nama, x = nama && murid.filter(y => y.nama === nama);
    if (x?.length === 1 && v !== null) r.padan.set(x[0].id, v); else if (!/^\W*(bil|no|nama|name)\b/i.test(b)) r.salah.push(b);
  }
  return r;
}

function sCadangan() {
  const a = ajarKini(); if (!a) return `<h1>${L('Cadangan TP', 'TP suggestions')}</h1>${tiadaAjar()}`;
  const sps = spAjar(a), murid = muridAjar(a), list = murid.map(m => ({ m, ...purata(m.id, sps), sah: ambil('tahunan', `${m.id}.${a.subjekId}`)?.nilai || '' }));
  const siap = list.filter(x => x.sah).length, boleh = list.filter(x => !x.sah && x.n).length;
  return `<div><h1>${L('Cadangan TP', 'TP suggestions')}</h1><p class="pudar">${L('Purata semua TP yang direkod, dibundarkan (3.5 ke atas menjadi 4). TD dan ruang kosong tidak dikira. Cikgu yang menentukan TP akhir.', 'The average of all recorded TP, rounded (3.5 and above becomes 4). TD and blanks are not counted. You decide the final TP.')}</p></div>
  <section class="kad borang">${medan(L('Kelas dan subjek', 'Class and subject'), `<select data-c="ajar">${pilihanAjar(senaraiAjar(), a.id)}</select>`)}
    <div class="baris antara"><div><span class="angka">${siap}</span> / ${murid.length} ${L('disahkan<', 'confirmed<')}/div><button class="btn utama" data-a="sahSemua" ${boleh ? '' : 'disabled'}>${L('Sahkan ', 'Confirm ')}${boleh}${L(' cadangan<', ' suggestions<')}/button></div></section>
  ${murid.length ? `<section class="kad jad"><table class="sah"><thead><tr><th${L('>Murid<', '>Pupil<')}/th><th class="n">${L('Rekod', 'Records')}</th><th class="n">${L('Purata', 'Average')}</th><th>${L('Cadangan', 'Suggested')}</th><th style="min-width:120px">${L('TP akhir', 'Final TP')}</th></tr></thead><tbody>${list.map(x => `<tr><td><strong>${namaIkon(x.m)}</strong></td><td class="n" data-l="${L('Rekod', 'Records')}">${x.n}/${sps.length}</td><td class="n" data-l="${L('Purata', 'Average')}">${x.avg == null ? '–' : x.avg.toFixed(1)}</td><td data-l="${L('Cadangan', 'Suggested')}">${lencana(cadang(x.avg))}</td><td data-l="${L('TP akhir', 'Final TP')}"><select data-c="sah" data-m="${x.m.id}" aria-label="${L('TP akhir ', 'Final TP for ')}${h(x.m.nama)}">${pilih([['', L('Belum', 'Not yet')], ...[1, 2, 3, 4, 5, 6].map(n => [n, 'TP' + n])], x.sah)}</select></td></tr>`).join('')}</tbody></table></section>` : ''}`;
}

function ringkasUjian(a) {
  const u = statUjian(a, 'UPSA'), w = statUjian(a, 'UASA'), H = had(), julat = i => i === 5 ? `0–${H[4] - 1}` : `${H[i]}–${i ? H[i - 1] - 1 : 100}`, b = u.avg != null && w.avg != null ? w.avg - u.avg : null;
  return `<section class="kad"><h2${L('>Ujian<', '>Tests<')}/h2><div class="jad"><table><thead><tr><th>${L('Gred<', 'Grade<')}/th><th class="n">UPSA</th><th class="n">UASA</th></tr></thead><tbody>${[...'ABCDEF'].map((g, i) => `<tr><td><span class="gred g${g}">${g}</span> <span class="pudar">${julat(i)}</span></td><td class="n">${u.g[g]}</td><td class="n">${w.g[g]}</td></tr>`).join('')}<tr><td>${L('Tidak hadir', 'Absent')}</td><td class="n">${u.th}</td><td class="n">${w.th}</td></tr><tr><td><strong>${L('Purata', 'Average')}</strong></td><td class="n"><strong>${u.avg?.toFixed(1) ?? '–'}</strong></td><td class="n"><strong>${w.avg?.toFixed(1) ?? '–'}</strong></td></tr></tbody></table></div>${b == null ? '' : `<p style="margin-top:10px">${L('Purata', 'Average')} ${b >= 0 ? L('naik', 'rose by') : L('turun', 'fell by')} <strong>${Math.abs(b).toFixed(1)}</strong> ${L('markah dari UPSA ke UASA.', 'marks from UPSA to UASA.')}</p>`}</section>`;
}
function ringkasKem(sps, murid) {
  const k = ikutKem(sps); if (k.length < 2) return '';
  return `<section class="kad"><h2>${L('Purata mengikut kemahiran', 'Average by skill')}</h2>${k.map(k => { const p = murid.map(m => purata(m.id, k.sp).avg).filter(x => x != null), a = p.length ? p.reduce((x, y) => x + y, 0) / p.length : null, r = p.filter(x => x < 2.5).length; return `<div class="butir"><span class="tumbuh">${h(k.tajuk)}${r ? `<br><span class="pudar">${satu(`${r}${L(' murid', ' pupils')}`)} ${L('perlu bimbingan', 'need support')}</span>` : ''}</span><strong>${a == null ? '–' : a.toFixed(1)}</strong>${lencana(cadang(a))}</div>`; }).join('')}</section>`;
}
function sRingkasan() {
  const a = ajarKini(); if (!a) return `<h1>${L('Ringkasan', 'Summary')}</h1>${tiadaAjar()}`;
  const sps = spAjar(a), murid = muridAjar(a), kira = Object.fromEntries([1, 2, 3, 4, 5, 6, 'TD'].map(k => [k, 0]));
  for (const m of murid) for (const s of sps) { const v = tpNilai(m.id, s.id); if (v !== '') kira[v]++; }
  const jum = Object.values(kira).reduce((x, y) => x + y, 0), maks = Math.max(1, ...Object.values(kira));
  const bantu = murid.map(m => ({ m, ...purata(m.id, sps) })).filter(x => x.avg != null && x.avg < 2.5).sort((x, y) => x.avg - y.avg);
  return `<h1>${L('Ringkasan', 'Summary')}</h1><section class="kad borang">${medan(L('Kelas dan subjek', 'Class and subject'), `<select data-c="ajar">${pilihanAjar(senaraiAjar(), a.id)}</select>`)}
    <div class="baris antara"><span><span class="angka">${jum}</span> ${L('daripada', 'of')} ${murid.length * sps.length} ${L('TP direkod', 'TP recorded')}</span><a class="btn" href="#/cetak">${ik('cetak')} ${L('Cetak borang', 'Print forms')}</a><button class="btn" data-a="csv" ${murid.length ? '' : 'disabled'}>${L('Muat turun untuk Excel', 'Download for Excel')}</button></div></section>
  <section class="pentas padat"><div class="kata"><h2>${L('Taburan TP', 'TP distribution')}</h2><p class="huraian">${h(a.kelas.nama)} · ${h(a.subjek.nama)}. TD: ${kira.TD}</p></div>${tangga([1, 2, 3, 4, 5, 6].map(n => kira[n]), L('Taburan TP', 'TP distribution'))}</section>
  ${ringkasUjian(a)}
  <section class="kad"><h2>${L('Perlu bimbingan (purata bawah 2.5)', 'Needs support (average below 2.5)')}</h2>${bantu.map(x => `<div class="butir"><span class="tumbuh">${namaIkon(x.m)}</span><span class="pudar"${L('>purata ', '>average ')}${x.avg.toFixed(1)}</span>${lencana(cadang(x.avg))}</div>`).join('') || ('<p class="pudar">' + L('Tiada murid setakat ini.', 'No pupils so far.') + '</p>')}</section>
  ${ringkasKem(sps, murid)}
  <section class="kad"><h2>${L('Liputan setiap SP', 'Coverage of each SP')}</h2>${ikutKem(sps).map(k => `<h3 class="kemkepala">${h(k.tajuk)}</h3>` + k.sp.map(s => { const n = murid.filter(m => tpNilai(m.id, s.id) !== '').length; return `<div class="butir"><span class="kod">${h(s.kod)}</span><span class="tumbuh">${h(s.teks)}</span><span class="pudar" style="white-space:nowrap">${n}/${murid.length}</span></div>`; }).join('')).join('') || ('<p class="pudar">' + L('Belum ada SP.', 'No SP yet.') + '</p>')}</section>`;
}

const SEBAB = [[1, 'Rajin berusaha'], [1, 'Membantu rakan'], [1, 'Aktif di kelas'], [1, 'Siap tugasan'], [1, 'Berdisiplin'], [-1, 'Tidak siap tugasan'], [-1, 'Mengganggu kelas'], [-1, 'Lewat masuk kelas']];
const SEBAB_EN = ['Works hard', 'Helps friends', 'Active in class', 'Completes tasks', 'Well disciplined', 'Did not finish tasks', 'Disrupts the class', 'Late to class'];
// Sebab disimpan dalam bahasa Melayu; hanya paparannya diterjemah.
const teksSebab = t => { const i = SEBAB.findIndex(x => x[1] === t); return i < 0 ? t : L(t, SEBAB_EN[i]); };
const teksJantina = j => ({ L: L('L', 'M'), P: L('P', 'F') })[j] || '';
function sToken() {
  const ks = kelasSesi(), k = ks.find(k => k.id === st.kelasTok) || ks.find(k => k.id === ajarKini()?.kelasId) || ks[0]; if (!k) return `<h1>${L('Token sahsiah', 'Character tokens')}</h1>${tiadaAjar()}`;
  if (st.kelasTok !== k.id) { st.kelasTok = k.id; st.tok.clear(); }
  const murid = muridKelas(k.id), ids = new Set(murid.map(m => m.id)), tok = senarai('token', t => ids.has(t.muridId)), jum = {};
  st.tok.forEach(id => ids.has(id) || st.tok.delete(id));
  for (const t of tok) { const j = jum[t.muridId] ||= { tambah: 0, tolak: 0 }, n = Number(t.nilai); j[n > 0 ? 'tambah' : 'tolak'] += n; }
  return `<div><h1>${L('Token sahsiah', 'Character tokens')}</h1><p class="pudar">${L('Tekan seorang atau beberapa murid, kemudian beri pujian atau teguran.', 'Tap one or more pupils, then give praise or a reminder.')}</p></div>
  <section class="kad baris"><div class="tumbuh">${medan(L('Kelas', 'Class'), `<select data-c="kelasTok">${pilih(ks.map(k => [k.id, k.nama]), k.id)}</select>`)}</div><button class="btn" style="align-self:end" data-a="tokSemua">${murid.length && st.tok.size === murid.length ? L('Nyahpilih semua', 'Clear selection') : L('Pilih semua', 'Select all')}</button></section>
  <div class="grid">${murid.map(m => `<button class="tok" data-a="tok" data-id="${m.id}" aria-pressed="${st.tok.has(m.id)}"><span>${namaIkon(m)}</span>${kiraTok(jum[m.id])}</button>`).join('')}</div>
  <div id="tokbar">${tokBar()}</div>
  <section class="kad"><h2>${L('Rekod terkini', 'Recent records')}</h2>${tok.sort((a, b) => b.u - a.u).slice(0, 20).map(t => `<div class="butir"><b class="${t.nilai > 0 ? 'tambah' : 'tolak'}">${tanda(t.nilai)}</b><span class="tumbuh">${h(ambil('murid', t.muridId)?.nama)}<br><span class="pudar">${h(teksSebab(t.sebab) || namaTok(t.nilai))} · ${tarikhMs(t.tarikh)}</span></span><button class="btn kosong bahaya" data-a="tokPadam" data-id="${t.id}">${L('Padam', 'Delete')}</button></div>`).join('') || ('<p class="pudar">' + L('Belum ada token.', 'No tokens yet.') + '</p>')}</section>`;
}
const tanda = n => (n > 0 ? '+' : '−') + Math.abs(n), namaTok = n => n > 0 ? L('Pujian', 'Praise') : L('Teguran', 'Reminder');
const kiraTok = j => `<span class="kt">${j?.tambah ? `<b class="tambah">${tanda(j.tambah)}</b>` : ''}${j?.tolak ? `<b class="tolak">${tanda(j.tolak)}</b>` : ''}<b class="bersih" title="${L('Jumlah', 'Total')}">${j ? String(j.tambah + j.tolak).replace('-', '−') : 0}</b></span>`;
// Satu tekan terus menambah (biru) atau menolak (merah). Sebab adalah pilihan.
const tokBar = () => st.tok.size ? `<section class="kad lekat tokpanel"><strong>${satu(`${st.tok.size}${L(' murid dipilih', ' pupils selected')}`)}</strong>${[1, -1].map(n => `<div class="tokbaris"><b class="${n > 0 ? 'tambah' : 'tolak'}">${namaTok(n)}</b><select data-c="sebab" data-n="${n}" aria-label="${L('Sebab ', 'Reason for ')}${namaTok(n).toLowerCase()}">${pilih([['', L('Sebab (pilihan)', 'Reason (optional)')], ...SEBAB.filter(s => s[0] === n).map(s => [s[1], teksSebab(s[1])]), ['*', L('Sebab lain…', 'Other reason…')]], st.sebab[n])}</select><div class="toklima" role="group" aria-label="${namaTok(n)}">${[1, 2, 3, 4, 5].map(x => `<button class="${n > 0 ? 'tambah' : 'tolak'}" data-a="tokBeri" data-n="${n * x}">${tanda(n * x)}</button>`).join('')}</div></div>`).join('')}</section>` : '';

function sKelas(id) {
  const k = id && ambil('kelas', id);
  if (!k) return `<div class="baris antara"><h1>${L('Kelas dan murid', 'Classes and pupils')}</h1><span class="pudar"${L('>Sesi ', '>Session ')}${sesi()}</span></div>
    <div class="baris"><button class="btn utama" data-a="kelasEdit">${L('Tambah kelas', 'Add class')}</button><button class="btn" data-a="pukal">${L('Tambah banyak kelas sekaligus', 'Add several classes at once')}</button><button class="btn" data-a="sesiBaharu">${L('Mulakan sesi', 'Start session')} ${sesi() + 1}</button></div>
    <div class="grid">${kelasSesi().map(k => `<a class="kad petak" href="#/kelas/${k.id}"><strong style="font-size:1.15rem">${h(k.nama)}</strong><span class="pudar">${L('Tahun ', 'Year ')}${h(k.tahun)} · ${muridKelas(k.id).length}${L(' murid', ' pupils')}</span><span>${senaraiAjar().filter(a => a.kelasId === k.id).map(a => h(a.subjek.nama)).join(', ') || ('<span class="pudar">' + L('Belum ada subjek', 'No subjects yet') + '</span>')}</span></a>`).join('') || `<p class="pudar">${L('Belum ada kelas untuk sesi', 'No classes yet for session')} ${sesi()}.</p>`}</div>`;
  const m = muridKelas(id), kel = muridKeluar(id), sub = senarai('subjek').sort(abjad), aj = senarai('ajar', a => a.kelasId === id);
  return `<div><a href="#/kelas" class="btn kosong" style="margin-left:-10px">${ik('kiri')} ${L('Semua kelas', 'All classes')}</a><div class="baris antara"><h1>${h(k.nama)}</h1><div class="baris"><button class="btn" data-a="kelasEdit" data-id="${id}">${L('Sunting', 'Edit')}</button><button class="btn bahaya" data-a="kelasPadam" data-id="${id}">${L('Padam', 'Delete')}</button></div></div><p class="pudar">${L('Tahun ', 'Year ')}${h(k.tahun)}${L(' · Sesi ', ' · Session ')}${h(k.sesi)}</p></div>
  <section class="kad"><h2>${L('Subjek yang cikgu ajar di kelas ini', 'Subjects you teach in this class')}</h2>${sub.length ? `<div class="baris" style="gap:4px 20px">${sub.map(s => `<label class="barisk"><input type="checkbox" data-c="ajarTanda" data-k="${id}" data-s="${s.id}" ${aj.some(a => a.subjekId === s.id) ? 'checked' : ''}>${h(s.nama)}</label>`).join('')}</div>` : ('<a class="btn" href="#/sp">' + L('Tambah subjek dahulu', 'Add a subject first') + '</a>')}</section>
  <section class="kad"><div class="baris antara"><h2>${m.length}${L(' murid', ' pupils')}</h2><div class="baris"><button class="btn" data-a="muridSatu" data-id="${id}">${L('Tambah seorang', 'Add one pupil')}</button><button class="btn utama" data-a="muridTampal" data-id="${id}">${m.length ? L('Kemas kini senarai', 'Update list') : L('Tampal senarai nama', 'Paste name list')}</button></div></div>
    ${m.length ? ('<label class="barisk"><input type="checkbox" data-c="pilihM" value="semua">' + L('Pilih semua', 'Select all') + '</label>') : ''}${m.map((x, i) => `<div class="butir"><input type="checkbox" data-c="pilihM" value="${x.id}" ${st.pilihM.has(x.id) ? 'checked' : ''} aria-label="${L('Pilih ', 'Select ')}${h(x.nama)}"><span class="pudar" style="min-width:22px">${i + 1}</span><span class="tumbuh">${h(x.nama)}</span><button class="btn kosong tj" data-a="jantina" data-id="${x.id}" title="${L('Tekan untuk tukar jantina', 'Tap to change gender')}" aria-label="${h(x.nama)}: ${{ L: L('Lelaki', 'Male'), P: L('Perempuan', 'Female') }[x.jantina] || L('jantina belum ditetapkan', 'gender not set')}. ${L('Tekan untuk tukar jantina', 'Tap to change gender')}">${ikJantina(x.jantina) || '?'}</button><button class="btn kosong" data-a="muridEdit" data-id="${x.id}">${L('Sunting', 'Edit')}</button></div>`).join('')}</section>
  <div id="tokbar">${muridBar()}</div>
  ${kel.length ? `<section class="kad"><h2>${L('Sudah pindah keluar', 'Transferred out')} (${kel.length})</h2>${kel.map(x => `<div class="butir"><span class="tumbuh">${namaIkon(x)}<br><span class="pudar">${tarikhMs(x.keluar)} · ${L('rekod disimpan', 'records kept')}</span></span><button class="btn" data-a="muridBalik" data-id="${x.id}">${L('Masuk semula', 'Bring back')}</button></div>`).join('')}</section>` : ''}`;
}
const muridBar = () => st.pilihM.size ? `<section class="kad lekat baris antara"><strong>${st.pilihM.size} ${L('murid dipilih', 'pupils selected')}</strong><div class="baris"><button class="btn utama" data-a="muridPindah">${L('Pindah kelas', 'Move class')}</button><button class="btn" data-a="muridKeluar">${L('Pindah keluar', 'Transfer out')}</button><button class="btn bahaya" data-a="muridPadam">${L('Padam', 'Delete')}</button></div></section>` : '';

function sSp() {
  const sub = senarai('subjek').sort(abjad), s = sub.find(x => x.id === st.subjek) || sub[0]; st.subjek = s?.id;
  const th = st.tahun ||= Number(senaraiAjar().find(a => a.subjekId === s?.id)?.kelas.tahun) || 1, sps = s ? spUntuk(s.id, th) : [], ks = kelasSesi(), aj = new Set(senarai('ajar').map(a => `${a.kelasId}.${a.subjekId}`));
  return `<h1>${L('Subjek dan SP', 'Subjects and SP')}</h1>
  <section class="kad borang"><h2>${L('Tambah atau tukar DSKP', 'Add or change a DSKP')}</h2><p class="pudar">${L('Pilih satu atau beberapa PDF. EZ-PBD mengesan subjek, tahun dan SP, kemudian cikgu semak sebelum menyimpan. TP yang sudah direkod kekal.', 'Choose one or more PDFs. EZ-PBD detects the subject, year and SP, then you check them before saving. TP already recorded are kept.')}</p>
    <div class="baris"><button class="btn utama" data-a="dskp">${L('Muat naik DSKP', 'Upload DSKP')} (PDF)</button><button class="btn" data-a="dskpTeks">${L('Tampal teks', 'Paste text')}</button><button class="btn" data-a="subjekEdit">${L('Tambah subjek tanpa PDF', 'Add a subject without a PDF')}</button></div><input type="file" id="fail" accept="application/pdf,.pdf" multiple hidden></section>
  ${s ? `<section class="kad borang"><div class="dua">${medan(L('Subjek', 'Subject'), `<select data-c="subjek">${pilih(sub.map(x => [x.id, x.nama]), s.id)}</select>`)}${medan(L('Tahun', 'Year'), `<select data-c="tahun">${pilih([1, 2, 3, 4, 5, 6].map(n => [n, L('Tahun ', 'Year ') + n]), th)}</select>`)}</div>
    <div><strong>${h(s.nama)} ${L('diajar di kelas (sesi', 'is taught in these classes (session')} ${sesi()})</strong>${ks.length ? `<div class="baris" style="gap:4px 20px">${ks.map(k => `<label class="barisk"><input type="checkbox" data-c="ajarTanda" data-k="${k.id}" data-s="${s.id}" ${aj.has(`${k.id}.${s.id}`) ? 'checked' : ''}>${h(k.nama)}</label>`).join('')}</div>` : ('<p class="pudar">' + L('Belum ada kelas.', 'No classes yet.') + '</p>')}</div>
    <div class="baris"><button class="btn" data-a="spEdit">${L('Tambah satu SP', 'Add one SP')}</button>${sps.length ? `<button class="btn" data-a="kemEdit">${L('Nama kemahiran', 'Skill names')}</button>` : ''}<button class="btn" data-a="subjekEdit" data-id="${s.id}">${L('Sunting subjek', 'Edit subject')}</button></div></section>
  <section class="kad"><div class="baris antara"><h2>${sps.length} SP · ${h(s.nama)} ${L('Tahun ', 'Year ')}${th}</h2>${sps.length ? ('<button class="btn kosong bahaya" data-a="spKosong">' + L('Padam semua SP ini', 'Delete all these SP') + '</button>') : ''}</div>${ikutKem(sps).map(k => `<h3 class="kemkepala">${h(k.tajuk)}</h3>` + k.sp.map(x => `<div class="butir"><span class="kod">${h(x.kod)}</span><span class="tumbuh">${h(x.teks)}</span><button class="btn kosong" data-a="spEdit" data-id="${x.id}">${L('Sunting', 'Edit')}</button></div>`).join('')).join('') || ('<p class="pudar" style="margin-top:8px">' + L('Belum ada SP untuk tahun ini.', 'No SP for this year yet.') + '</p>')}</section>` : ''}`;
}

function sTetapan() {
  const f = lokal.get('fail');
  return `<h1>${L('Tetapan', 'Settings')}</h1>
  ${contoh() ? ('<section class="amaran baris antara"><span>' + L('EZ-PBD sedang menggunakan <strong>data contoh</strong>. Ia tidak dihantar ke Drive.', 'EZ-PBD is using <strong>sample data</strong>. It is not sent to Drive.') + '</span><button class="btn bahaya" data-a="contohPadam">' + L('Padam data contoh', 'Delete sample data') + '</button></section>') : ''}
  <section class="kad borang"><h2>Google Drive</h2><p class="pudar">${L('Semua rekod disimpan dalam satu Google Sheets, dalam folder EZ-PBD di Drive cikgu. EZ-PBD tidak boleh melihat fail lain.', 'All records are saved in one Google Sheet, in the EZ-PBD folder in your Drive. EZ-PBD cannot see your other files.')}</p>${akaunLama() && !contoh() ? `<div class="akaunkad">${avatar(akaunLama())}<div><strong class="emel">${h(akaunLama().emel)}</strong><br><span class="pudar">${drive.bersambung() ? L('Sedang bersambung', 'Connected now') + (akaunLama().foto === '' ? '. ' + L('Google tidak memberi gambar profil untuk akaun ini.', 'Google did not provide a profile picture for this account.') : (fotoGagal && akaunLama().foto === fotoGagal) || (akaunLama().foto && !adaFoto(akaunLama())) ? '. ' + L('Gambar profil tidak dapat dimuat.', 'The profile picture could not be loaded.') : '') : L('Tidak bersambung. Rekod dalam peranti ini milik akaun ini.', 'Not connected. Records on this device belong to this account.')}</span></div></div>` : ''}
    <div class="baris"><button type="button" class="btn utama" data-a="segerak">${drive.bersambung() ? L('Segerak sekarang', 'Sync now') : L('Sambung dan segerak', 'Connect and sync')}</button>${f ? `<a class="btn" target="_blank" rel="noopener" href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(f)}">${L('Buka fail', 'Open file')}</a>` : ''}${drive.bersambung() ? ('<button type="button" class="btn kosong" data-a="putus">' + L('Putuskan', 'Disconnect') + '</button>') : ''}</div>
    <details><summary>Google Client ID</summary><form class="borang" data-f="client">${medan('Google Client ID', `<input name="client" value="${h(idKlien())}" placeholder="…apps.googleusercontent.com" autocomplete="off" spellcheck="false">`)}<div class="baris"><button class="btn">${L('Simpan ID', 'Save ID')}</button></div></form></details>
    <p class="pudar">${L('Ubah rekod dalam EZ-PBD sahaja. Perubahan yang ditaip terus dalam Google Sheets tidak dikesan.', 'Change records in EZ-PBD only. Edits typed directly in Google Sheets are not detected.')}</p></section>
  <section class="kad borang"><h2>${L('Sesi persekolahan', 'School session')}</h2>${medan(L('Tahun', 'Year'), `<select data-c="sesi">${pilih([...new Set([sesi(), new Date().getFullYear(), new Date().getFullYear() + 1, ...senarai('kelas').map(k => Number(k.sesi))])].sort().map(y => [y, y]), sesi())}</select>`)}<p class="pudar">${L('Pilih tahun lama untuk melihat semula rekodnya.', 'Choose an earlier year to see its records again.')}</p><div><button class="btn utama" data-a="sesiBaharu">${L('Mulakan sesi', 'Start session')} ${sesi() + 1}</button></div></section>
  <section class="kad borang"><h2>${L('Skala gred ujian', 'Test grade scale')}</h2><p class="pudar">${L('Markah minimum bagi setiap gred. Di bawah E ialah F. Gred D dikira mencapai tahap minimum.', 'The lowest mark for each grade. Below E is F. Grade D counts as reaching the minimum level.')}</p><div class="lima">${had().map((x, i) => medan('ABCDE'[i], `<input data-c="gred" inputmode="numeric" value="${x}">`)).join('')}</div></section>
  <section class="kad borang"><h2>${L('Sandaran dan peranti', 'Backup and device')}</h2><div class="baris"><button class="btn" data-a="sandar">${L('Muat turun sandaran', 'Download backup')}</button><button class="btn" data-a="pulih">${L('Pulihkan sandaran', 'Restore backup')}</button><input type="file" id="failPulih" accept=".json,application/json" hidden><button class="btn bahaya" data-a="kosongkan">${L('Kosongkan peranti ini', 'Clear this device')}</button></div><p class="pudar">${L('Rekod murid tersimpan dalam peranti ini. Pastikan telefon dan laptop berkunci.', 'Pupil records are stored on this device. Keep your phone and laptop locked.')}</p></section>`;
}
const sLagi = () => `<h1>${L('Lagi', 'More')}</h1><div class="grid">${NAV.filter(n => n[3]).map(([p, t, i]) => `<a class="kad petak" href="#/${p}">${ik(i)}<strong>${t}</strong></a>`).join('')}</div>`;

const CTK = st.cetak = { isi: 'isi', baris: 'auto', tp: true, rg: true, ul: true, sp: false };
const tandaC = (k, t) => `<label class="barisk"><input type="checkbox" data-c="ctk" data-k="${k}" ${CTK[k] ? 'checked' : ''}>${t}</label>`;
function sCetak() {
  const a = ajarKini(); if (!a) return `<h1>${L('Cetak borang', 'Print forms')}</h1>${tiadaAjar()}`;
  if (!muridAjar(a).length || !spAjar(a).length) return `<h1>${L('Cetak borang', 'Print forms')}</h1><section class="kad borang">${medan(L('Kelas dan subjek', 'Class and subject'), `<select data-c="ajar">${pilihanAjar(senaraiAjar(), a.id)}</select>`)}<p>${L('Kelas ini perlukan murid dan SP sebelum borang boleh dicetak.', 'This class needs pupils and SP before forms can be printed.')}</p></section>`;
  const id = k => ambil('tetapan', k)?.nilai || '';
  return `<section class="kad borang tanpacetak"><div class="baris antara"><h1>${L('Cetak borang', 'Print forms')}</h1><button class="btn utama" data-a="cetak">${ik('cetak')} ${L('Cetak', 'Print')} <span id="bilms"></span></button></div>
    <div class="tigakol">${medan(L('Kelas dan subjek', 'Class and subject'), `<select data-c="ajar">${pilihanAjar(senaraiAjar(), a.id)}</select>`)}${medan(L('Borang', 'Form'), `<select data-c="ctk" data-k="isi">${pilih([['isi', L('Berisi data EZ-PBD', 'Filled from EZ-PBD')], ['kosong', L('Kosong, untuk ditulis', 'Blank, to write on')], ['dua', L('Kedua-duanya', 'Both')]], CTK.isi)}</select>`)}${medan(L('Baris murid', 'Pupil rows'), `<select data-c="ctk" data-k="baris">${pilih([['auto', L('Automatik', 'Automatic')], ['besar', L('Besar, lebih halaman', 'Large, more pages')], ['padat', L('Padat, satu halaman', 'Compact, one page')]], CTK.baris)}</select>`)}</div>
    <div class="baris" style="gap:2px 20px">${tandaC('tp', L('Rekod TP', 'TP record'))}${tandaC('rg', L('Ringkasan', 'Summary'))}${tandaC('ul', L('Lampiran ulasan', 'Comment list'))}${tandaC('sp', L('Senarai SP', 'List of SP'))}</div>
    <div class="dua">${medan(L('Nama sekolah (pilihan)', 'School name (optional)'), `<input data-c="identiti" data-k="sekolah" maxlength="80" value="${h(id('sekolah'))}">`)}${medan(L('Nama guru (pilihan)', 'Teacher name (optional)'), `<input data-c="identiti" data-k="guru" maxlength="80" value="${h(id('guru'))}">`)}</div>
    <p class="pudar">${L('Dalam tetingkap cetak, pilih A4, landskap dan skala 100%.', 'In the print window, choose A4, landscape and 100% scale.')}</p></section><div id="cetakan"></div>`;
}
function paparCetak() {
  const e = $('#cetakan'); if (!e) return;
  const a = ajarKini(), sps = spAjar(a), murid = muridAjar(a), pendek = t => { const [y, m, d] = String(t).split('-').map(Number); return y ? `${d}/${m}/${String(y).slice(2)}` : ''; }, tkh = new Map();
  for (const s of sps) { const n = {}; for (const m of murid) { const r = ambil('tp', tpId(m.id, s.id)); if (r && r.nilai !== '' && r.tarikh) n[r.tarikh] = (n[r.tarikh] || 0) + 1; } const l = Object.entries(n).sort((x, y) => y[1] - x[1]); tkh.set(s.id, { t: l.length ? pendek(l[0][0]) : '', beza: l.length > 1 }); }
  e.style.setProperty('--zum', 1); // ukur pada saiz sebenar
  const n = pasangBorang(e, { kelas: a.kelas.nama, subjek: a.subjek.nama, sesi: sesi(), sekolah: ambil('tetapan', 'sekolah')?.nilai, guru: ambil('tetapan', 'guru')?.nilai, hariIni: tarikhMs(hariIni()), jumSp: sps.length, kump: ikutKem(sps), murid: murid.map(m => ({ id: m.id, nama: m.nama, j: teksJantina(m.jantina) })),
    tp: (m, s) => tpNilai(m.id, s.id), tarikh: s => tkh.get(s.id), purata: (m, sp = sps) => purata(m.id, sp).avg, markah: (m, j) => markah(m.id, a.subjekId, j), gred,
    akhir: m => { const v = ambil('tahunan', `${m.id}.${a.subjekId}`)?.nilai; return v ? { v, sah: true } : { v: cadang(purata(m.id, sps).avg) || '', sah: false }; },
    ulasan: m => sps.map(s => ({ kod: s.kod, teks: ambil('tp', tpId(m.id, s.id))?.catatan })).filter(u => u.teks) }, CTK);
  $('#bilms').textContent = n ? `(${n} ${n === 1 ? L('halaman', 'page') : L('halaman', 'pages')})` : ''; $('[data-a=cetak]').disabled = !n; zumCetak();
}
const zumCetak = () => { const e = $('#cetakan'); if (e) e.style.setProperty('--zum', Math.min(1, e.clientWidth / 1123)); };
addEventListener('resize', zumCetak);
const buatNav = () => [['utama', L('Utama', 'Home'), 'utama'], ['rekod', L('Rekod', 'Records'), 'rekod'], ['token', L('Token', 'Tokens'), 'token'], ['cadangan', L('Cadangan', 'Suggestions'), 'cadangan'], ['ringkasan', L('Ringkasan', 'Summary'), 'ringkasan', 1], ['cetak', L('Cetak borang', 'Print forms'), 'cetak', 1], ['kelas', L('Kelas dan murid', 'Classes and pupils'), 'kelas', 1], ['sp', L('Subjek dan SP', 'Subjects and SP'), 'sp', 1], ['tetapan', L('Tetapan', 'Settings'), 'tetapan', 1]];
let NAV = buatNav();
const SKRIN = { utama: sUtama, rekod: sRekod, token: sToken, cadangan: sCadangan, ringkasan: sRingkasan, cetak: sCetak, kelas: sKelas, sp: sSp, tetapan: sTetapan, lagi: sLagi };
const laluan = () => { const [, p, id] = location.hash.split('/'); return [SKRIN[p] ? p : 'utama', id]; };
function lukis() {
  const [p, id] = laluan(); document.documentElement.lang = L('ms', 'en'); $('#nav').setAttribute('aria-label', L('Menu utama', 'Main menu'));
  $('#nav').innerHTML = `<div class="jenama"><b>EZ</b>PBD@FH</div>` + NAV.map(([k, t, i, l]) => `<a class="${l ? 'lp' : ''}" href="#/${k}" ${k === p ? 'aria-current="page"' : ''}>${ik(i)}<span>${t}</span></a>`).join('')
    + `<a class="hp" href="#/lagi" ${p === 'lagi' || NAV.find(n => n[0] === p)?.[3] ? 'aria-current="page"' : ''}>${ik('lagi')}<span>${L('Lagi', 'More')}</span></a>`;
  main.innerHTML = SKRIN[p](id); satuPapar(main); if (p === 'cetak') paparCetak(); lukisAtas();
  document.title = (NAV.find(n => n[0] === p)?.[1] || L('Lagi', 'More')) + ' | EZ-PBD@FH';
}
addEventListener('hashchange', () => { st.baruIsi = null; st.pilihM.clear(); lukis(); scrollTo(0, 0); main.focus({ preventScroll: true }); });

/* ---------- Import DSKP ---------- */
const kemasNama = s => s.toLowerCase().replace(/(^|\s)\p{L}/gu, c => c.toUpperCase()).replace(/\bDan\b/g, 'dan');
// Teka subjek dan tahun daripada nama fail, contohnya "DSKP KSSR (SEMAKAN 2017) BAHASA INGGERIS SK TAHUN 5.pdf".
function tekaFail(nama) {
  const n = nama.replace(/\.pdf$/i, '').replace(/[_]+/g, ' '), tahun = Number(n.match(/(?:TAHUN|YEAR|\bT)\s*([1-6])\b/i)?.[1]) || null;
  const sub = n.replace(/\([^)]*\)/g, ' ').replace(/(?:TAHUN|YEAR|\bT)\s*[1-6]\b.*$/i, ' ').replace(/\b(DSKP|KSSR|KSSM|SEMAKAN|SK|SJK|SJKC|SJKT|KP|\d{4})\b/gi, ' ').replace(/[-–]+/g, ' ').replace(/\s+/g, ' ').trim();
  return { nama: kemasNama(sub), tahun };
}
async function semakSp(bahagian, teka, fail = '', nota = '') {
  if (!bahagian.length) { await dialog(`<h2>${L('Tiada SP ditemui', 'No SP found')}</h2><p>${h(fail)}</p><p>${h(nota || L('Tiada kod seperti 1.1.1 ditemui. Cuba "Tampal teks" atau tambah SP satu per satu.', 'No codes like 1.1.1 were found. Try "Paste text" or add SP one by one.'))}</p>`, { ok: '' }); return 0; }
  // Fail PJPK: bahagian pertama PJ, kedua PK.
  const pecah = teka.nama.split(/ dan /i), namaBah = i => bahagian.length > 1 && pecah.length === bahagian.length ? pecah[i] : teka.nama;
  let jumlah = 0;
  for (const [i, b] of bahagian.entries()) jumlah += await semakBahagian(b, namaBah(i), teka.tahun || st.tahun || 1, fail, bahagian.length > 1 ? `${L('Bahagian', 'Part')} ${i + 1} ${L('daripada', 'of')} ${bahagian.length}, ${L('halaman ', 'page ')}${b.dari}–${b.hingga}` : '');
  return jumlah;
}
async function semakBahagian(b, nama, tahun, fail, label) {
  const cariS = n => senarai('subjek').find(s => s.nama.toLowerCase() === n.trim().toLowerCase());
  let ada = new Map(), subjek, th = tahun;
  const f = await dialog(`<div><h2>${L('Semak SP', 'Check SP')}</h2><p class="pudar">${h([fail, label].filter(Boolean).join(' · '))}</p></div>
    <div class="dua">${medan(L('Subjek (taip nama baharu untuk menambahnya)', 'Subject (type a new name to add it)'), `<input name="subjek" required value="${h(nama)}" list="dsub"><datalist id="dsub">${senarai('subjek').map(s => `<option>${h(s.nama)}</option>`).join('')}</datalist>`)}${medan(L('Tahun', 'Year'), `<select name="tahun">${pilih([1, 2, 3, 4, 5, 6].map(n => [n, L('Tahun ', 'Year ') + n]), tahun)}</select>`)}</div>
    <div id="cara"></div><div class="baris antara"><strong id="bilsp"></strong><span class="baris"><button type="button" class="btn kosong" id="semuaSp">${L('Pilih semua', 'Select all')}</button><button type="button" class="btn kosong" id="tiadaSp">${L('Kosongkan', 'Clear')}</button></span></div>
    <div>${b.sp.map((x, i) => `${i && noKem(b.sp[i - 1].kod) === noKem(x.kod) ? '' : `<div class="kemkepala">${noKem(x.kod)}.0 ${h(x.bidang)}</div>`}<div class="semak"><input type="checkbox" name="p" value="${i}" ${x.tiada ? '' : 'checked'} aria-label="${L('Ambil SP', 'Include SP')} ${h(x.kod)}"><b>${h(x.kod)}</b><div><textarea name="t${i}" rows="1" aria-label="${L('Teks SP', 'Text of SP')} ${h(x.kod)}">${h(x.teks)}</textarea><span class="pudar" data-i="${i}"></span></div></div>`).join('')}</div>`, {
    ok: L('Simpan SP', 'Save SP'), lebar: true, sedia: d => {
      const kira = () => { const n = $$('[name=p]:checked', d).length; $('#bilsp', d).textContent = `${n} ${L('daripada', 'of')} ${b.sp.length} ${L('SP dipilih', 'SP selected')}`; $('button[value=ok]', d).disabled = !n; };
      const banding = () => {
        subjek = cariS($('[name=subjek]', d).value); th = Number($('[name=tahun]', d).value);
        ada = new Map((subjek ? spUntuk(subjek.id, th) : []).map(x => [x.kod, x]));
        $$('[data-i]', d).forEach(el => { const x = b.sp[el.dataset.i], l = ada.get(x.kod); el.textContent = x.tiada ? L('Tiada standard pada tahun ini, tidak dipilih', 'No standard in this year, not selected') : l ? (l.teks === x.teks ? L('Sama seperti sekarang', 'Same as now') : L('Sekarang: ', 'Now: ') + l.teks) : x.beza ? `${L('Teks berbeza di halaman lain. Semak halaman', 'The text differs on another page. Check page')} ${x.hal}.` : ada.size ? L('SP baharu', 'New SP') : ''; });
        const ids = new Set([...ada.values()].map(x => x.id)), tp = senarai('tp', t => ids.has(t.spId) && t.nilai !== ''), dalam = tp.some(t => Number(ambil('kelas', ambil('murid', t.muridId)?.kelasId)?.sesi) >= sesi());
        const kod = new Set(b.sp.filter(x => !x.tiada).map(x => x.kod)), lebih = [...ada.values()].filter(x => !kod.has(x.kod)).length;
        $('#cara', d).innerHTML = !ada.size ? '' : `<div class="amaran borang"><strong>${ada.size} ${L('SP sudah ada untuk subjek dan tahun ini', 'SP already exist for this subject and year')}</strong>
          <label class="barisk"><input type="radio" name="cara" value="kemas" ${tp.length && !dalam ? '' : 'checked'}><span>${L('Kemas kini SP sedia ada. Semua TP kekal.', 'Update the existing SP. All TP are kept.')}</span></label>
          <label class="barisk"><input type="radio" name="cara" value="baharu" ${dalam ? 'disabled' : ''} ${tp.length && !dalam ? 'checked' : ''}><span>${L('DSKP baharu mulai sesi', 'New DSKP from session')} ${sesi()}. ${L('Sesi lama kekal dengan SP lama.', 'Earlier sessions keep the old SP.')}${dalam ? ` <span class="pudar">${L('Tidak boleh dipilih kerana TP sesi', 'Not available because TP for session')} ${sesi()} ${L('sudah direkod.', 'are already recorded.')}</span>` : ''}</span></label>
          ${lebih ? `<label class="barisk"><input type="checkbox" name="buang"><span>${L('Buang ', 'Remove ')}${lebih} ${L('SP lama yang tiada dalam DSKP ini. SP yang sudah ada TP dikekalkan.', 'old SP that are not in this DSKP. SP that already have TP are kept.')}</span></label>` : ''}</div>`;
      };
      d.addEventListener('change', e => { if (['subjek', 'tahun'].includes(e.target.name)) banding(); kira(); });
      $('#semuaSp', d).onclick = () => { $$('[name=p]', d).forEach(x => { x.checked = true; }); kira(); };
      $('#tiadaSp', d).onclick = () => { $$('[name=p]', d).forEach(x => { x.checked = false; }); kira(); };
      banding(); kira();
    },
  });
  if (!f) return 0;
  const n = f.get('subjek').trim(); if (!n) return 0;
  const s = cariS(n) || simpan('subjek', { nama: n })[0], baharu = f.get('cara') === 'baharu', pilihan = f.getAll('p').map(i => ({ x: b.sp[i], teks: f.get('t' + i).replace(/\s+/g, ' ').trim() }));
  if (baharu) simpan('sp', [...ada.values()].map(l => ({ id: l.id, tamat: sesi() - 1 })));
  else if (f.get('buang')) {
    const kod = new Set(pilihan.map(p => p.x.kod)), guna = new Set(senarai('tp', t => t.nilai !== '' || t.catatan).map(t => t.spId));
    padam('sp', [...ada.values()].filter(l => !kod.has(l.kod) && !guna.has(l.id)).map(l => l.id));
  }
  simpan('sp', pilihan.map(({ x, teks }) => ({ ...(baharu ? { mula: sesi() } : { id: ada.get(x.kod)?.id }), subjekId: s.id, tahun: th, kod: x.kod, teks, bidang: x.bidang || ada.get(x.kod)?.bidang || '' })));
  st.subjek = s.id; st.tahun = th; return pilihan.length;
}
async function bacaFail(file) {
  dialog(`<h2>${L('Membaca DSKP', 'Reading DSKP')}</h2><p>${h(file.name)}</p><p id="maju" class="pudar">${L('Membuka fail…', 'Opening file…')}</p><div class="bar"><i id="majubar" style="width:0"></i></div>`, { ok: '' });
  const d = dlg; let batal = false; const tutup = () => { batal = true; }; d.addEventListener('close', tutup, { once: true });
  try {
    const pdfjs = await import('../vendor/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
    return await bacaPdf(pdfjs, new Uint8Array(await file.arrayBuffer()), (n, j) => {
      if (batal) throw Error('batal');
      $('#maju', d).textContent = `${L('Halaman ', 'Page ')}${n} ${L('daripada', 'of')} ${j}`; $('#majubar', d).style.width = n / j * 100 + '%';
    });
  } catch (e) { if (batal) return null; console.error(e); return { gagal: true }; } finally { d.removeEventListener('close', tutup); if (d.open) d.close(); }
}
async function bacaBanyak(files) {
  let sp = 0; const gagal = [];
  for (const file of files) {
    const r = await bacaFail(file); if (!r) break;
    if (r.gagal) { gagal.push(file.name); continue; }
    sp += await semakSp(r.bahagian, tekaFail(file.name), file.name, r.adaTeks ? '' : L('PDF ini ialah gambar imbasan, jadi teksnya tidak boleh dibaca. Guna DSKP asal daripada KPM atau "Tampal teks".', 'This PDF is a scanned image, so its text cannot be read. Use the original DSKP from KPM or "Paste text".'));
  }
  lukis(); toast(gagal.length ? `${L('Tidak dapat dibaca:', 'Could not be read:')} ${gagal.join(', ')}. ${L('Pastikan ia PDF yang tidak berkunci.', 'Make sure it is a PDF without a password.')}` : sp ? `${sp} ${L('SP disimpan.', 'SP saved.')}` : L('Tiada SP disimpan.', 'No SP saved.'));
}

/* ---------- Murid ---------- */
function uraiNama(teks) {
  return teks.split(/\r?\n/).map(b => b.split('\t').map(x => x.trim()).filter(x => /\p{L}{2}/u.test(x)).sort((a, c) => c.length - a.length)[0] || '')
    .map(x => x.replace(/^\d+\s*[.)\-]?\s*/, '').replace(/\s+/g, ' ').trim().toUpperCase()).filter(x => x && !/^(NAMA|NAMA MURID|NAMA PENUH|NAME|FULL NAME|PUPIL NAME)$/.test(x))
    .map(nama => ({ nama, jantina: /\b(BINTI|BT|BTE|A\/P)\b/.test(nama) ? 'P' : /\b(BIN|B|A\/L)\b/.test(nama) ? 'L' : '' }));
}
// Banding senarai dengan kelas: sama, baharu, pernah keluar, berada di kelas lain, atau tiada lagi.
function bandingSenarai(kelasId, list) {
  const lihat = new Set(), aktif = new Set(muridKelas(kelasId).map(m => m.nama)), kelasS = new Map(kelasSesi().map(k => [k.id, k])), lain = senarai('murid', m => m.kelasId !== kelasId && !m.keluar && kelasS.has(m.kelasId)), kel = senarai('murid', m => m.keluar && kelasS.has(m.kelasId));
  const r = { sama: 0, baharu: [], balik: [], lain: [], tiada: [] };
  for (const m of list) {
    if (lihat.has(m.nama)) continue; lihat.add(m.nama);
    const k = kel.find(x => x.nama === m.nama), l = lain.find(x => x.nama === m.nama);
    if (aktif.has(m.nama)) r.sama++; else if (l) r.lain.push({ ...l, dari: kelasS.get(l.kelasId).nama }); else if (k) r.balik.push(k); else r.baharu.push(m);
  }
  r.tiada = muridKelas(kelasId).filter(m => !lihat.has(m.nama)); return r;
}
async function semakSenarai(kelasId, list, penuh) {
  const r = bandingSenarai(kelasId, list), tambah = m => m.map(x => ({ nama: x.nama, jantina: x.jantina, kelasId }));
  if (!penuh) r.tiada = [];
  // Senarai pertama atau murid baharu biasa: terus simpan tanpa soalan.
  if (!r.balik.length && !r.lain.length && !r.tiada.length) { simpan('murid', tambah(r.baharu)); lukis(); return toast(r.baharu.length ? `${r.baharu.length} ${L('murid ditambah.', 'pupils added.')}` : L('Tiada perubahan. Semua nama sudah ada.', 'No changes. All names are already there.')); }
  const kump = (tajuk, nota, nama, arr, tanda, extra = () => '') => arr.length ? `<div class="kumpulan"><strong>${tajuk} (${arr.length})</strong><p class="pudar">${nota}</p>${arr.map((m, i) => `<label class="barisk"><input type="checkbox" name="${nama}" value="${m.id || i}" ${tanda ? 'checked' : ''}><span>${h(m.nama)}${extra(m)}</span></label>`).join('')}</div>` : '';
  const f = await dialog(`<div><h2>${L('Semak perubahan', 'Check changes for')} ${h(ambil('kelas', kelasId).nama)}</h2><p class="pudar">${r.sama} ${L('murid tidak berubah.', 'pupils unchanged.')}</p></div>${kump(L('Murid baharu', 'New pupils'), L('Akan ditambah.', 'Will be added.'), 'baharu', r.baharu, true)}${kump(L('Pernah pindah keluar', 'Transferred out earlier'), L('Dimasukkan semula bersama rekod lama.', 'Brought back with their old records.'), 'balik', r.balik, true)}${kump(L('Ada di kelas lain', 'In another class'), L('Dipindahkan ke kelas ini bersama rekodnya. Nyahtanda jika orang berbeza dengan nama sama.', 'Moved to this class with their records. Untick if it is a different person with the same name.'), 'lain', r.lain, true, m => ` <span class="pudar"${L('>dari ', '>from ')}${h(m.dari)}</span>`)}${kump(L('Tiada dalam senarai baharu', 'Not in the new list'), L('Tanda mereka yang sudah pindah keluar. Rekod kekal. Jika ejaan nama sahaja berubah, sunting nama itu, jangan tandakan di sini.', 'Tick those who have transferred out. Records are kept. If only the spelling changed, edit the name instead of ticking it here.'), 'tiada', r.tiada, false)}`, { ok: L('Simpan perubahan', 'Save changes'), lebar: true });
  if (!f) return; const ada = (n, x) => f.getAll(n).includes(String(x));
  simpan('murid', tambah([...r.baharu.filter((_, i) => ada('baharu', i)), ...r.lain.filter(m => !ada('lain', m.id))]));
  simpan('murid', [...r.balik.filter(m => ada('balik', m.id)), ...r.lain.filter(m => ada('lain', m.id))].map(m => ({ id: m.id, kelasId, keluar: '' })));
  simpan('murid', r.tiada.filter(m => ada('tiada', m.id)).map(m => ({ id: m.id, keluar: hariIni() }))); lukis(); toast(L('Senarai murid dikemas kini.', 'Pupil list updated.'));
}
function uraiPukal(teks) {
  const kelas = new Map(), salah = [];
  for (const b of teks.split(/\r?\n/)) {
    if (!b.trim() || /^\W*(bil|no|nama)\b/i.test(b)) continue;
    const sel = b.split(/[\t;,]/).map(x => x.trim()).filter(Boolean), i = sel.findLastIndex(x => /^[1-6]\s*[A-Z][\w\s-]*$/i.test(x)), nama = uraiNama(sel.filter((_, j) => j !== i).join('\t'))[0];
    if (i < 0 || !nama) { salah.push(b.trim()); continue; }
    const k = sel[i].toUpperCase().replace(/^(\d)\s*/, '$1 '); if (!kelas.has(k)) kelas.set(k, []); kelas.get(k).push(nama);
  }
  return { kelas, salah };
}
const muatTurun = (nama, isi, jenis) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([isi], { type: jenis })); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

/* ---------- Tindakan ---------- */
const TINDAKAN = {
  bahasa() { tukarBahasa(); JENIS = buatJenis(); NAV = buatNav(); $('#toast').classList.remove('buka'); lukis(); $('[data-a=bahasa]').focus(); },
  segerak: () => jalanSegerak(true), putus() { drive.putus(); akaunDisahkan = false; pilihAkaun = true; keadaan = ''; lukis(); },
  graf(b) {
    const k = b.dataset.k, lain = k === 'kelas' ? 'subjek' : 'kelas', id = b.dataset.id, list = senaraiAjar(); graf[k] = id || null;
    if (id && graf[lain] && !list.some(a => a[k + 'Id'] === id && a[lain + 'Id'] === graf[lain])) graf[lain] = null;
    for (const x of ['kelas', 'subjek']) lokal.set('graf-' + x, graf[x]);
    const gulung = $$('.grafpil').map(e => e.scrollLeft); $('#graf').innerHTML = grafUtama(list); $$('.grafpil').forEach((e, i) => { e.scrollLeft = gulung[i]; });
    $(`#graf [data-k=${k}][aria-pressed=true]`).focus({ preventScroll: true });
  },
  bukaAjar(b) { st.ajar = b.dataset.id; lokal.set('ajar', st.ajar); },
  jenis(b) { st.jenis = b.dataset.v; lokal.set('jenis', st.jenis); st.baruIsi = null; lukis(); $(`[data-a=jenis][data-v=${st.jenis}]`)?.focus({ preventScroll: true }); },
  sambung(b) { st.ajar = b.dataset.id; lokal.set('ajar', st.ajar); st.sp[st.ajar] = b.dataset.s; st.jenis = 'PBD'; lokal.set('jenis', 'PBD'); location.hash = '#/rekod'; },
  tarikh(b) { const n = Number(b.dataset.v); st.tarikh = n ? anjakHari(n) : null; lukis(); },
  tarikhSemua() {
    const a = ajarKini(), sp = ambil('sp', st.sp[a.id]), tk = tarikhTp(), lama = tarikhLain(muridAjar(a), sp, tk).map(r => ({ id: r.id, tarikh: r.tarikh }));
    simpan('tp', lama.map(r => ({ id: r.id, tarikh: tk }))); lukis(); toast(`${L('Tarikh ', 'Date of ')}${lama.length} ${L('TP ditukar.', 'TP changed.')}`, L('Buat asal', 'Undo'), () => { simpan('tp', lama); lukis(); });
  },
  th(b) { const row = b.closest('.murid'); setMarkah(row, b.getAttribute('aria-pressed') === 'true' ? '' : 'TH'); },
  async tampalMarkah() {
    const a = ajarKini(), j = st.jenis, murid = muridAjar(a), f = await dialog(`<h2>${L('Tampal markah', 'Paste marks')}</h2><p class="pudar">${L('Salin lajur nama dan markah dari Excel. Boleh juga tampal', 'Copy the name and mark columns from Excel. You can also paste just')} ${murid.length} ${L('markah sahaja, ikut susunan nama dalam EZ-PBD.', 'marks, in the same order as the names in EZ-PBD.')}</p>${medan(L('Nama dan markah', 'Names and marks'), '<textarea name="t" rows="10" required autofocus placeholder="Ahmad bin Ali&#9;78&#10;Siti binti Abu&#9;TH"></textarea>')}<div id="hsl" class="pudar"></div>`, { ok: L('Simpan markah', 'Save marks'), lebar: true, sedia: d => { const k = () => { const r = uraiMarkah($('textarea', d).value, murid); $('button[value=ok]', d).disabled = !r.padan.size; $('#hsl', d).innerHTML = $('textarea', d).value.trim() ? `${r.padan.size} ${L('markah dikenal pasti', 'marks recognised')}${r.ikut ? L(', ikut susunan nama', ', in name order') : ''}.${r.salah.length ? `<p class="amaran">${r.salah.length} ${L('baris tidak sepadan dan akan dilangkau:', 'lines do not match and will be skipped:')} ${r.salah.slice(0, 4).map(h).join('; ')}</p>` : ''}` : ''; }; $('textarea', d).oninput = k; k(); } });
    if (!f) return; const r = uraiMarkah(f.get('t'), murid), asal = [...r.padan.keys()].map(m => ({ id: ujianId(m, a.subjekId, j), nilai: markah(m, a.subjekId, j) })), tk = tarikhUjian(a, j);
    simpan('ujian', [...r.padan].map(([m, nilai]) => ({ id: ujianId(m, a.subjekId, j), muridId: m, subjekId: a.subjekId, jenis: j, nilai, tarikh: tk }))); lukis(); toast(`${r.padan.size} ${L('markah disimpan.', 'marks saved.')}`, L('Buat asal', 'Undo'), () => { simpan('ujian', asal); lukis(); });
  },
  tp: b => setTp(b, b.dataset.v),
  spGerak(b) { const a = ajarKini(), s = spAjar(a), i = s.findIndex(x => x.id === st.sp[a.id]); st.sp[a.id] = s[i + Number(b.dataset.g)]?.id || st.sp[a.id]; st.baruIsi = null; lukis(); },
  tapis(b) { st.tapis = b.dataset.v; st.baruIsi = null; lukis(); },
  // Isi banyak SP: satu TP keseluruhan bagi setiap murid, kemudian sama atau rawak bagi semua SP yang dipilih.
  async isiBanyak() {
    const a = ajarKini(), sps = spAjar(a), murid = muridAjar(a), TP = [1, 2, 3, 4, 5, 6, 'TD'], tk = tarikhTp();
    const kump = ikutKem(sps);
    const pilTp = (nama, label, kini) => `<div class="tps" role="radiogroup" aria-label="${h(label)}">${TP.map(n => `<label class="tp v${n}" ${n === 'TD' ? `title="${L('Tidak ditaksir', 'Not assessed')}"` : ''}><input type="radio" name="${nama}" value="${n}" ${String(kini) === String(n) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>`;
    let pra = { sp: new Set([st.sp[a.id]]), tp: {}, cara: 'rawak', ganti: false };
    for (;;) {
      const sel = (m, s, ganti) => ganti || tpNilai(m, s) === '';
      const f = await dialog(`<div><h2>${L('Isi banyak SP', 'Fill several SP')}</h2><p class="pudar">${h(a.kelas.nama)} · ${h(a.subjek.nama)}. ${L('Tarikh:', 'Date:')} <strong>${tarikhMs(tk)}</strong></p></div>
        <fieldset><legend>${L('1. Pilih SP', '1. Choose SP')}</legend><div class="pil"><button type="button" id="spSemua">${L('Pilih semua', 'Select all')}</button><button type="button" id="spTiada">${L('Kosongkan', 'Clear')}</button>${kump.length > 1 ? kump.map(k => `<button type="button" data-k="${h(k.no)}">${h(k.tajuk)} (${k.sp.length})</button>`).join('') : ''}</div>
          <div class="spsenarai">${kump.map(k => `<div class="kemkepala">${h(k.tajuk)}</div>` + k.sp.map(s => `<label class="semak"><input type="checkbox" name="s" value="${s.id}" data-k="${h(s.kod.split('.')[0])}" ${pra.sp.has(s.id) ? 'checked' : ''}><b>${h(s.kod)}</b><span>${h(s.teks)} <span class="pudar">(${murid.filter(m => tpNilai(m.id, s.id) === '').length}${L(' kosong)', ' blank)')}</span></span></label>`).join('')).join('')}</div></fieldset>
        <fieldset><legend>${L('2. Cara isi', '2. How to fill')}</legend>
          <label class="barisk"><input type="radio" name="cara" value="rawak" ${pra.cara === 'rawak' ? 'checked' : ''}><span><strong>${L('Agih rawak', 'Spread randomly')}</strong><br><span class="pudar">${L('TP setiap SP berbeza sedikit, tetapi puratanya sama dengan TP keseluruhan. Cikgu semak sebelum simpan.', 'TP vary slightly between SP, but average to the overall TP. You check them before saving.')}</span></span></label>
          <label class="barisk"><input type="radio" name="cara" value="sama" ${pra.cara === 'sama' ? 'checked' : ''}><span><strong>${L('Sama untuk semua SP', 'Same for every SP')}</strong></span></label>
          <label class="barisk"><input type="checkbox" name="ganti" ${pra.ganti ? 'checked' : ''}><span>${L('Ganti juga TP yang sudah direkod', 'Also replace TP already recorded')}</span></label></fieldset>
        <fieldset><legend>${L('3. TP keseluruhan murid', '3. Overall TP for each pupil')}</legend><div class="murid pk semua"><strong class="nama">${L('Semua murid', 'All pupils')}</strong>${pilTp('semua', L('Semua murid', 'All pupils'))}</div>${murid.map((m, i) => `<div class="murid pk"><span class="nama"><span class="no">${i + 1}</span> ${namaIkon(m)}</span>${pilTp('m' + m.id, m.nama, pra.tp[m.id])}</div>`).join('')}</fieldset><strong id="bilisi" aria-live="polite"></strong>`, { ok: L('Seterusnya', 'Next'), lebar: true, sedia: d => {
          const kira = () => {
            const ps = $$('[name=s]:checked', d).map(x => x.value), g = $('[name=ganti]', d).checked, ms = murid.filter(m => $(`[name=m${m.id}]:checked`, d)), n = ms.reduce((n, m) => n + ps.filter(s => sel(m.id, s, g)).length, 0);
            $('#bilisi', d).textContent = satu(`${ms.length}${L(' murid', ' pupils')} × ${ps.length} SP: ${n} ${L('TP akan diisi', 'TP will be filled')}`); $('button[value=ok]', d).disabled = !n;
          };
          d.onchange = e => { if (e.target.name === 'semua') murid.forEach(m => { $(`[name=m${m.id}][value="${e.target.value}"]`, d).checked = true; }); else if (/^m/.test(e.target.name)) $$('[name=semua]', d).forEach(x => { x.checked = false; }); kira(); };
          const tanda = (x, v) => { x.forEach(c => { c.checked = v; }); kira(); };
          $('#spSemua', d).onclick = () => tanda($$('[name=s]', d), true); $('#spTiada', d).onclick = () => tanda($$('[name=s]', d), false);
          $$('button[data-k]', d).forEach(b => { b.onclick = () => { const x = $$(`[name=s][data-k="${b.dataset.k}"]`, d); tanda(x, !x.every(c => c.checked)); }; }); kira();
        } });
      if (!f) return;
      pra = { sp: new Set(f.getAll('s')), tp: Object.fromEntries(murid.map(m => [m.id, f.get('m' + m.id)]).filter(x => x[1])), cara: f.get('cara'), ganti: f.has('ganti') };
      const spPilih = sps.filter(s => pra.sp.has(s.id)), ms = murid.filter(m => pra.tp[m.id]), isi = new Map();
      const jana = () => { isi.clear(); for (const m of ms) { const t = pra.tp[m.id], sasar = spPilih.filter(s => sel(m.id, s.id, pra.ganti)), v = t === 'TD' ? sasar.map(() => 'TD') : pra.cara === 'sama' ? sasar.map(() => Number(t)) : agihTp(Number(t), sasar.length); sasar.forEach((s, i) => isi.set(tpId(m.id, s.id), v[i])); } };
      jana();
      if (pra.cara === 'rawak') {
        // Purata dikira daripada semua SP, termasuk TP lama, kerana itulah yang menentukan cadangan TP akhir.
        const pur = m => { const v = sps.map(s => isi.get(tpId(m.id, s.id)) ?? tpNilai(m.id, s.id)).filter(x => x !== '' && x !== 'TD').map(Number), p = v.length ? v.reduce((x, y) => x + y, 0) / v.length : null, beza = pra.tp[m.id] !== 'TD' && cadang(p) !== Number(pra.tp[m.id]); return `${lencana(cadang(p))}${p == null ? '' : ` ${p.toFixed(1)}`}${beza ? `<small>${L('sasaran', 'target')} TP${h(pra.tp[m.id])}</small>` : ''}`; };
        const jadual = () => `<table><thead><tr><th></th><th></th>${ikutKem(spPilih).map(k => `<th class="kemth" colspan="${k.sp.length}">${h(k.sp.length > 1 ? k.tajuk : k.no + '.0')}</th>`).join('')}</tr><tr><th>${L('Murid', 'Pupil')}</th><th>${L('Purata', 'Average')}</th>${spPilih.map(s => `<th title="${h(s.teks)}">${h(s.kod)}</th>`).join('')}</tr></thead><tbody>${ms.map(m => `<tr data-m="${m.id}"><th scope="row">${namaIkon(m)}</th><td class="pur">${pur(m)}</td>${spPilih.map(s => { const id = tpId(m.id, s.id), v = isi.get(id); return v == null ? `<td><span class="lama" title="${L('Sudah direkod', 'Already recorded')}">${h(tpNilai(m.id, s.id))}</span></td>` : `<td><button type="button" class="tp v${v}" aria-pressed="true" data-id="${id}" aria-label="SP ${h(s.kod)}, TP ${v}">${v}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
        const g = await dialog(`<div class="baris antara"><h2>${L('Semak agihan', 'Check the spread')}</h2><button type="button" class="btn" id="acak">${L('Rawak semula', 'Shuffle again')}</button></div><p class="pudar">${L('Ini anggaran daripada TP keseluruhan, bukan hasil taksiran setiap SP. Tekan mana-mana TP untuk mengubahnya supaya sepadan dengan pencapaian murid. TP kelabu sudah direkod dan tidak berubah.', 'These are estimates from the overall TP, not assessed results for each SP. Tap any TP to change it to match what the pupil can do. Grey TP are already recorded and will not change.')}</p><div class="jad agih">${jadual()}</div><div><button class="btn kosong" value="kembali" formnovalidate>${ik('kiri')} ${L('Kembali', 'Back')}</button></div>`, { ok: `${L('Simpan', 'Save')} ${isi.size} TP`, lebar: true, sedia: d => {
          $('#acak', d).onclick = () => { jana(); $('.agih', d).innerHTML = jadual(); };
          $('.agih', d).onclick = e => { const b = e.target.closest('.tp'); if (!b) return; const id = b.dataset.id, v = TP[(TP.findIndex(x => x === isi.get(id)) + 1) % TP.length]; isi.set(id, v); b.className = 'tp v' + v; b.textContent = v; b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/TP \w+$/, 'TP ' + v)); const tr = b.closest('tr'); $('.pur', tr).innerHTML = pur(ambil('murid', tr.dataset.m)); };
        } });
        if (dlg.returnValue === 'kembali') continue; if (!g) return;
      }
      const lama = [...isi.keys()].map(id => ({ id, nilai: ambil('tp', id)?.nilai ?? '', tarikh: ambil('tp', id)?.tarikh ?? '' }));
      simpan('tp', ms.flatMap(m => spPilih.filter(s => isi.has(tpId(m.id, s.id))).map(s => { const id = tpId(m.id, s.id); return { id, muridId: m.id, spId: s.id, nilai: isi.get(id), tarikh: tk, catatan: ambil('tp', id)?.catatan || '' }; })));
      st.baruIsi = null; lukis(); raikan(isi.size, L('TP diisi', 'TP filled')); toast(`${isi.size} ${L('TP diisi.', 'TP filled.')}`, L('Buat asal', 'Undo'), () => { simpan('tp', lama); lukis(); }); return;
    }
  },
  jantina(b) { const m = ambil('murid', b.dataset.id); simpan('murid', { id: m.id, jantina: m.jantina === 'L' ? 'P' : 'L' }); lukis(); $(`[data-a=jantina][data-id="${m.id}"]`)?.focus({ preventScroll: true }); },
  sahSemua() {
    const a = ajarKini(), sps = spAjar(a), rows = muridAjar(a).filter(m => !ambil('tahunan', `${m.id}.${a.subjekId}`)?.nilai).map(m => ({ id: `${m.id}.${a.subjekId}`, muridId: m.id, subjekId: a.subjekId, nilai: cadang(purata(m.id, sps).avg) })).filter(r => r.nilai);
    simpan('tahunan', rows); lukis(); toast(`${rows.length} ${L('TP akhir disahkan.', 'final TP confirmed.')}`, L('Buat asal', 'Undo'), () => { simpan('tahunan', rows.map(r => ({ id: r.id, nilai: '' }))); lukis(); });
  },
  csv() {
    const a = ajarKini(), sps = spAjar(a), q = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
    const rows = [[L('Bil', 'No.'), L('Nama', 'Name'), L('Jantina', 'Gender'), ...sps.map(s => 'SP ' + s.kod), L('Purata', 'Average'), L('Cadangan', 'Suggested'), L('TP akhir', 'Final TP'), 'UPSA', L('Gred UPSA', 'UPSA grade'), 'UASA', L('Gred UASA', 'UASA grade'), L('Ulasan', 'Comments')], ...muridAjar(a).map((m, i) => { const p = purata(m.id, sps); return [i + 1, m.nama, teksJantina(m.jantina), ...sps.map(s => tpNilai(m.id, s.id)), p.avg?.toFixed(2), cadang(p.avg), ambil('tahunan', `${m.id}.${a.subjekId}`)?.nilai, ...['UPSA', 'UASA'].flatMap(j => { const v = markah(m.id, a.subjekId, j); return [v, gred(v)]; }), sps.map(s => [s.kod, ambil('tp', tpId(m.id, s.id))?.catatan]).filter(x => x[1]).map(x => x.join(': ')).join(' | ')]; })];
    muatTurun(`PBD ${a.kelas.nama} ${a.subjek.nama} ${sesi()}.csv`, '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n'), 'text/csv');
  },
  tok(b) { const id = b.dataset.id; st.tok.has(id) ? st.tok.delete(id) : st.tok.add(id); b.setAttribute('aria-pressed', st.tok.has(id)); $('#tokbar').innerHTML = tokBar(); },
  tokSemua() { const m = muridKelas(st.kelasTok); st.tok = st.tok.size === m.length ? new Set() : new Set(m.map(x => x.id)); lukis(); },
  async tokBeri(b) {
    const n = Number(b.dataset.n), p = Math.sign(n), ids = [...st.tok]; let sebab = st.sebab[p]; if (!ids.length) return;
    if (sebab === '*') { const f = await dialog(`<h2>${namaTok(n)} ${tanda(n)}</h2>${medan(L('Sebab', 'Reason'), '<input name="s" maxlength="80" autofocus>')}`, { ok: L('Beri token', 'Give tokens') }); if (!f) return; sebab = f.get('s').trim(); }
    const rows = simpan('token', ids.map(muridId => ({ muridId, nilai: n, sebab, tarikh: hariIni() })));
    st.tok.clear(); st.sebab = { 1: '', '-1': '' }; lukis(); raikan(tanda(n), namaTok(n), n < 0);
    toast(`${tanda(n)} ${L('token untuk', n === 1 || n === -1 ? 'token for' : 'tokens for')} ${rows.length}${L(' murid', ' pupils')}.`, L('Buat asal', 'Undo'), () => { padam('token', rows.map(r => r.id)); lukis(); });
  },
  cetak: () => print(),
  tokPadam(b) { const r = ambil('token', b.dataset.id); padam('token', r.id); lukis(); toast(L('Token dipadam.', 'Token deleted.'), L('Buat asal', 'Undo'), () => { simpan('token', { ...r, d: 0 }); lukis(); }); },
  async kelasEdit(b) {
    const k = b.dataset.id ? ambil('kelas', b.dataset.id) : null;
    const f = await dialog(`<h2>${k ? L('Sunting kelas', 'Edit class') : L('Tambah kelas', 'Add class')}</h2>${medan(L('Nama kelas', 'Class name'), `<input name="nama" required value="${h(k?.nama)}" placeholder="5 BIJAK" autofocus>`)}${medan(L('Tahun', 'Year'), `<select name="tahun">${pilih([1, 2, 3, 4, 5, 6].map(n => [n, L('Tahun ', 'Year ') + n]), k?.tahun || 1)}</select>`)}`, {
      sedia: d => { if (!k) $('[name=nama]', d).oninput = e => { const n = e.target.value.trim()[0]; if (n >= '1' && n <= '6') $('[name=tahun]', d).value = n; }; } });
    if (!f || !f.get('nama').trim()) return; const [r] = simpan('kelas', { id: k?.id, nama: f.get('nama').trim().toUpperCase(), tahun: Number(f.get('tahun')), sesi: k?.sesi || sesi() });
    if (k) lukis(); else location.hash = '#/kelas/' + r.id;
  },
  async kelasPadam(b) { const k = ambil('kelas', b.dataset.id); if (await pasti(`${L('Padam ', 'Delete ')}${k.nama}?`, `${muridKelas(k.id).length} ${L('murid bersama semua TP dan token mereka akan dipadam, termasuk dalam Drive.', 'pupils and all their TP and tokens will be deleted, including in Drive.')}`)) { padam('kelas', k.id); location.hash = '#/kelas'; } },
  async muridSatu(b) {
    const f = await dialog(`<h2>${L('Tambah seorang murid', 'Add one pupil')}</h2>${medan(L('Nama', 'Name'), '<input name="nama" required autofocus>')}${medan(L('Jantina', 'Gender'), `<select name="j">${pilih([['', L('Ikut nama (BIN atau BINTI)', 'From the name (BIN or BINTI)')], ['L', L('Lelaki', 'Male')], ['P', L('Perempuan', 'Female')]], '')}</select>`)}`, { ok: L('Seterusnya', 'Next') });
    const m = f && uraiNama(f.get('nama'))[0]; if (m) await semakSenarai(b.dataset.id, [{ ...m, jantina: f.get('j') || m.jantina }], false);
  },
  async muridTampal(b) {
    const f = await dialog(`<h2>${L('Tampal senarai nama', 'Paste name list')}</h2><p class="pudar">${L('Tampal senarai terkini kelas ini. EZ-PBD akan menunjukkan murid baharu dan murid yang tiada lagi sebelum menukar apa-apa.', 'Paste the latest list for this class. EZ-PBD shows new pupils and those no longer listed before changing anything.')}</p>${medan(L('Satu nama setiap baris. Boleh salin terus dari Excel.', 'One name per line. You can copy straight from Excel.'), '<textarea name="n" rows="10" required autofocus placeholder="Ahmad bin Ali&#10;Siti binti Abu"></textarea>')}<p class="pudar" id="biln">${L('Jantina dicadangkan daripada BIN atau BINTI. Nombor IC tidak perlu.', 'Gender is suggested from BIN or BINTI. IC numbers are not needed.')}</p>`, { ok: L('Seterusnya', 'Next'), sedia: d => { $('textarea', d).oninput = e => { $('#biln', d).textContent = `${uraiNama(e.target.value).length} ${L('nama dikesan', 'names detected')}`; }; } });
    if (f) await semakSenarai(b.dataset.id, uraiNama(f.get('n')), true);
  },
  async pukal() {
    const f = await dialog(`<h2>${L('Tambah banyak kelas sekaligus', 'Add several classes at once')}</h2><p class="pudar">${L('Salin dua lajur dari Excel: nama murid dan kelas. Kelas yang belum ada akan dicipta untuk sesi', 'Copy two columns from Excel: pupil name and class. Missing classes will be created for session')} ${sesi()}.</p>${medan(L('Nama dan kelas', 'Names and classes'), '<textarea name="n" rows="12" required autofocus placeholder="Ahmad bin Ali&#9;5 BIJAK&#10;Siti binti Abu&#9;6 BESTARI"></textarea>')}<div id="biln" class="pudar">${L('Pisahkan nama dan kelas dengan Tab, koma atau koma bertitik.', 'Separate the name and class with a Tab, comma or semicolon.')}</div>`, { ok: L('Tambah', 'Add'), lebar: true, sedia: d => { const k = () => { const { kelas, salah } = uraiPukal($('textarea', d).value); $('button[value=ok]', d).disabled = !kelas.size; if (kelas.size || salah.length) $('#biln', d).innerHTML = [...kelas].map(([n, m]) => `${h(n)}: ${m.length}${L(' murid', ' pupils')}`).join('<br>') + (salah.length ? `<p class="amaran">${salah.length} ${L('baris tiada kelas dan akan dilangkau, contohnya:', 'lines have no class and will be skipped, for example:')} ${h(salah[0])}</p>` : ''); }; $('textarea', d).oninput = k; k(); } });
    if (!f) return; let baru = 0, sama = 0; const lain = [];
    for (const [nama, murid] of uraiPukal(f.get('n')).kelas) {
      const k = kelasSesi().find(k => k.nama === nama) || simpan('kelas', { nama, tahun: Number(nama[0]), sesi: sesi() })[0], r = bandingSenarai(k.id, murid);
      simpan('murid', r.baharu.map(m => ({ ...m, kelasId: k.id }))); baru += r.baharu.length; sama += r.sama; lain.push(...r.balik, ...r.lain);
    }
    lukis(); toast(`${baru} ${L('murid ditambah,', 'pupils added,')} ${sama} ${L('sudah ada.', 'already there.')}${lain.length ? ` ${lain.length} ${L('nama dilangkau kerana ada di kelas lain atau sudah pindah keluar:', 'names skipped because they are in another class or have transferred out:')} ${lain.slice(0, 3).map(m => m.nama).join(', ')}` : ''}`);
  },
  async muridPindah() {
    const ids = [...st.pilihM], kini = laluan()[1], ks = kelasSesi().filter(k => k.id !== kini); if (!ks.length) return toast(L('Tambah kelas tujuan dahulu.', 'Add the destination class first.'));
    const f = await dialog(`<h2>${L('Pindahkan ', 'Move ')}${ids.length}${L(' murid', ' pupils')}</h2>${medan(L('Ke kelas', 'To class'), `<select name="k">${pilih(ks.map(k => [k.id, k.nama]))}</select>`)}<p class="pudar">${L('Semua TP dan token mereka ikut bersama.', 'All their TP and tokens go with them.')}</p>`, { ok: L('Pindahkan', 'Move') });
    if (!f) return; simpan('murid', ids.map(id => ({ id, kelasId: f.get('k') }))); st.pilihM.clear(); lukis();
    toast(`${ids.length} ${L('murid dipindahkan ke', 'pupils moved to')} ${ambil('kelas', f.get('k')).nama}.`, L('Buat asal', 'Undo'), () => { simpan('murid', ids.map(id => ({ id, kelasId: kini }))); lukis(); });
  },
  muridKeluar() { const ids = [...st.pilihM]; simpan('murid', ids.map(id => ({ id, keluar: hariIni() }))); st.pilihM.clear(); lukis(); toast(`${ids.length} ${L('murid ditandakan pindah keluar. Rekod kekal.', 'pupils marked as transferred out. Records are kept.')}`, L('Buat asal', 'Undo'), () => { simpan('murid', ids.map(id => ({ id, keluar: '' }))); lukis(); }); },
  muridBalik(b) { simpan('murid', { id: b.dataset.id, keluar: '' }); lukis(); toast(L('Murid dimasukkan semula bersama rekod lamanya.', 'Pupil brought back with their old records.')); },
  async muridPadam() { const ids = [...st.pilihM]; if (!await pasti(`${L('Padam ', 'Delete ')}${ids.length}${L(' murid?', ' pupils?')}`, L('Semua TP, TP akhir dan token mereka akan dipadam, termasuk dalam Drive. Jika murid berpindah sekolah, guna "Pindah keluar" supaya rekod kekal.', 'All their TP, final TP and tokens will be deleted, including in Drive. If a pupil changed school, use "Transfer out" to keep the records.'))) return; padam('murid', ids); st.pilihM.clear(); lukis(); },
  async sesiBaharu() {
    const lama = sesi(), baru = lama + 1, ks = kelasSesi(); if (!ks.length) return toast(`${L('Belum ada kelas dalam sesi', 'No classes yet in session')} ${lama}.`);
    const naik = k => k.nama.replace(/^\d/, n => Math.min(6, Number(n) + 1)), sedia = new Set(senarai('kelas', k => Number(k.sesi) === baru).map(k => k.nama));
    const f = await dialog(`<div><h2>${L('Mulakan sesi', 'Start session')} ${baru}</h2><p class="pudar"${L('>Sesi ', '>Session ')}${lama} ${L('kekal dan boleh dilihat semula di Tetapan. TP bermula kosong untuk sesi baharu.', 'is kept and can be opened again in Settings. TP start blank in the new session.')}</p></div>
      <div>${ks.map(k => { const tamat = Number(k.tahun) >= 6, ada = sedia.has(naik(k)); return `<div class="kumpulan baris" style="padding-bottom:12px"><label class="barisk tumbuh"><input type="checkbox" name="k" value="${k.id}" ${tamat || ada ? '' : 'checked'} ${tamat ? 'disabled' : ''}><span><strong>${h(k.nama)}</strong><br><span class="pudar">${muridKelas(k.id).length}${L(' murid', ' pupils')}${tamat ? (' · ' + L('tamat Tahun 6', 'finished Year 6')) : ada ? (' · ' + L('kelas itu sudah ada', 'that class already exists')) : ''}</span></span></label>${tamat ? '' : `<input name="n${k.id}" value="${h(naik(k))}" aria-label="${L('Nama baharu ', 'New name for ')}${h(k.nama)}" style="width:170px">`}</div>`; }).join('')}</div>
      <label class="barisk"><input type="checkbox" name="murid" checked><span>${L('Bawa nama murid. Susunan kelas boleh diubah selepas ini.', 'Bring the pupil names. You can rearrange classes later.')}</span></label><label class="barisk"><input type="checkbox" name="ajar" checked><span>${L('Kekalkan subjek yang saya ajar di setiap kelas', 'Keep the subjects I teach in each class')}</span></label>`, { ok: `${L('Mulakan sesi', 'Start session')} ${baru}`, lebar: true });
    if (!f) return; const sudah = new Set(senarai('murid', m => m.asal && Number(ambil('kelas', m.kelasId)?.sesi) === baru).map(m => m.asal)); let nm = 0;
    for (const id of f.getAll('k')) {
      const k = ambil('kelas', id), nama = (f.get('n' + id) || naik(k)).trim().toUpperCase();
      const kb = senarai('kelas', x => Number(x.sesi) === baru && x.nama === nama)[0] || simpan('kelas', { nama, tahun: Number(nama.match(/^[1-6]/)?.[0]) || Math.min(6, Number(k.tahun) + 1), sesi: baru })[0];
      if (f.get('ajar')) simpan('ajar', senarai('ajar', a => a.kelasId === id).map(a => ({ id: `${kb.id}.${a.subjekId}`, kelasId: kb.id, subjekId: a.subjekId, d: 0 })));
      if (f.get('murid')) nm += simpan('murid', muridKelas(id).filter(m => !sudah.has(m.id)).map(m => ({ nama: m.nama, jantina: m.jantina, kelasId: kb.id, asal: m.id }))).length;
    }
    simpan('tetapan', { id: 'sesi', nilai: baru }); location.hash = '#/kelas'; lukis(); toast(`${L('Sesi ', 'Session ')}${baru} ${L('dimulakan dengan', 'started with')} ${kelasSesi().length}${L(' kelas dan ', ' classes and ')}${nm}${L(' murid', ' pupils')}.`);
  },
  async muridEdit(b) {
    const m = ambil('murid', b.dataset.id), aj = senaraiAjar().filter(a => a.kelasId === m.kelasId), kec = new Set(senarai('kecuali', x => x.muridId === m.id).map(x => x.ajarId));
    const lama = []; for (let x = m.asal && ambil('murid', m.asal), n = 0; x && n < 8; x = x.asal && ambil('murid', x.asal), n++) { const k = ambil('kelas', x.kelasId), t = senarai('tahunan', t => t.muridId === x.id && t.nilai); lama.push(`<div class="butir"><span class="tumbuh">${h(k?.sesi)} · ${h(k?.nama)}<br><span class="pudar">${t.map(t => `${h(ambil('subjek', t.subjekId)?.nama)} TP${h(t.nilai)}`).join(', ') || L('Tiada TP akhir', 'No final TP')}</span></span></div>`); }
    const f = await dialog(`<h2>${L('Sunting murid', 'Edit pupil')}</h2>${medan(L('Nama', 'Name'), `<input name="nama" required value="${h(m.nama)}">`)}<div class="dua">${medan(L('Jantina', 'Gender'), `<select name="j">${pilih([['', L('Belum ditetapkan', 'Not set')], ['L', L('Lelaki', 'Male')], ['P', L('Perempuan', 'Female')]], m.jantina)}</select>`)}${medan(L('Kelas', 'Class'), `<select name="k">${pilih(kelasSesi().map(k => [k.id, k.nama]), m.kelasId)}</select>`)}</div>${aj.length ? `<div><strong>${L('Subjek yang diikuti', 'Subjects taken')}</strong>${aj.map(a => `<label class="barisk"><input type="checkbox" name="a" value="${a.id}" ${kec.has(a.id) ? '' : 'checked'}>${h(a.subjek.nama)}</label>`).join('')}</div>` : ''}${lama.length ? `<div><strong>${L('Tahun sebelumnya', 'Earlier years')}</strong>${lama.join('')}</div>` : ''}<div class="baris"><button class="btn" value="keluar" formnovalidate>${L('Pindah keluar', 'Transfer out')}</button><button class="btn kosong bahaya" value="padam" formnovalidate>${L('Padam', 'Delete')}</button></div>`);
    if (dlg.returnValue === 'keluar') { st.pilihM = new Set([m.id]); return TINDAKAN.muridKeluar(); }
    if (dlg.returnValue === 'padam') { st.pilihM = new Set([m.id]); await TINDAKAN.muridPadam(); st.pilihM.clear(); return lukis(); }
    if (!f || !f.get('nama').trim()) return; simpan('murid', { id: m.id, nama: f.get('nama').trim().toUpperCase(), jantina: f.get('j'), kelasId: f.get('k') || m.kelasId });
    const ikut = new Set(f.getAll('a')); for (const a of aj) if (ikut.has(a.id) === kec.has(a.id)) simpan('kecuali', { id: `${a.id}.${m.id}`, ajarId: a.id, muridId: m.id, d: ikut.has(a.id) ? 1 : 0 });
    lukis();
  },
  async subjekEdit(b) {
    const s = b.dataset.id ? ambil('subjek', b.dataset.id) : null;
    const f = await dialog(`<h2>${s ? L('Sunting subjek', 'Edit subject') : L('Tambah subjek', 'Add subject')}</h2>${medan(L('Nama subjek', 'Subject name'), `<input name="nama" required value="${h(s?.nama)}" list="ds" autofocus><datalist id="ds">${['Bahasa Inggeris', 'Bahasa Melayu', 'Matematik', 'Sains', 'Pendidikan Jasmani', 'Pendidikan Kesihatan', 'Pendidikan Seni Visual', 'Pendidikan Muzik', 'Sejarah', 'Reka Bentuk dan Teknologi', 'Pendidikan Islam', 'Pendidikan Moral', 'Bahasa Arab'].map(x => `<option>${x}</option>`).join('')}</datalist>`)}${s ? ('<div><button class="btn kosong bahaya" value="padam" formnovalidate>' + L('Padam subjek ini', 'Delete this subject') + '</button></div>') : ''}`);
    if (dlg.returnValue === 'padam') { if (await pasti(`${L('Padam ', 'Delete ')}${s.nama}?`, L('Semua SP dan TP subjek ini akan dipadam, termasuk dalam Drive.', 'All SP and TP for this subject will be deleted, including in Drive.'))) { padam('subjek', s.id); lukis(); } return; }
    if (!f || !f.get('nama').trim()) return; const [r] = simpan('subjek', { id: s?.id, nama: f.get('nama').trim() }); st.subjek = r.id; lukis();
  },
  async spEdit(b) {
    const x = b.dataset.id ? ambil('sp', b.dataset.id) : null;
    const f = await dialog(`<h2>${x ? L('Sunting SP', 'Edit SP') : L('Tambah SP', 'Add SP')}</h2>${medan(L('Kod', 'Code'), `<input name="kod" required pattern="\\d{1,2}\\.\\d{1,2}\\.\\d{1,2}" title="${L('Contoh 1.2.3', 'Example 1.2.3')}" value="${h(x?.kod)}" placeholder="1.1.1">`)}${medan(L('Penerangan', 'Description'), `<textarea name="teks" required>${h(x?.teks)}</textarea>`)}${x ? ('<div><button class="btn kosong bahaya" value="padam" formnovalidate>' + L('Padam SP ini', 'Delete this SP') + '</button></div>') : ''}`);
    if (dlg.returnValue === 'padam') { const n = senarai('tp', t => t.spId === x.id && t.nilai !== '').length; if (await pasti(`${L('Padam ', 'Delete ')}SP ${x.kod}?`, `${n} ${L('TP yang direkod untuk SP ini akan turut dipadam.', 'TP recorded for this SP will also be deleted.')}`)) { padam('sp', x.id); lukis(); } return; }
    if (!f) return; const kod = f.get('kod').trim();
    if (spUntuk(st.subjek, st.tahun).some(y => y.kod === kod && y.id !== x?.id)) return toast(`SP ${kod} ${L('sudah ada.', 'already there.')}`);
    simpan('sp', { id: x?.id, subjekId: st.subjek, tahun: st.tahun, kod, teks: f.get('teks').trim(), bidang: spUntuk(st.subjek, st.tahun).find(y => y.id !== x?.id && noKem(y.kod) === noKem(kod))?.bidang || (x && noKem(x.kod) === noKem(kod) ? x.bidang : '') || '' }); lukis();
  },
  async kemEdit() {
    const k = ikutKem(spUntuk(st.subjek, st.tahun)), f = await dialog(`<div><h2>${L('Nama kemahiran', 'Skill names')}</h2><p class="pudar">${L('Diambil daripada DSKP. Ubah jika perlu.', 'Taken from the DSKP. Change them if needed.')}</p></div>${k.map(k => medan(`${k.no}.0`, `<input name="k${k.no}" maxlength="80" value="${h(k.penuh)}">`)).join('')}`);
    if (!f) return; simpan('sp', k.flatMap(k => { const bidang = f.get('k' + k.no).replace(/\s+/g, ' ').trim(); return k.sp.filter(s => (s.bidang || '') !== bidang).map(s => ({ id: s.id, bidang })); })); lukis();
  },
  async spKosong() { const s = spUntuk(st.subjek, st.tahun), ids = new Set(s.map(x => x.id)), n = senarai('tp', t => ids.has(t.spId) && t.nilai !== '').length; if (await pasti(`${L('Padam ', 'Delete ')}${s.length} SP?`, `${n} ${L('TP yang direkod untuk SP ini akan turut dipadam, termasuk dalam Drive.', 'TP recorded for these SP will also be deleted, including in Drive.')}`)) { padam('sp', [...ids]); lukis(); } },
  dskp: () => $('#fail').click(),
  async dskpTeks() { const f = await dialog(`<h2>${L('Tampal SP', 'Paste SP')}</h2>${medan(L('Setiap SP bermula dengan kodnya, contohnya 1.1.1', 'Each SP starts with its code, for example 1.1.1'), '<textarea name="t" rows="12" required autofocus></textarea>')}`, { ok: L('Semak', 'Check'), lebar: true }); if (f) { await semakSp(bacaTeks(f.get('t')), { nama: ambil('subjek', st.subjek)?.nama || '', tahun: st.tahun || 1 }); lukis(); } },
  sandar: () => muatTurun(`EZ-PBD sandaran ${hariIni()}.json`, JSON.stringify({ ezpbd: 1, data: Object.fromEntries(Object.keys(JADUAL).map(t => [t, [...data[t].values()]])) }), 'application/json'),
  pulih: () => $('#failPulih').click(),
  async kosongkan() {
    if (!await pasti(L('Kosongkan peranti ini?', 'Clear this device?'), belumSegerak() && !contoh() ? L('AMARAN: ada rekod yang belum disimpan ke Drive dan ia akan hilang. Muat turun sandaran dahulu.', 'WARNING: some records are not saved to Drive yet and will be lost. Download a backup first.') : L('Rekod dalam peranti ini dipadam. Salinan dalam Google Drive kekal.', 'Records on this device are deleted. The copy in Google Drive is kept.'), L('Kosongkan', 'Clear'))) return;
    await kosongkan(); akaunDisahkan = false; ['contoh', 'ubah', 'segerak', 'ajar', 'fail', 'akaun'].forEach(k => lokal.set(k, null)); location.hash = '#/utama'; lukis();
  },
  async contohPadam() { await kosongkan(); ['contoh', 'ubah', 'segerak', 'ajar'].forEach(k => lokal.set(k, null)); location.hash = '#/utama'; lukis(); toast(L('Data contoh dipadam. EZ-PBD sedia untuk data sebenar.', 'Sample data deleted. EZ-PBD is ready for real data.')); },
  contoh() {
    lokal.set('contoh', '1');
    const [bi, sn] = simpan('subjek', [{ nama: 'Bahasa Inggeris' }, { nama: 'Sains' }]), ks = simpan('kelas', [{ nama: '5 CONTOH', tahun: 5, sesi: sesi() }, { nama: '4 CONTOH', tahun: 4, sesi: sesi() }]);
    simpan('ajar', [[ks[0], bi], [ks[1], sn]].map(([k, x]) => ({ id: `${k.id}.${x.id}`, kelasId: k.id, subjekId: x.id })));
    const N = ['AMINAH BINTI CONTOH', 'BADRUL BIN CONTOH', 'CHONG MEI CONTOH', 'DEVI A/P CONTOH', 'EMRAN BIN CONTOH', 'FARAH BINTI CONTOH', 'GOPAL A/L CONTOH', 'HANA BINTI CONTOH', 'IMRAN BIN CONTOH', 'JULIA BINTI CONTOH'];
    const ms = ks.map(k => simpan('murid', N.map(nama => ({ ...uraiNama(nama)[0], kelasId: k.id }))));
    const sp = simpan('sp', [['1.1.1', 'Contoh SP mendengar'], ['1.2.1', 'Contoh SP memahami idea utama'], ['2.1.1', 'Contoh SP bertutur'], ['3.2.1', 'Contoh SP membaca'], ['4.2.1', 'Contoh SP menulis']].map(([kod, teks]) => ({ subjekId: bi.id, tahun: 5, kod, teks })));
    simpan('tp', ms[0].flatMap((m, i) => sp.slice(0, 3).map((s, j) => ({ id: tpId(m.id, s.id), muridId: m.id, spId: s.id, nilai: Math.min(6, Math.max(1, 2 + (i * 7 + j * 3) % 4 - (i === 4 ? 2 : 0))), catatan: '', tarikh: hariIni() }))));
    simpan('ujian', ms[0].map((m, i) => ({ id: ujianId(m.id, bi.id, 'UPSA'), muridId: m.id, subjekId: bi.id, jenis: 'UPSA', nilai: [78, 64, 91, 55, 28, 83, 47, 69, 'TH', 72][i], tarikh: hariIni() })));
    lukis();
  },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) TINDAKAN[b.dataset.a]?.(b); });
document.addEventListener('submit', e => {
  if (e.target.dataset.f !== 'client') return; e.preventDefault();
  const v = new FormData(e.target).get('client').trim(); if (v && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(v)) return toast(L('Client ID mesti berakhir dengan .apps.googleusercontent.com', 'The Client ID must end with .apps.googleusercontent.com'));
  lokal.set('client', v && v !== CLIENT ? v : null); drive.sediaGoogle(); lukis(); toast(v ? L('Client ID disimpan. Tekan Sambung dan segerak.', 'Client ID saved. Tap Connect and sync.') : L('Client ID asal digunakan.', 'Using the original Client ID.'));
});
main.addEventListener('change', async e => {
  const c = e.target.dataset.c, v = e.target.value, el = e.target;
  if (el.id === 'fail' && el.files[0]) { const f = [...el.files]; el.value = ''; return bacaBanyak(f); }
  if (el.id === 'failPulih' && el.files[0]) {
    try { const j = JSON.parse(await el.files[0].text()); if (j.ezpbd !== 1) throw 0; let n = 0; for (const t in JADUAL) n += gabung(t, j.data[t] || []); if (n) { lokal.set('ubah', Date.now()); jadualSegerak(); } lukis(); toast(`${n} ${L('baris dipulihkan daripada sandaran.', 'rows restored from the backup.')}`); } catch { toast(L('Ini bukan fail sandaran EZ-PBD.', 'This is not an EZ-PBD backup file.')); } return;
  }
  if (!c) return;
  if (c === 'ctk') { CTK[el.dataset.k] = el.type === 'checkbox' ? el.checked : v; paparCetak(); return; }
  if (c === 'identiti') { simpan('tetapan', { id: el.dataset.k, nilai: v.trim() }); paparCetak(); return; }
  if (c === 'sebab') { st.sebab[el.dataset.n] = v; return; }
  if (c === 'pilihM') { v === 'semua' ? $$('[data-c=pilihM]').forEach(x => { x.checked = el.checked; if (x.value !== 'semua') st.pilihM[el.checked ? 'add' : 'delete'](x.value); }) : st.pilihM[el.checked ? 'add' : 'delete'](v); $('#tokbar').innerHTML = muridBar(); return; }
  if (c === 'tarikh') { if (v && v > hariIni()) toast(L('Tarikh akan datang tidak boleh dipilih.', 'Future dates cannot be chosen.')); else st.tarikh = v && v !== hariIni() ? v : null; }
  else if (c === 'tkhUjian') {
    if (!v || v > hariIni()) toast(L('Pilih tarikh hari ini atau sebelumnya.', 'Choose today or an earlier date.'));
    else { const a = ajarKini(); st.tkhUjian[`${a.id}.${st.jenis}`] = v; simpan('ujian', muridAjar(a).map(m => ambil('ujian', ujianId(m.id, a.subjekId, st.jenis))).filter(r => r && r.tarikh !== v).map(r => ({ id: r.id, tarikh: v }))); }
  } else if (c === 'gred') {
    const n = $$('[data-c=gred]').map(x => Number(x.value)); if (n.some((x, i) => !(x > 0 && x <= 100) || (i && x >= n[i - 1]))) return toast(L('Markah minimum mesti menurun dari A hingga E.', 'Minimum marks must go down from A to E.'));
    simpan('tetapan', { id: 'gred', nilai: n.join(',') }); return toast(L('Skala gred disimpan.', 'Grade scale saved.'));
  } else if (c === 'ajar') { st.ajar = v; lokal.set('ajar', v); st.baruIsi = null; } else if (c === 'sp') { st.sp[st.ajar] = v; st.baruIsi = null; }
  else if (c === 'kelasTok') st.kelasTok = v, st.tok.clear(); else if (c === 'subjek') st.subjek = v; else if (c === 'tahun') st.tahun = Number(v);
  else if (c === 'sesi') simpan('tetapan', { id: 'sesi', nilai: Number(v) });
  else if (c === 'sah') { const a = ajarKini(); simpan('tahunan', { id: `${el.dataset.m}.${a.subjekId}`, muridId: el.dataset.m, subjekId: a.subjekId, nilai: v ? Number(v) : '' }); }
  else if (c === 'ajarTanda') { const id = `${el.dataset.k}.${el.dataset.s}`; simpan('ajar', { id, kelasId: el.dataset.k, subjekId: el.dataset.s, d: el.checked ? 0 : 1 }); }
  const kunci = `[data-c="${c}"]${el.dataset.m ? `[data-m="${el.dataset.m}"]` : ''}${el.dataset.s ? `[data-s="${el.dataset.s}"]` : ''}${el.dataset.k ? `[data-k="${el.dataset.k}"]` : ''}`; lukis(); $(kunci)?.focus({ preventScroll: true });
});
main.addEventListener('input', e => {
  if (e.target.matches('.ulas')) {
    const mId = e.target.closest('.murid').dataset.m, spId = st.sp[ajarKini().id], id = tpId(mId, spId), r = ambil('tp', id), catatan = e.target.value.replace(/\s+/g, ' ').trim();
    if ((r?.catatan || '') !== catatan) simpan('tp', { id, muridId: mId, spId, nilai: r?.nilai ?? '', tarikh: r?.tarikh || tarikhTp(), catatan }); return;
  }
  if (!e.target.matches('.mk')) return; const v = bacaMarkah(e.target.value); e.target.setAttribute('aria-invalid', v === null); if (v !== null) setMarkah(e.target.closest('.murid'), v);
});
main.addEventListener('focusin', e => { if (e.target.matches('.mk')) e.target.dataset.asal = markah(e.target.closest('.murid').dataset.m, ajarKini().subjekId, st.jenis); });
main.addEventListener('focusout', e => {
  if (!e.target.matches('.mk[aria-invalid=true]')) return;
  const v = bacaMarkah(e.target.dataset.asal || ''); setMarkah(e.target.closest('.murid'), v); e.target.value = v === 'TH' ? '' : v; e.target.setAttribute('aria-invalid', false); toast(L('Markah mesti antara 0 dan 100. Markah asal dikekalkan.', 'Marks must be between 0 and 100. The original mark is kept.'));
});
main.addEventListener('keydown', e => {
  if (!e.target.matches('.mk') || !['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) return; e.preventDefault();
  const r = e.target.closest('.murid'), x = $('.mk', (e.key === 'ArrowUp' ? r.previousElementSibling : r.nextElementSibling) || document.createElement('i')); if (x) { x.focus(); x.select(); } else e.target.blur();
});
// Papan kekunci laptop: taip TP dan terus ke murid seterusnya.
main.addEventListener('keydown', e => {
  const row = e.target.closest('.murid:not(.uji)');
  if (e.target.matches('.ulas')) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('.ulas', row.nextElementSibling || document.createElement('i'))?.focus(); } return; }
  if (!row || e.ctrlKey || e.metaKey || e.altKey) return;
  const ke = r => { const b = r && ($('.tp[aria-pressed=true]', r) || $('.tp', r)); if (b) { b.focus({ preventScroll: true }); r.scrollIntoView({ block: 'nearest' }); } };
  const v = /^[1-6]$/.test(e.key) ? e.key : /^t$/i.test(e.key) ? 'TD' : null;
  if (v) { e.preventDefault(); if (String(tpNilai(row.dataset.m, st.sp[st.ajar])) !== v) setTp($('.tp', row), v); ke(row.nextElementSibling); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); ke(e.key === 'ArrowDown' ? row.nextElementSibling : row.previousElementSibling); }
});
addEventListener('online', () => jalanSegerak());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' ? belumSegerak() : drive.bersambung()) jalanSegerak(); });

/* ---------- Mula ---------- */
// Storan pelayar kadang-kadang lambat dibuka; jangan biarkan skrin kosong.
const lambat = setTimeout(() => { main.innerHTML = `<p class="pudar" role="status">${L('Membuka rekod…', 'Opening your records…')}</p>`; }, 500);
try { await buka(); } catch { toast(L('Pelayar ini tidak membenarkan simpanan. Elakkan mod persendirian.', 'This browser does not allow storage. Avoid private mode.')); }
clearTimeout(lambat); lukis(); if (idKlien()) { drive.sediaGoogle(); jalanSegerak(); }
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
