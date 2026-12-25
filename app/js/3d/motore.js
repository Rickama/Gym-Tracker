// Scene, movimenti e gesti del 3D. Riceve il canvas e il contesto già creati da palco.js: non ne crea altri.
import { T, ATTREZZI, barra, disco, scuro, pedana, shaker, corpo, libera, tavolozza, mesh, FONDO, CIMA, ALTO } from './modelli.js';
import { livelloShaker } from '../nutrizione.js';

const LETTERE = ['A', 'B', 'C'], TERZO = (2 * Math.PI) / 3, VERSO = [-1.12, -1.95, 0];
const eas = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), avvolgi = (a) => Math.atan2(Math.sin(a), Math.cos(a)), stringi = (v, a, b) => Math.max(a, Math.min(b, v));
/** Molla: o = { x, v }. tempo: quanto è pronta, in secondi. smorza: 1 = nessun rimbalzo. Riparte sempre da dove si trova e con la velocità che ha. */
const molla = (o, meta, tempo, smorza, dt) => { const w = (2 * Math.PI) / tempo, n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; for (let i = 0; i < n; i++) { o.v += ((meta - o.x) * w * w - 2 * smorza * w * o.v) * h; o.x += o.v * h; } return o.x; };
const punto = (x = 0) => ({ x, v: 0 }), liscio = (a, b, x) => { x = stringi((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/** avvisi: { corpoAssente() }. */
export function crea(tela, gl, avvisi) {
  const R = new T.WebGLRenderer({ canvas: tela, context: gl, alpha: true, antialias: true });
  R.setClearColor(0, 0); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
  const scena = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 60), contro = new T.DirectionalLight('#fff', 2.4), chiave = new T.DirectionalLight('#fff', 2.2);
  chiave.position.set(-2.5, 5, 4); contro.position.set(4, 2, -4); scena.add(chiave, contro);
  const riduci = matchMedia('(prefers-reduced-motion: reduce)');
  let C, tinte = '', ambiente = null, gruppi = {}, nome = null, dati = {}, su = {}, visibile = false, giraCiclo = 0, t0 = 0, fermoDa = 0;
  let rot = 0, vel = 0, meta = null, presa = null;
  /** Ampiezza dei movimenti a riposo: 1 mentre si usa, 0 quando ci si ferma. */
  let vivo = 1;
  /** Passaggio tra schermate. posa: dov'era l'attrezzo nella schermata lasciata; vecchio: la sua copia, se nella nuova ce n'è uno diverso. passaggio va da 1 (posa) a 0. */
  let posa = null, vecchio = null, cimaPagina = 0, scorso = 0, spinta = { y: 0, z: 1 }; const passaggio = punto();

  // ---------- Luci e colori ----------
  function illumina() {
    ambiente?.dispose();
    const e = new T.Scene(), p = (c, i, w, h, x, y, z) => { const m = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }), [x, y, z]); m.lookAt(0, 0, 0); e.add(m); };
    e.background = new T.Color('#0c0a14'); p('#ffffff', 9, 5, 2.4, 0, 6, 2); p('#ffffff', 4, 1.4, 5, -5, 2, 4); p(C.B, 5, 1.6, 6, 6, 1, -1); p(C.A, 3, 1.4, 5, -6, 0, -3); p('#ffffff', 1.2, 6, 3, 0, -1, 7);
    const g = new T.PMREMGenerator(R); ambiente = g.fromScene(e, 0.03); scena.environment = ambiente.texture; g.dispose(); libera(e); contro.color.set(C.B);
  }
  /** Se la grafica scelta è cambiata, i modelli si ricostruiscono con i nuovi colori. */
  function vesti() {
    const n = tavolozza(), k = JSON.stringify(n); if (k === tinte) return;
    tinte = k; C = n; for (const g of Object.values(gruppi)) { scena.remove(g); libera(g); } gruppi = {}; illumina();
  }
  const gruppo = (n, f) => { if (!gruppi[n]) { gruppi[n] = new T.Group(); f(gruppi[n]); scena.add(gruppi[n]); } return gruppi[n]; };
  const attrezzo = (k, scala) => { const o = ATTREZZI[k](C[k], k, C); o.scale.setScalar(scala); o.userData.s = scala; return o; };
  const scelto = () => Math.max(0, LETTERE.indexOf(dati.tipo));
  /** Il gesto è abbastanza lungo o veloce da cambiare allenamento. */
  const cambia_ = (tot, v) => Math.abs(tot) > 45 || Math.abs(v) > 0.35;
  const distanza = (alto, largo) => Math.max(alto, largo / cam.aspect) / 2 / Math.tan((cam.fov * Math.PI) / 360);

  // ---------- Oggi: un attrezzo alla volta, si cambia scorrendo di lato ----------
  /** corsa: di quanto l'attrezzo scelto è spostato dal centro; slancio: il dito lo ha lanciato; era: scelta mostrata finora. */
  let pezzi, corsa = punto(), slancio = false, era = 0, lontano = 0, vista = 1;
  const accanto = (i, sel) => ((i - sel + 4) % 3) - 1, PASSO = () => vista / 2 + 1.25;
  const oggi = {
    prepara() {
      // I tre attrezzi si preparano subito insieme: cambiando allenamento o schermata non c'è attesa.
      gruppo('oggi', (g) => { pezzi = LETTERE.map((k, i) => { const o = attrezzo(k, [0.8, 0.95, 1][i]); g.add(o); return o; }); R.compile(g, cam, scena); });
      const sel = scelto(); if (sel !== era) { corsa.x = calmo() ? 0 : corsa.x + accanto(sel, era) * PASSO(); era = sel; vel = 0; }
    },
    entra() { rot = calmo() || posa ? 0 : -1.2; corsa = punto(); lontano = 0; },
    eroe: () => pezzi[scelto()],
    passo(dt, t) {
      const sel = scelto(), d = distanza(1.85, [2.1, 2, 1.5][sel]), fermo = calmo(); lontano = lontano && !fermo ? eas(lontano, d, 7, dt) : d; vista = 2 * lontano * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect;
      if (!presa) { if (fermo) corsa = punto(); else molla(corsa, 0, slancio ? 0.5 : 0.45, slancio ? 0.84 : 1, dt); }
      if (!presa && !fermo && Math.abs(vel) <= 0.4) rot = eas(rot, Math.round(rot / (Math.PI * 2)) * Math.PI * 2 + vivo * Math.sin(t * 0.7) * [0.25, 0.25, 0.16][sel], 2.5, dt);
      pezzi.forEach((p, i) => { const x = accanto(i, sel) * PASSO() + corsa.x; p.visible = i === sel || Math.abs(corsa.x) > 0.01; p.scale.setScalar(p.userData.s); p.position.set(x, (fermo ? 0 : vivo * Math.sin(t * 1.1) * 0.03) + [0, 0, -0.06][i], 0); p.rotation.y = rot + VERSO[i] + x * 0.35; });
      cam.position.set(0, 0.5, lontano); cam.lookAt(0, 0, 0);
    },
    // Con una seduta in corso l'allenamento non si cambia: il dito fa solo girare l'attrezzo.
    trascina(tot, d, dt) { if (dati.fisso) { rot = presa.g + tot * 0.011; vel = (d / dt) * 11; } else { corsa.x = presa.c + (tot / Math.max(1, largo)) * vista; corsa.v = 0; } },
    lascia(tot, v) { if (dati.fisso) return; corsa.v = ((v * 1000) / Math.max(1, largo)) * vista; slancio = Math.abs(v) > 0.2; if (cambia_(tot, v)) su.scegli?.(LETTERE[(scelto() + (tot < 0 ? 1 : 2)) % 3]); },
    tocco() { if (!calmo()) vel = 9; },
  };

  // ---------- Allenamento: attrezzi a rotazione ----------
  let anello, posti, giroA = punto(), alza = 0, nasce = false;
  /** Radianti per pixel con cui l'attrezzo davanti resta sotto il dito. */
  const presaA = () => (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * (cam.position.z - 1.75)) / Math.max(1, largo) / 1.75;
  const allenamento = {
    prepara() {
      gruppo('allenamento', (g) => {
        anello = new T.Group(); g.add(anello);
        posti = LETTERE.map((k, i) => { const p = new T.Group(), perno = new T.Group(), a = i * TERZO; p.position.set(Math.sin(a) * 1.75, 0, Math.cos(a) * 1.75); const ped = pedana(0.78, -0.755, C[k], C, { dOmbra: 1.9 }), o = attrezzo(k, [0.72, 0.9, 0.88][i]); p.add(ped, perno); perno.add(o); anello.add(p); return { g: p, perno, ped, o, a, salto: 0 }; });
      });
    },
    entra() { giroA = punto(-scelto() * TERZO); alza = dati.sfoglia ? 1 : 0; posti.forEach((p, i) => { p.salto = posa && i === scelto() ? 0 : 1; p.perno.rotation.y = -giroA.x + VERSO[i]; }); nasce = !!posa; },
    eroe: () => posti[scelto()].o,
    passo(dt, t) {
      const sel = scelto(), fermo = calmo(); alza = fermo ? +!!dati.sfoglia : eas(alza, dati.sfoglia ? 1 : 0, 7, dt);
      if (!presa) { const m = giroA.x + avvolgi(-sel * TERZO - giroA.x); if (fermo) giroA = punto(m); else molla(giroA, m, slancio ? 0.55 : 0.5, slancio ? 0.84 : 1, dt); }
      anello.rotation.y = giroA.x;
      posti.forEach((p, i) => {
        const io = i === sel, nato = nasce ? 1 - stringi(passaggio.x, 0, 1) : 1; p.ped.scale.setScalar(Math.max(0.001, nato)); p.o.position.set(0, 0, 0); p.o.rotation.y = 0; p.o.scale.setScalar(p.o.userData.s * (io ? 1 : 0.4 + 0.6 * nato));
        p.g.scale.setScalar(0.72 + 0.33 * Math.max(0, Math.cos(avvolgi(giroA.x + p.a))));
        p.perno.rotation.y = eas(p.perno.rotation.y, -giroA.x + VERSO[i] + (io && !fermo ? vivo * Math.sin(t / 1.4) * [0.22, 0.22, 0.14][i] + alza * Math.PI * 2 : 0), fermo ? 40 : io ? 6 : 4, dt);
        p.salto = Math.max(0, p.salto - dt * 1.7); const su_ = fermo || !p.salto ? 0 : Math.sin((1 - p.salto) * Math.PI) * 0.35, q = fermo ? 0 : Math.sin((1 - p.salto) * Math.PI * 3) * p.salto * 0.16;
        p.perno.position.y = (io ? alza * 0.32 + (fermo ? 0 : vivo * Math.sin(t / 0.9) * 0.03) : 0) + su_ + (i === 2 ? -0.06 : 0); p.perno.scale.set(1 - q, 1 + q, 1 - q);
      });
      cam.position.set(0, 1.05, 1.75 + Math.max(5.6, 5.7 / Math.max(0.55, cam.aspect))); cam.lookAt(0, 0.02 + alza * 0.12, 1.2);
    },
    trascina(tot) { giroA.x = presa.r + tot * presaA(); giroA.v = 0; },
    lascia(tot, v) {
      giroA.v = stringi(v * 1000 * presaA(), -13, 13); slancio = Math.abs(v) > 0.2; if (!cambia_(tot, v)) return;
      const m = ((Math.round(-giroA.x / TERZO) % 3) + 3) % 3, sel = scelto(); su.scegli?.(LETTERE[m === sel ? (sel + (tot < 0 ? 1 : 2)) % 3 : m]);
    },
    tocco(x) { if (dati.sfoglia) return; const sel = scelto(); if (x < 0.24) su.scegli?.(LETTERE[(sel + 2) % 3]); else if (x > 0.76) su.scegli?.(LETTERE[(sel + 1) % 3]); else su.apri?.(); },
  };

  // ---------- Seduta: un paio di dischi per ogni esercizio completato ----------
  /** alzata: il bilanciere completo sale. scarico: secondi in cui i dischi non guadagnati restano ancora su. giu e storto: colpo dei dischi, che si smorza da solo. */
  let dischi = [], forma = '', alzata = punto(), scarico = 0; const giu = punto(), storto = punto(), CORSA = 0.36, SFASO = 0.07;
  const seduta = {
    prepara() {
      gruppo('seduta', () => { forma = ''; }); const n = dati.totale, k = `${dati.id} ${dati.tipo} ${n}`; if (k === forma) return;
      forma = k; libera(gruppi.seduta); gruppi.seduta.add(barra(C)); dischi = []; alzata = punto();
      const sp = 0.5 / Math.max(1, n), c = [C[dati.tipo] || C.accento, scuro(C[dati.tipo] || C.accento, 0.74)];
      for (let i = 0; i < n; i++) dischi.push({ p: i < dati.fatti ? 1 : 0, d: [-1, 1].map((l) => { const o = disco(Math.max(0.24, 0.5 * (1 - i * 0.055)), sp * 0.46, c[i % 2]); o.userData = { l, x: l * (0.54 + sp * (i + 0.5)), q: i < dati.fatti ? 1 : 0 }; gruppi.seduta.add(o); return o; }) });
    },
    // Arrivando dal bilanciere carico, i dischi non ancora guadagnati si sfilano dall'esterno.
    entra() { scarico = posa && !vecchio ? 0.22 + dischi.length * 0.05 : 0; if (scarico) for (const o of dischi) { o.p = 1; for (const m of o.d) m.userData.q = 1; } },
    eroe: () => gruppi.seduta,
    passo(dt, t) {
      const fermo = calmo(), g = gruppi.seduta, n = dischi.length; let tutti = n > 0; scarico = Math.max(0, scarico - dt);
      dischi.forEach((o, i) => {
        const dentro = i < dati.fatti || scarico > i * 0.05; o.p = stringi(o.p + ((dentro ? 1 : -1) * dt) / (fermo ? 0.01 : dentro ? CORSA + SFASO : 0.26), 0, 1); if (o.p < 1 || i >= dati.fatti) tutti = false;
        for (const m of o.d) {
          const u = m.userData, q = dentro ? stringi((o.p * (CORSA + SFASO) - (u.l > 0 ? SFASO : 0)) / CORSA, 0, 1) : o.p;
          // Arriva ancora in corsa e si ferma di colpo contro gli altri: il peso passa al bilanciere.
          if (q === 1 && u.q < 1 && dentro && !fermo) { giu.v -= 0.75; storto.v -= u.l * 0.85; }
          u.q = q; const f = fermo ? 1 - q : dentro ? (1 - q) * (0.3 + 0.7 * (1 - q)) : (1 - q) ** 1.6; m.position.x = u.x + u.l * 2.8 * f; m.rotation.x = f * 3 * u.l; m.visible = q > 0.001;
        }
      });
      if (fermo) { alzata = punto(+tutti); giu.x = giu.v = storto.x = storto.v = 0; } else { molla(alzata, +tutti, 0.6, 0.62, dt); molla(giu, 0, 0.34, 0.38, dt); molla(storto, 0, 0.4, 0.36, dt); }
      g.scale.setScalar(1); g.position.set(0, -0.18 + alzata.x * 0.3 + giu.x, 0); g.rotation.set(0.1, -0.42 + (fermo ? 0 : vivo * Math.sin(t / 1.8) * 0.1), storto.x);
      cam.position.set(0, 0.55, Math.max(4.4, 6.9 / Math.max(0.8, cam.aspect))); cam.lookAt(0, 0, 0);
    },
  };

  // ---------- Shaker ----------
  /** versa: secondi dall'inizio della versata, null se non si versa. */
  let sh, livello = null, grammi = null, versa = null, da = 0, chiuso = true, inclina = 0, inclinaV = 0, agita = 0, agitaV = 0;
  /** Il getto tocca il liquido a CADE, si interrompe in alto a FINE, l'ultima goccia arriva a CODA. */
  const coperchio = punto(), botta = punto(), CADE = 0.3, FINE = 0.95, CODA = 1.12;
  const onda = { y: { value: FONDO }, t: { value: 0 }, w: { value: 0 }, a: { value: 0 } };
  const vasetto = {
    prepara() {
      gruppo('shaker', (g) => { sh = shaker(C, onda); g.add(sh.g); }); sh.obiettivo(Math.max(1, Math.round(dati.obiettivo)));
      const p = livelloShaker(dati.grammi, dati.obiettivo); livello ??= p; if (grammi !== null && dati.grammi > grammi + 0.01) { versa = versa !== null && versa < FINE ? Math.min(versa, CADE) : 0; da = livello; } grammi = dati.grammi;
    },
    entra() { inclina = inclinaV = agita = agitaV = 0; versa = null; },
    passo(dt, t) {
      const fermo = calmo(), meta_ = livelloShaker(dati.grammi, dati.obiettivo); if (versa !== null && (versa += dt) > 1.6) versa = null; if (fermo) versa = null;
      // Il livello sale solo mentre il getto tocca il liquido.
      const v = versa ?? 9, scorre = v > CADE && v < CODA; livello = fermo ? meta_ : v < CODA + 0.02 ? da + (meta_ - da) * liscio(CADE, CODA, v) : eas(livello, meta_, 6, dt);
      if (fermo) coperchio.x = coperchio.v = botta.x = botta.v = 0; else { molla(coperchio, v < CODA - 0.08 ? 1 : 0, v < CODA - 0.08 ? 0.34 : 0.3, 1, dt); molla(botta, 0, 0.28, 0.4, dt); }
      const a = Math.max(0, coperchio.x); if (a > 0.3) chiuso = false; else if (!chiuso && a < 0.015) { chiuso = true; botta.v = -0.9; inclinaV += 0.5; }
      sh.tappo.position.set(liscio(0.25, 1, a) * 1.02, CIMA + Math.sin(Math.min(1, a * 1.6) * Math.PI / 2) * 0.34 - liscio(0.6, 1, a) * 0.1, 0); sh.tappo.rotation.z = -liscio(0.25, 1, a) * 0.5; sh.corpo.position.y = botta.x * 0.6;
      // Il getto ha una testa che cade e una coda che si assottiglia: non compare e non sparisce di colpo.
      const y = FONDO + livello * ALTO, testa = 1.9 - (1.9 - y) * stringi((v - 0.1) / (CADE - 0.1), 0, 1) ** 1.6, coda = 1.9 - (1.9 - y) * stringi((v - FINE) / (CODA - FINE), 0, 1) ** 1.6; sh.getto.visible = !fermo && v > 0.1 && coda - testa > 0.01;
      if (sh.getto.visible) { const h = coda - testa, s = (1 + 0.1 * Math.sin(t * 31)) * (v > FINE ? 0.65 : 1); sh.getto.scale.set(s, h / 1.6, s); sh.getto.position.set(Math.sin(t * 13) * 0.012, testa + h / 2, 0); } if (scorre) inclinaV += Math.sin(t * 19) * dt * 4.5;
      agitaV -= (agita * 70 + agitaV * 7) * dt; agita += agitaV * dt; if (fermo && !presa) agita = agitaV = 0;
      const x = presa ? presa.s : agita; sh.corpo.position.x = x * 0.5; sh.corpo.rotation.z = -x * 0.55;
      inclinaV += (-inclina * 85 - inclinaV * 3.2 - (presa ? presa.v * 0.9 : agitaV * 2.2)) * dt; inclina = stringi(inclina + inclinaV * dt, -0.7, 0.7); if (fermo) inclina = inclinaV = 0;
      sh.liquido.visible = livello > 0.004; onda.y.value = y; onda.w.value = inclina + x * 0.55; onda.t.value = t; onda.a.value = fermo ? 0 : Math.min(1.6, 0.25 * vivo + Math.abs(inclinaV) * 0.35 + (scorre ? 1.1 : 0));
      sh.g.rotation.y = fermo ? 0 : vivo * Math.sin(t * 0.6) * 0.12; cam.position.set(0, 0.85, distanza(3, 1.9)); cam.lookAt(0, 0.13, 0);
    },
    trascina(tot, d, dt) { presa.s = stringi(tot / 170, -0.75, 0.75); presa.v = (d / dt) * 9; inclinaV -= d * 0.045; },
    lascia() { agita = presa.s; agitaV = presa.v; },
  };

  // ---------- Corpo ----------
  let uomo = null, verso = null, datiCorpo = null, attesa = null; const uni = { liv: { value: new Float32Array(10) }, scel: { value: -1 }, luce: { value: 1 } }, raggio = new T.Raycaster();
  const figura = {
    prepara() {
      gruppo('corpo', () => { uomo = null; });
      if (datiCorpo && !uomo) { const c = corpo(datiCorpo, C, uni); uomo = c.uomo; gruppi.corpo.add(c.g); }
      if (!datiCorpo) attesa ??= fetch('app/3d/corpo.json').then((r) => { if (!r.ok) throw new Error('corpo.json ' + r.status); return r.json(); }).then((d) => { datiCorpo = d; if (nome === 'corpo') { figura.prepara(); sveglia(); segnala(); } }).catch((e) => { attesa = null; avvisi.corpoAssente(e); });
      if (datiCorpo) uni.scel.value = datiCorpo.gruppi.indexOf(dati.muscolo);
    },
    pronta: () => !!uomo,
    entra() { rot = -0.35; verso = null; },
    passo(dt, t) {
      if (!presa && !calmo() && meta === null && Math.abs(vel) < 0.02) rot += vivo * Math.sin(t * 0.5) * 0.0009;
      gruppi.corpo.rotation.y = rot; datiCorpo?.gruppi.forEach((g, i) => { const l = dati.livelli[g] || 0; uni.liv.value[i] = calmo() ? l : eas(uni.liv.value[i], l, 3.2, dt); });
      const davanti = Math.cos(meta ?? rot) > 0; if (davanti !== verso) { verso = davanti; su.verso?.(davanti); }
      // Il muscolo scelto pulsa mentre si usa e a riposo resta illuminato.
      uni.luce.value = calmo() ? 1 : 0.75 + vivo * (0.5 * Math.sin(t * 4) - 0.25); cam.position.set(0, 0.12, distanza(2.08, 1)); cam.lookAt(0, -0.045, 0);
    },
    tocco(x, y) {
      if (!uomo) return; raggio.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), cam); const h = raggio.intersectObject(uomo)[0]; if (!h) return;
      let mx = 0.3, k = -1; for (let i = 0; i < 10; i++) { const w = uomo.geometry.attributes['m' + (i >> 2)].getComponent(h.face.a, i % 4); if (w > mx) { mx = w; k = i; } } if (k >= 0) su.muscolo?.(datiCorpo.gruppi[k]);
    },
  };

  // ---------- Ciclo ----------
  const viste = { oggi, allenamento, seduta, shaker: vasetto, corpo: figura }, calmo = () => riduci.matches;
  const segnala = () => { tela.parentElement?.classList.toggle('pronto', viste[nome].pronta?.() ?? true); };
  let largo = 0, alto = 0, limite = 3;
  /** Millisecondi passati con un ritmo troppo lento. */
  let lenti = 0;
  function misura() {
    const p = tela.parentElement, w = p?.clientWidth, h = p?.clientHeight, d = Math.min(devicePixelRatio || 1, limite); if (!w || !h) return false;
    if (w !== largo || h !== alto || d !== R.getPixelRatio()) { largo = w; alto = h; R.setPixelRatio(d); R.setSize(w, h, false); } cam.aspect = w / h; cam.updateProjectionMatrix();
    // offsetTop non risente dell'animazione d'ingresso.
    cimaPagina = 0; for (let e = p; e; e = e.offsetParent) cimaPagina += e.offsetTop; return true;
  }

  // ---------- Passaggio: l'attrezzo continua da una schermata all'altra ----------
  const CON_ATTREZZO = ['oggi', 'allenamento', 'seduta'], centro = new T.Vector3(), ampiezza = new T.Vector3(), verso_ = new T.Quaternion(), angoli = new T.Euler();
  /** Dove si vede un attrezzo: scarto in pixel dal centro del canvas, pixel per unità di misura e angolo. */
  function guarda(o) {
    scena.updateMatrixWorld(); cam.updateMatrixWorld(); o.matrixWorld.decompose(centro, verso_, ampiezza); const p = centro.clone().applyMatrix4(cam.matrixWorldInverse), k = alto / 2 / Math.tan((cam.fov * Math.PI) / 360) / -p.z;
    return { x: p.x * k, y: -p.y * k, k, s: ampiezza.x * k, giro: angoli.setFromQuaternion(verso_, 'YXZ').y };
  }
  function finito() { if (vecchio) scena.remove(vecchio); posa = vecchio = null; passaggio.x = passaggio.v = 0; spinta = { y: 0, z: 1 }; tela.style.transform = tela.style.pointerEvents = ''; }
  /** Prima di cambiare schermata: ricorda la posa attuale. n, d: schermata nuova e suoi dati. */
  function parti(n, d) {
    // Un ridisegno della stessa schermata non interrompe il passaggio.
    if (n === nome && !dati.sfoglia === !d.sfoglia) return;
    const continua = !calmo() && largo && !gl.isContextLost() && CON_ATTREZZO.includes(nome) && CON_ATTREZZO.includes(n), o = continua && viste[nome].eroe(), da = o && guarda(o), { y, z } = spinta;
    finito(); nasce = false; if (!o) return;
    // y e z: spostamento e ingrandimento del canvas, se si riparte a metà di un altro passaggio.
    posa = { x: da.x * z, y: da.y * z + y + cimaPagina - scorso + alto / 2, s: da.s * z, giro: da.giro, alto: alto * z }; passaggio.x = 1;
    // È lo stesso oggetto solo se la lettera non cambia; la seduta usa sempre il bilanciere, che al ritorno può essere scarico.
    if (d.tipo !== dati.tipo || ((nome === 'seduta') !== (n === 'seduta') && (n !== 'seduta' || d.tipo !== 'A'))) { vecchio = o.clone(); scena.add(vecchio); }
  }
  /** Dopo che la schermata ha messo l'attrezzo al suo posto, lo riporta verso la posa di partenza. Il canvas si sposta e si allarga con lui, così non viene tagliato. */
  function collega(dt) {
    if (!posa) return; molla(passaggio, 0, 0.5, 1, dt); const e = passaggio.x; if (e < 0.002 || calmo()) return finito();
    const o = viste[nome].eroe(), ora = guarda(o), zoom = 1 + Math.max(0, posa.alto / alto - 1) * e, giu_ = (posa.y - alto / 2 - cimaPagina + scrollY) * e;
    spinta = { y: giu_, z: zoom }; tela.style.transform = `translateY(${giu_}px) scale(${zoom})`; tela.style.pointerEvents = Math.abs(giu_) + (alto * (zoom - 1)) / 2 > 16 ? 'none' : '';
    posa.giro0 ??= avvolgi(posa.giro - ora.giro);
    o.getWorldPosition(centro); centro.x += ((posa.x / zoom - ora.x) * e) / ora.k; centro.y += (ora.y * e) / ora.k; o.parent.worldToLocal(centro); o.position.copy(centro);
    o.scale.multiplyScalar((1 + (posa.s / ora.s - 1) * e) / zoom ** e); o.rotation.y += posa.giro0 * e;
    // Attrezzi diversi: il vecchio si ritira nel punto da cui esce il nuovo.
    if (vecchio) { const k = stringi((e - 0.45) / 0.55, 0, 1); vecchio.visible = k > 0; o.getWorldPosition(vecchio.position); vecchio.rotation.set(0, posa.giro + (1 - e) * 1.6, 0); vecchio.scale.setScalar(Math.max(0.001, (posa.s / ora.k / zoom) * k)); o.scale.multiplyScalar(0.15 + 0.85 * liscio(1, 0.45, e)); }
  }
  function fotogramma(dt, t) {
    if (!presa) { rot += vel * dt; vel *= Math.exp(-3 * dt); if (meta !== null) { rot = calmo() ? meta : eas(rot, meta, 6, dt); if (Math.abs(rot - meta) < 0.01) meta = null; } }
    viste[nome].passo(dt, t); collega(dt); for (const [n, g] of Object.entries(gruppi)) g.visible = n === nome; R.render(scena, cam);
  }
  /** Dopo questi millisecondi senza tocchi né dati nuovi la scena si ferma. */
  const ATTIVO = 5000;
  const puo = () => nome && visibile && !document.hidden && tela.isConnected && !gl.isContextLost();
  function ciclo(ora) {
    giraCiclo = 0; if (!puo()) return;
    // Piena definizione dello schermo; se il telefono non regge il ritmo per un paio di secondi si scende a 2x.
    const passati = Math.min(100, ora - t0); lenti = passati > 28 ? lenti + passati : Math.max(0, lenti - passati); if (lenti > 1800 && limite > 2) { limite = 2; misura(); }
    const dt = stringi((ora - t0) / 1000, 0, 0.05); t0 = ora;
    // Dopo qualche secondo senza tocchi il movimento si spegne piano e si smette di disegnare.
    const desta = presa || ora < fermoDa; vivo = desta ? eas(vivo, 1, 2.5, dt) : eas(vivo, 0, 2, dt); if (!desta && vivo < 0.01) vivo = 0;
    fotogramma(dt, ora / 1000);
    // Con "Riduci movimento" la scena è ferma: finito l'aggiornamento si smette di disegnare.
    if ((!calmo() && vivo) || presa || Math.abs(vel) > 0.02 || ora < fermoDa) giraCiclo = requestAnimationFrame(ciclo);
  }
  function sveglia() { fermoDa = performance.now() + (calmo() ? 600 : ATTIVO); if (!giraCiclo && puo()) { t0 = performance.now(); giraCiclo = requestAnimationFrame(ciclo); } }
  // Fuori vista non si disegna: un passaggio rimasto a metà si chiude subito.
  new IntersectionObserver((e) => { visibile = e.at(-1).isIntersecting; if (!visibile && posa) finito(); sveglia(); }).observe(tela);
  new ResizeObserver(() => { if (nome && tela.isConnected && misura()) sveglia(); }).observe(tela);
  addEventListener('scroll', () => { scorso = scrollY; }, { passive: true });
  document.addEventListener('visibilitychange', sveglia); riduci.addEventListener('change', sveglia);

  // ---------- Gesti: lo scorrimento verticale resta al browser (touch-action in app.css) ----------
  tela.addEventListener('pointerdown', (e) => { if (!e.isPrimary || e.button || nome === 'seduta' || dati.sfoglia) return; presa = { x: e.clientX, y: e.clientY, u: e.clientX, g: rot, r: giroA.x, c: corsa.x, t: e.timeStamp, s: 0, v: 0, m: 0, storia: [[e.timeStamp, e.clientX]] }; vel = 0; meta = null; slancio = false; tela.setPointerCapture(e.pointerId); sveglia(); });
  tela.addEventListener('pointermove', (e) => {
    if (!presa || !e.isPrimary) return;
    const d = e.clientX - presa.u, dt = Math.max(1, e.timeStamp - presa.t), tot = e.clientX - presa.x; presa.u = e.clientX; presa.t = e.timeStamp; presa.storia.push([e.timeStamp, e.clientX]); while (presa.storia.length > 2 && e.timeStamp - presa.storia[0][0] > 90) presa.storia.shift();
    presa.m = Math.max(presa.m, Math.hypot(tot, e.clientY - presa.y));
    if (viste[nome].trascina) { presa.v = d / dt; viste[nome].trascina(tot, d, dt); } else { rot = presa.g + tot * 0.011; vel = (d / dt) * 11; }
  });
  const lascia = (e) => {
    if (!presa || !e.isPrimary) return;
    const v = viste[nome], tot = e.clientX - presa.x, p = presa; sveglia();
    // Velocità degli ultimi 90 millisecondi; se il dito si era fermato non c'è slancio.
    if (nome !== 'shaker') { const [[a, x], [b, z]] = [p.storia[0], p.storia.at(-1)]; p.v = e.timeStamp - b > 90 || b - a < 4 ? 0 : (z - x) / (b - a); }
    if (e.type === 'pointerup' && p.m < 8) { presa = null; vel = 0; const q = tela.getBoundingClientRect(); v.tocco?.((e.clientX - q.left) / q.width, (e.clientY - q.top) / q.height); return; }
    if (e.type === 'pointerup' || nome === 'shaker') v.lascia?.(tot, p.v); if (e.timeStamp - p.t > 90 || e.type !== 'pointerup') vel = 0; presa = null;
  };
  tela.addEventListener('pointerup', lascia); tela.addEventListener('pointercancel', lascia);
  // Un contesto recuperato riparte vuoto: Three.js rimanda modelli e texture, la luce ambientale va ricalcolata.
  tela.addEventListener('webglcontextrestored', () => { tinte = ''; if (nome && tela.isConnected) { vesti(); viste[nome].prepara(); sveglia(); } });

  return {
    /** Il canvas è già nella pagina: prepara la scena e la disegna subito, prima che il browser mostri la pagina. */
    mostra(n, d, ascolto) {
      parti(n, d); tela.closest('#vista')?.classList.toggle('segue', !!posa); scorso = scrollY;
      const nuova = n !== nome; dati = d; su = ascolto; nome = n; presa = null; if (gl.isContextLost()) return; vesti(); viste[n].prepara(); if (nuova) { vel = 0; meta = null; viste[n].entra(); }
      if (!misura()) return;
      const q = tela.getBoundingClientRect(); visibile = q.bottom > 0 && q.top < innerHeight; fotogramma(0, performance.now() / 1000); segnala(); sveglia();
    },
    cambia(d) { Object.assign(dati, d); viste[nome]?.prepara(); sveglia(); },
    volta() { meta = (Math.round((meta ?? rot) / Math.PI) + 1) * Math.PI; vel = 0; sveglia(); },
    stacca() { finito(); nome = null; presa = null; visibile = false; },
  };
}
