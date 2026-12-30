/* HULA Bus · Reparto de coches.
   Cada persona dice qué hace cada día y este archivo decide quién conduce y quién va con quién.
   Papel de cada trayecto (r):  c = conduce · a = acompañante · h = su coche, a otra hora · x = por su cuenta (bus…) · f = viene de otro sitio o se va a otro
   e = enlace: lleva su coche de Coruña a O Burgo, porque quien conduce sale de allí · en = con quién va hasta O Burgo
   l = coche que se queda en Lugo o que ya estaba allí
   Un coche que sube a Lugo tiene que volver: quien conduce a la ida conduce también a la vuelta, salvo que lo deje allí. */
(function (raiz, f) { if (typeof module === "object" && module.exports) module.exports = f(); else raiz.Motor = f(); })(typeof self !== "undefined" ? self : this, function () {
  const NADA = {t: "no", ida: {m: "-"}, vta: {m: "-"}, coche: "auto"};
  const huellaDia = d => d ? [d.ida.m, d.ida.h || "", d.vta.m, d.vta.h || "", d.coche || "auto", d.punto || "", d.plazas || ""].join("|") : "";

  /* Estancia: desde que alguien sube a Lugo hasta que vuelve (el mismo día o tras la guardia) */
  function estancias(id, dias) {
    const r = []; let ab = null;
    dias.forEach((d, k) => {
      if (d.ida.m !== "-") { if (ab) r.push(ab); ab = {id, ida: k, vta: null}; }
      if (d.vta.m !== "-") { if (ab) { ab.vta = k; r.push(ab); ab = null; } else r.push({id, ida: null, vta: k}); }
    });
    if (ab) r.push(ab); return r;
  }

  function resolver({personas, act, fest = [], ajustes = {}, saldos = {}, previo = null, libres = null}) {
    const puntos = (ajustes.puntos || []).map(p => p.id), orden = p => puntos.indexOf(p), lejos = new Set((ajustes.puntos || []).filter(p => p.fuera).map(p => p.id));
    const P = {}; for (const p of personas) P[p.id] = p;
    const ids = personas.map(p => p.id), A = {};
    for (const id of ids) A[id] = [0, 1, 2, 3, 4].map(k => (act[id] && act[id].dias[k]) || NADA);
    const puntoDe = (id, k) => A[id][k].punto || P[id].punto || null;

    const plazasDe = (id, k) => A[id][k].plazas || P[id].plazas || 5, lejosDe = (id, k) => lejos.has(puntoDe(id, k));
    const E = [];
    for (const id of ids) for (const s of estancias(id, A[id])) {
      const dI = s.ida != null ? A[id][s.ida] : null, dV = s.vta != null ? A[id][s.vta] : null;
      const dice = c => [dI, dV].some(d => d && d.coche === c), quiere = dice("si"), nunca = !quiere && (P[id].conduce === false || dice("no"));
      s.mI = dI ? dI.ida.m : null; s.mV = dV ? dV.vta.m : null;
      if (nunca) s.fijo = false;
      else if (dV && dV.coche === "lugo") { s.fijo = true; s.soloV = true; }
      else if (dI && dI.coche === "deja") { s.fijo = true; s.soloI = true; }
      else if (quiere || ["h", "f"].includes(s.mI) || ["h", "t", "f"].includes(s.mV) || (dI && !dV)) s.fijo = true;
      else if (!dI) s.fijo = false; // ya estaba en Lugo sin coche
      if (s.fijo === undefined && previo && libres) {
        const toca = [s.ida, s.vta].some(k => k != null && libres.includes(k));
        const v = s.ida != null && previo.dias[s.ida].ida[id];
        if (!toca && v) s.fijo = v.r === "c";
      }
      s.x = !!s.fijo; s.xx = leg => s.x && !(leg ? s.soloI : s.soloV); E.push(s);
    }

    const n = ids.length || 1;
    function coste() {
      const L = Array.from({length: 15}, () => ({pc: 0, pb: 0, sc: 0, sb: 0})), delta = {}; let coches = 0;
      for (const s of E) for (const [k, m, b] of [[s.ida, s.mI, 0], [s.vta, s.mV, 5]]) {
        if (k == null || m === "f") continue; const x = s.xx(b), l = m === "h" ? null : L[m === "t" ? 10 + k : b + k];
        delta[s.id] = (delta[s.id] || 0) + (x ? -1 : 1); if (x) coches++;
        if (l) { const f = lejosDe(s.id, k); if (x) l[f ? "sb" : "sc"] += plazasDe(s.id, k) - 1; else l[f ? "pb" : "pc"]++; }
      }
      let falta = 0; const enl = [0, 0, 0, 0, 0];
      L.forEach((l, i) => { falta += Math.max(0, l.pc + l.pb - l.sc - l.sb); const o = Math.max(0, l.pc - Math.max(0, l.sc - Math.max(0, l.pb - l.sb))); enl[i % 5] = Math.max(enl[i % 5], Math.ceil(o / 5)); });
      let s1 = 0, s2 = 0; for (const id of ids) { const v = (saldos[id] || 0) + (delta[id] || 0); s1 += v; s2 += v * v; }
      return falta * 1e6 + coches * 1000 + enl.reduce((a, b) => a + b) * 150 + (s2 - s1 * s1 / n);
    }
    const V = E.filter(s => s.fijo === undefined);
    let sem = 7; const azar = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    function mejorar() {
      let c = coste();
      for (let vueltas = 0; vueltas < 200; vueltas++) {
        let mejor = c, mov = null;
        for (let i = 0; i < V.length; i++) {
          V[i].x = !V[i].x; let q = coste(); if (q < mejor - 1e-9) { mejor = q; mov = [i]; }
          for (let j = i + 1; j < V.length; j++) { if (V[j].x === V[i].x) continue; V[j].x = !V[j].x; q = coste(); if (q < mejor - 1e-9) { mejor = q; mov = [i, j]; } V[j].x = !V[j].x; }
          V[i].x = !V[i].x;
        }
        if (!mov) break; for (const i of mov) V[i].x = !V[i].x; c = mejor;
      }
      return c;
    }
    let top = Infinity, guarda = [];
    for (let k = 0; k < (V.length ? 6 : 1); k++) { V.forEach(s => s.x = k > 0 && azar() < 0.25); const c = mejorar(); if (c < top - 1e-9) { top = c; guarda = V.map(s => s.x); } }
    V.forEach((s, i) => s.x = guarda[i]);

    const plan = {dias: [0, 1, 2, 3, 4].map(() => ({ida: {}, vta: {}})), cuentas: {}, huella: {}};
    for (const s of E) for (const [k, m, leg] of [[s.ida, s.mI, "ida"], [s.vta, s.mV, "vta"]]) {
      if (k == null) continue; const d = A[s.id][k][leg], o = {}, x = s.xx(leg === "ida" ? 0 : 1);
      if (m === "f") o.r = "f"; else if (m === "h") { o.r = x ? "h" : "x"; o.h = d.h; } else { o.r = x ? "c" : "a"; if (m === "t") o.t = 1; }
      if (s.soloV || s.soloI) o.l = 1;
      const v = previo && previo.dias[k][leg][s.id]; if (o.r === "c" && v && v.r === "c") for (const c of ["h", "app", "url"]) if (v[c]) o[c] = v[c];
      plan.dias[k][leg][s.id] = o;
    }
    const ctx = contexto({personas, act, ajustes, saldos});
    for (let k = 0; k < 5; k++) {
      const fijo = previo && libres && !libres.includes(k);
      for (const leg of ["ida", "vta"]) {
        if (fijo) for (const id in plan.dias[k][leg]) { const v = previo.dias[k][leg][id], o = plan.dias[k][leg][id]; if (o.r === "a" && v && v.con && plan.dias[k][leg][v.con] && plan.dias[k][leg][v.con].r === "c") o.con = v.con; if (o.r === "a" && v && v.e) o.e = 1; }
        sentar(plan.dias[k][leg], k, ctx);
      }
      enlazar(plan.dias[k], k, ctx);
    }
    for (const id of ids) plan.huella[id] = A[id].map(huellaDia);
    contar(plan); return plan;
  }

  /* Lo que hace falta saber de cada uno para sentarlo */
  function contexto({personas, act = {}, ajustes = {}, saldos = {}}) {
    const pts = ajustes.puntos || [], P = {}, dia = (id, k) => (act[id] && act[id].dias[k]) || NADA; for (const p of personas) P[p.id] = p;
    const punto = (id, k) => dia(id, k).punto || (P[id] && P[id].punto) || null;
    return {P, punto, orden: (id, k) => pts.findIndex(p => p.id === punto(id, k)), lejos: (id, k) => pts.some(p => p.fuera && p.id === punto(id, k)),
      plazas: (id, k) => dia(id, k).plazas || (P[id] && P[id].plazas) || 5, puede: (id, k) => P[id] && P[id].conduce !== false && dia(id, k).coche !== "no", saldo: id => saldos[id] || 0};
  }

  /* Sienta a los acompañantes que aún no tienen coche, con las menos paradas posibles */
  function sentar(leg, k, ctx) {
    const coste = (con, q) => { const a = ctx.orden(con, k), b = ctx.orden(q, k); if (a < 0 || b < 0 || a === b) return 0;
      if (ctx.lejos(con, k) && !ctx.lejos(q, k)) return 30; return b > a ? 1 + (b - a) * 0.3 : 3 + (a - b) * 0.5; };
    for (const tarde of [false, true]) {
      const con = Object.keys(leg).filter(id => leg[id].r === "c" && !!leg[id].t === tarde);
      const pas = Object.keys(leg).filter(id => leg[id].r === "a" && !!leg[id].t === tarde);
      for (const q of pas) if (leg[q].con && !con.includes(leg[q].con)) delete leg[q].con;
      const carga = c => pas.filter(q => leg[q].con === c), libre = c => ctx.plazas(c, k) - 1 - carga(c).length;
      const pend = pas.filter(q => !leg[q].con).sort((a, b) => ctx.orden(a, k) - ctx.orden(b, k)), mios = new Set(pend);
      for (const q of pend) { const c = con.filter(c => libre(c) > 0).sort((a, b) => coste(a, q) - coste(b, q) || carga(a).length - carga(b).length)[0]; if (c) leg[q].con = c; }
      const total = () => con.reduce((t, c) => { const g = carga(c), paradas = new Set(g.map(q => ctx.punto(q, k)).filter(x => x && x !== ctx.punto(c, k))); return t + g.reduce((s, q) => s + coste(c, q), 0) + paradas.size * 3 + g.length * g.length * 0.1; }, 0);
      for (let v = 0, t = total(); v < 60; v++) { // cambios de asiento que ahorran paradas
        let hecho = false;
        for (const q of mios) { if (!leg[q].con) continue;
          for (const c of con) { if (c === leg[q].con) continue; const de = leg[q].con;
            if (libre(c) > 0) { leg[q].con = c; const n = total(); if (n < t - 1e-9) { t = n; hecho = true; } else leg[q].con = de; }
            else for (const z of carga(c)) { if (!mios.has(z)) continue; leg[q].con = c; leg[z].con = de; const n = total(); if (n < t - 1e-9) { t = n; hecho = true; break; } leg[q].con = de; leg[z].con = c; } } }
        if (!hecho) break;
      }
    }
  }

  /* Si el coche sale de O Burgo, o vuelve solo hasta allí, alguien de Coruña baja el suyo y lleva a los demás.
     Le toca a quien tenga el número más alto entre los que ese día van y vuelven de acompañantes. */
  function enlazar(dia, k, ctx) {
    const legs = [dia.ida, dia.vta], O = legs.map(l => Object.keys(l).filter(q => l[q].r === "a" && l[q].con && ctx.lejos(l[q].con, k) && !ctx.lejos(q, k)));
    const antes = new Set(legs.flatMap(l => Object.keys(l).filter(q => l[q].e))); for (const l of legs) for (const q in l) { delete l[q].e; delete l[q].en; }
    const caben = (e, o) => e.reduce((t, q) => t + ctx.plazas(q, k), 0) >= o.length, elegidos = [];
    const todos = [...new Set([...O[0], ...O[1]])].filter(q => ctx.puede(q, k)), dos = q => legs.every(l => l[q] && l[q].r === "a"), cubre = q => (O[0].includes(q) ? 1 : 0) + (O[1].includes(q) ? 1 : 0);
    todos.sort((a, b) => antes.has(b) - antes.has(a) || dos(b) - dos(a) || cubre(b) - cubre(a) || ctx.saldo(b) - ctx.saldo(a));
    for (const q of todos) { const en = i => elegidos.filter(x => O[i].includes(x)); const falta = [0, 1].some(i => O[i].includes(q) && !caben(en(i), O[i])); if (falta) elegidos.push(q); }
    legs.forEach((l, i) => { for (const q of elegidos) if (l[q] && l[q].r === "a") l[q].e = 1;
      const es = elegidos.filter(q => O[i].includes(q)); for (const q of O[i]) { if (es.includes(q)) continue; const c = es.find(e => O[i].filter(z => l[z].en === e).length < ctx.plazas(e, k) - 1); if (c) l[q].en = c; } });
  }

  /* +1 de acompañante, −1 con el coche propio (aunque se vaya solo). Venir de otro sitio o irse a otro no cuenta. */
  function contar(plan) {
    const c = {}; for (const d of plan.dias) for (const leg of [d.ida, d.vta]) for (const id in leg) c[id] = (c[id] || 0) + ({a: leg[id].con ? 1 : 0, c: -1, h: -1}[leg[id].r] || 0);
    plan.cuentas = c; return c;
  }

  /* Lo que no cuadra: gente sin plaza y coches que suben y no vuelven, o al revés */
  function avisos(plan, ctx) {
    const r = [];
    plan.dias.forEach((d, k) => { for (const leg of ["ida", "vta"]) { const l = d[leg], de = r => Object.keys(l).filter(id => ctx.P[id] && l[id].r === r);
      const sin = de("a").filter(id => !l[id].con); if (sin.length) r.push({k, leg, tipo: "plaza", ids: sin});
      for (const c of de("c")) if (de("a").filter(q => l[q].con === c).length > ctx.plazas(c, k) - 1) r.push({k, leg, tipo: "lleno", ids: [c]});
      const pie = de("a").filter(q => l[q].con && !l[q].e && !l[q].en && ctx.lejos(l[q].con, k) && !ctx.lejos(q, k)); if (pie.length) r.push({k, leg, tipo: "enlace", ids: pie});
    } });
    for (const id in ctx.P) { let sube = null;
      plan.dias.forEach((d, k) => { const i = d.ida[id], v = d.vta[id], lleva = x => x.r === "c" || x.r === "h" || x.r === "f";
        if (i) sube = i; if (v && sube) { if (!sube.l && !v.l && sube.r !== "x" && v.r !== "x") { if (lleva(sube) && !lleva(v)) r.push({k, leg: "vta", tipo: "olvidado", ids: [id]}); if (!lleva(sube) && lleva(v)) r.push({k, leg: "vta", tipo: "sincoche", ids: [id]}); } sube = null; } });
    }
    return r;
  }
  const cambiados = (plan, act) => { const r = {}; for (const id in plan.huella) (act[id] ? act[id].dias : [null, null, null, null, null]).forEach((d, k) => { if (huellaDia(d || NADA) !== (plan.huella[id][k] || huellaDia(NADA))) (r[k] = r[k] || []).push(id); });
    for (const id in act) if (!plan.huella[id]) act[id].dias.forEach((d, k) => { if (d && (d.ida.m !== "-" || d.vta.m !== "-")) (r[k] = r[k] || []).push(id); }); return r; };

  return {resolver, contexto, sentar, enlazar, contar, avisos, cambiados, huellaDia, NADA};
});
