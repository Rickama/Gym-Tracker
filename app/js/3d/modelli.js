// Modelli 3D costruiti nel codice: attrezzi, shaker, pedane. Qui non c'è né disegno a schermo né logica dell'app.
import * as T from '../../3d/three.module.min.js';

const FONT = 'Dela';
/** Luminanza relativa di un colore CSS. */
const luce = (c) => { const k = new T.Color(c); return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b; };
const MINIMA = 0.34;
/** Schiarisce le tinte scure dei temi chiari, a parità di tonalità: le lettere scure devono leggersi sempre. */
function leggibile(c) {
  const k = new T.Color(c), h = k.getHSL({}, T.SRGBColorSpace);
  while (luce(k) < MINIMA && h.l < 0.95) k.setHSL(h.h, h.s, (h.l += 0.02), T.SRGBColorSpace);
  return '#' + k.getHexString();
}
export const scuro = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString();
/** Colori dei modelli, letti dalla grafica scelta. */
export function tavolozza() {
  const s = getComputedStyle(document.documentElement), v = (n) => s.getPropertyValue('--' + n).trim(), [ink, testo] = [v('ink'), v('testo')];
  return { A: leggibile(v('a')), B: leggibile(v('b')), C: leggibile(v('c')), accento: leggibile(v('accento')), scuro: luce(ink) < luce(testo) ? ink : testo, chiaro: '#F8F6FF', pedana: v('rialzo'), scritte: testo, segno: v('accento') };
}

