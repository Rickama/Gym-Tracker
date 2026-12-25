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

// ---------- Materiali: grana, scheggiature, usura e zigrinatura calcolate sulla forma, senza immagini ----------
const RUMORE = `varying vec3 vO;
/* Soglia con il bordo largo almeno un pixel, per non vedere i gradini. */
float orlo(float a,float b,float v){float w=fwidth(v)*.75;return smoothstep(a-w,b+w,v);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
// La griglia del rumore è ruotata rispetto agli attrezzi: sulle facce piane i granelli non risultano squadrati.
const mat3 STORTA=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float ru(vec3 x){x=STORTA*x;vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const GRANA = {
  giocattolo: ['ru(p*58.)*.55+ru(p*19.)*.45', 0.0034], gomma: ['ru(p*120.)*.75+ru(p*46.)*.25', 0.0019], pietra: ['ru(p*130.)*.8+ru(p*60.)*.3', 0.0036],
  zigrino: ['max(0.,sin(atan(p.y,p.z)*14.+p.x*150.)*sin(atan(p.y,p.z)*14.-p.x*150.))', 0.0062], impugna: ['max(0.,sin(atan(p.y,p.z)*11.+p.x*95.)*sin(atan(p.y,p.z)*11.-p.x*95.))+ru(p*60.)*.2', 0.0062],
};
/** schegge: quanto spesso compaiono (0 = mai). usura: variazione di tono. fino: la grana finisce a questa distanza dal centro. inchiostro: scritta stampata, 2 se consumata. */
function materia(color, grana, { ruvidezza = 0.5, metallo = 0, lucido = 0, riflesso = 1, schegge = 0, usura = 0.12, fino = 9, inchiostro = 0, ...x } = {}) {
  const m = new T.MeshPhysicalMaterial({ color, roughness: ruvidezza, metalness: metallo, clearcoat: lucido, clearcoatRoughness: 0.42, specularIntensity: riflesso, vertexColors: !inchiostro, ...x }), [h, forza] = GRANA[grana], F = (n) => n.toFixed(4);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying mat3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vOn=normalMatrix;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying mat3 vOn;\n${RUMORE}float al(vec3 p){return ${h};}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float lontano=clamp(1.-length(fwidth(vO))*34.,0.,1.);float us=ru(vO*5.)*.6+ru(vO*13.)*.4;diffuseColor.rgb*=1.+${F(usura)}*(us*2.-1.25);
        ${schegge ? `float s1=ru(vO*27.+7.)*.8+ru(vO*60.+3.)*.2,s2=ru(vO*33.+31.)*.8+ru(vO*80.+11.)*.2;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.42,orlo(${F(1 - schegge)},${F(1.02 - schegge)},s1)*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.9,1.),orlo(${F(1.01 - schegge)},${F(1.03 - schegge)},s2)*.6);` : ''}
        ${inchiostro > 1 ? 'diffuseColor.a*=1.-.35*orlo(.76,.88,ru(vO*38.+5.)*.6+ru(vO*90.)*.4);' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {const float e=.003;float a0=al(vO);vec3 gr=vec3(al(vO+vec3(e,0,0))-a0,al(vO+vec3(0,e,0))-a0,al(vO+vec3(0,0,e))-a0)/e;normal=normalize(normal-(vOn*gr)*${F(forza)}*lontano*smoothstep(${F(fino)},${F(fino - 0.02)},abs(vO.x)));}`);
  };
  m.customProgramCacheKey = () => ['v', grana, schegge, usura, fino, inchiostro].join();
  return m;
}
/** Lettera scura stampata sulla superficie: ne segue la grana. */
const stampa = (map, grana, usurata = 1, x = {}) => materia('#fff', grana, { map, transparent: true, opacity: 0.93, ruvidezza: 1, riflesso: 0.22, usura: 0, inchiostro: usurata, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...x });
const M = (color, roughness = 0.5, metalness = 0, x = {}) => new T.MeshPhysicalMaterial({ color, roughness, metalness, ...x });

