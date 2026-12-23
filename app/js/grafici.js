// Grafici SVG: una sola scala per grafico, lettura al tocco, tabella con gli stessi dati.
import { html, num, dataBreve, giorniTra } from './util.js';
import { icona } from './icone.js';
import { azioni } from './ui.js';

const L = 340, H = 168, SX = 40, DX = 8, SU = 10, GIU = 24;
function scala(min, max, zero) {
  if (zero) min = 0;
  if (min === max) { min -= zero ? 0 : 1; max += 1; }
  const grezzo = (max - min) / 3, b = 10 ** Math.floor(Math.log10(grezzo)), passo = [1, 2, 2.5, 5, 10].map((k) => k * b).find((k) => k >= grezzo);
  const da = Math.floor(min / passo + 1e-9) * passo, a = Math.ceil(max / passo - 1e-9) * passo, tacche = [];
  for (let v = da; v <= a + passo / 1e6; v += passo) tacche.push(v);
  return { da, a, tacche };
}
const letture = new Map();
azioni.punto = (b, d) => { document.getElementById('l-' + d.g).innerHTML = letture.get(d.g)[d.i]; for (const e of b.parentNode.querySelectorAll('.scelto')) e.remove(); const c = document.createElementNS('http://www.w3.org/2000/svg', 'line'); for (const [k, v] of Object.entries({ x1: d.x, x2: d.x, y1: SU, y2: H - GIU, class: 'scelto', style: 'stroke:var(--testo2)', 'stroke-width': 1, 'pointer-events': 'none' })) c.setAttribute(k, v); b.parentNode.append(c); };
const cornice = (id, s, y, righe, corpo, etichette, colonne, titolo, legenda, dec) => html`<div class="grafico">
  ${legenda || ''}<div class="lettura" id="l-${id}" aria-live="polite">Tocca il grafico per leggere un valore</div>
  <svg viewBox="0 0 ${L} ${H}" role="img" aria-label="${titolo}">${s.tacche.map((t) => html`<line class="griglia" x1="${SX}" x2="${L - DX}" y1="${y(t)}" y2="${y(t)}"/><text x="${SX - 6}" y="${y(t) + 4}" text-anchor="end">${num(t, dec)}</text>`)}${corpo}${etichette}</svg>
  <details><summary>${icona('giu')}Mostra i dati</summary><table><tr>${colonne.map((c) => html`<th>${c}</th>`)}</tr>${righe.map((r) => html`<tr>${r.map((c) => html`<td>${c}</td>`)}</tr>`)}</table></details></div>`;

