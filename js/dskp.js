// Membaca Standard Pembelajaran (SP) daripada DSKP. Koordinat: x ke kanan, y ke BAWAH.
const KOD = /^(\d{1,2}\.\d{1,2}\.\d{1,2})(?![\d])\.?\s*(.*)$/;
const TAMAT = /^(STANDARD PRESTASI|PERFORMANCE STANDARD|TAHAP PENGUASAAN)/i;
const bersih = s => s.replace(/[\uE000-\uF8FF]/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.;:)])/g, '$1').trim();
const kunci = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');

// Cantum serpihan teks bersebelahan pada baris yang sama.
function cantum(atoms, jurang) {
  const out = [];
  for (const a of atoms) {
    const p = out[out.length - 1], g = p ? a.x - (p.x + p.w) : 99;
    if (p && g < jurang && g > -6) { p.s += (g < 1.2 ? '' : ' ') + a.s; p.w = a.x + a.w - p.x; }
    else out.push({ ...a });
  }
  return out;
}
function barisan(items) {
  const lines = [];
  for (const i of items.filter(i => i.s.trim()).sort((a, b) => a.y - b.y)) {
    const l = lines[lines.length - 1];
    if (l && Math.abs(l.y - i.y) <= 3) l.a.push(i); else lines.push({ y: i.y, a: [i] });
  }
  for (const l of lines) l.a.sort((a, b) => a.x - b.x);
  return lines;
}