// ---------- Forme ----------
export const mesh = (g, m, p) => { const o = new T.Mesh(g, m); if (p) o.position.set(...p); return o; };
const V = (...a) => a.map(([x, y]) => new T.Vector2(x, y));
/** Profilo ruotato attorno all'asse X. */
function giro(pt, m, seg = 72) { const g = new T.LatheGeometry(pt, seg); g.rotateZ(-Math.PI / 2); return mesh(g, m); }
/** Profilo di un cilindro con gli spigoli smussati. */
function arr(R0, h, r, n = 6) {
  const p = [[0, -h]];
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI / 2; p.push([R0 - r + Math.cos(a) * r, -h + r + Math.sin(a) * r]); }
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; p.push([R0 - r + Math.cos(a) * r, h - r + Math.sin(a) * r]); }
  p.push([0, h]); return V(...p);
}
/** Smussa gli spigoli di un profilo [x, raggio, smusso, ombra]. ombra: 1 in luce, 0 in ombra piena. */
function smussa(p, n = 6) {
  const f = [];
  p.forEach(([x, r, s = 0, o = 1], i) => {
    const a = p[i - 1], b = p[i + 1]; if (!a || !b || !s) { f.push([x, r, o]); return; }
    const la = Math.hypot(a[0] - x, a[1] - r), lb = Math.hypot(b[0] - x, b[1] - r), ta = Math.min(s, la * 0.49), tb = Math.min(s, lb * 0.49);
    const A = [x + ((a[0] - x) / la) * ta, r + ((a[1] - r) / la) * ta], B = [x + ((b[0] - x) / lb) * tb, r + ((b[1] - r) / lb) * tb];
    for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; f.push([u * u * A[0] + 2 * u * t * x + t * t * B[0], u * u * A[1] + 2 * u * t * r + t * t * B[1], o]); }
  });
  return f;
}
const TONDO = (a) => [Math.cos(a), Math.sin(a), Math.cos(a), Math.sin(a)];
/** Quadrato morbido: più n è alto, più è squadrato. */
const QUADRO = (n) => (a) => { const c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n), x = c * k, y = s * k, nx = Math.sign(x) * Math.abs(x) ** (n - 1), ny = Math.sign(y) * Math.abs(y) ** (n - 1), l = Math.hypot(nx, ny); return [x, y, nx / l, ny / l]; };
/** Esagono con un lato in basso e gli angoli arrotondati (r è la distanza dal centro ai lati). */
const ESAGONO = (tondo) => {
  const P = Math.PI / 3, amp = tondo * Math.tan(P / 2);
  return (a) => {
    // Il giro si percorre per lati: su ognuno un tratto dritto e metà arco per parte.
    const u = (a / (2 * Math.PI)) * 6, i = Math.floor(u + 1e-9), t = u - i, m = i * P, dritto = Math.tan(P / 2) - amp;
    let n = m, x, y; const c = [Math.cos(m) * (1 - tondo), Math.sin(m) * (1 - tondo)];
    if (t < 0.25 || t > 0.75) { const s = t < 0.25 ? -1 : 1, q = t < 0.25 ? 1 - t * 4 : (t - 0.75) * 4; n = m + (s * q * P) / 2; x = c[0] - Math.sin(m) * dritto * s + Math.cos(n) * tondo; y = c[1] + Math.cos(m) * dritto * s + Math.sin(n) * tondo; } else { const s = (t - 0.5) * 4; x = Math.cos(m) - Math.sin(m) * dritto * s; y = Math.sin(m) + Math.cos(m) * dritto * s; }
    return [x, y, Math.cos(n), Math.sin(n)];
  };
};
/** Solido attorno all'asse X. Dove il profilo piega più di 35 gradi lo spigolo resta vivo. */
function solido(profilo, { seg = 72, bordo = TONDO, n = 6 } = {}) {
  const p = smussa(profilo, n).filter((v, i, t) => !i || Math.hypot(v[0] - t[i - 1][0], v[1] - t[i - 1][1]) > 1e-5), anelli = [];
  const nor = (i) => { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const lati = p.slice(1).map((_, i) => nor(i));
  p.forEach((v, i) => {
    const a = lati[i - 1], b = lati[i]; if (!a || !b) { anelli.push([v, a || b]); return; }
    if (a[0] * b[0] + a[1] * b[1] < 0.82) anelli.push([v, a], [v, b, 1]); else { const m = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...m); anelli.push([v, [m[0] / l, m[1] / l]]); }
  });
  const pos = [], nrm = [], col = [], idx = [], w = seg + 1;
  anelli.forEach(([v, m], i) => { for (let j = 0; j <= seg; j++) { const q = bordo((j % seg / seg) * Math.PI * 2); pos.push(v[0], q[0] * v[1], q[1] * v[1]); nrm.push(m[0], q[2] * m[1], q[3] * m[1]); col.push(v[2], v[2], v[2]); if (i && j && !anelli[i][2]) { const a = (i - 1) * w + j - 1, b = i * w + j - 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } } });
  return geo(pos, nrm, col, idx);
}
function geo(pos, nrm, col, idx) { const g = new T.BufferGeometry(), f = (n, a) => g.setAttribute(n, new T.Float32BufferAttribute(a, 3)); f('position', pos); f('normal', nrm); f('color', col); g.setIndex(idx); return g; }
/** Manico della kettlebell: tubo su una curva piana, sezione [nel piano, in profondità] e ombra variabili lungo la curva; il quarto valore sposta la sezione verso l'interno. */
function manico(punti, sezione, { seg = 72, lati = 24, n = 2, da = 0, a: fine = 1 } = {}) {
  const c = new T.CatmullRomCurve3(punti.map(([x, y]) => new T.Vector3(x, y, 0)), false, 'centripetal'), pos = [], nrm = [], col = [], idx = [], b = QUADRO(n);
  const f = (t, a) => { t = Math.min(1, Math.max(0, t)); const p = c.getPointAt(t), d = c.getTangentAt(t), [r1, r2, , dentro = 0] = sezione(t, p), q = b(a), k = q[0] * r1 - dentro; return new T.Vector3(p.x - d.y * k, p.y + d.x * k, q[1] * r2); };
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= lati; j++) {
    const t = da + (i / seg) * (fine - da), a = ((j % lati) / lati) * Math.PI * 2, p = f(t, a), m = f(t, a + 0.01).sub(f(t, a - 0.01)).cross(f(t + 0.004, a).sub(f(t - 0.004, a))).normalize(), o = sezione(t, c.getPointAt(t))[2] ?? 1;
    pos.push(...p); nrm.push(...m); col.push(o, o, o); if (i && j) { const A = (i - 1) * (lati + 1) + j - 1, B = i * (lati + 1) + j - 1; idx.push(A, A + 1, B, B, A + 1, B + 1); }
  }
  return geo(pos, nrm, col, idx);
}
/** Appoggio piano: ciò che sta sotto y si schiaccia. */
function base(g, y) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) if (p.getY(i) < y) { p.setY(i, y); n.setXYZ(i, 0, -1, 0); } return g; }
/** Forme già pronte di Three.js, senza coordinate per le immagini e con il colore pieno, per unirle alle altre. */
const liscia = (g) => { g.deleteAttribute('uv'); g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
/** I pezzi con lo stesso materiale diventano un solo disegno. */
function unisci(l) {
  const nomi = ['position', 'normal', ...(l[0].attributes.uv ? ['uv'] : ['color'])], g = new T.BufferGeometry(), idx = []; let da = 0;
  for (const x of l) { for (const i of x.index.array) idx.push(i + da); da += x.attributes.position.count; }
  for (const n of nomi) { const k = n === 'uv' ? 2 : 3, a = new Float32Array(da * k); let o = 0; for (const x of l) { a.set(x.attributes[n].array, o); o += x.attributes[n].array.length; } g.setAttribute(n, new T.BufferAttribute(a, k)); }
  g.setIndex(idx); for (const x of l) x.dispose(); return g;
}
const gira = (g) => g.clone().rotateY(Math.PI);
/** parti: [materiale, forme in mezzo, forme ripetute sui due lati]. */
function monta(parti) { const g = new T.Group(); for (const [m, soli = [], doppi = []] of parti) g.add(new T.Mesh(unisci([...soli, ...doppi.flatMap((x) => { const y = gira(x); return [x, y]; })]), m)); return g; }
/** Superficie piana per una scritta, rivolta verso +X. */
const foglio = (d, x) => new T.PlaneGeometry(d, d).rotateY(Math.PI / 2).translate(x, 0, 0);
function trama(w, h, f) {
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

// ---------- Attrezzi ----------
function bilanciere(col, s, C) {
  const g1 = solido([[0.66, 0.06], [0.66, 0.40, 0.02], [0.645, 0.42, 0.02], [0.645, 0.56, 0.07], [0.845, 0.56, 0.07], [0.845, 0.46, 0, 0.7], [0.845, 0.2, 0, 0.35]]);
  const g2 = solido([[0.84, 0.2, 0, 0.4], [0.86, 0.465, 0.0, 0.45], [0.875, 0.465, 0.05], [1.0, 0.465, 0.06], [1.0, 0.38, 0, 0.65], [1.0, 0.2, 0, 0.4]]);
  const g3 = solido([[0.995, 0.2, 0, 0.4], [0.995, 0.37, 0, 0.5], [1.12, 0.37, 0.05], [1.12, 0.345, 0.008], [1.11, 0.335, 0.008], [1.11, 0]]), o = { ruvidezza: 0.5, lucido: 0.22, schegge: 0.2 };
  return monta([
    [materia(col, 'giocattolo', o), [], [g1, g3]], [materia(scuro(col, 0.74), 'giocattolo', o), [], [g2]],
    [materia(C.chiaro, 'impugna', { ruvidezza: 0.55, fino: 0.42 }), [solido([[-0.65, 0.075], [0.65, 0.075]], { seg: 32 })], [solido([[0.5, 0.06, 0, 0.8], [0.5, 0.17, 0.03], [0.662, 0.17, 0, 0.6]], { seg: 48 })]],
    [stampa(testo(s, C.scuro), 'giocattolo', 2), [], [foglio(0.68, 1.1115)]],
  ]);
}
function manubrio(col, s, C) {
  const e = { seg: 96, bordo: ESAGONO(0.16) };
  const t = solido([[0.37, 0.1, 0, 0.7], [0.37, 0.33, 0.02], [0.44, 0.425, 0.03], [0.82, 0.425, 0.03], [0.905, 0.355, 0.02], [0.905, 0.325, 0.008], [0.89, 0.312, 0.008, 0.85], [0.89, 0]], e);
  return monta([
    [materia(col, 'gomma', { ruvidezza: 0.8, riflesso: 0.55, usura: 0.1 }), [], [t]],
    [materia('#C3C6CF', 'zigrino', { ruvidezza: 0.3, metallo: 1, fino: 0.26 }), [solido([[-0.39, 0.062], [-0.24, 0.068, 0.08], [0, 0.088, 0.16], [0.24, 0.068, 0.08], [0.39, 0.062]], { seg: 40 })], [solido([[0.31, 0.06, 0, 0.7], [0.31, 0.105, 0.012], [0.34, 0.125, 0.01], [0.374, 0.125, 0, 0.6]], { seg: 48 })]],
    [stampa(testo(s, C.scuro), 'gomma', 1), [], [foglio(0.6, 0.8915)]],
  ]);
}
const arcoPalla = (r, da, a, n = 34) => Array.from({ length: n + 1 }, (_, i) => { const k = da + ((a - da) * i) / n; return [Math.sin(k) * r, Math.cos(k) * r]; });
function kettlebell(col, s, C) {
  // Palla tagliata davanti e dietro: due facce piane incassate con il bordo netto e un arco spesso.
  const o = { ruvidezza: 1, riflesso: 0.24, usura: 0.03 }, R = 0.61, z = 0.37, rf = Math.sqrt(R * R - z * z), a = Math.asin(z / R), f = z - 0.03, lato = (k) => [[k * f, 0, 0, 0.95], [k * f, rf - 0.05, 0, 0.8], [k * z, rf - 0.035]];
  const palla = base(solido([...lato(-1), ...arcoPalla(R, -a, a, 26), ...lato(1).reverse()], { seg: 112 }).rotateY(-Math.PI / 2), -0.52);
  const m = manico([[-0.33, 0.36], [-0.39, 0.55], [-0.42, 0.71], [-0.33, 0.895], [-0.15, 0.935], [0.15, 0.935], [0.33, 0.895], [0.42, 0.71], [0.39, 0.55], [0.33, 0.36]], (t, p) => [0.115, 0.17, 0.7 + 0.3 * Math.min(1, Math.max(0, p.length() - R) / 0.12)], { n: 4, lati: 40 });
  const g = monta([[materia(col, 'pietra', o), [palla]], [materia('#EDE9F6', 'pietra', o), [m]], [stampa(testo(s, C.scuro), 'pietra'), [], [new T.PlaneGeometry(0.96, 0.96).translate(0, 0, f + 0.0015)]]]);
  g.position.y = -0.14; const G = new T.Group(); G.add(g); return G;
}
export const ATTREZZI = { A: bilanciere, B: manubrio, C: kettlebell };
/** Bilanciere della seduta: asta e dischi separati, nello stesso stile di quello dell'allenamento A. */
export function barra(C) { return monta([[materia(C.chiaro, 'impugna', { ruvidezza: 0.55, fino: 0.42 }), [solido([[-1.08, 0], [-1.08, 0.075, 0.02], [1.08, 0.075, 0.02], [1.08, 0]], { seg: 32 })], [solido([[0.4, 0.06, 0, 0.8], [0.4, 0.17, 0.03], [0.53, 0.17, 0.03, 0.8], [0.53, 0.06, 0, 0.6]], { seg: 48 })]]]); }
export function disco(r, h, col) { const k = Math.min(0.02, h * 0.3), b = Math.min(0.06, h * 0.8); return new T.Mesh(solido([[-h + k, 0.06, 0, 0.4], [-h + k, r * 0.78, 0, 0.7], [-h, r * 0.82, 0.006], [-h, r, b], [h, r, b], [h, r * 0.82, 0.006], [h - k, r * 0.78, 0, 0.7], [h - k, 0.06, 0, 0.4]]), materia(col, 'giocattolo', { ruvidezza: 0.5, lucido: 0.22, schegge: 0.2 })); }

function ombra(d) {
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
const liscio = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** Raggio della borraccia all'altezza y: due prese per la mano e la bocca un po' più larga. */
const raggio = (y) => 0.445 + (y - FONDO) * 0.045 - 0.022 * Math.exp(-(((y + 0.1) / 0.09) ** 2)) - 0.022 * Math.exp(-(((y + 0.42) / 0.09) ** 2)) + 0.03 * liscio(0.45, 0.62, y);
/** Tacche dei grammi: un numero ogni 50 g e l'obiettivo in evidenza. */
const tacche = (obiettivo, C) => trama(512, 1024, (x) => {
  // Il contorno scuro serve alle scritte chiare quando il liquido, chiaro anche lui, ci arriva dietro.
  const px = 78, chiare = C.scritte !== C.scuro, riga = (y, l, h) => { x.beginPath(); x.roundRect(40, y - h / 2, l, h, h / 2); if (chiare) x.stroke(); x.fill(); }, scrivi = (t, y) => { if (chiare) x.strokeText(t, 172, y); x.fillText(t, 172, y); };
  x.textBaseline = 'middle'; x.font = `${px}px ${FONT}`; x.lineJoin = 'round'; x.strokeStyle = C.scuro; x.lineWidth = 12; x.fillStyle = C.scritte; const passo = obiettivo > 220 ? 25 : 10;
  for (let g = passo; g < obiettivo; g += passo) { const y = 1024 * (1 - g / obiettivo); if (g % 50 && y > 40) riga(y, 52, 9); }
  for (let g = 50; g < obiettivo; g += 50) { const y = 1024 * (1 - g / obiettivo); if (y < px * 1.75 + 24) break; riga(y, 104, 13); scrivi(String(g), y); }
  const t = `${obiettivo} g`, k = Math.min(1, 320 / x.measureText(t).width); x.fillStyle = C.segno; riga(12, 432, 18); x.font = `${px * k}px ${FONT}`; scrivi(t, px * 0.55 + 40);
});
/** Parte della parete rivolta in avanti, dove stanno le tacche. a: ampiezza in radianti. */
function fascia(y0, y1, a, n = 24, k = 30) {
  const p = [], u = [], i = [];
  for (let j = 0; j <= k; j++) for (let h = 0; h <= n; h++) { const y = y0 + ((y1 - y0) * j) / k, t = -a / 2 + (a * h) / n, r = raggio(y) + 0.007; p.push(Math.sin(t) * r, y, Math.cos(t) * r); u.push(h / n, j / k); if (j && h) { const A = (j - 1) * (n + 1) + h - 1, B = A + n + 1; i.push(A, A + 1, B, B, A + 1, B + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(i); return g;
}
/** onda: uniform condivisi { y, t, w, a } che muovono la superficie. */
export function shaker(C, onda) {
  const g = new T.Group(), corpo = new T.Group(); g.add(pedana(0.74, -1.01, C.B, C, { filo: 0.013, dOmbra: 1.7 }), corpo);
  // Il liquido sopra il livello non si disegna; il retro delle pareti fa da superficie.
  const pr = [[0, FONDO]]; for (let i = 0; i <= 28; i++) { const y = FONDO + ((CIMA - FONDO) * i) / 28; pr.push([raggio(y) - 0.035 - 0.05 * Math.max(0, 1 - i / 2) ** 2, y]); } pr.push([0, CIMA]);
  const mt = new T.MeshPhysicalMaterial({ color: '#FFD9A8', roughness: 0.42, side: T.DoubleSide });
  mt.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { lY: onda.y, lT: onda.t, lW: onda.w, lA: onda.a });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;uniform float lY,lT,lW,lA;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat sup=lY+vO.x*lW+sin(vO.x*9.+lT*7.)*.018*lA+sin(vO.z*11.-lT*6.)*.012*lA;if(vO.y>sup)discard;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.86,1.05,smoothstep(-.9,.6,vO.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.93,.82),smoothstep(.045,.0,sup-vO.y)*.7);')
      .replace('#include <opaque_fragment>', 'if(!gl_FrontFacing)outgoingLight=vec3(1.,.86,.66)*.95;\n#include <opaque_fragment>');
  };
  const liquido = mesh(new T.LatheGeometry(V(...pr), 72), mt); corpo.add(liquido);
  const ve = [[0, FONDO - 0.05], [raggio(FONDO) - 0.05, FONDO - 0.05], [raggio(FONDO) - 0.01, FONDO - 0.02]]; for (let i = 1; i <= 28; i++) { const y = FONDO + ((CIMA + 0.05 - FONDO) * i) / 28; ve.push([raggio(y), y]); }
  const vg = new T.LatheGeometry(V(...ve), 72);
  // Il vetro satinato è più visibile di taglio, come quello vero.
  for (const [side, opacity, ordine] of [[T.BackSide, 0.21, 1], [T.FrontSide, 0.195, 3]]) {
    const m = new T.MeshPhysicalMaterial({ color: '#DCD3FF', transparent: true, opacity, side, depthWrite: false, roughness: 0.42, clearcoat: 0.2 }), o = mesh(vg, m); o.renderOrder = ordine; corpo.add(o);
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float taglio=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5);diffuseColor.a=min(1.,diffuseColor.a+taglio*.63);\n#include <opaque_fragment>'); };
  }
  const scala = mesh(fascia(FONDO, FONDO + ALTO, 1.44), new T.MeshBasicMaterial({ transparent: true, depthWrite: false })); scala.renderOrder = 4; corpo.add(scala);
  // Fondello, ghiera zigrinata, beccuccio con linguetta e anello per portarla.
  const plastica = (c, ruvidezza, riflesso) => materia(c, 'gomma', { ruvidezza, riflesso, usura: 0.05 }), nero = scuro(C.B, 0.35), su = (p, seg) => solido(p, { seg }).rotateZ(Math.PI / 2);
  corpo.add(monta([[plastica(nero, 0.75, 1), [su([[-0.995, 0], [-0.995, 0.425, 0.02], [-0.87, 0.46, 0.012], [-0.87, 0.36]])]]]));
  const nervi = Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * Math.PI * 2; return liscia(new T.CapsuleGeometry(0.012, 0.15, 3, 8)).translate(Math.cos(a) * 0.573, 0.085, Math.sin(a) * 0.573); });
  const tappo = monta([
    [plastica(C.B, 0.7, 0.7), [su([[-0.03, 0.5], [-0.03, 0.575, 0.012], [0.2, 0.575, 0.02], [0.24, 0.54, 0.02], [0.24, 0.5, 0.01, 0.8], [0.27, 0.48, 0.015], [0.33, 0.3, 0.05], [0.33, 0]], 88), ...nervi, su([[0.3, 0.17, 0, 0.6], [0.3, 0.175, 0, 0.7], [0.44, 0.16, 0.012], [0.44, 0]], 40).translate(-0.2, 0, 0.1)]],
    [plastica(C.A, 0.7, 0.7), [su([[0.445, 0.1, 0, 0.6], [0.445, 0.185, 0.012], [0.53, 0.185, 0.025], [0.545, 0]], 48).translate(-0.2, 0, 0.1), liscia(new T.CapsuleGeometry(0.042, 0.3, 6, 12)).rotateZ(Math.PI / 2).scale(1, 0.55, 1.3).rotateZ(-0.5).rotateY(0.45).translate(0.03, 0.425, -0.01)]],
    [plastica(nero, 0.75, 1), [liscia(new T.TorusGeometry(0.2, 0.034, 14, 48, Math.PI)).rotateY(0.45).translate(0.26, 0.27, -0.12)]],
  ]);
  tappo.position.y = CIMA; corpo.add(tappo);
  // Il getto sfuma verso l'alto: così non si vede dove finisce il riquadro.
  const mg = new T.MeshPhysicalMaterial({ color: '#FFD9A8', roughness: 0.35, transparent: true });
  mg.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAlt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlt=(modelMatrix*vec4(position,1.)).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlt;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a*=smoothstep(1.5,1.,vAlt);');
  };
  const getto = mesh(new T.CylinderGeometry(0.05, 0.035, 1.6, 20), mg); getto.visible = false; g.add(getto);
  let segnato = null;
  return { g, corpo, tappo, getto, liquido, obiettivo(n) { if (n === segnato) return; segnato = n; scala.material.map?.dispose(); scala.material.map = tacche(n, C); scala.material.needsUpdate = true; } };
}

