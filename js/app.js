import { data, buka, simpan, padam, ambil, senarai, bilaUbah, bilaRalat, gabung, kosongkan, JADUAL } from './store.js';
import * as drive from './drive.js';
import { bacaPdf, bacaTeks, bandingKod } from './dskp.js';

/* ---------- Bantuan ---------- */
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const h = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const main = $('#main');
let dlg = $('#dlg');
const hariIni = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tarikhMs = s => { const [y, m, d] = String(s).split('-').map(Number); return y ? new Date(y, m - 1, d).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
const lokal = { get: k => localStorage.getItem('ez-' + k), set: (k, v) => v == null ? localStorage.removeItem('ez-' + k) : localStorage.setItem('ez-' + k, v) };
// Client ID ialah pengenal awam aplikasi, bukan kata laluan. Hanya alamat yang didaftarkan di Google boleh menggunakannya.
const CLIENT = '796365866906-i0kc74f8ffkm8jarenja5muc0j38j7s7.apps.googleusercontent.com';
const idKlien = () => lokal.get('client') || CLIENT;
const IK = {
  utama: 'M3 11 12 4l9 7v9H3zM9 20v-6h6v6', rekod: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3', token: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.500l-5.400 3 1.200-6L3.300 9.300l6.100-.7z',
  cadangan: 'M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l8-8', ringkasan: 'M4 20V10M10 20V4M16 20v-7M21 20H3', kelas: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.300.8 3.500 2.700 3.500 5.500',
  sp: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14', tetapan: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.500v5M8 14.500v5', lagi: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', nota: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5', kiri: 'M15 5l-7 7 7 7', kanan: 'M9 5l7 7-7 7',
};
const ik = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IK[n]}"/></svg>`;
let masaToast;
function toast(teks, label, fn) {
  const t = $('#toast'); t.innerHTML = `<span>${h(teks)}</span>${label ? `<button>${h(label)}</button>` : ''}`;
  if (label) $('button', t).onclick = () => { t.classList.remove('buka'); fn(); };
  t.classList.add('buka'); clearTimeout(masaToast); masaToast = setTimeout(() => t.classList.remove('buka'), label ? 8000 : 3800);
}
// Dialog borang: pulangkan FormData atau null.
function dialog(html, { ok = 'Simpan', lebar, bahaya, sedia } = {}) {
  // Elemen baharu setiap kali: peristiwa "close" dialog lama tidak boleh mengganggu dialog baharu.
  if (dlg.open) dlg.close();
  const d = document.createElement('dialog'); d.id = 'dlg'; dlg.replaceWith(d); dlg = d;
  dlg.className = lebar ? 'lebar' : '';
  dlg.innerHTML = `<form method="dialog">${html}<div class="kaki"><button class="btn" value="batal" formnovalidate>${ok ? 'Batal' : 'Tutup'}</button>${ok ? `<button class="btn ${bahaya ? 'bahaya' : 'utama'}" value="ok">${h(ok)}</button>` : ''}</div></form>`;
  // Enter dalam medan menghantar borang sebagai "ok", bukan "Batal".
  $('form', dlg).addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input') && ok) { e.preventDefault(); $('button[value=ok]', dlg).click(); } });
  dlg.returnValue = 'batal'; sedia?.(d); d.showModal();
  return new Promise(r => { d.onclose = () => r(d.returnValue === 'ok' ? new FormData($('form', d)) : null); });
}
const pasti = (tajuk, teks, ok = 'Padam') => dialog(`<h2>${h(tajuk)}</h2><p>${h(teks)}</p>`, { ok, bahaya: true });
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
const tpId = (m, s) => `${m}.${s}`, tpNilai = (m, s) => ambil('tp', tpId(m, s))?.nilai ?? '';
function purata(muridId, sps) {
  const n = sps.map(s => tpNilai(muridId, s.id)).filter(v => v !== '' && v !== 'TD').map(Number);
  return { n: n.length, avg: n.length ? n.reduce((a, b) => a + b, 0) / n.length : null };
}
const cadang = avg => avg == null ? null : Math.min(6, Math.max(1, Math.round(avg)));
const lencana = v => v === '' || v == null ? '<span class="pudar">–</span>' : `<span class="lencana v${h(v)}">${v === 'TD' ? 'TD' : 'TP' + h(v)}</span>`;
const pilihanAjar = (list, kini) => pilih(list.map(a => [a.id, `${a.kelas.nama} · ${a.subjek.nama}`]), kini);
const JENIS_SAH = new Set(['UPSA', 'PBD', 'UASA']);
const st = { jenis: JENIS_SAH.has(lokal.get('jenis')) ? lokal.get('jenis') : 'PBD', tarikh: null, tkhUjian: {}, pilihM: new Set(), ajar: lokal.get('ajar'), sp: {}, tapis: 'semua', kelasTok: null, tok: new Set(), subjek: null, tahun: null };
const ajarKini = () => { const l = senaraiAjar(), a = l.find(a => a.id === st.ajar) || l[0]; st.ajar = a?.id; return a; };
const pukul = t => new Date(t).toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' });

/* ---------- Segerak ---------- */
const contoh = () => lokal.get('contoh') === '1';
let keadaan = '', masaSegerak;
const belumSegerak = () => Number(lokal.get('ubah') || 0) > Number(lokal.get('segerak') || 0);
function lukisAtas() {
  const c = contoh() ? ['tunggu', 'Data contoh'] : keadaan === 'jalan' ? ['tunggu', 'Menyegerak…'] : keadaan === 'ralat' ? ['ralat', 'Gagal segerak']
    : !idKlien() ? ['', 'Drive belum disediakan'] : !drive.bersambung() ? ['tunggu', belumSegerak() ? 'Belum ke Drive · Sambung' : 'Sambung Drive']
      : belumSegerak() ? ['tunggu', 'Menunggu segerak'] : ['ok', `Disimpan ke Drive ${lokal.get('segerak') ? pukul(Number(lokal.get('segerak'))) : ''}`];
  $('#atas').innerHTML = `<button class="segerak" data-a="segerak"><span class="titik ${c[0]}"></span>${h(c[1])}</button>`;
}
async function jalanSegerak(manual) {
  if (contoh()) return manual && toast('Data contoh tidak dihantar ke Drive. Padam data contoh dalam Tetapan dahulu.');
  if (!idKlien()) { if (manual) location.hash = '#/tetapan'; return; }
  try {
    if (!drive.bersambung()) { if (!manual) return lukisAtas(); await drive.sambung(idKlien()); }
    keadaan = 'jalan'; lukisAtas();
    const mula = Date.now(), r = await drive.segerak();
    lokal.set('segerak', mula); lokal.set('fail', r.id); keadaan = '';
    if (r.masuk && !dlg.open && !main.contains(document.activeElement?.closest('input,textarea'))) lukis();
    if (manual) { if (!dlg.open && location.hash === '#/tetapan') lukis(); toast('Semua rekod sudah disimpan ke Google Drive.'); }
    if (belumSegerak()) jadualSegerak();
  } catch (e) { keadaan = drive.bersambung() ? 'ralat' : ''; if (manual || keadaan) toast(e.message === 'Failed to fetch' ? 'Tiada internet. Rekod selamat dalam peranti ini.' : e.message); }
  lukisAtas();
}
const jadualSegerak = () => { clearTimeout(masaSegerak); masaSegerak = setTimeout(jalanSegerak, 4000); };
bilaUbah(() => { lokal.set('ubah', Date.now()); lukisAtas(); jadualSegerak(); });
bilaRalat(() => toast('Rekod GAGAL disimpan dalam peranti ini. Semak ruang storan telefon atau laptop.'));

/* ---------- Skrin ---------- */
const kosong = (tajuk, teks, pautan, label) => `<section class="kad borang"><h2>${h(tajuk)}</h2><p class="pudar">${h(teks)}</p><div><a class="btn utama" href="${pautan}">${h(label)}</a></div></section>`;
const tiadaAjar = () => kosong('Belum ada kelas', 'Tambah subjek, kelas dan murid dahulu.', '#/utama', 'Lihat langkah persediaan');

