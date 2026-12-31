/* HULA Bus · Núcleo de datos. Lo usan el servidor (coche.js) y el modo de prueba del navegador.
   aplicar(estado, op, datos, yo) cambia el estado y devuelve lo que haya que contestar.
   Si algo no vale, lanza un error con .codigo */
(function (raiz, f) { if (typeof module === "object" && module.exports) module.exports = f(); else raiz.Nucleo = f(); })(typeof self !== "undefined" ? self : this, function () {
  const error = (codigo, texto) => Object.assign(new Error(texto || codigo), {codigo});
  const exige = (x, codigo, texto) => { if (!x) throw error(codigo || "datos", texto); };
  const FECHA = /^\d{4}-\d{2}-\d{2}$/, HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
  const TIPOS = ["normal", "tarde", "guardia", "saliente", "no", "otro"];
  const APPS = ["naiss", "tribbu"];
  /* Solo enlaces https. Si pegan el mensaje entero que genera la app, se queda con el enlace */
  const enlace = t => { const m = String(t || "").match(/https:\/\/[^\s<>"']{4,500}/i); if (!m) return ""; try { const u = new URL(m[0].replace(/[.,;)]+$/, "")); return u.protocol === "https:" && !u.username && u.hostname.includes(".") ? u.href : ""; } catch (e) { return ""; } };
  const texto = (t, n) => String(t == null ? "" : t).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
  const nuevoId = () => "p" + Math.random().toString(36).slice(2, 9);
  const esLunes = l => FECHA.test(l) && new Date(l + "T12:00:00Z").getUTCDay() === 1;

  /* Puntos en orden de recogida. «fuera»: quien sale de ahí no entra en Coruña a recoger */
  function vacio() {
    return {v: 1, rev: 0, personas: [], semanas: {}, registro: [], ajustes: {puntos: [
      {id: "zalaeta", nombre: "Zalaeta"}, {id: "burgo", nombre: "O Burgo", fuera: true}],
      saleDesde: "07:00", saleHasta: "07:45", vuelveDesde: "14:30", vuelveHasta: "15:00"}};
  }
  const semana = (e, l) => e.semanas[l] || (e.semanas[l] = {act: {}, fest: null, plan: null, v: 0});

  function dia(x) {
    if (x == null) return null;
    exige(typeof x === "object" && TIPOS.includes(x.t));
    const pata = (p, m) => { p = p || {}; exige(m.includes(p.m)); const o = {m: p.m}; if (p.m === "h") { exige(HORA.test(p.h), "hora", "Falta la hora"); o.h = p.h; } return o; };
    const o = {t: x.t, ida: pata(x.ida, ["n", "h", "f", "-"]), vta: pata(x.vta, ["n", "t", "h", "f", "-"]), coche: ["si", "no", "lugo", "deja"].includes(x.coche) ? x.coche : "auto"};
    if (x.plazas >= 2 && x.plazas <= 9) o.plazas = Math.round(x.plazas);
    if (x.punto) o.punto = texto(x.punto, 20);
    if (texto(x.nota, 80)) o.nota = texto(x.nota, 80);
    return o;
  }
  /* Guardias seguidas: quien hizo guardia ayer y se quedó ya está en Lugo, así que hoy no sube.
     Si se ha puesto otra hora o que viene de otro sitio, se respeta. «antes»: cómo estaba la semana, para devolver la ida si ya no se queda */
  const seQueda = (ds, k) => !!(k > 0 && ds && ds[k - 1] && ds[k - 1].t === "guardia" && ds[k - 1].vta.m === "-");
  const guardias = (ds, antes) => ds.map((d, k) => { if (!d || d.t !== "guardia") return d;
    if (seQueda(ds, k)) return d.ida.m === "n" ? {...d, ida: {m: "-"}} : d;
    return d.ida.m === "-" && seQueda(antes, k) ? {...d, ida: {m: "n"}} : d; });
  function plan(e, p) {
    exige(p && Array.isArray(p.dias) && p.dias.length === 5);
    const hay = new Set(e.personas.map(x => x.id));
    const leg = o => { const s = {}; for (const id in o || {}) { if (!hay.has(id)) continue; const x = o[id]; exige(["c", "a", "h", "x", "f"].includes(x.r));
      s[id] = {r: x.r}; if (x.con && hay.has(x.con)) s[id].con = x.con; if (x.h && HORA.test(x.h)) s[id].h = x.h; if (APPS.includes(x.app)) s[id].app = x.app; if (x.url && enlace(x.url)) s[id].url = enlace(x.url); if (x.en && hay.has(x.en)) s[id].en = x.en; for (const m of ["t", "e", "l"]) if (x[m]) s[id][m] = 1; } return s; };
    const cuentas = {}; for (const id in p.cuentas || {}) if (hay.has(id)) { const n = Math.round(p.cuentas[id]); exige(Math.abs(n) <= 10); cuentas[id] = n; }
    const huella = {}; for (const id in p.huella || {}) if (hay.has(id)) huella[id] = (p.huella[id] || []).slice(0, 5).map(t => texto(t, 200));
    return {dias: p.dias.map(d => ({ida: leg(d.ida), vta: leg(d.vta)})), cuentas, huella};
  }
  const saldos = e => { const s = {}; for (const p of e.personas) { s[p.id] = p.saldo0 || 0; for (const l in e.semanas) { const w = e.semanas[l]; if (w.plan && w.plan.cuentas[p.id]) s[p.id] += w.plan.cuentas[p.id]; } } return s; };
  function media(e) { const s = saldos(e), a = e.personas.filter(p => p.activo !== false); return a.length ? Math.round(a.reduce((t, p) => t + s[p.id], 0) / a.length) : 0; }

  /* Solo se guarda el último año; lo anterior se suma al saldo inicial de cada uno */
  function podar(e) {
    const ls = Object.keys(e.semanas).sort();
    while (ls.length > 56) { const l = ls.shift(), w = e.semanas[l]; if (w.plan) for (const p of e.personas) p.saldo0 = (p.saldo0 || 0) + (w.plan.cuentas[p.id] || 0); delete e.semanas[l]; }
  }

  const OPS = {
    actividad(e, d, yo) {
      exige(esLunes(d.lunes)); exige(e.personas.some(p => p.id === d.id), "persona"); exige(Array.isArray(d.dias) && d.dias.length === 5);
      const w = semana(e, d.lunes); w.act[d.id] = {dias: guardias(d.dias.map(dia)), por: yo.id, t: Date.now()};
    },
    festivos(e, d) { exige(esLunes(d.lunes) && Array.isArray(d.dias)); semana(e, d.lunes).fest = [...new Set(d.dias.filter(n => n >= 0 && n < 5 && n % 1 === 0))]; },
    plan(e, d, yo) {
      exige(esLunes(d.lunes)); const w = semana(e, d.lunes);
      if ((w.v || 0) !== (d.base || 0)) throw error("conflicto", "Otra persona acaba de cambiar el reparto");
      w.plan = d.plan ? {...plan(e, d.plan), por: yo.id, t: Date.now()} : null; w.v = (w.v || 0) + 1;
    },
    /* Hora, app de gastos y enlace de un coche. No pide «base»: solo toca ese coche */
    viaje(e, d) {
      exige(esLunes(d.lunes) && ["ida", "vta"].includes(d.leg) && [0, 1, 2, 3, 4].includes(d.k)); const w = e.semanas[d.lunes]; exige(w && w.plan, "plan", "Esa semana ya no está repartida");
      const x = w.plan.dias[d.k][d.leg][d.id]; exige(x && x.r === "c", "coche", "Esa persona ya no conduce ese día");
      if (d.h) { exige(HORA.test(d.h), "hora"); x.h = d.h; } else delete x.h;
      const url = enlace(d.url); exige(!String(d.url || "").trim() || url, "enlace", "Ese enlace no vale: tiene que empezar por https://");
      if (APPS.includes(d.app)) { x.app = d.app; const p = e.personas.find(z => z.id === d.id); if (p) p.app = d.app; } else delete x.app; // se recuerda para la próxima
      if (url && x.app) x.url = url; else delete x.url; // cada viaje tiene su enlace
      w.v = (w.v || 0) + 1;
    },
    /* Todos pueden hacerlo todo: el grupo no depende de nadie. Queda apuntado quién ha cambiado qué. */
    persona(e, d) {
      const p = d.id && e.personas.find(x => x.id === d.id), c = d.cambios || {}; exige(!d.id || p, "persona");
      const o = p || {id: nuevoId(), nombre: "", punto: null, plazas: 5, conduce: true, saldo0: 0, activo: true};
      if ("nombre" in c) { const n = texto(c.nombre, 24); exige(n, "nombre", "Falta el nombre"); exige(!e.personas.some(x => x !== o && x.nombre.toLowerCase() === n.toLowerCase()), "repetido", "Ya hay alguien con ese nombre"); o.nombre = n; }
      if ("punto" in c) o.punto = e.ajustes.puntos.some(x => x.id === c.punto) ? c.punto : null;
      if ("plazas" in c) o.plazas = Math.min(9, Math.max(2, Math.round(c.plazas) || 5));
      if ("conduce" in c) o.conduce = !!c.conduce;
      if ("app" in c) { if (APPS.includes(c.app)) o.app = c.app; else delete o.app; }
      if ("activo" in c) { o.activo = !!c.activo; exige(e.personas.some(x => x.activo !== false), "ultimo", "Tiene que quedar alguien en el grupo"); }
      if ("saldo" in c && Number.isFinite(+c.saldo)) o.saldo0 = (o.saldo0 || 0) + Math.round(+c.saldo) - (p ? saldos(e)[o.id] : 0);
      if (!p) { exige(o.nombre, "nombre", "Falta el nombre"); exige(e.personas.length < 60, "lleno"); if (!("saldo" in c)) o.saldo0 = media(e); e.personas.push(o); }
      return {id: o.id};
    },
    ajustes(e, d) {
      const c = d.cambios || {}, a = e.ajustes;
      for (const k of ["saleDesde", "saleHasta", "vuelveDesde", "vuelveHasta"]) if (HORA.test(c[k] || "")) a[k] = c[k];
      if (Array.isArray(c.puntos)) { const l = c.puntos.slice(0, 20).map((x, i) => ({id: texto(x.id, 20) || "u" + Date.now().toString(36) + i, nombre: texto(x.nombre, 30), ...(x.fuera ? {fuera: true} : {})})).filter(x => x.nombre);
        exige(l.length, "puntos", "Hace falta al menos un punto de recogida"); a.puntos = l; for (const p of e.personas) if (!l.some(x => x.id === p.punto)) p.punto = null; }
    }
  };
  function aplicar(e, op, datos, yo) {
    exige(Object.prototype.hasOwnProperty.call(OPS, op), "op"); const r = OPS[op](e, datos || {}, yo) || {};
    podar(e); e.rev++;
    e.registro = [{id: yo.id, op: op === "plan" && !datos.plan ? "abrir" : op, t: Date.now(), ...(datos.lunes ? {lunes: datos.lunes} : {}), ...(op === "actividad" && datos.id !== yo.id || op === "persona" ? {de: datos.id || r.id} : {})},
      ...(e.registro || []).filter((x, i) => !(i === 0 && x.id === yo.id && x.op === op && x.lunes === datos.lunes && Date.now() - x.t < 6e5))].slice(0, 60);
    return r;
  }
  /* Lo que ve cada móvil: sin el secreto */
  function publico(e) {
    return {rev: e.rev, registro: e.registro || [], ajustes: e.ajustes, semanas: e.semanas, saldos: saldos(e), personas: e.personas};
  }
  /* Copia para empezar o recuperar: se rehace entera para no fiarse del archivo */
  function importar(c) {
    exige(c && Array.isArray(c.personas) && c.personas.length, "copia", "Ese archivo no es una copia de HULA Bus");
    const e = vacio();
    if (c.ajustes) OPS.ajustes(e, {cambios: c.ajustes});
    for (const p of c.personas.slice(0, 60)) { exige(/^[\w-]{1,20}$/.test(p.id || ""), "copia");
      e.personas.push({id: p.id, nombre: texto(p.nombre, 24), punto: e.ajustes.puntos.some(x => x.id === p.punto) ? p.punto : null, plazas: Math.min(9, Math.max(2, p.plazas || 5)), conduce: p.conduce !== false, saldo0: Math.round(p.saldo0) || 0, activo: p.activo !== false, ...(APPS.includes(p.app) ? {app: p.app} : {})}); }
    exige(new Set(e.personas.map(p => p.id)).size === e.personas.length, "copia");
    for (const l in c.semanas || {}) { if (!esLunes(l)) continue; const o = c.semanas[l], w = semana(e, l);
      if (Array.isArray(o.fest)) OPS.festivos(e, {lunes: l, dias: o.fest});
      for (const id in o.act || {}) if (e.personas.some(p => p.id === id)) w.act[id] = {dias: o.act[id].dias.slice(0, 5).map(dia), por: id, t: o.act[id].t || 0};
      if (o.plan) { w.plan = {...plan(e, o.plan), por: "-", t: o.plan.t || 0}; w.v = 1; } }
    e.rev = 1; return e;
  }
  return {enlace, guardias, seQueda, vacio, aplicar, publico, importar, saldos, media, error, esLunes};
});