/** punti: [{ giorno, y }]. linea (facoltativa): seconda serie, stessa unità; in quel caso i punti restano leggeri. */
export function graficoLinea(id, { punti, linea, unita, dec = 1, titolo, nomi = ['Valore'] }) {
  const p = [...punti].sort((a, b) => (a.giorno < b.giorno ? -1 : 1)), princ = linea || p, tutti = [...p, ...(linea || [])].map((q) => q.y);
  const s = scala(Math.min(...tutti), Math.max(...tutti)), g0 = p[0].giorno, tot = giorniTra(g0, p.at(-1).giorno) || 1;
  const x = (g) => (p.length === 1 ? (SX + L - DX) / 2 : SX + 8 + (giorniTra(g0, g) / tot) * (L - DX - SX - 16)), y = (v) => SU + ((s.a - v) / (s.a - s.da)) * (H - SU - GIU);
  const med = (g) => linea?.find((q) => q.giorno === g)?.y;
  letture.set(id, p.map((q) => String(html`<b>${num(q.y, dec)} ${unita}</b> · ${dataBreve(q.giorno)}${linea ? ` · media 7 giorni ${num(med(q.giorno), dec)}` : ''}`)));
  const dTesto = princ.map((q, i) => `${i ? 'L' : 'M'}${x(q.giorno).toFixed(1)} ${y(q.y).toFixed(1)}`).join('');
  const corpo = html`${linea ? p.map((q) => html`<circle cx="${x(q.giorno)}" cy="${y(q.y)}" r="3" style="fill:var(--testo2)" fill-opacity=".55"/>`) : ''}<path d="${dTesto}" fill="none" style="stroke:var(--accento)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${linea ? '' : p.map((q) => html`<circle cx="${x(q.giorno)}" cy="${y(q.y)}" r="4" style="fill:var(--accento);stroke:var(--scheda)" stroke-width="2"/>`)}${linea && linea.length === 1 ? html`<circle cx="${x(linea[0].giorno)}" cy="${y(linea[0].y)}" r="4" style="fill:var(--accento)"/>` : ''}
    ${p.map((q, i) => { const a = i ? (x(p[i - 1].giorno) + x(q.giorno)) / 2 : SX, b = i < p.length - 1 ? (x(q.giorno) + x(p[i + 1].giorno)) / 2 : L - DX; return html`<rect x="${a}" y="0" width="${Math.max(0, b - a)}" height="${H - GIU}" fill="transparent" data-az="punto" data-g="${id}" data-i="${i}" data-x="${x(q.giorno)}"/>`; })}`;
  const et = html`<text x="${p.length === 1 ? x(g0) : SX}" y="${H - 6}" ${p.length === 1 ? html`text-anchor="middle"` : ''}>${dataBreve(g0)}</text>${p.length > 1 ? html`<text x="${L - DX}" y="${H - 6}" text-anchor="end">${dataBreve(p.at(-1).giorno)}</text>` : ''}`;
  return cornice(id, s, y, [...p].reverse().map((q) => [dataBreve(q.giorno), num(q.y, dec), ...(linea ? [num(med(q.giorno), dec)] : [])]), corpo, et, ['Giorno', ...nomi], titolo,
    linea && html`<div class="legenda"><span><i style="background:var(--testo2);opacity:.7"></i>${nomi[0]}</span><span><i class="l" style="background:var(--accento)"></i>${nomi[1]}</span></div>`, dec > 0 && s.tacche.some((t) => t % 1) ? dec : 0);
}
/** voci: [{ et, y, giorno }] in ordine di tempo. */
export function graficoBarre(id, { voci, unita, titolo, colonna, dec = 0 }) {
  const s = scala(0, Math.max(1, ...voci.map((v) => v.y)), true), larg = (L - DX - SX) / voci.length, y = (v) => SU + ((s.a - v) / s.a) * (H - SU - GIU), bw = Math.min(24, larg - 4);
  letture.set(id, voci.map((v) => String(html`<b>${num(v.y, dec)} ${unita}</b> · ${v.lungo || v.et}`)));
  const corpo = voci.map((v, i) => { const cx = SX + larg * (i + 0.5), h = H - GIU - y(v.y), r = Math.min(4, h); return html`${v.y > 0 ? html`<path style="fill:var(--accento)" d="M${cx - bw / 2} ${H - GIU}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>` : ''}<rect x="${SX + larg * i}" y="0" width="${larg}" height="${H - GIU}" fill="transparent" data-az="punto" data-g="${id}" data-i="${i}" data-x="${cx}"/>`; });
  const ogni = Math.ceil(voci.length / 4), et = voci.map((v, i) => ((voci.length - 1 - i) % ogni ? '' : html`<text x="${SX + larg * (i + 0.5)}" y="${H - 6}" text-anchor="${i === voci.length - 1 && voci.length > 5 ? 'end' : 'middle'}" ${i === voci.length - 1 && voci.length > 5 ? html`dx="${larg / 2}"` : ''}>${v.et}</text>`));
  return cornice(id, s, y, [...voci].reverse().map((v) => [v.lungo || v.et, num(v.y, dec)]), corpo, et, ['Settimana', colonna], titolo, null, s.tacche.some((t) => t % 1) ? 1 : 0);
}