/* ---------- 3D ---------- */
const gerak = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
// Tangga TP: tinggi setiap blok ialah bilangan TP sebenar.
function tangga(kira, label) {
  const maks = Math.max(...kira), kosongT = !maks;
  return `<div class="tangga" role="img" aria-label="${h(label)}: ${kira.map((n, i) => `TP${i + 1} ${n}`).join(', ')}"><div class="lantai" aria-hidden="true"><div class="petakan"></div>${kira.map((n, i) => `<div class="blok v${i + 1} ${kosongT || n ? '' : 'sifar'}" style="--i:${i};--t:${Math.round(kosongT ? 24 + i * 22 : n ? 26 + n / maks * 114 : 3)}px"><i class="dp"><b>${i + 1}</b></i><i class="ka"></i><i class="kr"></i><i class="at"></i>${kosongT ? '' : `<span>${n}</span>`}</div>`).join('')}</div></div>`;
}
let masaRaikan;
function raikan(besar, kecil) {
  $('#raikan')?.remove(); clearTimeout(masaRaikan); if (!gerak()) return;
  const e = document.createElement('div'); e.id = 'raikan'; e.setAttribute('aria-hidden', 'true');
  e.innerHTML = `<div class="syiling"><div class="muka"><b>${h(besar)}</b><span>${h(kecil)}</span></div><div class="muka blk"><b>EZ</b></div></div>${Array.from({ length: 18 }, (_, i) => `<i class="v${i % 6 + 1}" style="--s:${i * 20}deg;--r:${120 + i * 37 % 90}px"></i>`).join('')}`;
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
function sUtama() {
  const list = senaraiAjar(), adaS = senarai('subjek').length, adaM = kelasSesi().some(k => muridKelas(k.id).length), adaSp = list.some(a => spAjar(a).length);
  const langkah = [[adaSp, 'Muat naik DSKP. Subjek dan SP dikesan sendiri', '#/sp', 'DSKP'], [adaM && list.length, 'Tambah kelas, tampal nama murid dan tanda subjeknya', '#/kelas', 'Kelas'], [lokal.get('fail'), 'Sambungkan Google Drive', '#/tetapan', 'Drive']];
  const kira = [0, 0, 0, 0, 0, 0]; for (const a of list) for (const m of muridAjar(a)) for (const s of spAjar(a)) { const v = tpNilai(m.id, s.id); if (v !== '' && v !== 'TD') kira[v - 1]++; }
  const x = seterusnya(list), jum = kira.reduce((p, q) => p + q, 0);
  const [tajuk, nota, butang] = x ? [x.baru ? `${x.a.kelas.nama} sedia untuk SP ${x.s.kod}` : `${x.n} murid lagi dan SP ${x.s.kod} lengkap`, `${x.baru ? '' : x.a.kelas.nama + ' · '}${x.a.subjek.nama}. ${x.s.teks}`, `<button class="btn kuning" data-a="sambung" data-id="${x.a.id}" data-s="${x.s.id}">${x.baru ? 'Mula rekod' : 'Sambung rekod'}</button>`]
    : adaSp && adaM && list.length ? ['Semua SP sudah lengkap', 'Semak cadangan dan sahkan TP akhir murid.', '<a class="btn kuning" href="#/cadangan">Sahkan TP akhir</a>']
      : ['Setiap murid ada tangganya', 'Rekod TP dan markah ujian, dan lihat kelas cikgu naik setingkat demi setingkat.', `<a class="btn kuning" href="${langkah.find(l => !l[0])?.[2] || '#/sp'}">Mula sediakan kelas</a>${adaS || kelasSesi().length ? '' : '<button class="btn telus" data-a="contoh">Cuba data contoh</button>'}`];
  return `<section class="pentas"><div class="kata"><p>${new Date().toLocaleDateString('ms-MY', { weekday: 'long', day: 'numeric', month: 'long' })} · Sesi ${sesi()}</p><h1>${h(tajuk)}</h1><p class="huraian">${h(nota)}</p><div class="baris">${butang}</div></div><div>${tangga(kira, 'Taburan TP semua kelas')}<p class="kapsyen">${jum ? `${jum} TP semua kelas. Seret untuk pusing.` : 'Seret untuk pusing'}</p></div></section>
  ${langkah.every(l => l[0]) ? '' : `<section class="kad"><h2>Persediaan</h2><ol class="langkah">${langkah.map(([s, t, p, l]) => `<li class="${s ? 'siap' : ''}"><span class="tumbuh">${t}</span>${s ? '' : `<a class="btn" href="${p}">${l}</a>`}</li>`).join('')}</ol></section>`}
  ${list.length ? `<section><h2 style="margin-bottom:12px">Kelas saya</h2><div class="grid">${list.map(a => {
    const s = statPbd(a), p = s.jum ? Math.round(s.isi / s.jum * 100) : 0, u = statUjian(a, 'UPSA'), w = statUjian(a, 'UASA'), t = u => u.avg == null ? '–' : u.avg.toFixed(0);
    return `<a class="kad petak condong" href="#/rekod" data-a="bukaAjar" data-id="${a.id}"><strong class="nk">${h(a.kelas.nama)}</strong><span>${h(a.subjek.nama)}</span><span class="bar"><i style="width:${p}%"></i></span><span class="tigas"><span><b>${p}%</b>PBD</span><span><b>${t(u)}</b>UPSA</span><span><b>${t(w)}</b>UASA</span></span></a>`;
  }).join('')}</div></section>` : ''}`;
}

/* ---------- Tiga jenis rekod ---------- */
const JENIS = { UPSA: ['Ujian Pertengahan Sesi Akademik', 'Markah 0–100'], PBD: ['Penilaian Berterusan', 'TP1–TP6 mengikut SP'], UASA: ['Ujian Akhir Sesi Akademik', 'Markah 0–100'] };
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
  return `<div class="jenis" role="group" aria-label="Jenis rekod">${Object.entries(JENIS).map(([k, [nama, nota]]) => {
    const s = k === 'PBD' ? statPbd(a) : statUjian(a, k), jum = k === 'PBD' ? s.jum : s.murid, p = jum ? Math.round(s.isi / jum * 100) : 0;
    return `<button data-a="jenis" data-v="${k}" aria-pressed="${st.jenis === k}"><strong>${nama}</strong><span class="nota2">${nota}</span><span class="bar"><i style="width:${p}%"></i></span><span class="pc">${p}% diisi</span></button>`;
  }).join('')}</div>`;
}
function sRekod() {
  const a = ajarKini(); if (!a) return `<h1>Rekod</h1>${tiadaAjar()}`;
  const atas = `<div class="baris antara"><h1>Rekod</h1><div class="pilkelas"><select data-c="ajar" aria-label="Kelas dan subjek">${pilihanAjar(senaraiAjar(), a.id)}</select></div></div>${pilihJenis(a)}`;
  if (!muridAjar(a).length) return atas + kosong('Belum ada murid', 'Tampal senarai nama untuk kelas ini.', '#/kelas/' + a.kelasId, 'Tambah murid');
  return atas + (st.jenis === 'PBD' ? rekodPbd(a) : rekodUjian(a, st.jenis));
}
function rekodPbd(a) {
  const sps = spAjar(a), sp = sps.find(s => s.id === st.sp[a.id]) || sps[0], murid = muridAjar(a);
  if (!sp) return kosong(`Belum ada SP ${a.subjek.nama} Tahun ${a.kelas.tahun}`, 'Muat naik DSKP dan EZ-PBD akan mengambil SP daripadanya.', '#/sp', 'Muat naik DSKP');
  st.sp[a.id] = sp.id;
  const isi = murid.filter(m => tpNilai(m.id, sp.id) !== '').length, belum = murid.length - isi, tk = tarikhTp(), undur = tk !== hariIni();
  const papar = st.tapis === 'belum' ? murid.filter(m => tpNilai(m.id, sp.id) === '' || st.baruIsi?.has(m.id)) : murid;
  return `<section class="kad borang"><div><label for="pilsp" class="lab">Standard Pembelajaran</label><div class="spnav"><button class="btn" data-a="spGerak" data-g="-1" aria-label="SP sebelum" ${sps[0] === sp ? 'disabled' : ''}>${ik('kiri')}</button><select id="pilsp" data-c="sp">${pilih(sps.map(s => [s.id, `${s.kod} ${s.teks}`]), sp.id)}</select><button class="btn" data-a="spGerak" data-g="1" aria-label="SP seterusnya" ${sps.at(-1) === sp ? 'disabled' : ''}>${ik('kanan')}</button></div></div>
    <p class="spteks"><strong>${h(sp.kod)}</strong> ${h(sp.teks)}</p>
    <div class="tarikh ${undur ? 'undur' : ''}"><label for="tkh" class="lab">Tarikh penilaian</label><div class="baris"><div class="pil"><button data-a="tarikh" data-v="0" aria-pressed="${!undur}">Hari ini</button><button data-a="tarikh" data-v="-1" aria-pressed="${tk === anjakHari(-1)}">Semalam</button></div><input type="date" id="tkh" data-c="tarikh" value="${tk}" max="${hariIni()}"></div>${undur ? `<p><strong>TP akan direkod pada ${tarikhMs(tk)}.</strong> Tekan Hari ini apabila selesai.</p>` : ''}<div id="tukartkh">${tukarTarikh(murid, sp, tk)}</div></div>
    <div><div class="baris antara pudar" style="margin-bottom:6px"><span id="kira">${isi} / ${murid.length} direkod</span><span class="lp">1–6 untuk TP, T untuk TD, anak panah untuk bergerak</span></div><div class="bar"><i id="kirabar" style="width:${isi / murid.length * 100}%"></i></div></div></section>
  <div class="baris antara"><div class="pil"><button data-a="tapis" data-v="semua" aria-pressed="${st.tapis === 'semua'}">Semua</button><button data-a="tapis" data-v="belum" aria-pressed="${st.tapis === 'belum'}">Belum (<span id="belum">${belum}</span>)</button></div>
    <button class="btn utama" data-a="isiPantas">Isi pantas</button></div>
  <section class="kad senarai" id="senarai">${papar.map(m => barisMurid(m, sp, murid.indexOf(m) + 1)).join('') || '<p style="padding:20px">Semua murid sudah direkod untuk SP ini.</p>'}</section>`;
}
const tarikhLain = (murid, sp, tk) => murid.map(m => ambil('tp', tpId(m.id, sp.id))).filter(r => r && r.nilai !== '' && r.tarikh !== tk);
const tukarTarikh = (murid, sp, tk) => { const n = tarikhLain(murid, sp, tk).length; return n && st.tarikh ? `<button class="btn" data-a="tarikhSemua">Tukar tarikh ${n} TP yang sudah diisi kepada ${tarikhMs(tk)}</button>` : ''; };
const infoTp = r => r && r.nilai !== '' && r.tarikh ? tarikhMs(r.tarikh) : '';
function barisMurid(m, sp, no) {
  const r = ambil('tp', tpId(m.id, sp.id)), v = r?.nilai ?? '';
  return `<div class="murid" data-m="${m.id}"><span class="no">${no}</span><span class="nama">${h(m.nama)}<small>${infoTp(r)}</small></span><div class="tps" role="group" aria-label="TP ${h(m.nama)}">${[1, 2, 3, 4, 5, 6, 'TD'].map(n => `<button class="tp v${n}" data-a="tp" data-v="${n}" aria-pressed="${String(v) === String(n)}" ${n === 'TD' ? 'title="Tidak ditaksir"' : ''}>${n}</button>`).join('')}</div>
    <button class="nota ${r?.catatan ? 'ada' : ''}" data-a="nota" aria-label="Catatan ${h(m.nama)}">${ik('nota')}</button></div>`;
}
function setTp(el, v) {
  const a = ajarKini(), spId = st.sp[a.id], row = el.closest('.murid'), mId = row.dataset.m, lama = tpNilai(mId, spId);
  const nilai = String(lama) === String(v) ? '' : v === 'TD' ? 'TD' : Number(v);
  const [r] = simpan('tp', { id: tpId(mId, spId), muridId: mId, spId, nilai, tarikh: tarikhTp(), catatan: ambil('tp', tpId(mId, spId))?.catatan || '' });
  (st.baruIsi ||= new Set()).add(mId);
  $$('.tp', row).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(nilai))); $('small', row).textContent = infoTp(r);
  const mu = muridAjar(a), n = mu.filter(m => tpNilai(m.id, spId) !== '').length, sps = spAjar(a), i = sps.findIndex(s => s.id === spId);
  $('#kira').textContent = `${n} / ${mu.length} direkod`; $('#kirabar').style.width = n / mu.length * 100 + '%'; $('#belum').textContent = mu.length - n;
  $('#tukartkh').innerHTML = tukarTarikh(mu, sps[i], tarikhTp());
  if (lama === '' && nilai !== '' && n === mu.length) raikanSp(a, sps, i);
}
function raikanSp(a, sps, i) {
  raikan(sps[i].kod, 'SP lengkap');
  toast(`SP ${sps[i].kod} lengkap untuk ${a.kelas.nama}.`, ...(sps[i + 1] ? [`Ke SP ${sps[i + 1].kod}`, () => { st.ajar = a.id; st.sp[a.id] = sps[i + 1].id; st.baruIsi = null; lukis(); }] : []));
}

