// Animazioni brevi: non cambiano i dati, non ricevono tocchi e tacciono con "Riduci movimento".
import { leggiNumero, num } from './util.js';

const fermo = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate;
const barre = () => [...document.querySelectorAll('#vista .traccia>i')], cifre = () => [...document.querySelectorAll('#vista .grande')];
// Solo un numero, con l'eventuale unità: "2.101", "75,1 kg". I testi composti restano fermi.
const leggi = (t) => { const m = /^(\d[\d.]*(?:,(\d+))?)( kg)?$/.exec(t.trim()); return m && { v: leggiNumero(m[1]), dec: m[2]?.length || 0, dopo: m[3] || '' }; };

/** Valori a schermo prima di un ridisegno, per ripartire da lì. */
export const fotografa = () => ({ vista: document.body.dataset.vista, barre: barre().map((e) => e.style.width), cifre: cifre().map((e) => leggi(e.dataset.fine || e.textContent)?.v ?? 0) });

/** Riempie barre e numeri: da zero al cambio di schermata, dal valore precedente negli altri casi. */
export function riempi(prima) {
  if (fermo() || (prima && prima.vista !== document.body.dataset.vista)) return;
  const b = barre(), c = cifre();
  if (prima && (prima.barre.length !== b.length || prima.cifre.length !== c.length)) return;
  b.forEach((e, i) => { const da = prima ? prima.barre[i] : '0%'; if (da !== e.style.width) e.animate([{ width: da }, { width: e.style.width }], { duration: prima ? 320 : 620, delay: prima ? 0 : 120, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' }); });
  c.forEach((e, i) => {
    const fine = e.textContent, n = leggi(fine), da = prima ? prima.cifre[i] : 0;
    if (!n || n.v === null || n.v === da) return;
    const t0 = performance.now(), dur = prima ? 320 : 620; e.dataset.fine = fine;
    const passo = (t) => {
      if (!e.isConnected) return;
      const k = Math.min(1, Math.max(0, (t - t0) / dur)), q = 1 - (1 - k) ** 3;
      e.textContent = k < 1 ? num(da + (n.v - da) * q, n.dec, true) + n.dopo : fine;
      if (k < 1) requestAnimationFrame(passo); else delete e.dataset.fine;
    };
    requestAnimationFrame(passo);
  });
}

export function rimbalzo(e) {
  if (e && !fermo()) e.animate([{ transform: 'scale(.78)' }, { transform: 'scale(1.2)', offset: 0.45 }, { transform: 'scale(.95)', offset: 0.75 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
}

const COLORI = ['a', 'b', 'c', 'vivo', 'testo'].map((x) => `var(--${x})`);
/** Schizzi di colore dal pulsante toccato; con grande=true dal centro dello schermo, sopra anche ai fogli. */
export function scoppio(da, grande = false) {
  if (fermo() || (!da && !grande)) return;
  const q = da?.getBoundingClientRect(), x = q ? q.left + q.width / 2 : innerWidth / 2, y = q ? q.top + q.height / 2 : innerHeight * 0.42;
  const s = document.createElement('div'), quanti = grande ? 44 : 16, forza = grande ? Math.min(innerWidth, 520) * 0.62 : 92, dur = grande ? 1150 : 560;
  s.className = 'scoppio'; s.setAttribute('aria-hidden', 'true');
  if (s.showPopover) s.popover = 'manual';
  document.body.append(s); s.showPopover?.();
  const pezzo = (classe, w, h, stile, passi, durata) => { const i = document.createElement('i'); i.className = classe; Object.assign(i.style, { width: `${w}px`, height: `${h}px`, margin: `${-h / 2}px 0 0 ${-w / 2}px`, ...stile }); s.append(i); return i.animate(passi, { duration: durata, easing: 'cubic-bezier(.12,.75,.3,1)', fill: 'both' }); };
  const o = grande ? 220 : 64;
  pezzo('onda', o, o, {}, [{ transform: `translate(${x}px,${y}px) scale(.1)`, opacity: 0.95 }, { transform: `translate(${x}px,${y}px) scale(${grande ? 2.6 : 1.7})`, opacity: 0 }], dur * 0.75);
  for (let i = 0; i < quanti; i++) {
    const a = (i / quanti) * Math.PI * 2 + Math.random() * 0.5, r = forza * (0.5 + Math.random() * 0.7), w = (grande ? 10 : 6) + Math.random() * (grande ? 16 : 7), h = w * (Math.random() < 0.4 ? 0.45 : 1), giu = grande ? 150 : 22, gira = Math.random() * 540 - 270;
    pezzo('', w, h, { background: COLORI[i % 5], borderRadius: i % 3 ? `${w / 2}px ${w / 2}px ${w / 2}px 2px` : '50%' }, [{ transform: `translate(${x}px,${y}px) scale(.3)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * r}px,${y + Math.sin(a) * r}px) rotate(${gira * 0.7}deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${x + Math.cos(a) * r * 1.12}px,${y + Math.sin(a) * r + giu}px) rotate(${gira}deg) scale(.4)`, opacity: 0 }], dur);
  }
  setTimeout(() => s.remove(), dur + 60);
}
