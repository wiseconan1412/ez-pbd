// Borang PBD untuk dicetak: A4 landskap, dikumpulkan mengikut kemahiran. Fungsi ini hanya melukis; data datang daripada app.js.
import { L } from './bahasa.js';
const h = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const bahagi = (a, n) => { const b = Math.ceil(a.length / n), s = Math.ceil(a.length / b); return Array.from({ length: b }, (_, i) => a.slice(i * s, i * s + s)); };
const satu = p => p == null ? '' : p.toFixed(1);
const rendah = v => v !== '' && v !== 'TD' && Number(v) <= 2 ? 'rendah' : '';
const MAKS_SP = 36, MAKS_MURID = 36;

// Kemahiran dikekalkan bersama. Hanya kemahiran yang terlalu panjang dipecahkan.
export function susunLajur(kump, maks = MAKS_SP) {
  const hal = []; let kini = null, n = 0;
  for (const k of kump) for (const sp of k.sp.length > maks ? bahagi(k.sp, maks) : [k.sp]) {
    if (!kini || n + sp.length > maks) { kini = []; n = 0; hal.push(kini); }
    kini.push({ ...k, sp }); n += sp.length;
  }
  return hal;
}

export function pasangBorang(tempat, D, ops) {
  tempat.innerHTML = '';
  const isian = (label, nilai) => `<div>${label}<i>${h(nilai)}</i></div>`;
  const halaman = (tajuk, nota, isi, bawah = '') => {
    const e = document.createElement('section'); e.className = 'ms';
    e.innerHTML = `<header><div><b class="tajuk">${h(tajuk)}</b><p>${h(nota)}</p></div><div class="isian">${isian(L('Sekolah', 'School'), D.sekolah)}${isian(L('Guru', 'Teacher'), D.guru)}</div><div class="kls">${h(D.kelas)}<small>${h(D.subjek)} · ${L('Sesi', 'Session')} ${h(D.sesi)} · ${D.murid.length} ${D.murid.length === 1 ? L('murid', 'pupil') : L('murid', 'pupils')}</small></div></header><div class="badan">${isi}</div><footer>${bawah}<div class="kaki"><span>EZ-PBD · ${L('Dicetak', 'Printed')} ${h(D.hariIni)}</span><span class="nom"></span></div></footer>`;
    tempat.append(e);
    // Kecilkan baris jika tajuk atau nota mengambil ruang lebih.
    const b = e.querySelector('.badan'), t = b.querySelector('table');
    for (let i = 0; t && i < 4 && t.offsetHeight > b.clientHeight; i++) t.style.setProperty('--t', parseFloat(t.style.getPropertyValue('--t')) - ((t.offsetHeight - b.clientHeight + 1) / t.tBodies[0].rows.length) * 25.4 / 96 + 'mm');
    return e;
  };
  const bawah = (isi, nota = '') => `<div class="bwh"><div class="kunci"><span><b>TP1–TP6</b> ${L('Tahap Penguasaan', 'Mastery level')}</span><span><b>TD</b> ${L('Tidak ditaksir', 'Not assessed')}</span>${isi ? `<span>${L('Kelabu: TP1 atau TP2', 'Grey: TP1 or TP2')}</span>${nota}` : ''}</div><div class="tt"><span>${L('Guru', 'Teacher')}<i></i></span><span>${L('Disemak oleh', 'Checked by')}<i></i></span></div></div>`;
  const orang = (m, i) => `<td>${i + 1}</td><td class="nama ${m.nama.length > 31 ? 'pj' : ''}">${h(m.nama)}</td><td>${h(m.j)}</td>`;
  const kepalaMurid = baris => `<th rowspan="${baris}">${L('Bil', 'No.')}</th><th rowspan="${baris}">${L('Nama murid', 'Pupil name')}</th><th rowspan="${baris}">${L('J', 'G')}</th>`;
  const lajurMurid = '<col style="width:6mm"><col style="width:51mm"><col style="width:5mm">';
  // Setiap halaman: [indeks murid pertama, murid]
  const baris = maks => { let a = 0; return bahagi(D.murid, maks).map(m => { const r = [a, m]; a += m.length; return r; }); };

  function rekod(isi) {
    const besar = ops.baris === 'besar' || (ops.baris === 'auto' && !isi), lajur = susunLajur(D.kump), hal = baris(besar ? 17 : MAKS_MURID);
    lajur.forEach((kump, p) => hal.forEach(([a, murid]) => {
      const sp = kump.flatMap(k => k.sp.map((s, x) => ({ ...s, awal: x === 0 ? 'ta' : '' }))), tegak = sp.length > 31 || sp.some(s => s.kod.length > 5), beza = isi && sp.some(s => D.tarikh(s).beza);
      const nota = [L('Penilaian Berterusan', 'Continuous Assessment'), `${D.jumSp} SP`, lajur.length > 1 && `${L('Bahagian', 'Part')} ${p + 1}/${lajur.length}`, hal.length > 1 && `${L('Murid', 'Pupils')} ${a + 1}–${a + murid.length}`].filter(Boolean).join(' · ');
      halaman(L('Borang Rekod TP', 'TP Record Form'), nota, `<table style="--t:${Math.min(10, (tegak ? 143 : 148) / murid.length).toFixed(2)}mm"><colgroup>${lajurMurid}${sp.map(() => '<col>').join('')}<col style="width:12mm"></colgroup><thead><tr class="kem">${kepalaMurid(2)}${kump.map(k => `<th class="ta ${k.sp.length < 4 ? 'sempit' : ''}" colspan="${k.sp.length}">${h(k.tajuk)}</th>`).join('')}<th class="ta" rowspan="3">${L('Purata TP', 'Average TP')}</th></tr><tr class="kod ${tegak ? 'tegak' : ''}">${sp.map(s => `<th class="${s.awal}"><span>${h(s.kod)}</span></th>`).join('')}</tr><tr class="tkh"><th colspan="3">${L('Tarikh penilaian', 'Assessment date')}</th>${sp.map(s => { const t = isi && D.tarikh(s); return `<th class="${s.awal}">${t ? `<span>${h(t.t)}${t.beza ? '*' : ''}</span>` : ''}</th>`; }).join('')}</tr></thead><tbody>${murid.map((m, x) => `<tr>${orang(m, a + x)}${sp.map(s => { const v = isi ? D.tp(m, s) : ''; return `<td class="v ${s.awal} ${rendah(v)}">${h(v)}</td>`; }).join('')}<td class="pur ta">${isi ? satu(D.purata(m)) : ''}</td></tr>`).join('')}</tbody></table>`,
        bawah(isi, beza ? `<span>* ${L('Tarikh murid berbeza; tarikh terbanyak ditunjukkan', 'Dates differ; the most common is shown')}</span>` : ''));
    }));
  }
  function ringkas(isi) {
    const K = D.kump, tunjuk = K.length > 1 && K.length < 10, adaCadang = isi && D.murid.some(m => !D.akhir(m).sah && D.akhir(m).v);
    baris(MAKS_MURID).forEach(([a, murid], p, semua) => halaman(L('Ringkasan Pencapaian Murid', 'Pupil Achievement Summary'), L('Purata TP, ujian dan TP akhir', 'Average TP, tests and final TP') + (semua.length > 1 ? ` · ${L('Murid', 'Pupils')} ${a + 1}–${a + murid.length}` : ''), `<table style="--t:${Math.min(8, 152 / murid.length).toFixed(2)}mm"><colgroup>${lajurMurid}${tunjuk ? K.map(() => `<col style="width:${K.length > 6 ? 12.5 : 16}mm">`).join('') : ''}<col style="width:14mm">${'<col style="width:12mm"><col style="width:10mm">'.repeat(2)}<col style="width:13mm"><col></colgroup><thead><tr class="kem">${kepalaMurid(2)}<th class="ta" colspan="${tunjuk ? K.length + 1 : 1}">${tunjuk ? L('Purata TP mengikut kemahiran', 'Average TP by skill') : L('Purata TP', 'Average TP')}</th><th class="ta" colspan="2">UPSA</th><th class="ta" colspan="2">UASA</th><th class="ta" rowspan="2">${L('TP akhir', 'Final TP')}</th><th rowspan="2">${L('Ulasan', 'Comments')}</th></tr><tr class="kod2">${tunjuk ? K.map((k, x) => `<th class="${x ? '' : 'ta'}">${h(k.nama || k.tajuk)}</th>`).join('') : ''}<th class="${tunjuk ? '' : 'ta'}">${L('Semua', 'All')}</th>${`<th class="ta">${L('Markah', 'Mark')}</th><th>${L('Gred', 'Grade')}</th>`.repeat(2)}</tr></thead><tbody>${murid.map((m, x) => {
      const t = isi ? D.akhir(m) : { v: '' }, u = isi ? D.ulasan(m) : [];
      return `<tr>${orang(m, a + x)}${tunjuk ? K.map((k, y) => { const q = isi ? D.purata(m, k.sp) : null; return `<td class="v ${y ? '' : 'ta'} ${q != null && q < 2.5 ? 'rendah' : ''}">${satu(q)}</td>`; }).join('') : ''}<td class="pur ${tunjuk ? '' : 'ta'}">${isi ? satu(D.purata(m)) : ''}</td>${['UPSA', 'UASA'].map(j => { const v = isi ? D.markah(m, j) : ''; return `<td class="v ta">${h(v)}</td><td class="v">${isi ? h(D.gred(v)) : ''}</td>`; }).join('')}<td class="pur ta ${rendah(t.v)}">${t.v ? (t.sah ? h(t.v) : `(${h(t.v)})`) : ''}</td><td class="ul">${u.length === 1 && u[0].teks.length <= 60 ? h(u[0].teks) : u.length ? `${u.length} ${u.length === 1 ? L('ulasan', 'comment') : L('ulasan', 'comments')}${ops.ul ? L(', lihat lampiran', ', see list') : ''}` : ''}</td></tr>`;
    }).join('')}</tbody></table>`, bawah(isi, adaCadang ? `<span>( ) ${L('Cadangan, belum disahkan', 'Suggested, not confirmed')}</span>` : '')));
  }
  // Senarai panjang mengalir ke lajur dan halaman seterusnya mengikut ruang sebenar.
  function alir(tajuk, nota, kumpulan) {
    let lajur = [];
    const baharu = () => { if (!lajur.length) lajur = [...halaman(tajuk, nota, '<div class="kol"></div><div class="kol"></div>').querySelectorAll('.kol')]; return lajur.shift(); };
    let kol = baharu(); kol.parentElement.classList.add('duakol');
    const lebih = () => kol.scrollHeight > kol.clientHeight + 1;
    const seterusnya = () => { kol = baharu(); kol.parentElement.classList.add('duakol'); };
    for (const { tajuk: t, item } of kumpulan) item.forEach((html, i) => {
      const buat = sambung => { const w = document.createElement('div'); w.innerHTML = (i === 0 || sambung ? `<div class="kepala">${h(t)}</div>` : '') + html; return w; };
      let w = buat(false); kol.append(w);
      if (lebih() && kol.children.length > 1) { w.remove(); seterusnya(); w = buat(true); kol.append(w); }
    });
  }
  const senaraiSp = () => alir(L('Senarai Standard Pembelajaran', 'List of Learning Standards'), L('Rujukan kod SP mengikut kemahiran', 'SP codes by skill'), D.kump.map(k => ({ tajuk: k.tajuk, item: k.sp.map(s => `<div class="brs"><b>${h(s.kod)}</b><span>${h(s.teks)}</span></div>`) })));
  const senaraiUlasan = () => { const k = D.murid.map(m => ({ tajuk: m.nama, item: D.ulasan(m).map(u => `<div class="brs"><b>${h(u.kod)}</b><span>${h(u.teks)}</span></div>`) })).filter(k => k.item.length); if (k.length) alir(L('Ulasan Murid', 'Pupil Comments'), L('Ulasan bagi setiap SP', 'Comments for each SP'), k); };

  for (const isi of ops.isi === 'dua' ? [false, true] : [ops.isi === 'isi']) { if (ops.tp) rekod(isi); if (ops.rg) ringkas(isi); if (ops.ul && isi) senaraiUlasan(); }
  if (ops.sp) senaraiSp();
  const semua = tempat.querySelectorAll('.nom'); semua.forEach((e, i) => { e.textContent = `${L('Halaman', 'Page')} ${i + 1} / ${semua.length}`; });
  return semua.length;
}