/* ---------- Ujian bermarkah ---------- */
const tarikhUjian = (a, j) => st.tkhUjian[`${a.id}.${j}`] || muridAjar(a).map(m => ambil('ujian', ujianId(m.id, a.subjekId, j))?.tarikh).find(Boolean) || hariIni();
function rekodUjian(a, j) {
  const murid = muridAjar(a);
  return `<section class="kad borang"><div class="baris antara"><h2>${JENIS[j][0]}</h2><button class="btn utama" data-a="tampalMarkah">Tampal markah dari Excel</button></div>
    <div class="dua">${medan('Tarikh ujian', `<input type="date" data-c="tkhUjian" value="${tarikhUjian(a, j)}" max="${hariIni()}">`)}<div id="statu">${kadStat(a, j)}</div></div></section>
  <p class="pudar">Taip markah 0 hingga 100, kemudian Enter untuk murid seterusnya. TH bermaksud tidak hadir.</p>
  <section class="kad senarai">${murid.map((m, i) => { const v = markah(m.id, a.subjekId, j); return `<div class="murid uji" data-m="${m.id}"><span class="no">${i + 1}</span><span class="nama">${h(m.nama)}</span><input class="mk" inputmode="decimal" autocomplete="off" maxlength="5" value="${v === 'TH' ? '' : h(v)}" placeholder="${v === 'TH' ? 'TH' : '–'}" aria-label="Markah ${h(m.nama)}"><span class="gred g${gred(v)}">${gred(v) || (v === 'TH' ? 'TH' : '–')}</span><button class="tp vTD" data-a="th" aria-pressed="${v === 'TH'}" aria-label="Tidak hadir, ${h(m.nama)}">TH</button></div>`; }).join('')}</section>`;
}
function kadStat(a, j) {
  const s = statUjian(a, j);
  return `<div class="stat3"><div><b>${s.isi}/${s.murid}</b><span>diisi</span></div><div><b>${s.avg == null ? '–' : s.avg.toFixed(1)}</b><span>purata</span></div><div><b>${s.n ? Math.round(s.lulus / s.n * 100) + '%' : '–'}</b><span>capai minimum</span></div></div>`;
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
  if (baris.length && tunggal) { if (baris.length === murid.length) { r.ikut = true; baris.forEach((b, i) => r.padan.set(murid[i].id, bacaMarkah(b))); } else r.salah.push(`${baris.length} markah tanpa nama, tetapi kelas ada ${murid.length} murid`); return r; }
  for (const b of baris) {
    const m = b.match(/^(.*?)[\s,;]+(\d{1,3}(?:\.\d+)?|TH)$/i), v = m && bacaMarkah(m[2]), nama = m && uraiNama(m[1])[0]?.nama, x = nama && murid.filter(y => y.nama === nama);
    if (x?.length === 1 && v !== null) r.padan.set(x[0].id, v); else if (!/^\W*(bil|no|nama)\b/i.test(b)) r.salah.push(b);
  }
  return r;
}

function sCadangan() {
  const a = ajarKini(); if (!a) return `<h1>Cadangan TP</h1>${tiadaAjar()}`;
  const sps = spAjar(a), murid = muridAjar(a), list = murid.map(m => ({ m, ...purata(m.id, sps), sah: ambil('tahunan', `${m.id}.${a.subjekId}`)?.nilai || '' }));
  const siap = list.filter(x => x.sah).length, boleh = list.filter(x => !x.sah && x.n).length;
  return `<div><h1>Cadangan TP</h1><p class="pudar">Purata semua TP yang direkod, dibundarkan (3.5 ke atas menjadi 4). TD dan ruang kosong tidak dikira. Cikgu yang menentukan TP akhir.</p></div>
  <section class="kad borang">${medan('Kelas dan subjek', `<select data-c="ajar">${pilihanAjar(senaraiAjar(), a.id)}</select>`)}
    <div class="baris antara"><div><span class="angka">${siap}</span> / ${murid.length} disahkan</div><button class="btn utama" data-a="sahSemua" ${boleh ? '' : 'disabled'}>Sahkan ${boleh} cadangan</button></div></section>
  ${murid.length ? `<section class="kad jad"><table class="sah"><thead><tr><th>Murid</th><th class="n">Rekod</th><th class="n">Purata</th><th>Cadangan</th><th style="min-width:120px">TP akhir</th></tr></thead><tbody>${list.map(x => `<tr><td><strong>${h(x.m.nama)}</strong></td><td class="n" data-l="Rekod">${x.n}/${sps.length}</td><td class="n" data-l="Purata">${x.avg == null ? '–' : x.avg.toFixed(1)}</td><td data-l="Cadangan">${lencana(cadang(x.avg))}</td><td data-l="TP akhir"><select data-c="sah" data-m="${x.m.id}" aria-label="TP akhir ${h(x.m.nama)}">${pilih([['', 'Belum'], ...[1, 2, 3, 4, 5, 6].map(n => [n, 'TP' + n])], x.sah)}</select></td></tr>`).join('')}</tbody></table></section>` : ''}`;
}

function ringkasUjian(a) {
  const u = statUjian(a, 'UPSA'), w = statUjian(a, 'UASA'), H = had(), julat = i => i === 5 ? `0–${H[4] - 1}` : `${H[i]}–${i ? H[i - 1] - 1 : 100}`, b = u.avg != null && w.avg != null ? w.avg - u.avg : null;
  return `<section class="kad"><h2>Ujian</h2><div class="jad"><table><thead><tr><th>Gred</th><th class="n">UPSA</th><th class="n">UASA</th></tr></thead><tbody>${[...'ABCDEF'].map((g, i) => `<tr><td><span class="gred g${g}">${g}</span> <span class="pudar">${julat(i)}</span></td><td class="n">${u.g[g]}</td><td class="n">${w.g[g]}</td></tr>`).join('')}<tr><td>Tidak hadir</td><td class="n">${u.th}</td><td class="n">${w.th}</td></tr><tr><td><strong>Purata</strong></td><td class="n"><strong>${u.avg?.toFixed(1) ?? '–'}</strong></td><td class="n"><strong>${w.avg?.toFixed(1) ?? '–'}</strong></td></tr></tbody></table></div>${b == null ? '' : `<p style="margin-top:10px">Purata ${b >= 0 ? 'naik' : 'turun'} <strong>${Math.abs(b).toFixed(1)}</strong> markah dari UPSA ke UASA.</p>`}</section>`;
}
function sRingkasan() {
  const a = ajarKini(); if (!a) return `<h1>Ringkasan</h1>${tiadaAjar()}`;
  const sps = spAjar(a), murid = muridAjar(a), kira = Object.fromEntries([1, 2, 3, 4, 5, 6, 'TD'].map(k => [k, 0]));
  for (const m of murid) for (const s of sps) { const v = tpNilai(m.id, s.id); if (v !== '') kira[v]++; }
  const jum = Object.values(kira).reduce((x, y) => x + y, 0), maks = Math.max(1, ...Object.values(kira));
  const bantu = murid.map(m => ({ m, ...purata(m.id, sps) })).filter(x => x.avg != null && x.avg < 2.5).sort((x, y) => x.avg - y.avg);
  return `<h1>Ringkasan</h1><section class="kad borang">${medan('Kelas dan subjek', `<select data-c="ajar">${pilihanAjar(senaraiAjar(), a.id)}</select>`)}
    <div class="baris antara"><span><span class="angka">${jum}</span> daripada ${murid.length * sps.length} TP direkod</span><button class="btn" data-a="csv" ${murid.length ? '' : 'disabled'}>Muat turun untuk Excel</button></div></section>
  <section class="pentas padat"><div class="kata"><h2>Taburan TP</h2><p class="huraian">${h(a.kelas.nama)} · ${h(a.subjek.nama)}. TD: ${kira.TD}</p></div>${tangga([1, 2, 3, 4, 5, 6].map(n => kira[n]), 'Taburan TP')}</section>
  ${ringkasUjian(a)}
  <section class="kad"><h2>Perlu bimbingan (purata bawah 2.5)</h2>${bantu.map(x => `<div class="butir"><span class="tumbuh">${h(x.m.nama)}</span><span class="pudar">purata ${x.avg.toFixed(1)}</span>${lencana(cadang(x.avg))}</div>`).join('') || '<p class="pudar">Tiada murid setakat ini.</p>'}</section>
  <section class="kad"><h2>Liputan setiap SP</h2>${sps.map(s => { const n = murid.filter(m => tpNilai(m.id, s.id) !== '').length; return `<div class="butir"><span class="kod">${h(s.kod)}</span><span class="tumbuh">${h(s.teks)}</span><span class="pudar" style="white-space:nowrap">${n}/${murid.length}</span></div>`; }).join('') || '<p class="pudar">Belum ada SP.</p>'}</section>`;
}

const SEBAB = [[1, 'Rajin berusaha'], [1, 'Membantu rakan'], [1, 'Aktif di kelas'], [1, 'Siap tugasan'], [1, 'Berdisiplin'], [-1, 'Tidak siap tugasan'], [-1, 'Mengganggu kelas'], [-1, 'Lewat masuk kelas']];
function sToken() {
  const ks = kelasSesi(), k = ks.find(k => k.id === st.kelasTok) || ks.find(k => k.id === ajarKini()?.kelasId) || ks[0]; if (!k) return `<h1>Token sahsiah</h1>${tiadaAjar()}`;
  if (st.kelasTok !== k.id) { st.kelasTok = k.id; st.tok.clear(); }
  const murid = muridKelas(k.id), ids = new Set(murid.map(m => m.id)), tok = senarai('token', t => ids.has(t.muridId)), jum = {};
  st.tok.forEach(id => ids.has(id) || st.tok.delete(id));
  for (const t of tok) jum[t.muridId] = (jum[t.muridId] || 0) + Number(t.nilai);
  return `<div><h1>Token sahsiah</h1><p class="pudar">Tekan seorang atau beberapa murid, kemudian beri pujian atau teguran.</p></div>
  <section class="kad baris"><div class="tumbuh">${medan('Kelas', `<select data-c="kelasTok">${pilih(ks.map(k => [k.id, k.nama]), k.id)}</select>`)}</div><button class="btn" style="align-self:end" data-a="tokSemua">${murid.length && st.tok.size === murid.length ? 'Nyahpilih semua' : 'Pilih semua'}</button></section>
  <div class="grid">${murid.map(m => `<button class="tok" data-a="tok" data-id="${m.id}" aria-pressed="${st.tok.has(m.id)}"><span>${h(m.nama)}</span><b class="${jum[m.id] < 0 ? 'neg' : ''}">${jum[m.id] > 0 ? '+' : ''}${jum[m.id] || 0}</b></button>`).join('')}</div>
  <div id="tokbar">${tokBar()}</div>
  <section class="kad"><h2>Rekod terkini</h2>${tok.sort((a, b) => b.u - a.u).slice(0, 20).map(t => `<div class="butir"><b style="min-width:30px">${t.nilai > 0 ? '+' : ''}${h(t.nilai)}</b><span class="tumbuh">${h(ambil('murid', t.muridId)?.nama)}<br><span class="pudar">${h(t.sebab)} · ${tarikhMs(t.tarikh)}</span></span><button class="btn kosong bahaya" data-a="tokPadam" data-id="${t.id}">Padam</button></div>`).join('') || '<p class="pudar">Belum ada token.</p>'}</section>`;
}
const tokBar = () => st.tok.size ? `<section class="kad lekat baris antara"><strong>${st.tok.size} murid dipilih</strong><div class="baris"><button class="btn utama" data-a="tokBeri" data-n="1">Beri pujian</button><button class="btn bahaya" data-a="tokBeri" data-n="-1">Beri teguran</button></div></section>` : '';