// ---------- Materiali: grana, puntini, usura e zigrinatura calcolati sulla forma, senza immagini ----------
export const RUMORE = `varying vec3 vO;
/* Soglia con il bordo largo almeno un pixel, per non vedere i gradini. */
float orlo(float a,float b,float v){float w=fwidth(v)*.75;return smoothstep(a-w,b+w,v);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
// La griglia del rumore è ruotata rispetto agli attrezzi: sulle facce piane i granelli non risultano squadrati.
const mat3 STORTA=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float ru(vec3 x){x=STORTA*x;vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const ALTEZZA = {
  stampa: 'float al(vec3 p){return ru(p*70.)*.7+ru(p*30.)*.7;}',
  gomma: 'float al(vec3 p){return ru(p*62.)*.62+ru(p*21.)*.38;}',
  opaca: 'float al(vec3 p){return ru(p*88.)*.6+ru(p*37.)*.7;}',
  presa: 'float al(vec3 p){float a=atan(p.y,p.z)*11.;return max(0.,sin(a+p.x*95.)*sin(a-p.x*95.))*1.1*smoothstep(.36,.30,abs(p.x))+ru(p*60.)*.25;}',
};
const FORZA = { gomma: '.0052', presa: '.0075', opaca: '.0062', stampa: '.0085' };
function ruvido(m, tipo) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying mat3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vOn=normalMatrix;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying mat3 vOn;\n' + RUMORE + ALTEZZA[tipo])
      .replace('#include <color_fragment>', `#include <color_fragment>
        float lontano=clamp(1.-length(fwidth(vO))*34.,0.,1.);
        ${tipo === 'gomma' ? 'float p1=orlo(.735,.765,ru(vO*31.+7.)*.78+ru(vO*67.+3.)*.22),p2=orlo(.745,.775,ru(vO*43.+31.)*.78+ru(vO*91.+11.)*.22);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.34,p1*.78);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.9,1.),p2*.62);' : ''}
        float usura=ru(vO*5.)*.6+ru(vO*13.)*.4;diffuseColor.rgb*=.86+.22*usura;
        ${tipo === 'stampa' ? 'diffuseColor.a*=1.-.4*orlo(.66,.82,ru(vO*38.+5.)*.6+ru(vO*90.)*.4);' : ''}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (tipo === 'opaca' || tipo === 'stampa' ? 'roughnessFactor=1.;' : 'roughnessFactor=clamp(roughnessFactor+(usura-.5)*.42,.12,1.);'))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {const float e=.004;float a0=al(vO);vec3 gr=vec3(al(vO+vec3(e,0,0))-a0,al(vO+vec3(0,e,0))-a0,al(vO+vec3(0,0,e))-a0)/e;normal=normalize(normal-(vOn*gr)*${FORZA[tipo]}*lontano);}`);
  };
  m.customProgramCacheKey = () => 'gym-' + tipo;
  return m;
}
export const M = (color, roughness = 0.5, metalness = 0, x = {}) => new T.MeshPhysicalMaterial({ color, roughness, metalness, ...x });
export const lacca = (c, tipo = 'gomma') => ruvido(M(c, tipo === 'presa' ? 0.5 : 0.46, 0, { clearcoat: tipo === 'presa' ? 0 : 0.3, clearcoatRoughness: 0.38 }), tipo);
const opaca = (c) => ruvido(M(c, 1, 0, { specularIntensity: 0.25 }), 'opaca');

// ---------- Forme ----------
export const mesh = (g, m, p) => { const o = new T.Mesh(g, m); if (p) o.position.set(...p); return o; };
export const V = (...a) => a.map(([x, y]) => new T.Vector2(x, y));
/** Profilo ruotato attorno all'asse X. */
export function giro(pt, m, seg = 72) { const g = new T.LatheGeometry(pt, seg); g.rotateZ(-Math.PI / 2); return mesh(g, m); }
/** Profilo di un cilindro con gli spigoli smussati. */
export function arr(R0, h, r, n = 6) {
  const p = [[0, -h]];
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI / 2; p.push([R0 - r + Math.cos(a) * r, -h + r + Math.sin(a) * r]); }
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; p.push([R0 - r + Math.cos(a) * r, h - r + Math.sin(a) * r]); }
  p.push([0, h]); return V(...p);
}
export function trama(w, h, f) {
  const k = document.createElement('canvas'); k.width = w; k.height = h; f(k.getContext('2d'));
  const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------- Scritte: il carattere va caricato prima di chiamarle ----------
/** Lettera centrata secondo l'ingombro reale del disegno, non secondo la larghezza del carattere. */
const testo = (s, c, px = 512) => trama(px, px, (x) => {
  x.fillStyle = c; x.font = `${px * 0.74}px ${FONT}`; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  const m = x.measureText(s);
  x.fillText(s, px / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, px / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
});
const giroScritta = (s, c, px = 512) => trama(px, px, (x) => {
  x.fillStyle = c; x.font = `${px * 0.105}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const g of [0, Math.PI]) {
    const w = [...s].map((l) => x.measureText(l).width + px * 0.012), tot = w.reduce((a, b) => a + b), R = px * 0.405;
    let a = g - tot / R / 2;
    [...s].forEach((l, i) => { a += w[i] / R / 2; x.save(); x.translate(px / 2 + Math.sin(a) * R, px / 2 - Math.cos(a) * R); x.rotate(a); x.fillText(l, 0, 0); x.restore(); a += w[i] / R / 2; });
  }
});
/** Lettera stampata: scura, segue la grana dell'attrezzo e lascia intravedere il colore sotto. */
const inchiostro = (s, C) => ruvido(new T.MeshPhysicalMaterial({ map: testo(s, C.scuro), transparent: true, opacity: 0.86, roughness: 1, specularIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -2 }), 'stampa');
function stampa(s, d, x, lato, C) { const o = mesh(new T.PlaneGeometry(d, d), new T.MeshStandardMaterial({ map: giroScritta(s, C.scuro), transparent: true, opacity: 0.82, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })); o.rotation.y = (lato * Math.PI) / 2; o.position.x = x; return o; }
function lettera(s, d, x, lato, C) { const o = mesh(new T.PlaneGeometry(d, d), inchiostro(s, C)); o.rotation.y = (lato * Math.PI) / 2; o.position.x = x; return o; }
function targa(s, c, d, x, lato, C) { const g = new T.Group(); g.add(giro(arr(d / 2, 0.035, 0.02), lacca(c)).translateX(x)); g.add(lettera(s, d * 0.98, x + lato * 0.0365, lato, C)); return g; }

