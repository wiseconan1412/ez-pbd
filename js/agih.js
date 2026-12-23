// Agih satu TP keseluruhan kepada n SP secara rawak. Setiap nilai paling jauh satu tahap dari TP itu,
// dan purata yang dibundarkan sentiasa sama dengan TP keseluruhan.
export function agihTp(tp, n, rawak = Math.random) {
  const nilai = Array(n).fill(tp), kocok = nilai.map((_, i) => [rawak(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const bahagian = 0.2 + rawak() * 0.2;
  if (tp === 1 || tp === 6) { // Hanya satu arah boleh berubah, jadi kurang daripada separuh SP ditukar.
    const k = Math.floor(n * bahagian); for (let i = 0; i < k; i++) nilai[kocok[i]] = tp === 1 ? 2 : 5;
  } else { // Setiap naik satu diimbangi turun satu.
    const k = n < 2 ? 0 : Math.max(1, Math.round(n * bahagian)); for (let i = 0; i < k; i++) { nilai[kocok[2 * i]] = tp + 1; nilai[kocok[2 * i + 1]] = tp - 1; }
  }
  return nilai;
}