function sKelas(id) {
  const k = id && ambil('kelas', id);
  if (!k) return `<div class="baris antara"><h1>Kelas dan murid</h1><span class="pudar">Sesi ${sesi()}</span></div>
    <div class="baris"><button class="btn utama" data-a="kelasEdit">Tambah kelas</button><button class="btn" data-a="pukal">Tambah banyak kelas sekaligus</button><button class="btn" data-a="sesiBaharu">Mulakan sesi ${sesi() + 1}</button></div>
    <div class="grid">${kelasSesi().map(k => `<a class="kad petak" href="#/kelas/${k.id}"><strong style="font-size:1.15rem">${h(k.nama)}</strong><span class="pudar">Tahun ${h(k.tahun)} · ${muridKelas(k.id).length} murid</span><span>${senaraiAjar().filter(a => a.kelasId === k.id).map(a => h(a.subjek.nama)).join(', ') || '<span class="pudar">Belum ada subjek</span>'}</span></a>`).join('') || `<p class="pudar">Belum ada kelas untuk sesi ${sesi()}.</p>`}</div>`;
  const m = muridKelas(id), kel = muridKeluar(id), sub = senarai('subjek').sort(abjad), aj = senarai('ajar', a => a.kelasId === id);
  return `<div><a href="#/kelas" class="btn kosong" style="margin-left:-10px">${ik('kiri')} Semua kelas</a><div class="baris antara"><h1>${h(k.nama)}</h1><div class="baris"><button class="btn" data-a="kelasEdit" data-id="${id}">Sunting</button><button class="btn bahaya" data-a="kelasPadam" data-id="${id}">Padam</button></div></div><p class="pudar">Tahun ${h(k.tahun)} · Sesi ${h(k.sesi)}</p></div>
  <section class="kad"><h2>Subjek yang cikgu ajar di kelas ini</h2>${sub.length ? `<div class="baris" style="gap:4px 20px">${sub.map(s => `<label class="barisk"><input type="checkbox" data-c="ajarTanda" data-k="${id}" data-s="${s.id}" ${aj.some(a => a.subjekId === s.id) ? 'checked' : ''}>${h(s.nama)}</label>`).join('')}</div>` : '<a class="btn" href="#/sp">Tambah subjek dahulu</a>'}</section>
  <section class="kad"><div class="baris antara"><h2>${m.length} murid</h2><div class="baris"><button class="btn" data-a="muridSatu" data-id="${id}">Tambah seorang</button><button class="btn utama" data-a="muridTampal" data-id="${id}">${m.length ? 'Kemas kini senarai' : 'Tampal senarai nama'}</button></div></div>
    ${m.length ? '<label class="barisk"><input type="checkbox" data-c="pilihM" value="semua">Pilih semua</label>' : ''}${m.map((x, i) => `<div class="butir"><input type="checkbox" data-c="pilihM" value="${x.id}" ${st.pilihM.has(x.id) ? 'checked' : ''} aria-label="Pilih ${h(x.nama)}"><span class="pudar" style="min-width:22px">${i + 1}</span><span class="tumbuh">${h(x.nama)}</span><span class="pudar">${h(x.jantina)}</span><button class="btn kosong" data-a="muridEdit" data-id="${x.id}">Sunting</button></div>`).join('')}</section>
  <div id="tokbar">${muridBar()}</div>
  ${kel.length ? `<section class="kad"><h2>Sudah pindah keluar (${kel.length})</h2>${kel.map(x => `<div class="butir"><span class="tumbuh">${h(x.nama)}<br><span class="pudar">${tarikhMs(x.keluar)} · rekod disimpan</span></span><button class="btn" data-a="muridBalik" data-id="${x.id}">Masuk semula</button></div>`).join('')}</section>` : ''}`;
}
const muridBar = () => st.pilihM.size ? `<section class="kad lekat baris antara"><strong>${st.pilihM.size} murid dipilih</strong><div class="baris"><button class="btn utama" data-a="muridPindah">Pindah kelas</button><button class="btn" data-a="muridKeluar">Pindah keluar</button><button class="btn bahaya" data-a="muridPadam">Padam</button></div></section>` : '';

function sSp() {
  const sub = senarai('subjek').sort(abjad), s = sub.find(x => x.id === st.subjek) || sub[0]; st.subjek = s?.id;
  const th = st.tahun ||= Number(senaraiAjar().find(a => a.subjekId === s?.id)?.kelas.tahun) || 1, sps = s ? spUntuk(s.id, th) : [], ks = kelasSesi(), aj = new Set(senarai('ajar').map(a => `${a.kelasId}.${a.subjekId}`));
  return `<h1>Subjek dan SP</h1>
  <section class="kad borang"><h2>Tambah atau tukar DSKP</h2><p class="pudar">Pilih satu atau beberapa PDF. EZ-PBD mengesan subjek, tahun dan SP, kemudian cikgu semak sebelum menyimpan. TP yang sudah direkod kekal.</p>
    <div class="baris"><button class="btn utama" data-a="dskp">Muat naik DSKP (PDF)</button><button class="btn" data-a="dskpTeks">Tampal teks</button><button class="btn" data-a="subjekEdit">Tambah subjek tanpa PDF</button></div><input type="file" id="fail" accept="application/pdf,.pdf" multiple hidden></section>
  ${s ? `<section class="kad borang"><div class="dua">${medan('Subjek', `<select data-c="subjek">${pilih(sub.map(x => [x.id, x.nama]), s.id)}</select>`)}${medan('Tahun', `<select data-c="tahun">${pilih([1, 2, 3, 4, 5, 6].map(n => [n, 'Tahun ' + n]), th)}</select>`)}</div>
    <div><strong>${h(s.nama)} diajar di kelas (sesi ${sesi()})</strong>${ks.length ? `<div class="baris" style="gap:4px 20px">${ks.map(k => `<label class="barisk"><input type="checkbox" data-c="ajarTanda" data-k="${k.id}" data-s="${s.id}" ${aj.has(`${k.id}.${s.id}`) ? 'checked' : ''}>${h(k.nama)}</label>`).join('')}</div>` : '<p class="pudar">Belum ada kelas.</p>'}</div>
    <div class="baris"><button class="btn" data-a="spEdit">Tambah satu SP</button><button class="btn" data-a="subjekEdit" data-id="${s.id}">Sunting subjek</button></div></section>
  <section class="kad"><div class="baris antara"><h2>${sps.length} SP · ${h(s.nama)} Tahun ${th}</h2>${sps.length ? '<button class="btn kosong bahaya" data-a="spKosong">Padam semua SP ini</button>' : ''}</div>${sps.map(x => `<div class="butir"><span class="kod">${h(x.kod)}</span><span class="tumbuh">${h(x.teks)}</span><button class="btn kosong" data-a="spEdit" data-id="${x.id}">Sunting</button></div>`).join('') || '<p class="pudar" style="margin-top:8px">Belum ada SP untuk tahun ini.</p>'}</section>` : ''}`;
}