// ---------- Attrezzi ----------
export function disco(r, h, col, s, C) {
  const g = new T.Group(), fr = r - h * 0.92;
  g.add(giro(arr(r, h, h * 0.92, 8), lacca(col)), giro(arr(r * 0.42, h * 1.12, h * 0.3), lacca(C.chiaro)));
  for (const k of [-1, 1]) {
    const a = mesh(new T.TorusGeometry(fr * 0.98, h * 0.045, 8, 80), M(scuro(col, 0.45), 0.7)); a.rotation.y = Math.PI / 2; a.position.x = k * h; g.add(a);
    if (s) g.add(stampa('20 KG', fr * 1.92, k * (h + 0.002), k, C));
  }
  return g;
}
export function bilanciere(col, s, C, pieno = true) {
  const g = new T.Group(), L = 1.05, r = 0.062;
  g.add(giro(arr(r, L, 0.02), lacca(C.chiaro, 'presa')));
  for (const k of [-1, 1]) {
    g.add(giro(arr(r * 1.7, (L - 0.5) / 2, 0.015), M('#C9CBD3', 0.32, 0.9)).translateX(k * (L - (L - 0.5) / 2)), giro(arr(r * 2.5, 0.025, 0.012), lacca(C.scuro)).translateX(k * 0.5));
    if (pieno) g.add(disco(0.56, 0.115, col, s, C).translateX(k * 0.66), disco(0.44, 0.085, scuro(col, 0.62), '', C).translateX(k * 0.87), targa(s, col, 0.7, k * 1.07, k, C));
  }
  return g;
}
export function manubrio(col, s, C) {
  const g = new T.Group();
  g.add(giro(arr(0.095, 0.45, 0.01), lacca(C.chiaro, 'presa')));
  for (const k of [-1, 1]) g.add(giro(arr(0.47, 0.21, 0.17, 10), lacca(col)).translateX(k * 0.52), giro(arr(0.33, 0.09, 0.07, 8), lacca(scuro(col, 0.4))).translateX(k * 0.76), targa(s, col, 0.62, k * 0.875, k, C), giro(arr(0.15, 0.03, 0.012), M('#d9dbe2', 0.25, 1)).translateX(k * 0.315));
  return g;
}
export function kettlebell(col, s, C) {
  const g = new T.Group(), r = 0.6, p = [[0, -r * 0.86], [r * 0.5, -r * 0.86]];
  for (let i = 0; i <= 40; i++) { const a = -1 + (i / 40) * (1 + Math.PI / 2); p.push([Math.cos(a) * r, Math.sin(a) * r]); }
  g.add(mesh(new T.LatheGeometry(V(...p), 80), opaca(col)));
  const w = 0.36, h = 0.86, c = new T.CatmullRomCurve3([[-w * 0.82, r * 0.62], [-w * 1.08, r * 1.05], [-w * 0.98, h - 0.05], [-w * 0.55, h + 0.05], [0, h + 0.07], [w * 0.55, h + 0.05], [w * 0.98, h - 0.05], [w * 1.08, r * 1.05], [w * 0.82, r * 0.62]].map(([x, y]) => new T.Vector3(x, y, 0)));
  g.add(mesh(new T.TubeGeometry(c, 90, 0.115, 24), opaca('#EDE9F6')));
  // La lettera è una calotta appena più grande della sfera, su tutti e due i lati.
  for (const l of [0, Math.PI]) { const q = new T.Group(), a = 1.5; q.rotation.set(-0.15, l, 0, 'YXZ'); q.add(mesh(new T.SphereGeometry(r * 1.004, 40, 30, Math.PI / 2 - a / 2, a, Math.PI / 2 - a / 2, a), inchiostro(s, C))); g.add(q); }
  g.position.y = -0.14; const G = new T.Group(); G.add(g); return G;
}
export const ATTREZZI = { A: bilanciere, B: manubrio, C: kettlebell };

export function ombra(d) {
  const t = trama(128, 128, (x) => { const q = x.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(0,0,0,.75)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); });
  const o = mesh(new T.PlaneGeometry(d, d), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); o.rotation.x = -Math.PI / 2; return o;
}
/** Pedana tonda con il bordo acceso; y è l'altezza del piano. */
export function pedana(r, y, colore, C, { alta = 0.05, filo = 0.014, dOmbra } = {}) {
  const g = new T.Group(), b = giro(arr(r, alta, alta * 0.8), M(C.pedana, 0.45, 0.3)), f = mesh(new T.TorusGeometry(r * 0.965, filo, 10, 90), new T.MeshBasicMaterial({ color: colore })), o = ombra(dOmbra);
  b.rotation.z = Math.PI / 2; b.position.y = y - alta; f.rotation.x = Math.PI / 2; f.position.y = y; o.position.y = y + 0.01;
  g.add(o, b, f); return g;
}

