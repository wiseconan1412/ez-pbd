// Bahasa antara muka. L('teks Melayu', 'English text') memulangkan teks mengikut pilihan semasa. Data cikgu tidak diterjemah.
let en = globalThis.localStorage?.getItem('ez-bahasa') === 'en';
export const L = (ms, inggeris) => en ? inggeris : ms;
export const inggeris = () => en;
export const lokasi = () => en ? 'en-GB' : 'ms-MY';
export function tukarBahasa() { en = !en; globalThis.localStorage?.setItem('ez-bahasa', en ? 'en' : 'ms'); }