// Tajuk kemahiran: "1.0 Listening Skills", "ASPEK 1.0 : KEMAHIRAN PERGERAKAN (DOMAIN PSIKOMOTOR)".
const TAJUK = /^(?:(?:ASPEK|BIDANG|MODUL|KEMAHIRAN|TEMA|TAJUK)\s*)?(\d{1,2})\s*\.\s*0(?!\d)\s*[:.\-–]?\s*(\p{L}.{2,79})$/iu;
const ASPEK = /^ASPEK\s*(\d{1,2})\s*:\s*(\p{L}.{2,79})$/iu;
export function bacaTajuk(baris) {
  const m = bersih(baris).match(TAJUK) || bersih(baris).match(ASPEK); if (!m || /\.{3}|…/.test(m[2])) return null;
  let t = m[2].replace(/\s*\(\s*DOMAIN.*$/i, '').replace(/[\s.:]+$/, '');
  if (t === t.toUpperCase()) t = t.toLowerCase().replace(/\p{L}+/gu, (k, i) => i && /^(dan|dalam|untuk|dengan|and|of|in|the)$/.test(k) ? k : k[0].toUpperCase() + k.slice(1));
  return t ? [m[1], t] : null;
}
const tajukHalaman = items => barisan(items).map(l => bacaTajuk(cantum(l.a, 1e3).map(a => a.s).join(' '))).filter(Boolean);

export function bacaHalaman(items) {
  const lines = barisan(items).map(l => ({ y: l.y, a: cantum(l.a, 1.2) }));
  const codes = [], pusat = [];
  let tamatY = Infinity;
  for (const l of lines) {
    l.a.forEach((a, i) => {
      const m = a.s.trim().match(KOD), p = l.a[i - 1];
      if (m && (!p || a.x - (p.x + p.w) >= 8)) codes.push({ kod: m[1], x: a.x, y: l.y, atom: a, baki: m[2] });
    });
    for (const s of cantum(l.a, 8)) {
      if (!codes.length && /^(STANDARDS? PEMBELAJARAN|PEMBELAJARAN|LEARNING STANDARDS?)$/i.test(s.s.trim())) {
        const kanan = lines.filter(o => Math.abs(o.y - l.y) < 30).flatMap(o => cantum(o.a, 8))
          .filter(o => o.x > s.x + s.w && /^(TAHAP|PENGUASAAN|TAFSIRAN|CATATAN|STANDARD PRESTASI|PERFORMANCE|NOTES?)/i.test(o.s.trim()))
          .map(o => o.x + 4);
        pusat.push({ c: s.x + s.w / 2, x: s.x, kanan: Math.min(1e4, ...kanan) });
      }
      if (TAMAT.test(s.s.trim()) && codes.length) tamatY = Math.min(tamatY, l.y);
    }
  }
  const lajur = [];
  for (const c of [...codes].sort((a, b) => a.x - b.x)) {
    const g = lajur.find(g => Math.abs(g.x - c.x) < 14);
    if (g) g.c.push(c); else lajur.push({ x: c.x, c: [c] });
  }
  const out = [];
  for (const g of lajur) {
    // Tajuk lajur berada di tengah, jadi tepi kanan = 2 x pusat - tepi kiri.
    // Jika tajuk dijajar kiri dengan kod, lajur tamat pada tajuk seterusnya.
    const t = pusat.filter(p => p.c > g.x + 25).sort((a, b) => a.c - b.c)[0];
    let R = !t ? Infinity : t.x - g.x < 20 ? t.kanan : 2 * t.c - g.x + 14;
    for (const o of lajur) if (o.x > g.x + 40) R = Math.min(R, o.x - 3);
    // Lajur Catatan kadangkala bermula lebih awal daripada anggaran.
    for (const l of lines) for (const a of l.a)
      if (a.x > g.x + 90 && /^(Cadangan Aktiviti|Catatan)\b/i.test(a.s.trim())) R = Math.min(R, a.x);
    g.c.sort((a, b) => a.y - b.y);
    g.c.forEach((c, i) => {
      const akhir = Math.min(g.c[i + 1]?.y ?? Infinity, tamatY), teks = [c.baki];
      let yLalu = c.y;
      for (const l of lines) {
        if (l.y < c.y - 2 || l.y >= akhir - 2) continue;
        if (l.y - yLalu > 34) break;
        const a = l.a.filter(a => a !== c.atom && a.x >= g.x - 4 && a.x < R - 4);
        let segs = cantum(a, R < Infinity ? 1e3 : 12);
        if (R === Infinity) segs = segs.filter(s => s.x < g.x + 60);
        if (segs.length === 1 && /^\d{1,3}$/.test(segs[0].s.trim()) && l === lines[lines.length - 1]) break; // nombor halaman
        if (segs.length) { teks.push(...segs.map(s => s.s)); yLalu = l.y; }
      }
      out.push({ kod: c.kod, teks: bersih(teks.join(' ')), y: c.y });
    });
  }
  return out.sort((a, b) => a.y - b.y).map(({ kod, teks }) => ({ kod, teks }));
}

export const bandingKod = (a, b) => {
  const p = a.split('.').map(Number), q = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((p[i] || 0) !== (q[i] || 0)) return (p[i] || 0) - (q[i] || 0);
  return 0;
};

// Satu fail boleh ada beberapa bahagian (contoh PJ kemudian PK): 1.1.1 muncul semula dengan teks lain.
export function kumpul(halaman) {
  const bah = [];
  let kini = null;
  for (const { n, sp, kem = [] } of halaman) { for (const s of sp) {
    const ada = kini?.m.get(s.kod);
    if (!kini || (s.kod === '1.1.1' && ada && kunci(ada.teks) !== kunci(s.teks))) {
      kini = { dari: n, hingga: n, m: new Map(), kem: new Map() }; bah.push(kini);
      kini.m.set(s.kod, { ...s, hal: n });
    } else if (!ada) kini.m.set(s.kod, { ...s, hal: n });
    else if (kunci(ada.teks) !== kunci(s.teks)) ada.beza = true;
    kini.hingga = n;
  }
  for (const [no, t] of kem) if (kini && !kini.kem.has(no) && sp.some(s => s.kod.split('.')[0] === no)) kini.kem.set(no, t);
  }
  return bah.map(b => ({
    dari: b.dari, hingga: b.hingga,
    sp: [...b.m.values()].map(s => ({ ...s, bidang: b.kem.get(s.kod.split('.')[0]) || '', tiada: !s.teks || /^(no learning standard|tiada standard)/i.test(s.teks) }))
      .sort((a, b) => bandingKod(a.kod, b.kod)),
  }));
}

export async function bacaPdf(pdfjs, data, lapor = () => {}, opsyen = {}) {
  const doc = await pdfjs.getDocument({ data, isEvalSupported: false, ...opsyen }).promise;
  const hal = []; let adaTeks = 0, lalu = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const pg = await doc.getPage(n), vp = pg.getViewport({ scale: 1 }), tc = await pg.getTextContent();
    const items = tc.items.filter(i => i.str).map(i => {
      const m = pdfjs.Util.transform(vp.transform, i.transform);
      return { s: i.str, x: m[4], y: m[5], w: i.width };
    });
    adaTeks += items.length;
    // Tajuk mungkin berada pada halaman sebelum jadual SP.
    const sp = bacaHalaman(items), kem = tajukHalaman(items);
    if (sp.length) hal.push({ n, sp, kem: [...kem, ...lalu] }); lalu = kem;
    lapor(n, doc.numPages); pg.cleanup();
  }
  const jumlah = doc.numPages; await doc.destroy();
  return { jumlah, adaTeks: adaTeks > 20, bahagian: kumpul(hal) };
}

// Sandaran: tampal teks. Setiap SP bermula dengan kod pada awal baris.
export function bacaTeks(teks) {
  const sp = [], kem = [];
  for (const b of teks.split(/\r?\n/)) {
    const m = b.trim().match(KOD);
    const t = !m && bacaTajuk(b);
    if (m) sp.push({ kod: m[1], teks: m[2] }); else if (t) kem.push(t);
    else if (sp.length && b.trim()) sp[sp.length - 1].teks += ' ' + b.trim();
  }
  return kumpul([{ n: 1, kem, sp: sp.map(s => ({ ...s, teks: bersih(s.teks) })) }]);
}