function sTetapan() {
  const f = lokal.get('fail');
  return `<h1>Tetapan</h1>
  ${contoh() ? '<section class="amaran baris antara"><span>EZ-PBD sedang menggunakan <strong>data contoh</strong>. Ia tidak dihantar ke Drive.</span><button class="btn bahaya" data-a="contohPadam">Padam data contoh</button></section>' : ''}
  <section class="kad borang"><h2>Google Drive</h2><p class="pudar">Semua rekod disimpan dalam satu Google Sheets, dalam folder EZ-PBD di Drive cikgu. EZ-PBD tidak boleh melihat fail lain.</p>
    <div class="baris"><button type="button" class="btn utama" data-a="segerak">${drive.bersambung() ? 'Segerak sekarang' : 'Sambung dan segerak'}</button>${f ? `<a class="btn" target="_blank" rel="noopener" href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(f)}">Buka fail</a>` : ''}${drive.bersambung() ? '<button type="button" class="btn kosong" data-a="putus">Putuskan</button>' : ''}</div>
    <details><summary>Google Client ID</summary><form class="borang" data-f="client">${medan('Google Client ID', `<input name="client" value="${h(idKlien())}" placeholder="…apps.googleusercontent.com" autocomplete="off" spellcheck="false">`)}<div class="baris"><button class="btn">Simpan ID</button></div></form></details>
    <p class="pudar">Ubah rekod dalam EZ-PBD sahaja. Perubahan yang ditaip terus dalam Google Sheets tidak dikesan.</p></section>
  <section class="kad borang"><h2>Sesi persekolahan</h2>${medan('Tahun', `<select data-c="sesi">${pilih([...new Set([sesi(), new Date().getFullYear(), new Date().getFullYear() + 1, ...senarai('kelas').map(k => Number(k.sesi))])].sort().map(y => [y, y]), sesi())}</select>`)}<p class="pudar">Pilih tahun lama untuk melihat semula rekodnya.</p><div><button class="btn utama" data-a="sesiBaharu">Mulakan sesi ${sesi() + 1}</button></div></section>
  <section class="kad borang"><h2>Skala gred ujian</h2><p class="pudar">Markah minimum bagi setiap gred. Di bawah E ialah F. Gred D dikira mencapai tahap minimum.</p><div class="lima">${had().map((x, i) => medan('ABCDE'[i], `<input data-c="gred" inputmode="numeric" value="${x}">`)).join('')}</div></section>
  <section class="kad borang"><h2>Sandaran dan peranti</h2><div class="baris"><button class="btn" data-a="sandar">Muat turun sandaran</button><button class="btn" data-a="pulih">Pulihkan sandaran</button><input type="file" id="failPulih" accept=".json,application/json" hidden><button class="btn bahaya" data-a="kosongkan">Kosongkan peranti ini</button></div><p class="pudar">Rekod murid tersimpan dalam peranti ini. Pastikan telefon dan laptop berkunci.</p></section>`;
}
const sLagi = () => `<h1>Lagi</h1><div class="grid">${NAV.filter(n => n[3]).map(([p, t, i]) => `<a class="kad petak" href="#/${p}">${ik(i)}<strong>${t}</strong></a>`).join('')}</div>`;

const NAV = [['utama', 'Utama', 'utama'], ['rekod', 'Rekod', 'rekod'], ['token', 'Token', 'token'], ['cadangan', 'Cadangan', 'cadangan'], ['ringkasan', 'Ringkasan', 'ringkasan', 1], ['kelas', 'Kelas dan murid', 'kelas', 1], ['sp', 'Subjek dan SP', 'sp', 1], ['tetapan', 'Tetapan', 'tetapan', 1]];
const SKRIN = { utama: sUtama, rekod: sRekod, token: sToken, cadangan: sCadangan, ringkasan: sRingkasan, kelas: sKelas, sp: sSp, tetapan: sTetapan, lagi: sLagi };
const laluan = () => { const [, p, id] = location.hash.split('/'); return [SKRIN[p] ? p : 'utama', id]; };
function lukis() {
  const [p, id] = laluan();
  $('#nav').innerHTML = `<div class="jenama"><b>EZ</b>PBD</div>` + NAV.map(([k, t, i, l]) => `<a class="${l ? 'lp' : ''}" href="#/${k}" ${k === p ? 'aria-current="page"' : ''}>${ik(i)}<span>${t}</span></a>`).join('')
    + `<a class="hp" href="#/lagi" ${p === 'lagi' || NAV.find(n => n[0] === p)?.[3] ? 'aria-current="page"' : ''}>${ik('lagi')}<span>Lagi</span></a>`;
  main.innerHTML = SKRIN[p](id); lukisAtas();
  document.title = (NAV.find(n => n[0] === p)?.[1] || 'Lagi') + ' | EZ-PBD';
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
  if (!bahagian.length) { await dialog(`<h2>Tiada SP ditemui</h2><p>${h(fail)}</p><p>${h(nota || 'Tiada kod seperti 1.1.1 ditemui. Cuba "Tampal teks" atau tambah SP satu per satu.')}</p>`, { ok: '' }); return 0; }
  // Fail PJPK: bahagian pertama PJ, kedua PK.
  const pecah = teka.nama.split(/ dan /i), namaBah = i => bahagian.length > 1 && pecah.length === bahagian.length ? pecah[i] : teka.nama;
  let jumlah = 0;
  for (const [i, b] of bahagian.entries()) jumlah += await semakBahagian(b, namaBah(i), teka.tahun || st.tahun || 1, fail, bahagian.length > 1 ? `Bahagian ${i + 1} daripada ${bahagian.length}, halaman ${b.dari}–${b.hingga}` : '');
  return jumlah;
}
async function semakBahagian(b, nama, tahun, fail, label) {
  const cariS = n => senarai('subjek').find(s => s.nama.toLowerCase() === n.trim().toLowerCase());
  let ada = new Map(), subjek, th = tahun;
  const f = await dialog(`<div><h2>Semak SP</h2><p class="pudar">${h([fail, label].filter(Boolean).join(' · '))}</p></div>
    <div class="dua">${medan('Subjek (taip nama baharu untuk menambahnya)', `<input name="subjek" required value="${h(nama)}" list="dsub"><datalist id="dsub">${senarai('subjek').map(s => `<option>${h(s.nama)}</option>`).join('')}</datalist>`)}${medan('Tahun', `<select name="tahun">${pilih([1, 2, 3, 4, 5, 6].map(n => [n, 'Tahun ' + n]), tahun)}</select>`)}</div>
    <div id="cara"></div><div class="baris antara"><strong id="bilsp"></strong><span class="baris"><button type="button" class="btn kosong" id="semuaSp">Pilih semua</button><button type="button" class="btn kosong" id="tiadaSp">Kosongkan</button></span></div>
    <div>${b.sp.map((x, i) => `<div class="semak"><input type="checkbox" name="p" value="${i}" ${x.tiada ? '' : 'checked'} aria-label="Ambil SP ${h(x.kod)}"><b>${h(x.kod)}</b><div><textarea name="t${i}" rows="1" aria-label="Teks SP ${h(x.kod)}">${h(x.teks)}</textarea><span class="pudar" data-i="${i}"></span></div></div>`).join('')}</div>`, {
    ok: 'Simpan SP', lebar: true, sedia: d => {
      const kira = () => { const n = $$('[name=p]:checked', d).length; $('#bilsp', d).textContent = `${n} daripada ${b.sp.length} SP dipilih`; $('button[value=ok]', d).disabled = !n; };
      const banding = () => {
        subjek = cariS($('[name=subjek]', d).value); th = Number($('[name=tahun]', d).value);
        ada = new Map((subjek ? spUntuk(subjek.id, th) : []).map(x => [x.kod, x]));
        $$('[data-i]', d).forEach(el => { const x = b.sp[el.dataset.i], l = ada.get(x.kod); el.textContent = x.tiada ? 'Tiada standard pada tahun ini, tidak dipilih' : l ? (l.teks === x.teks ? 'Sama seperti sekarang' : 'Sekarang: ' + l.teks) : x.beza ? `Teks berbeza di halaman lain. Semak halaman ${x.hal}.` : ada.size ? 'SP baharu' : ''; });
        const ids = new Set([...ada.values()].map(x => x.id)), tp = senarai('tp', t => ids.has(t.spId) && t.nilai !== ''), dalam = tp.some(t => Number(ambil('kelas', ambil('murid', t.muridId)?.kelasId)?.sesi) >= sesi());
        const kod = new Set(b.sp.filter(x => !x.tiada).map(x => x.kod)), lebih = [...ada.values()].filter(x => !kod.has(x.kod)).length;
        $('#cara', d).innerHTML = !ada.size ? '' : `<div class="amaran borang"><strong>${ada.size} SP sudah ada untuk subjek dan tahun ini</strong>
          <label class="barisk"><input type="radio" name="cara" value="kemas" ${tp.length && !dalam ? '' : 'checked'}><span>Kemas kini SP sedia ada. Semua TP kekal.</span></label>
          <label class="barisk"><input type="radio" name="cara" value="baharu" ${dalam ? 'disabled' : ''} ${tp.length && !dalam ? 'checked' : ''}><span>DSKP baharu mulai sesi ${sesi()}. Sesi lama kekal dengan SP lama.${dalam ? ` <span class="pudar">Tidak boleh dipilih kerana TP sesi ${sesi()} sudah direkod.</span>` : ''}</span></label>
          ${lebih ? `<label class="barisk"><input type="checkbox" name="buang"><span>Buang ${lebih} SP lama yang tiada dalam DSKP ini. SP yang sudah ada TP dikekalkan.</span></label>` : ''}</div>`;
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
  simpan('sp', pilihan.map(({ x, teks }) => ({ ...(baharu ? { mula: sesi() } : { id: ada.get(x.kod)?.id }), subjekId: s.id, tahun: th, kod: x.kod, teks })));
  st.subjek = s.id; st.tahun = th; return pilihan.length;
}
async function bacaFail(file) {
  dialog(`<h2>Membaca DSKP</h2><p>${h(file.name)}</p><p id="maju" class="pudar">Membuka fail…</p><div class="bar"><i id="majubar" style="width:0"></i></div>`, { ok: '' });
  const d = dlg; let batal = false; const tutup = () => { batal = true; }; d.addEventListener('close', tutup, { once: true });
  try {
    const pdfjs = await import('../vendor/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
    return await bacaPdf(pdfjs, new Uint8Array(await file.arrayBuffer()), (n, j) => {
      if (batal) throw Error('batal');
      $('#maju', d).textContent = `Halaman ${n} daripada ${j}`; $('#majubar', d).style.width = n / j * 100 + '%';
    });
  } catch (e) { if (batal) return null; console.error(e); return { gagal: true }; } finally { d.removeEventListener('close', tutup); if (d.open) d.close(); }
}
async function bacaBanyak(files) {
  let sp = 0; const gagal = [];
  for (const file of files) {
    const r = await bacaFail(file); if (!r) break;
    if (r.gagal) { gagal.push(file.name); continue; }
    sp += await semakSp(r.bahagian, tekaFail(file.name), file.name, r.adaTeks ? '' : 'PDF ini ialah gambar imbasan, jadi teksnya tidak boleh dibaca. Guna DSKP asal daripada KPM atau "Tampal teks".');
  }
  lukis(); toast(gagal.length ? `Tidak dapat dibaca: ${gagal.join(', ')}. Pastikan ia PDF yang tidak berkunci.` : sp ? `${sp} SP disimpan.` : 'Tiada SP disimpan.');
}

/* ---------- Murid ---------- */
function uraiNama(teks) {
  return teks.split(/\r?\n/).map(b => b.split('\t').map(x => x.trim()).filter(x => /\p{L}{2}/u.test(x)).sort((a, c) => c.length - a.length)[0] || '')
    .map(x => x.replace(/^\d+\s*[.)\-]?\s*/, '').replace(/\s+/g, ' ').trim().toUpperCase()).filter(x => x && !/^(NAMA|NAMA MURID|NAMA PENUH)$/.test(x))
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
  if (!r.balik.length && !r.lain.length && !r.tiada.length) { simpan('murid', tambah(r.baharu)); lukis(); return toast(r.baharu.length ? `${r.baharu.length} murid ditambah.` : 'Tiada perubahan. Semua nama sudah ada.'); }
  const kump = (tajuk, nota, nama, arr, tanda, extra = () => '') => arr.length ? `<div class="kumpulan"><strong>${tajuk} (${arr.length})</strong><p class="pudar">${nota}</p>${arr.map((m, i) => `<label class="barisk"><input type="checkbox" name="${nama}" value="${m.id || i}" ${tanda ? 'checked' : ''}><span>${h(m.nama)}${extra(m)}</span></label>`).join('')}</div>` : '';
  const f = await dialog(`<div><h2>Semak perubahan ${h(ambil('kelas', kelasId).nama)}</h2><p class="pudar">${r.sama} murid tidak berubah.</p></div>${kump('Murid baharu', 'Akan ditambah.', 'baharu', r.baharu, true)}${kump('Pernah pindah keluar', 'Dimasukkan semula bersama rekod lama.', 'balik', r.balik, true)}${kump('Ada di kelas lain', 'Dipindahkan ke kelas ini bersama rekodnya. Nyahtanda jika orang berbeza dengan nama sama.', 'lain', r.lain, true, m => ` <span class="pudar">dari ${h(m.dari)}</span>`)}${kump('Tiada dalam senarai baharu', 'Tanda mereka yang sudah pindah keluar. Rekod kekal. Jika ejaan nama sahaja berubah, sunting nama itu, jangan tandakan di sini.', 'tiada', r.tiada, false)}`, { ok: 'Simpan perubahan', lebar: true });
  if (!f) return; const ada = (n, x) => f.getAll(n).includes(String(x));
  simpan('murid', tambah([...r.baharu.filter((_, i) => ada('baharu', i)), ...r.lain.filter(m => !ada('lain', m.id))]));
  simpan('murid', [...r.balik.filter(m => ada('balik', m.id)), ...r.lain.filter(m => ada('lain', m.id))].map(m => ({ id: m.id, kelasId, keluar: '' })));
  simpan('murid', r.tiada.filter(m => ada('tiada', m.id)).map(m => ({ id: m.id, keluar: hariIni() }))); lukis(); toast('Senarai murid dikemas kini.');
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
  segerak: () => jalanSegerak(true), putus() { drive.putus(); lukis(); },
  bukaAjar(b) { st.ajar = b.dataset.id; lokal.set('ajar', st.ajar); },
  jenis(b) { st.jenis = b.dataset.v; lokal.set('jenis', st.jenis); st.baruIsi = null; lukis(); $(`[data-a=jenis][data-v=${st.jenis}]`)?.focus({ preventScroll: true }); },
  sambung(b) { st.ajar = b.dataset.id; lokal.set('ajar', st.ajar); st.sp[st.ajar] = b.dataset.s; st.jenis = 'PBD'; lokal.set('jenis', 'PBD'); location.hash = '#/rekod'; },
  tarikh(b) { const n = Number(b.dataset.v); st.tarikh = n ? anjakHari(n) : null; lukis(); },
  tarikhSemua() {
    const a = ajarKini(), sp = ambil('sp', st.sp[a.id]), tk = tarikhTp(), lama = tarikhLain(muridAjar(a), sp, tk).map(r => ({ id: r.id, tarikh: r.tarikh }));
    simpan('tp', lama.map(r => ({ id: r.id, tarikh: tk }))); lukis(); toast(`Tarikh ${lama.length} TP ditukar.`, 'Buat asal', () => { simpan('tp', lama); lukis(); });
  },
  th(b) { const row = b.closest('.murid'); setMarkah(row, b.getAttribute('aria-pressed') === 'true' ? '' : 'TH'); },
  async tampalMarkah() {
    const a = ajarKini(), j = st.jenis, murid = muridAjar(a), f = await dialog(`<h2>Tampal markah</h2><p class="pudar">Salin lajur nama dan markah dari Excel. Boleh juga tampal ${murid.length} markah sahaja, ikut susunan nama dalam EZ-PBD.</p>${medan('Nama dan markah', '<textarea name="t" rows="10" required autofocus placeholder="Ahmad bin Ali&#9;78&#10;Siti binti Abu&#9;TH"></textarea>')}<div id="hsl" class="pudar"></div>`, { ok: 'Simpan markah', lebar: true, sedia: d => { const k = () => { const r = uraiMarkah($('textarea', d).value, murid); $('button[value=ok]', d).disabled = !r.padan.size; $('#hsl', d).innerHTML = $('textarea', d).value.trim() ? `${r.padan.size} markah dikenal pasti${r.ikut ? ', ikut susunan nama' : ''}.${r.salah.length ? `<p class="amaran">${r.salah.length} baris tidak sepadan dan akan dilangkau: ${r.salah.slice(0, 4).map(h).join('; ')}</p>` : ''}` : ''; }; $('textarea', d).oninput = k; k(); } });
    if (!f) return; const r = uraiMarkah(f.get('t'), murid), asal = [...r.padan.keys()].map(m => ({ id: ujianId(m, a.subjekId, j), nilai: markah(m, a.subjekId, j) })), tk = tarikhUjian(a, j);
    simpan('ujian', [...r.padan].map(([m, nilai]) => ({ id: ujianId(m, a.subjekId, j), muridId: m, subjekId: a.subjekId, jenis: j, nilai, tarikh: tk }))); lukis(); toast(`${r.padan.size} markah disimpan.`, 'Buat asal', () => { simpan('ujian', asal); lukis(); });
  },
  tp: b => setTp(b, b.dataset.v),
  spGerak(b) { const a = ajarKini(), s = spAjar(a), i = s.findIndex(x => x.id === st.sp[a.id]); st.sp[a.id] = s[i + Number(b.dataset.g)]?.id || st.sp[a.id]; st.baruIsi = null; lukis(); },
  tapis(b) { st.tapis = b.dataset.v; st.baruIsi = null; lukis(); },
  async nota(b) {
    const m = ambil('murid', b.closest('.murid').dataset.m), a = ajarKini(), sp = ambil('sp', st.sp[a.id]), r = ambil('tp', tpId(m.id, sp.id));
    const f = await dialog(`<div><h2>${h(m.nama)}</h2><p class="pudar">SP ${h(sp.kod)}</p></div>${medan('Catatan', `<textarea name="c" autofocus>${h(r?.catatan)}</textarea>`)}`);
    if (!f) return; simpan('tp', { id: tpId(m.id, sp.id), muridId: m.id, spId: sp.id, nilai: r?.nilai ?? '', tarikh: r?.tarikh || hariIni(), catatan: f.get('c').trim() }); lukis();
  },
  async isiPantas() {
    const a = ajarKini(), sps = spAjar(a), kini = st.sp[a.id], murid = muridAjar(a), kosongSp = id => murid.filter(m => tpNilai(m.id, id) === '');
    const f = await dialog(`<h2>Isi pantas</h2><p class="pudar">Hanya ruang kosong diisi. TP yang sudah direkod tidak berubah. Tarikh: <strong>${tarikhMs(tarikhTp())}</strong>.</p>${medan('TP', `<select name="v">${pilih([[1, 'TP1'], [2, 'TP2'], [3, 'TP3'], [4, 'TP4'], [5, 'TP5'], [6, 'TP6'], ['TD', 'TD, tidak ditaksir']], 3)}</select>`)}
      <details ${kosongSp(kini).length ? '' : 'open'}><summary>Pilih SP lain juga</summary>${sps.map(s => `<label class="semak" style="grid-template-columns:22px 58px minmax(0,1fr)"><input type="checkbox" name="s" value="${s.id}" ${s.id === kini ? 'checked' : ''} style="margin:0"><b style="margin:0">${h(s.kod)}</b><span>${h(s.teks)} <span class="pudar">(${kosongSp(s.id).length} kosong)</span></span></label>`).join('')}</details><strong id="bilisi"></strong>`, { ok: 'Isi', sedia: d => { const k = () => { const n = $$('[name=s]:checked', d).reduce((n, x) => n + kosongSp(x.value).length, 0); $('#bilisi', d).textContent = `${n} ruang kosong akan diisi`; $('button[value=ok]', d).disabled = !n; }; d.onchange = k; k(); } });
    if (!f) return; const v = f.get('v'), rows = f.getAll('s').flatMap(spId => kosongSp(spId).map(m => ({ id: tpId(m.id, spId), muridId: m.id, spId, nilai: v === 'TD' ? v : Number(v), tarikh: tarikhTp(), catatan: ambil('tp', tpId(m.id, spId))?.catatan || '' })));
    simpan('tp', rows); lukis(); raikan(rows.length, 'TP diisi'); toast(`${rows.length} TP diisi.`, 'Buat asal', () => { simpan('tp', rows.map(r => ({ id: r.id, nilai: '' }))); lukis(); });
  },
  sahSemua() {
    const a = ajarKini(), sps = spAjar(a), rows = muridAjar(a).filter(m => !ambil('tahunan', `${m.id}.${a.subjekId}`)?.nilai).map(m => ({ id: `${m.id}.${a.subjekId}`, muridId: m.id, subjekId: a.subjekId, nilai: cadang(purata(m.id, sps).avg) })).filter(r => r.nilai);
    simpan('tahunan', rows); lukis(); toast(`${rows.length} TP akhir disahkan.`, 'Buat asal', () => { simpan('tahunan', rows.map(r => ({ id: r.id, nilai: '' }))); lukis(); });
  },
  csv() {
    const a = ajarKini(), sps = spAjar(a), q = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
    const rows = [['Bil', 'Nama', 'Jantina', ...sps.map(s => 'SP ' + s.kod), 'Purata', 'Cadangan', 'TP akhir', 'UPSA', 'Gred UPSA', 'UASA', 'Gred UASA'], ...muridAjar(a).map((m, i) => { const p = purata(m.id, sps); return [i + 1, m.nama, m.jantina, ...sps.map(s => tpNilai(m.id, s.id)), p.avg?.toFixed(2), cadang(p.avg), ambil('tahunan', `${m.id}.${a.subjekId}`)?.nilai, ...['UPSA', 'UASA'].flatMap(j => { const v = markah(m.id, a.subjekId, j); return [v, gred(v)]; })]; })];
    muatTurun(`PBD ${a.kelas.nama} ${a.subjek.nama} ${sesi()}.csv`, '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n'), 'text/csv');
  },
  tok(b) { const id = b.dataset.id; st.tok.has(id) ? st.tok.delete(id) : st.tok.add(id); b.setAttribute('aria-pressed', st.tok.has(id)); $('#tokbar').innerHTML = tokBar(); },
  tokSemua() { const m = muridKelas(st.kelasTok); st.tok = st.tok.size === m.length ? new Set() : new Set(m.map(x => x.id)); lukis(); },
  async tokBeri(b) {
    const n = Number(b.dataset.n), l = SEBAB.filter(s => s[0] === n);
    const f = await dialog(`<h2>${n > 0 ? 'Pujian' : 'Teguran'} untuk ${st.tok.size} murid</h2>${medan('Sebab', `<select name="s">${pilih(l.map(s => [s[1], s[1]]))}</select>`)}${medan('Sebab lain (pilihan)', '<input name="lain" maxlength="80">')}${medan('Bilangan token', `<select name="n">${pilih([1, 2, 3, 4, 5].map(x => [x, x]))}</select>`)}`, { ok: 'Beri token' });
    if (!f) return; const rows = simpan('token', [...st.tok].map(muridId => ({ muridId, nilai: n * f.get('n'), sebab: f.get('lain').trim() || f.get('s'), tarikh: hariIni() })));
    raikan((n > 0 ? '+' : '−') + f.get('n'), n > 0 ? 'Pujian' : 'Teguran'); st.tok.clear(); lukis(); toast(`Token diberi kepada ${rows.length} murid.`, 'Buat asal', () => { padam('token', rows.map(r => r.id)); lukis(); });
  },
  tokPadam(b) { const r = ambil('token', b.dataset.id); padam('token', r.id); lukis(); toast('Token dipadam.', 'Buat asal', () => { simpan('token', { ...r, d: 0 }); lukis(); }); },
  async kelasEdit(b) {
    const k = b.dataset.id ? ambil('kelas', b.dataset.id) : null;
    const f = await dialog(`<h2>${k ? 'Sunting kelas' : 'Tambah kelas'}</h2>${medan('Nama kelas', `<input name="nama" required value="${h(k?.nama)}" placeholder="5 BIJAK" autofocus>`)}${medan('Tahun', `<select name="tahun">${pilih([1, 2, 3, 4, 5, 6].map(n => [n, 'Tahun ' + n]), k?.tahun || 1)}</select>`)}`, {
      sedia: d => { if (!k) $('[name=nama]', d).oninput = e => { const n = e.target.value.trim()[0]; if (n >= '1' && n <= '6') $('[name=tahun]', d).value = n; }; } });
    if (!f || !f.get('nama').trim()) return; const [r] = simpan('kelas', { id: k?.id, nama: f.get('nama').trim().toUpperCase(), tahun: Number(f.get('tahun')), sesi: k?.sesi || sesi() });
    if (k) lukis(); else location.hash = '#/kelas/' + r.id;
  },
  async kelasPadam(b) { const k = ambil('kelas', b.dataset.id); if (await pasti(`Padam ${k.nama}?`, `${muridKelas(k.id).length} murid bersama semua TP dan token mereka akan dipadam, termasuk dalam Drive.`)) { padam('kelas', k.id); location.hash = '#/kelas'; } },
  async muridSatu(b) {
    const f = await dialog(`<h2>Tambah seorang murid</h2>${medan('Nama', '<input name="nama" required autofocus>')}${medan('Jantina', `<select name="j">${pilih([['', 'Ikut nama (BIN atau BINTI)'], ['L', 'Lelaki'], ['P', 'Perempuan']], '')}</select>`)}`, { ok: 'Seterusnya' });
    const m = f && uraiNama(f.get('nama'))[0]; if (m) await semakSenarai(b.dataset.id, [{ ...m, jantina: f.get('j') || m.jantina }], false);
  },
  async muridTampal(b) {
    const f = await dialog(`<h2>Tampal senarai nama</h2><p class="pudar">Tampal senarai terkini kelas ini. EZ-PBD akan menunjukkan murid baharu dan murid yang tiada lagi sebelum menukar apa-apa.</p>${medan('Satu nama setiap baris. Boleh salin terus dari Excel.', '<textarea name="n" rows="10" required autofocus placeholder="Ahmad bin Ali&#10;Siti binti Abu"></textarea>')}<p class="pudar" id="biln">Jantina dicadangkan daripada BIN atau BINTI. Nombor IC tidak perlu.</p>`, { ok: 'Seterusnya', sedia: d => { $('textarea', d).oninput = e => { $('#biln', d).textContent = `${uraiNama(e.target.value).length} nama dikesan`; }; } });
    if (f) await semakSenarai(b.dataset.id, uraiNama(f.get('n')), true);
  },
  async pukal() {
    const f = await dialog(`<h2>Tambah banyak kelas sekaligus</h2><p class="pudar">Salin dua lajur dari Excel: nama murid dan kelas. Kelas yang belum ada akan dicipta untuk sesi ${sesi()}.</p>${medan('Nama dan kelas', '<textarea name="n" rows="12" required autofocus placeholder="Ahmad bin Ali&#9;5 BIJAK&#10;Siti binti Abu&#9;6 BESTARI"></textarea>')}<div id="biln" class="pudar">Pisahkan nama dan kelas dengan Tab, koma atau koma bertitik.</div>`, { ok: 'Tambah', lebar: true, sedia: d => { const k = () => { const { kelas, salah } = uraiPukal($('textarea', d).value); $('button[value=ok]', d).disabled = !kelas.size; if (kelas.size || salah.length) $('#biln', d).innerHTML = [...kelas].map(([n, m]) => `${h(n)}: ${m.length} murid`).join('<br>') + (salah.length ? `<p class="amaran">${salah.length} baris tiada kelas dan akan dilangkau, contohnya: ${h(salah[0])}</p>` : ''); }; $('textarea', d).oninput = k; k(); } });
    if (!f) return; let baru = 0, sama = 0; const lain = [];
    for (const [nama, murid] of uraiPukal(f.get('n')).kelas) {
      const k = kelasSesi().find(k => k.nama === nama) || simpan('kelas', { nama, tahun: Number(nama[0]), sesi: sesi() })[0], r = bandingSenarai(k.id, murid);
      simpan('murid', r.baharu.map(m => ({ ...m, kelasId: k.id }))); baru += r.baharu.length; sama += r.sama; lain.push(...r.balik, ...r.lain);
    }
    lukis(); toast(`${baru} murid ditambah, ${sama} sudah ada.${lain.length ? ` ${lain.length} nama dilangkau kerana ada di kelas lain atau sudah pindah keluar: ${lain.slice(0, 3).map(m => m.nama).join(', ')}` : ''}`);
  },
  async muridPindah() {
    const ids = [...st.pilihM], kini = laluan()[1], ks = kelasSesi().filter(k => k.id !== kini); if (!ks.length) return toast('Tambah kelas tujuan dahulu.');
    const f = await dialog(`<h2>Pindahkan ${ids.length} murid</h2>${medan('Ke kelas', `<select name="k">${pilih(ks.map(k => [k.id, k.nama]))}</select>`)}<p class="pudar">Semua TP dan token mereka ikut bersama.</p>`, { ok: 'Pindahkan' });
    if (!f) return; simpan('murid', ids.map(id => ({ id, kelasId: f.get('k') }))); st.pilihM.clear(); lukis();
    toast(`${ids.length} murid dipindahkan ke ${ambil('kelas', f.get('k')).nama}.`, 'Buat asal', () => { simpan('murid', ids.map(id => ({ id, kelasId: kini }))); lukis(); });
  },
  muridKeluar() { const ids = [...st.pilihM]; simpan('murid', ids.map(id => ({ id, keluar: hariIni() }))); st.pilihM.clear(); lukis(); toast(`${ids.length} murid ditandakan pindah keluar. Rekod kekal.`, 'Buat asal', () => { simpan('murid', ids.map(id => ({ id, keluar: '' }))); lukis(); }); },
  muridBalik(b) { simpan('murid', { id: b.dataset.id, keluar: '' }); lukis(); toast('Murid dimasukkan semula bersama rekod lamanya.'); },
  async muridPadam() { const ids = [...st.pilihM]; if (!await pasti(`Padam ${ids.length} murid?`, 'Semua TP, TP akhir dan token mereka akan dipadam, termasuk dalam Drive. Jika murid berpindah sekolah, guna "Pindah keluar" supaya rekod kekal.')) return; padam('murid', ids); st.pilihM.clear(); lukis(); },
  async sesiBaharu() {
    const lama = sesi(), baru = lama + 1, ks = kelasSesi(); if (!ks.length) return toast(`Belum ada kelas dalam sesi ${lama}.`);
    const naik = k => k.nama.replace(/^\d/, n => Math.min(6, Number(n) + 1)), sedia = new Set(senarai('kelas', k => Number(k.sesi) === baru).map(k => k.nama));
    const f = await dialog(`<div><h2>Mulakan sesi ${baru}</h2><p class="pudar">Sesi ${lama} kekal dan boleh dilihat semula di Tetapan. TP bermula kosong untuk sesi baharu.</p></div>
      <div>${ks.map(k => { const tamat = Number(k.tahun) >= 6, ada = sedia.has(naik(k)); return `<div class="kumpulan baris" style="padding-bottom:12px"><label class="barisk tumbuh"><input type="checkbox" name="k" value="${k.id}" ${tamat || ada ? '' : 'checked'} ${tamat ? 'disabled' : ''}><span><strong>${h(k.nama)}</strong><br><span class="pudar">${muridKelas(k.id).length} murid${tamat ? ' · tamat Tahun 6' : ada ? ' · kelas itu sudah ada' : ''}</span></span></label>${tamat ? '' : `<input name="n${k.id}" value="${h(naik(k))}" aria-label="Nama baharu ${h(k.nama)}" style="width:170px">`}</div>`; }).join('')}</div>
      <label class="barisk"><input type="checkbox" name="murid" checked><span>Bawa nama murid. Susunan kelas boleh diubah selepas ini.</span></label><label class="barisk"><input type="checkbox" name="ajar" checked><span>Kekalkan subjek yang saya ajar di setiap kelas</span></label>`, { ok: `Mulakan sesi ${baru}`, lebar: true });
    if (!f) return; const sudah = new Set(senarai('murid', m => m.asal && Number(ambil('kelas', m.kelasId)?.sesi) === baru).map(m => m.asal)); let nm = 0;
    for (const id of f.getAll('k')) {
      const k = ambil('kelas', id), nama = (f.get('n' + id) || naik(k)).trim().toUpperCase();
      const kb = senarai('kelas', x => Number(x.sesi) === baru && x.nama === nama)[0] || simpan('kelas', { nama, tahun: Number(nama.match(/^[1-6]/)?.[0]) || Math.min(6, Number(k.tahun) + 1), sesi: baru })[0];
      if (f.get('ajar')) simpan('ajar', senarai('ajar', a => a.kelasId === id).map(a => ({ id: `${kb.id}.${a.subjekId}`, kelasId: kb.id, subjekId: a.subjekId, d: 0 })));
      if (f.get('murid')) nm += simpan('murid', muridKelas(id).filter(m => !sudah.has(m.id)).map(m => ({ nama: m.nama, jantina: m.jantina, kelasId: kb.id, asal: m.id }))).length;
    }
    simpan('tetapan', { id: 'sesi', nilai: baru }); location.hash = '#/kelas'; lukis(); toast(`Sesi ${baru} dimulakan dengan ${kelasSesi().length} kelas dan ${nm} murid.`);
  },
  async muridEdit(b) {
    const m = ambil('murid', b.dataset.id), aj = senaraiAjar().filter(a => a.kelasId === m.kelasId), kec = new Set(senarai('kecuali', x => x.muridId === m.id).map(x => x.ajarId));
    const lama = []; for (let x = m.asal && ambil('murid', m.asal), n = 0; x && n < 8; x = x.asal && ambil('murid', x.asal), n++) { const k = ambil('kelas', x.kelasId), t = senarai('tahunan', t => t.muridId === x.id && t.nilai); lama.push(`<div class="butir"><span class="tumbuh">${h(k?.sesi)} · ${h(k?.nama)}<br><span class="pudar">${t.map(t => `${h(ambil('subjek', t.subjekId)?.nama)} TP${h(t.nilai)}`).join(', ') || 'Tiada TP akhir'}</span></span></div>`); }
    const f = await dialog(`<h2>Sunting murid</h2>${medan('Nama', `<input name="nama" required value="${h(m.nama)}">`)}<div class="dua">${medan('Jantina', `<select name="j">${pilih([['', 'Belum ditetapkan'], ['L', 'Lelaki'], ['P', 'Perempuan']], m.jantina)}</select>`)}${medan('Kelas', `<select name="k">${pilih(kelasSesi().map(k => [k.id, k.nama]), m.kelasId)}</select>`)}</div>${aj.length ? `<div><strong>Subjek yang diikuti</strong>${aj.map(a => `<label class="barisk"><input type="checkbox" name="a" value="${a.id}" ${kec.has(a.id) ? '' : 'checked'}>${h(a.subjek.nama)}</label>`).join('')}</div>` : ''}${lama.length ? `<div><strong>Tahun sebelumnya</strong>${lama.join('')}</div>` : ''}<div class="baris"><button class="btn" value="keluar" formnovalidate>Pindah keluar</button><button class="btn kosong bahaya" value="padam" formnovalidate>Padam</button></div>`);
    if (dlg.returnValue === 'keluar') { st.pilihM = new Set([m.id]); return TINDAKAN.muridKeluar(); }
    if (dlg.returnValue === 'padam') { st.pilihM = new Set([m.id]); await TINDAKAN.muridPadam(); st.pilihM.clear(); return lukis(); }
    if (!f || !f.get('nama').trim()) return; simpan('murid', { id: m.id, nama: f.get('nama').trim().toUpperCase(), jantina: f.get('j'), kelasId: f.get('k') || m.kelasId });
    const ikut = new Set(f.getAll('a')); for (const a of aj) if (ikut.has(a.id) === kec.has(a.id)) simpan('kecuali', { id: `${a.id}.${m.id}`, ajarId: a.id, muridId: m.id, d: ikut.has(a.id) ? 1 : 0 });
    lukis();
  },
  async subjekEdit(b) {
    const s = b.dataset.id ? ambil('subjek', b.dataset.id) : null;
    const f = await dialog(`<h2>${s ? 'Sunting subjek' : 'Tambah subjek'}</h2>${medan('Nama subjek', `<input name="nama" required value="${h(s?.nama)}" list="ds" autofocus><datalist id="ds">${['Bahasa Inggeris', 'Bahasa Melayu', 'Matematik', 'Sains', 'Pendidikan Jasmani', 'Pendidikan Kesihatan', 'Pendidikan Seni Visual', 'Pendidikan Muzik', 'Sejarah', 'Reka Bentuk dan Teknologi', 'Pendidikan Islam', 'Pendidikan Moral', 'Bahasa Arab'].map(x => `<option>${x}</option>`).join('')}</datalist>`)}${s ? '<div><button class="btn kosong bahaya" value="padam" formnovalidate>Padam subjek ini</button></div>' : ''}`);
    if (dlg.returnValue === 'padam') { if (await pasti(`Padam ${s.nama}?`, 'Semua SP dan TP subjek ini akan dipadam, termasuk dalam Drive.')) { padam('subjek', s.id); lukis(); } return; }
    if (!f || !f.get('nama').trim()) return; const [r] = simpan('subjek', { id: s?.id, nama: f.get('nama').trim() }); st.subjek = r.id; lukis();
  },
  async spEdit(b) {
    const x = b.dataset.id ? ambil('sp', b.dataset.id) : null;
    const f = await dialog(`<h2>${x ? 'Sunting SP' : 'Tambah SP'}</h2>${medan('Kod', `<input name="kod" required pattern="\\d{1,2}\\.\\d{1,2}\\.\\d{1,2}" title="Contoh 1.2.3" value="${h(x?.kod)}" placeholder="1.1.1">`)}${medan('Penerangan', `<textarea name="teks" required>${h(x?.teks)}</textarea>`)}${x ? '<div><button class="btn kosong bahaya" value="padam" formnovalidate>Padam SP ini</button></div>' : ''}`);
    if (dlg.returnValue === 'padam') { const n = senarai('tp', t => t.spId === x.id && t.nilai !== '').length; if (await pasti(`Padam SP ${x.kod}?`, `${n} TP yang direkod untuk SP ini akan turut dipadam.`)) { padam('sp', x.id); lukis(); } return; }
    if (!f) return; const kod = f.get('kod').trim();
    if (spUntuk(st.subjek, st.tahun).some(y => y.kod === kod && y.id !== x?.id)) return toast(`SP ${kod} sudah ada.`);
    simpan('sp', { id: x?.id, subjekId: st.subjek, tahun: st.tahun, kod, teks: f.get('teks').trim() }); lukis();
  },
  async spKosong() { const s = spUntuk(st.subjek, st.tahun), ids = new Set(s.map(x => x.id)), n = senarai('tp', t => ids.has(t.spId) && t.nilai !== '').length; if (await pasti(`Padam ${s.length} SP?`, `${n} TP yang direkod untuk SP ini akan turut dipadam, termasuk dalam Drive.`)) { padam('sp', [...ids]); lukis(); } },
  dskp: () => $('#fail').click(),
  async dskpTeks() { const f = await dialog(`<h2>Tampal SP</h2>${medan('Setiap SP bermula dengan kodnya, contohnya 1.1.1', '<textarea name="t" rows="12" required autofocus></textarea>')}`, { ok: 'Semak', lebar: true }); if (f) { await semakSp(bacaTeks(f.get('t')), { nama: ambil('subjek', st.subjek)?.nama || '', tahun: st.tahun || 1 }); lukis(); } },
  sandar: () => muatTurun(`EZ-PBD sandaran ${hariIni()}.json`, JSON.stringify({ ezpbd: 1, data: Object.fromEntries(Object.keys(JADUAL).map(t => [t, [...data[t].values()]])) }), 'application/json'),
  pulih: () => $('#failPulih').click(),
  async kosongkan() {
    if (!await pasti('Kosongkan peranti ini?', belumSegerak() && !contoh() ? 'AMARAN: ada rekod yang belum disimpan ke Drive dan ia akan hilang. Muat turun sandaran dahulu.' : 'Rekod dalam peranti ini dipadam. Salinan dalam Google Drive kekal.', 'Kosongkan')) return;
    await kosongkan(); ['contoh', 'ubah', 'segerak', 'ajar'].forEach(k => lokal.set(k, null)); location.hash = '#/utama'; lukis();
  },
  async contohPadam() { await kosongkan(); ['contoh', 'ubah', 'segerak', 'ajar'].forEach(k => lokal.set(k, null)); location.hash = '#/utama'; lukis(); toast('Data contoh dipadam. EZ-PBD sedia untuk data sebenar.'); },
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
  const v = new FormData(e.target).get('client').trim(); if (v && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(v)) return toast('Client ID mesti berakhir dengan .apps.googleusercontent.com');
  lokal.set('client', v && v !== CLIENT ? v : null); drive.sediaGoogle(); lukis(); toast(v ? 'Client ID disimpan. Tekan Sambung dan segerak.' : 'Client ID asal digunakan.');
});
main.addEventListener('change', async e => {
  const c = e.target.dataset.c, v = e.target.value, el = e.target;
  if (el.id === 'fail' && el.files[0]) { const f = [...el.files]; el.value = ''; return bacaBanyak(f); }
  if (el.id === 'failPulih' && el.files[0]) {
    try { const j = JSON.parse(await el.files[0].text()); if (j.ezpbd !== 1) throw 0; let n = 0; for (const t in JADUAL) n += gabung(t, j.data[t] || []); if (n) { lokal.set('ubah', Date.now()); jadualSegerak(); } lukis(); toast(`${n} baris dipulihkan daripada sandaran.`); } catch { toast('Ini bukan fail sandaran EZ-PBD.'); } return;
  }
  if (!c) return;
  if (c === 'pilihM') { v === 'semua' ? $$('[data-c=pilihM]').forEach(x => { x.checked = el.checked; if (x.value !== 'semua') st.pilihM[el.checked ? 'add' : 'delete'](x.value); }) : st.pilihM[el.checked ? 'add' : 'delete'](v); $('#tokbar').innerHTML = muridBar(); return; }
  if (c === 'tarikh') { if (v && v > hariIni()) toast('Tarikh akan datang tidak boleh dipilih.'); else st.tarikh = v && v !== hariIni() ? v : null; }
  else if (c === 'tkhUjian') {
    if (!v || v > hariIni()) toast('Pilih tarikh hari ini atau sebelumnya.');
    else { const a = ajarKini(); st.tkhUjian[`${a.id}.${st.jenis}`] = v; simpan('ujian', muridAjar(a).map(m => ambil('ujian', ujianId(m.id, a.subjekId, st.jenis))).filter(r => r && r.tarikh !== v).map(r => ({ id: r.id, tarikh: v }))); }
  } else if (c === 'gred') {
    const n = $$('[data-c=gred]').map(x => Number(x.value)); if (n.some((x, i) => !(x > 0 && x <= 100) || (i && x >= n[i - 1]))) return toast('Markah minimum mesti menurun dari A hingga E.');
    simpan('tetapan', { id: 'gred', nilai: n.join(',') }); return toast('Skala gred disimpan.');
  } else if (c === 'ajar') { st.ajar = v; lokal.set('ajar', v); st.baruIsi = null; } else if (c === 'sp') { st.sp[st.ajar] = v; st.baruIsi = null; }
  else if (c === 'kelasTok') st.kelasTok = v, st.tok.clear(); else if (c === 'subjek') st.subjek = v; else if (c === 'tahun') st.tahun = Number(v);
  else if (c === 'sesi') simpan('tetapan', { id: 'sesi', nilai: Number(v) });
  else if (c === 'sah') { const a = ajarKini(); simpan('tahunan', { id: `${el.dataset.m}.${a.subjekId}`, muridId: el.dataset.m, subjekId: a.subjekId, nilai: v ? Number(v) : '' }); }
  else if (c === 'ajarTanda') { const id = `${el.dataset.k}.${el.dataset.s}`; simpan('ajar', { id, kelasId: el.dataset.k, subjekId: el.dataset.s, d: el.checked ? 0 : 1 }); }
  const kunci = `[data-c="${c}"]${el.dataset.m ? `[data-m="${el.dataset.m}"]` : ''}${el.dataset.s ? `[data-s="${el.dataset.s}"]` : ''}${el.dataset.k ? `[data-k="${el.dataset.k}"]` : ''}`; lukis(); $(kunci)?.focus({ preventScroll: true });
});
main.addEventListener('input', e => {
  if (!e.target.matches('.mk')) return; const v = bacaMarkah(e.target.value); e.target.setAttribute('aria-invalid', v === null); if (v !== null) setMarkah(e.target.closest('.murid'), v);
});
main.addEventListener('focusin', e => { if (e.target.matches('.mk')) e.target.dataset.asal = markah(e.target.closest('.murid').dataset.m, ajarKini().subjekId, st.jenis); });
main.addEventListener('focusout', e => {
  if (!e.target.matches('.mk[aria-invalid=true]')) return;
  const v = bacaMarkah(e.target.dataset.asal || ''); setMarkah(e.target.closest('.murid'), v); e.target.value = v === 'TH' ? '' : v; e.target.setAttribute('aria-invalid', false); toast('Markah mesti antara 0 dan 100. Markah asal dikekalkan.');
});
main.addEventListener('keydown', e => {
  if (!e.target.matches('.mk') || !['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) return; e.preventDefault();
  const r = e.target.closest('.murid'), x = $('.mk', (e.key === 'ArrowUp' ? r.previousElementSibling : r.nextElementSibling) || document.createElement('i')); if (x) { x.focus(); x.select(); } else e.target.blur();
});
// Papan kekunci laptop: taip TP dan terus ke murid seterusnya.
main.addEventListener('keydown', e => {
  const row = e.target.closest('.murid:not(.uji)'); if (!row || e.ctrlKey || e.metaKey || e.altKey) return;
  const ke = r => { const b = r && ($('.tp[aria-pressed=true]', r) || $('.tp', r)); if (b) { b.focus({ preventScroll: true }); r.scrollIntoView({ block: 'nearest' }); } };
  const v = /^[1-6]$/.test(e.key) ? e.key : /^t$/i.test(e.key) ? 'TD' : null;
  if (v) { e.preventDefault(); if (String(tpNilai(row.dataset.m, st.sp[st.ajar])) !== v) setTp($('.tp', row), v); ke(row.nextElementSibling); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); ke(e.key === 'ArrowDown' ? row.nextElementSibling : row.previousElementSibling); }
});
addEventListener('online', () => jalanSegerak());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' ? belumSegerak() : drive.bersambung()) jalanSegerak(); });

/* ---------- Mula ---------- */
try { await buka(); } catch { toast('Pelayar ini tidak membenarkan simpanan. Elakkan mod persendirian.'); }
lukis(); if (idKlien()) { drive.sediaGoogle(); jalanSegerak(); }
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