// ---------- Shaker ----------
export const FONDO = -0.86, CIMA = 0.66, ALTO = 1.36;
const raggio = (y) => 0.43 + ((y - FONDO) / (CIMA - FONDO)) * 0.11;
/** Tacche dei grammi: l'ultima è l'obiettivo. */
const tacche = (obiettivo, C) => trama(512, 1024, (x) => {
  const passo = obiettivo > 220 ? 20 : 10; x.textBaseline = 'middle'; x.font = `54px ${FONT}`; x.lineJoin = 'round'; x.strokeStyle = C.scuro; x.lineWidth = 9;
  // Il contorno scuro serve alle scritte chiare quando il liquido, chiaro anche lui, ci arriva dietro.
  const chiare = C.scritte !== C.scuro, segno = (y, l, h) => { if (chiare) x.strokeRect(120, y, l, h); x.fillRect(120, y, l, h); }, scrivi = (t, sx, y) => { if (chiare) x.strokeText(t, sx, y); x.fillText(t, sx, y); };
  x.fillStyle = C.scritte;
  for (let g = passo; g < obiettivo; g += passo) { const y = 1024 * (1 - g / obiettivo), lunga = g % (passo * 5) === 0; if (y < 26) break; segno(y - 4, lunga ? 120 : 60, 8); if (lunga && y > 96) scrivi(`${g} g`, 256, y); }
  x.fillStyle = C.segno; segno(8, 170, 12); scrivi(`${obiettivo} g`, 306, 38);
});
/** onda: uniform condivisi { y, t, w, a } che muovono la superficie. */
export function shaker(C, onda) {
  const g = new T.Group(), corpo = new T.Group(), tappo = new T.Group(); g.add(pedana(0.74, -1.01, C.B, C, { filo: 0.013, dOmbra: 1.7 }), corpo);
  // Il liquido sopra il livello non si disegna; il retro delle pareti fa da superficie.
  const pr = [[0, FONDO]]; for (let i = 0; i <= 24; i++) { const y = FONDO + ((CIMA - FONDO) * i) / 24; pr.push([raggio(y) - 0.035 - (i ? 0 : 0.05), y]); } pr.push([0, CIMA]);
  const mt = new T.MeshPhysicalMaterial({ color: '#FFD9A8', roughness: 0.38, side: T.DoubleSide });
  mt.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { lY: onda.y, lT: onda.t, lW: onda.w, lA: onda.a });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;uniform float lY,lT,lW,lA;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat sup=lY+vO.x*lW+sin(vO.x*9.+lT*7.)*.018*lA+sin(vO.z*11.-lT*6.)*.012*lA;if(vO.y>sup)discard;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.86,1.05,smoothstep(-.9,.6,vO.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.93,.82),smoothstep(.045,.0,sup-vO.y)*.7);')
      .replace('#include <opaque_fragment>', 'if(!gl_FrontFacing)outgoingLight=vec3(1.,.86,.66)*.95;\n#include <opaque_fragment>');
  };
  const liquido = mesh(new T.LatheGeometry(V(...pr), 72), mt); corpo.add(liquido);
  const ve = [[0, FONDO - 0.05], [raggio(FONDO) - 0.05, FONDO - 0.05], [raggio(FONDO) - 0.01, FONDO - 0.02]]; for (let i = 1; i <= 20; i++) { const y = FONDO + ((CIMA + 0.06 - FONDO) * i) / 20; ve.push([raggio(y), y]); }
  const vg = new T.LatheGeometry(V(...ve), 72), vetro = (side, opacity) => new T.MeshPhysicalMaterial({ color: '#CFC2FF', transparent: true, opacity, roughness: 0.12, side, depthWrite: false, clearcoat: 1 }), v1 = mesh(vg, vetro(T.BackSide, 0.14)), v2 = mesh(vg, vetro(T.FrontSide, 0.17));
  v1.renderOrder = 1; v2.renderOrder = 3; corpo.add(v1, v2);
  const scala = mesh(new T.CylinderGeometry(raggio(FONDO + ALTO) + 0.006, raggio(FONDO) + 0.006, ALTO, 40, 1, true, -0.62, 1.24), new T.MeshBasicMaterial({ transparent: true, depthWrite: false }), [0, FONDO + ALTO / 2, 0]); scala.renderOrder = 4; corpo.add(scala);
  tappo.position.y = CIMA; corpo.add(tappo);
  const pezzo = (r, h, s, c, p) => { const o = giro(arr(r, h, s), lacca(c)); o.rotation.z = Math.PI / 2; o.position.set(...p); tappo.add(o); };
  pezzo(0.6, 0.13, 0.06, C.B, [0, 0.13, 0]); pezzo(0.42, 0.07, 0.05, C.B, [0, 0.31, 0]); pezzo(0.15, 0.09, 0.05, C.A, [0, 0.45, 0.18]);
  const nervatura = new T.CapsuleGeometry(0.022, 0.13, 4, 8), tinta = lacca(scuro(C.B, 0.68));
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; tappo.add(mesh(nervatura, tinta, [Math.cos(a) * 0.597, 0.13, Math.sin(a) * 0.597])); }
  tappo.add(mesh(new T.TorusGeometry(0.15, 0.035, 12, 40), lacca(C.A), [0, 0.42, -0.2]));
  const getto = mesh(new T.CylinderGeometry(0.05, 0.035, 1.6, 20), new T.MeshPhysicalMaterial({ color: '#FFD9A8', roughness: 0.35 }), [0, 1, 0]); getto.visible = false; g.add(getto);
  let segnato = null;
  return { g, corpo, tappo, getto, liquido, obiettivo(n) { if (n === segnato) return; segnato = n; scala.material.map?.dispose(); scala.material.map = tacche(n, C); scala.material.needsUpdate = true; } };
}