// ---------- Corpo ----------
const byte = (s, Tipo) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Tipo(u.buffer); };
/** dati: contenuto di corpo.json. u: uniform { liv, scel, luce }.
 * Per ogni punto corpo.json ha 10 distanze dal bordo dei gruppi muscolari (m0, m1, m2.xy) e 3 dal bordo dei singoli capi (m2.zw, ex.w): 0,5 è il bordo, più alto è dentro. */
export function corpo(dati, C, u) {
  const g = new T.BufferGeometry(), p = byte(dati.p, Int16Array), q = Float32Array.from(p, (x) => (x / 32767) * dati.scala);
  g.setAttribute('position', new T.BufferAttribute(q, 3)); g.setAttribute('normal', new T.BufferAttribute(byte(dati.n, Int8Array), 3, true));
  const b = new T.InterleavedBuffer(byte(dati.m, Uint8Array), 12); ['m0', 'm1', 'm2'].forEach((n, i) => g.setAttribute(n, new T.InterleavedBufferAttribute(b, 4, i * 4, true)));
  g.setAttribute('ex', new T.BufferAttribute(byte(dati.e, Uint8Array), 4, true)); g.setIndex(new T.BufferAttribute(byte(dati.i, Uint16Array), 1));
  // Pelle e muscolo spento prendono una punta del secondo colore della grafica, il muscolo acceso è il colore principale.
  const tinta = new T.Color(C.B), base = (gr, k) => ({ value: new T.Vector3(gr + tinta.r * k, gr * 0.93 + tinta.g * k, gr + tinta.b * k) }), piena = new T.Color(C.accento);
  const colori = { pelle: base(0.3, 0.2), spento: base(0.05, 0.1), pieno: { value: new T.Vector3(piena.r, piena.g, piena.b).multiplyScalar(0.95) }, alone: { value: new T.Vector3(tinta.r, tinta.g, tinta.b) }, stoffa: { value: new T.Vector3(...new T.Color(C.scuro).multiplyScalar(1.6).toArray()) } };
  const mt = new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0.85, specularIntensity: 0.4 });
  mt.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, colori);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 m0,m1,m2,ex;varying vec4 v0,v1,v2,vE;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nv0=m0;v1=m1;v2=m2;vE=ex;vO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 v0,v1,v2,vE;uniform float liv[10];uniform float scel,luce;uniform vec3 pelle,spento,pieno,alone,stoffa;float gBr,gSh;vec3 gC;\n' + RUMORE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float w[10];w[0]=v0.x;w[1]=v0.y;w[2]=v0.z;w[3]=v0.w;w[4]=v1.x;w[5]=v1.y;w[6]=v1.z;w[7]=v1.w;w[8]=v2.x;w[9]=v2.y;
        float mx=0.,lv=0.,sc_=0.;for(int i=0;i<10;i++){if(w[i]>mx){mx=w[i];lv=liv[i];sc_=float(i)==scel?1.:0.;}}
        // bordo: metri dal contorno del capo muscolare più vicino, positivi dentro.
        float bordo=(max(max(v2.z,v2.w),vE.w)-.5)*.04,a_=fwidth(bordo)*.75+.0002,k=smoothstep(-a_,a_,bordo);
        vec3 acceso=mix(pieno*.075,pieno,pow(lv,1.75)),c=mix(pelle,mix(spento,acceso,smoothstep(.0,.12,lv)),k);
        c*=1.-.55*(1.-smoothstep(0.,.0045,abs(bordo)));
        gSh=smoothstep(.492,.508,vE.y);c=mix(c,stoffa,gSh);k*=1.-gSh;
        c*=1.-.62*vE.x*step(vO.y,1.48);c*=.95+.08*ru(vO*150.);diffuseColor.rgb=c;gBr=k*sc_*luce;gC=mix(alone,pieno,step(.01,lv));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.92,gSh);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gC*(gBr*.34)+pieno*k*lv*.05;');
  };
  const uomo = new T.Mesh(g, mt), gruppo = new T.Group(); uomo.position.y = -0.9;
  gruppo.add(uomo, pedana(0.42, -0.904, C.accento, C, { alta: 0.03, filo: 0.008, dOmbra: 1.1 }));
  return { g: gruppo, uomo };
}
/** Libera la memoria della scheda grafica occupata da un gruppo. */
export function libera(g) { g.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); g.clear(); }
export { T };
