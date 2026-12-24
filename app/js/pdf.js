// PDF di una seduta e della scheda. jsPDF si carica solo quando serve.
import { num, dataLunga, giorno, durata, passo } from './util.js';
import { GRUPPI, volumeTesto, seriePerSeduta, nomeAllenamento, nomeEs } from './scheda.js';
import { volume, serieFatte } from './progressione.js';
import { TIPI } from './cardio.js';
import { condividi } from './condividi.js';

export const script = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('Libreria non caricata')); }; document.head.append(s); });
const COL = { A: [217, 119, 87], B: [106, 155, 204], C: [143, 166, 110] };
// I font standard del PDF coprono il Latin-1: gli altri caratteri si sostituiscono.
const t = (s) => String(s ?? '').replace(/[–—]/g, '-').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[^\n\x20-\xff]/g, '?');

async function documento(titolo, sotto) {
  if (!window.jspdf) await script('app/librerie/jspdf.umd.min.js');
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), M = 16, L = 178;
  let y = 22;
  const api = {
    doc, spazio(h) { if (y + h > 282) { doc.addPage(); y = 20; } },
    testo(s, { dim = 10, grassetto = false, colore = 40, x = 0, largo = L - x, dopo = 1.5 } = {}) {
      doc.setFont('helvetica', grassetto ? 'bold' : 'normal'); doc.setFontSize(dim); doc.setTextColor(colore);
      for (const r of doc.splitTextToSize(t(s), largo)) { api.spazio(dim * 0.45); doc.text(r, M + x, y); y += dim * 0.45; }
      y += dopo;
    },
    titolo(s, tipo) { api.spazio(22); y += 3; doc.setFillColor(...(COL[tipo] || [120, 120, 120])); doc.rect(M, y - 4.6, 1.6, 6, 'F'); api.testo(s, { dim: 13, grassetto: true, x: 4, dopo: 2.5 }); },
    linea() { doc.setDrawColor(215); doc.line(M, y - 1, M + L, y - 1); y += 3.5; },
  };
  api.testo(titolo, { dim: 20, grassetto: true, colore: 20, dopo: 0.5 }); api.testo(sotto, { colore: 90, dopo: 4 });
  return api;
}
export async function pdfSeduta(s, cardio) {
  const d = await documento(nomeAllenamento(s.tipo), `${dataLunga(s.giorno)} · ${durata((s.fine - s.inizio) / 1000)} · ${serieFatte(s)} serie · volume ${num(volume(s), 0)} kg`);
  for (const v of s.esercizi) {
    d.spazio(18); d.linea(); d.testo(nomeEs(v), { dim: 11.5, grassetto: true, dopo: 0.5 });
    if (v.saltato) { d.testo('Saltato', { colore: 110 }); continue; }
    d.testo(`Previste: ${volumeTesto({ ...v, serie: v.previste })}${v.riserva === null ? '' : ` · riserva ${v.riserva === 3 ? '3+' : v.riserva}`}`, { dim: 9, colore: 110 });
    const f = v.serie.filter((x) => x.fatta);
    d.testo(f.length ? f.map((x, i) => `${i + 1})  ${v.carico ? `${num(x.kg, 3)} kg × ` : ''}${x.rip ?? '-'}${x.sec ? ` + ${x.sec}"` : ''}`).join('     ') : 'Nessuna serie segnata');
    if (v.nota) d.testo(`Nota: ${v.nota}`, { dim: 9, colore: 90 });
  }
  for (const c of cardio) { d.linea(); d.testo(TIPI[c.tipo] || 'Cardio', { dim: 11.5, grassetto: true, dopo: 0.5 }); d.testo([durata(c.durata), c.distanza && `${num(c.distanza / 1000, 2)} km`, c.distanza && `${passo(c.durata, c.distanza)}/km`, c.sforzo && `sforzo ${c.sforzo} su 10`].filter(Boolean).join(' · ')); }
  if (s.note) { d.linea(); d.testo('Note', { grassetto: true, dopo: 0.5 }); d.testo(s.note); }
  return condividi(d.doc.output('blob'), `seduta-${s.tipo}-${s.giorno}.pdf`);
}
export async function pdfScheda(scheda) {
  const d = await documento('Scheda di allenamento', `Aggiornata al ${dataLunga(giorno())}`);
  for (const s of scheda) {
    d.titolo(`${nomeAllenamento(s.id)} (${seriePerSeduta(s)} serie)`, s.id);
    s.esercizi.forEach((e, i) => { d.spazio(12); d.testo(`${i + 1}. ${nomeEs(e)}: ${volumeTesto(e)}${e.superserie ? ' (superserie)' : ''}`, { grassetto: true, dopo: 0.3 }); d.testo(`${GRUPPI[e.gruppo]}${e.nota ? `. ${e.nota}` : ''}`, { dim: 9, colore: 100, x: 5 }); });
  }
  return condividi(d.doc.output('blob'), `scheda-${giorno()}.pdf`);
}