// ---------- Corpo ----------
const byte = (s, Tipo) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Tipo(u.buffer); };
/** dati: contenuto di corpo.json. u: uniform { liv, scel, tempo }. */
export function corpo(dati, C, u) {
  const g = new T.BufferGeometry(), p = byte(dati.p, Int16Array), q = Float32Array.from(p, (x) => (x / 32767) * dati.scala);
  g.setAttribute('position', new T.BufferAttribute(q, 3)); g.setAttribute('normal', new T.BufferAttribute(byte(dati.n, Int8Array), 3, true));
  const b = new T.InterleavedBuffer(byte(dati.m, Uint8Array), 12); ['m0', 'm1', 'm2'].forEach((n, i) => g.setAttribute(n, new T.InterleavedBufferAttribute(b, 4, i * 4, true)));
  g.setAttribute('ex', new T.BufferAttribute(byte(dati.e, Uint8Array), 4, true)); g.setIndex(new T.BufferAttribute(byte(dati.i, Uint16Array), 1));
  // Pelle e muscolo spento prendono una punta del secondo colore della grafica, il muscolo acceso è il colore principale.
  const tinta = new T.Color(C.B), base = (gr, k) => ({ value: new T.Vector3(gr + tinta.r * k, gr * 0.93 + tinta.g * k, gr + tinta.b * k) }), piena = new T.Color(C.accento);
  const colori = { pelle: base(0.21, 0.21), spento: base(0.0875, 0.1575), pieno: { value: new T.Vector3(piena.r, piena.g, piena.b).multiplyScalar(0.95) }, alone: { value: new T.Vector3(tinta.r, tinta.g, tinta.b) } };
  const mt = new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  mt.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, colori);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 m0,m1,m2,ex;varying vec4 v0,v1,v2,vE;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nv0=m0;v1=m1;v2=m2;vE=ex;vO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 v0,v1,v2,vE;uniform float liv[10];uniform float scel,tempo;uniform vec3 pelle,spento,pieno,alone;float gBr;vec3 gC;\n' + RUMORE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float w[10];w[0]=v0.x;w[1]=v0.y;w[2]=v0.z;w[3]=v0.w;w[4]=v1.x;w[5]=v1.y;w[6]=v1.z;w[7]=v1.w;w[8]=v2.x;w[9]=v2.y;
        float mx=0.,lv=0.,sc_=0.;for(int i=0;i<10;i++){if(w[i]>mx){mx=w[i];lv=liv[i];sc_=float(i)==scel?1.:0.;}}
        float k=smoothstep(.34,.46,mx),gr=ru(vO*150.);vec3 c=mix(pelle,mix(spento,pieno,smoothstep(0.,1.,lv)),k);
        c=mix(c,vec3(.93,.9,1.),smoothstep(.79,.83,ru(vO*85.+9.))*.35*k*lv);
        float sh=smoothstep(.492,.508,vE.y);c=mix(c,vec3(.018,.014,.035),sh);k*=1.-sh;
        c*=1.-.62*vE.x;c*=.92+.14*gr;c*=1.-.35*k*(1.-smoothstep(.46,.56,mx));diffuseColor.rgb=c;gBr=k*sc_*(.5+.5*sin(tempo*4.));gC=mix(alone,pieno,step(.01,lv));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gC*(gBr*.34)+pieno*k*lv*.05;');
  };
  const uomo = new T.Mesh(g, mt), gruppo = new T.Group(); uomo.position.y = -0.9;
  gruppo.add(uomo, pedana(0.42, -0.904, C.accento, C, { alta: 0.03, filo: 0.008, dOmbra: 1.1 }));
  return { g: gruppo, uomo };
}
/** Libera la memoria della scheda grafica occupata da un gruppo. */
export function libera(g) { g.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); g.clear(); }
export { T };
