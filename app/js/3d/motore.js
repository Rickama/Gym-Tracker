// Scene, movimenti e gesti del 3D. Riceve il canvas e il contesto già creati da palco.js: non ne crea altri.
import { T, ATTREZZI, bilanciere, disco, scuro, pedana, shaker, corpo, libera, tavolozza, mesh, FONDO, CIMA, ALTO } from './modelli.js';
import { livelloShaker } from '../nutrizione.js';

const LETTERE = ['A', 'B', 'C'], TERZO = (2 * Math.PI) / 3, VERSO = [-1.12, -1.95, 0];
const eas = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), avvolgi = (a) => Math.atan2(Math.sin(a), Math.cos(a)), stringi = (v, a, b) => Math.max(a, Math.min(b, v));
/** Arrivo con un piccolo rimbalzo. */
const molla = (x) => { const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };

/** avvisi: { corpoAssente() }. */
export function crea(tela, gl, avvisi) {
  const R = new T.WebGLRenderer({ canvas: tela, context: gl, alpha: true, antialias: true });
  R.setClearColor(0, 0); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
  const scena = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 60), contro = new T.DirectionalLight('#fff', 2.4), chiave = new T.DirectionalLight('#fff', 2.2);
  chiave.position.set(-2.5, 5, 4); contro.position.set(4, 2, -4); scena.add(chiave, contro);
  const riduci = matchMedia('(prefers-reduced-motion: reduce)');
  let C, tinte = '', ambiente = null, gruppi = {}, nome = null, dati = {}, su = {}, visibile = false, giraCiclo = 0, t0 = 0, fermoDa = 0;
  let rot = 0, vel = 0, meta = null, presa = null;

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
  const attrezzo = (k, scala) => { const o = ATTREZZI[k](C[k], k, C); o.scale.setScalar(scala); return o; };
  const scelto = () => Math.max(0, LETTERE.indexOf(dati.tipo));
  /** Il gesto è abbastanza lungo o veloce da cambiare allenamento. */
  const cambia_ = (tot, v) => Math.abs(tot) > 45 || Math.abs(v) > 0.35;
  const distanza = (alto, largo) => Math.max(alto, largo / cam.aspect) / 2 / Math.tan((cam.fov * Math.PI) / 360);

  // ---------- Oggi: un attrezzo alla volta, si cambia scorrendo di lato ----------
  /** corsa: di quanto l'attrezzo scelto è spostato dal centro; era: scelta mostrata finora. */
  let pezzi, corsa = 0, era = 0, lontano = 0, vista = 1;
  const accanto = (i, sel) => ((i - sel + 4) % 3) - 1, PASSO = () => vista / 2 + 1.25;
  const oggi = {
    prepara() {
      gruppo('oggi', (g) => { pezzi = LETTERE.map((k, i) => { const o = attrezzo(k, [0.8, 0.95, 1][i]); g.add(o); return o; }); R.compile(scena, cam); });
      const sel = scelto(); if (sel !== era) { corsa = calmo() ? 0 : corsa + accanto(sel, era) * PASSO(); era = sel; vel = 0; }
    },
    entra() { rot = calmo() ? 0 : -1.2; corsa = lontano = 0; },
    passo(dt, t) {
      const sel = scelto(), d = distanza(1.85, [2.1, 2, 1.5][sel]), fermo = calmo(); lontano = lontano && !fermo ? eas(lontano, d, 7, dt) : d; vista = 2 * lontano * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect;
      if (!presa) corsa = fermo ? 0 : eas(corsa, 0, 8, dt);
      if (!presa && !fermo && Math.abs(vel) <= 0.4) rot = eas(rot, Math.round(rot / (Math.PI * 2)) * Math.PI * 2 + Math.sin(t * 0.7) * [0.25, 0.25, 0.16][sel], 2.5, dt);
      pezzi.forEach((p, i) => { const x = accanto(i, sel) * PASSO() + corsa; p.visible = i === sel || Math.abs(corsa) > 0.01; p.position.set(x, (fermo ? 0 : Math.sin(t * 1.1) * 0.03) + [0, 0, -0.06][i], 0); p.rotation.y = rot + VERSO[i] + x * 0.35; });
      cam.position.set(0, 0.5, lontano); cam.lookAt(0, 0, 0);
    },
    // Con una seduta in corso l'allenamento non si cambia: il dito fa solo girare l'attrezzo.
    trascina(tot, d, dt) { if (dati.fisso) { rot = presa.g + tot * 0.011; vel = (d / dt) * 11; } else corsa = presa.c + (tot / Math.max(1, largo)) * vista; },
    lascia(tot, v) { if (!dati.fisso && cambia_(tot, v)) su.scegli?.(LETTERE[(scelto() + (tot < 0 ? 1 : 2)) % 3]); },
    tocco() { if (!calmo()) vel = 9; },
  };

  // ---------- Allenamento: attrezzi a rotazione ----------
  let anello, posti, giroA = 0, alza = 0;
  const allenamento = {
    prepara() {
      gruppo('allenamento', (g) => {
        anello = new T.Group(); g.add(anello);
        posti = LETTERE.map((k, i) => { const p = new T.Group(), perno = new T.Group(), a = i * TERZO; p.position.set(Math.sin(a) * 1.75, 0, Math.cos(a) * 1.75); p.add(pedana(0.78, -0.755, C[k], C, { dOmbra: 1.9 }), perno); perno.add(attrezzo(k, [0.72, 0.9, 0.88][i])); anello.add(p); return { g: p, perno, a, salto: 0 }; });
      });
    },
    entra() { giroA = -scelto() * TERZO; alza = dati.sfoglia ? 1 : 0; posti.forEach((p, i) => { p.salto = 1; p.perno.rotation.y = -giroA + VERSO[i]; }); },
    passo(dt, t) {
      const sel = scelto(), fermo = calmo(); alza = fermo ? +!!dati.sfoglia : eas(alza, dati.sfoglia ? 1 : 0, 7, dt);
      if (!presa) giroA += avvolgi(-sel * TERZO - giroA) * (1 - Math.exp(-(fermo ? 40 : 8) * dt));
      anello.rotation.y = giroA;
      posti.forEach((p, i) => {
        const io = i === sel; p.g.scale.setScalar(0.72 + 0.33 * Math.max(0, Math.cos(avvolgi(giroA + p.a))));
        p.perno.rotation.y = eas(p.perno.rotation.y, -giroA + VERSO[i] + (io && !fermo ? Math.sin(t / 1.4) * [0.22, 0.22, 0.14][i] + alza * Math.PI * 2 : 0), fermo ? 40 : io ? 6 : 4, dt);
        p.salto = Math.max(0, p.salto - dt * 1.7); const su_ = fermo || !p.salto ? 0 : Math.sin((1 - p.salto) * Math.PI) * 0.35, q = fermo ? 0 : Math.sin((1 - p.salto) * Math.PI * 3) * p.salto * 0.16;
        p.perno.position.y = (io ? alza * 0.32 + (fermo ? 0 : Math.sin(t / 0.9) * 0.03) : 0) + su_ + (i === 2 ? -0.06 : 0); p.perno.scale.set(1 - q, 1 + q, 1 - q);
      });
      cam.position.set(0, 1.05, 1.75 + Math.max(5.6, 5.7 / Math.max(0.55, cam.aspect))); cam.lookAt(0, 0.02 + alza * 0.12, 1.2);
    },
    trascina(tot) { giroA = presa.r + tot * 0.009; },
    lascia(tot, v) {
      if (!cambia_(tot, v)) return;
      const m = ((Math.round(-giroA / TERZO) % 3) + 3) % 3, sel = scelto(); su.scegli?.(LETTERE[m === sel ? (sel + (tot < 0 ? 1 : 2)) % 3 : m]);
    },
    tocco(x) { if (dati.sfoglia) return; const sel = scelto(); if (x < 0.24) su.scegli?.(LETTERE[(sel + 2) % 3]); else if (x > 0.76) su.scegli?.(LETTERE[(sel + 1) % 3]); else su.apri?.(); },
  };

  // ---------- Seduta: un paio di dischi per ogni esercizio completato ----------
  let dischi = [], forma = '', alzata = 0;
  const seduta = {
    prepara() {
      gruppo('seduta', () => { forma = ''; }); const n = dati.totale, k = `${dati.id} ${dati.tipo} ${n}`; if (k === forma) return;
      forma = k; libera(gruppi.seduta); gruppi.seduta.add(bilanciere('', '', C, false)); dischi = []; alzata = 0;
      const sp = 0.5 / Math.max(1, n), c = [C[dati.tipo] || C.accento, scuro(C[dati.tipo] || C.accento, 0.6)];
      for (let i = 0; i < n; i++) dischi.push({ p: i < dati.fatti ? 1 : 0, d: [-1, 1].map((l) => { const o = disco(Math.max(0.24, 0.5 * (1 - i * 0.055)), sp * 0.46, c[i % 2], '', C); o.userData = { l, x: l * (0.54 + sp * (i + 0.5)) }; gruppi.seduta.add(o); return o; }) });
    },
    entra() {},
    passo(dt, t) {
      const fermo = calmo(), g = gruppi.seduta; let tutti = dischi.length > 0;
      dischi.forEach((o, i) => { o.p = stringi(o.p + ((i < dati.fatti ? 1 : -1) * dt) / (fermo ? 0.01 : 0.55), 0, 1); if (o.p < 1) tutti = false; const e = fermo ? o.p : molla(o.p); for (const m of o.d) { m.position.x = m.userData.x + m.userData.l * 2.8 * (1 - e); m.rotation.x = (1 - e) * 5 * m.userData.l; m.visible = o.p > 0.001; } });
      alzata = fermo ? +tutti : eas(alzata, +tutti, 3.2, dt);
      g.position.y = -0.18 + alzata * 0.34 + (tutti && !fermo ? Math.sin(t * 2) * 0.025 : 0); g.rotation.set(0.1, -0.42 + (fermo ? 0 : Math.sin(t / 1.8) * 0.1), fermo ? 0 : alzata * Math.sin(t / 0.42) * 0.015);
      cam.position.set(0, 0.55, Math.max(4.4, 6.9 / Math.max(0.8, cam.aspect))); cam.lookAt(0, 0, 0);
    },
  };

  // ---------- Shaker ----------
  let sh, livello = null, grammi = null, versa = 0, inclina = 0, inclinaV = 0, agita = 0, agitaV = 0;
  const onda = { y: { value: FONDO }, t: { value: 0 }, w: { value: 0 }, a: { value: 0 } };
  const vasetto = {
    prepara() {
      gruppo('shaker', (g) => { sh = shaker(C, onda); g.add(sh.g); }); sh.obiettivo(Math.max(1, Math.round(dati.obiettivo)));
      const p = livelloShaker(dati.grammi, dati.obiettivo); livello ??= p; if (grammi !== null && dati.grammi > grammi + 0.01) versa = 1; grammi = dati.grammi;
    },
    entra() { inclina = inclinaV = agita = agitaV = 0; },
    passo(dt, t) {
      const fermo = calmo(), meta_ = livelloShaker(dati.grammi, dati.obiettivo); versa = Math.max(0, versa - dt / 1.25);
      const f = versa > 0 && !fermo, apre = f ? Math.min(1, Math.min(versa, 1 - versa) * 5) : 0; livello = fermo ? meta_ : eas(livello, f && versa > 0.72 ? livello : meta_, f ? 3 : 4, dt);
      sh.tappo.position.set(apre * 0.75, CIMA + apre * 0.55, 0); sh.tappo.rotation.z = -apre * 0.7; sh.getto.visible = f && versa > 0.22 && versa < 0.8;
      const y = FONDO + livello * ALTO; if (sh.getto.visible) { const h = 1.9 - y; sh.getto.scale.y = h / 1.6; sh.getto.position.y = y + h / 2; inclinaV += Math.sin(t * 23) * dt * 3; }
      agitaV -= (agita * 70 + agitaV * 7) * dt; agita += agitaV * dt; if (fermo && !presa) agita = agitaV = 0;
      const x = presa ? presa.s : agita; sh.corpo.position.x = x * 0.5; sh.corpo.rotation.z = -x * 0.55;
      inclinaV += (-inclina * 85 - inclinaV * 3.2 - (presa ? presa.v * 0.9 : agitaV * 2.2)) * dt; inclina = stringi(inclina + inclinaV * dt, -0.7, 0.7); if (fermo) inclina = inclinaV = 0;
      sh.liquido.visible = livello > 0.004; onda.y.value = y; onda.w.value = inclina + x * 0.55; onda.t.value = t; onda.a.value = fermo ? 0 : Math.min(1.6, 0.25 + Math.abs(inclinaV) * 0.35 + (sh.getto.visible ? 1 : 0));
      sh.g.rotation.y = fermo ? 0 : Math.sin(t * 0.6) * 0.12; cam.position.set(0, 0.85, distanza(3, 1.9)); cam.lookAt(0, 0.13, 0);
    },
    trascina(tot, d, dt) { presa.s = stringi(tot / 170, -0.75, 0.75); presa.v = (d / dt) * 9; inclinaV -= d * 0.045; },
    lascia() { agita = presa.s; agitaV = presa.v; },
  };

  // ---------- Corpo ----------
  let uomo = null, verso = null, datiCorpo = null, attesa = null; const uni = { liv: { value: new Float32Array(10) }, scel: { value: -1 }, tempo: { value: 0 } }, raggio = new T.Raycaster();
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
      if (!presa && !calmo() && meta === null && Math.abs(vel) < 0.02) rot += Math.sin(t * 0.5) * 0.0009;
      gruppi.corpo.rotation.y = rot; datiCorpo?.gruppi.forEach((g, i) => { const l = dati.livelli[g] || 0; uni.liv.value[i] = calmo() ? l : eas(uni.liv.value[i], l, 3.2, dt); });
      const davanti = Math.cos(meta ?? rot) > 0; if (davanti !== verso) { verso = davanti; su.verso?.(davanti); }
      uni.tempo.value = calmo() ? 0.4 : t; cam.position.set(0, 0.12, distanza(2.08, 1)); cam.lookAt(0, -0.045, 0);
    },
    tocco(x, y) {
      if (!uomo) return; raggio.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), cam); const h = raggio.intersectObject(uomo)[0]; if (!h) return;
      let mx = 0.3, k = -1; for (let i = 0; i < 10; i++) { const w = uomo.geometry.attributes['m' + (i >> 2)].getComponent(h.face.a, i % 4); if (w > mx) { mx = w; k = i; } } if (k >= 0) su.muscolo?.(datiCorpo.gruppi[k]);
    },
  };

  // ---------- Ciclo ----------
  const viste = { oggi, allenamento, seduta, shaker: vasetto, corpo: figura }, calmo = () => riduci.matches;
  const segnala = () => { tela.parentElement?.classList.toggle('pronto', viste[nome].pronta?.() ?? true); };
  let largo = 0, alto = 0, limite = 3, lenti = 0;
  function misura() {
    const p = tela.parentElement, w = p?.clientWidth, h = p?.clientHeight, d = Math.min(devicePixelRatio || 1, limite); if (!w || !h) return false;
    if (w !== largo || h !== alto || d !== R.getPixelRatio()) { largo = w; alto = h; R.setPixelRatio(d); R.setSize(w, h, false); } cam.aspect = w / h; cam.updateProjectionMatrix(); return true;
  }
  function fotogramma(dt, t) {
    if (!presa) { rot += vel * dt; vel *= Math.exp(-3 * dt); if (meta !== null) { rot = calmo() ? meta : eas(rot, meta, 6, dt); if (Math.abs(rot - meta) < 0.01) meta = null; } }
    viste[nome].passo(dt, t); for (const [n, g] of Object.entries(gruppi)) g.visible = n === nome; R.render(scena, cam);
  }
  const puo = () => nome && visibile && !document.hidden && tela.isConnected && !gl.isContextLost();
  function ciclo(ora) {
    giraCiclo = 0; if (!puo()) return;
    // Piena definizione dello schermo; se il telefono non regge il ritmo per un paio di secondi si scende a 2x.
    lenti = ora - t0 > 28 ? lenti + 1 : Math.max(0, lenti - 1); if (lenti > 60 && limite > 2) { limite = 2; misura(); }
    const dt = stringi((ora - t0) / 1000, 0, 0.05); t0 = ora; fotogramma(dt, ora / 1000);
    // Con "Riduci movimento" la scena è ferma: finito l'aggiornamento si smette di disegnare.
    if (!calmo() || presa || Math.abs(vel) > 0.02 || ora < fermoDa) giraCiclo = requestAnimationFrame(ciclo);
  }
  function sveglia() { fermoDa = performance.now() + 600; if (!giraCiclo && puo()) { t0 = performance.now(); giraCiclo = requestAnimationFrame(ciclo); } }
  new IntersectionObserver((e) => { visibile = e.at(-1).isIntersecting; sveglia(); }).observe(tela);
  new ResizeObserver(() => { if (nome && tela.isConnected && misura()) sveglia(); }).observe(tela);
  document.addEventListener('visibilitychange', sveglia); riduci.addEventListener('change', sveglia);

  // ---------- Gesti: lo scorrimento verticale resta al browser (touch-action in app.css) ----------
  tela.addEventListener('pointerdown', (e) => { if (!e.isPrimary || e.button || nome === 'seduta' || dati.sfoglia) return; presa = { x: e.clientX, y: e.clientY, u: e.clientX, g: rot, r: giroA, c: corsa, t: e.timeStamp, s: 0, v: 0, m: 0 }; vel = 0; meta = null; tela.setPointerCapture(e.pointerId); sveglia(); });
  tela.addEventListener('pointermove', (e) => {
    if (!presa || !e.isPrimary) return;
    const d = e.clientX - presa.u, dt = Math.max(1, e.timeStamp - presa.t), tot = e.clientX - presa.x; presa.u = e.clientX; presa.t = e.timeStamp; presa.m = Math.max(presa.m, Math.hypot(tot, e.clientY - presa.y));
    if (viste[nome].trascina) { presa.v = d / dt; viste[nome].trascina(tot, d, dt); } else { rot = presa.g + tot * 0.011; vel = (d / dt) * 11; }
  });
  const lascia = (e) => {
    if (!presa || !e.isPrimary) return;
    const v = viste[nome], tot = e.clientX - presa.x, p = presa; sveglia();
    if (e.type === 'pointerup' && p.m < 8) { presa = null; vel = 0; const q = tela.getBoundingClientRect(); v.tocco?.((e.clientX - q.left) / q.width, (e.clientY - q.top) / q.height); return; }
    if (e.type === 'pointerup' || nome === 'shaker') v.lascia?.(tot, p.v); if (e.timeStamp - p.t > 90 || e.type !== 'pointerup') vel = 0; presa = null;
  };
  tela.addEventListener('pointerup', lascia); tela.addEventListener('pointercancel', lascia);
  // Un contesto recuperato riparte vuoto: Three.js rimanda modelli e texture, la luce ambientale va ricalcolata.
  tela.addEventListener('webglcontextrestored', () => { tinte = ''; if (nome && tela.isConnected) { vesti(); viste[nome].prepara(); sveglia(); } });

  return {
    /** Il canvas è già nella pagina: prepara la scena e la disegna subito, prima che il browser mostri la pagina. */
    mostra(n, d, ascolto) {
      const nuova = n !== nome; dati = d; su = ascolto; nome = n; presa = null; if (gl.isContextLost()) return; vesti(); viste[n].prepara(); if (nuova) { vel = 0; meta = null; viste[n].entra(); }
      if (!misura()) return;
      const q = tela.getBoundingClientRect(); visibile = q.bottom > 0 && q.top < innerHeight; fotogramma(0, performance.now() / 1000); segnala(); sveglia();
    },
    cambia(d) { Object.assign(dati, d); viste[nome]?.prepara(); sveglia(); },
    volta() { meta = (Math.round((meta ?? rot) / Math.PI) + 1) * Math.PI; vel = 0; sveglia(); },
    stacca() { nome = null; presa = null; visibile = false; },
  };
}
