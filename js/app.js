/* HULA Bus · Pantallas */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const app = $("#app"), hoja = $("#hoja"), D = Datos;
const LET = ["L", "M", "X", "J", "V"], DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes"], MES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ");
const TIPO = {normal: "Normal", tarde: "Tarde", guardia: "Guardia", saliente: "Saliente", no: "No voy", otro: "Otro"};
const APP = {naiss: "naiss", tribbu: "TRIBBU"}, appDe = (x, id) => x.app || (de(id) || {}).app || "";
const cap = t => t[0].toUpperCase() + t.slice(1), lista = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " y " + a[a.length - 1];

/* ---- Fechas (siempre locales) ---- */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fecha = s => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d, 12); };
const mas = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
const lunesDe = d => { const x = new Date(d); x.setHours(12); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return iso(x); };
const ahora = () => new Date();
/* La semana que toca mirar: desde el viernes a las 15:30, la siguiente */
const actual = () => { const d = ahora(), n = (d.getDay() + 6) % 7, l = lunesDe(d); return n > 4 || (n === 4 && d.getHours() * 60 + d.getMinutes() > 930) ? mas(l, 7) : l; };
const titSem = l => { const a = fecha(l), b = fecha(mas(l, 4)); return a.getMonth() === b.getMonth() ? `${a.getDate()} al ${b.getDate()} de ${MES[b.getMonth()]}` : `${a.getDate()} de ${MES[a.getMonth()]} al ${b.getDate()} de ${MES[b.getMonth()]}`; };
function festivo(s) {
  const d = fecha(s), a = d.getFullYear(), md = s.slice(5);
  if (["01-01", "01-06", "05-01", "05-17", "07-25", "08-15", "10-12", "11-01", "12-06", "12-08", "12-25"].includes(md)) return true;
  const g = a % 19, c = a / 100 | 0, h = (c - (c / 4 | 0) - ((8 * c + 13) / 25 | 0) + 19 * g + 15) % 30, i = h - (h / 28 | 0) * (1 - (29 / (h + 1) | 0) * ((21 - g) / 11 | 0)), j = (a + (a / 4 | 0) + i + 2 - c + (c / 4 | 0)) % 7, l = i - j, m = 3 + ((l + 40) / 44 | 0), dd = l + 28 - 31 * (m / 4 | 0);
  const p = iso(new Date(a, m - 1, dd, 12)); return s === mas(p, -2) || s === mas(p, -3);
}

/* ---- Estado de la pantalla ---- */
let vista = "viaje", sem = actual(), semMia = null, diaV = null, quienSem = null, abierto = {}, borr = {}, guardando = 0;
const S = () => D.estado, W = l => S().semanas[l] || {act: {}, fest: null, plan: null, v: 0};
const gente = () => S().personas.filter(p => p.activo !== false), de = id => S().personas.find(p => p.id === id), nom = id => (de(id) || {nombre: "?"}).nombre;
const fest = l => { const w = W(l); return w.fest || [0, 1, 2, 3, 4].filter(k => festivo(mas(l, k))); };
const punto = id => S().ajustes.puntos.find(p => p.id === id), diasDe = (l, id) => (borr[l + id] || (W(l).act[id] || {}).dias || [null, null, null, null, null]);
const puntoEl = (l, id, k) => { const d = diasDe(l, id)[k]; return punto((d && d.punto) || (de(id) || {}).punto); };
const faltan = l => { const f = fest(l); return gente().filter(p => diasDe(l, p.id).some((d, k) => !d && !f.includes(k))); };
const signo = n => n > 0 ? "+" + n : n < 0 ? "−" + -n : "0";
const activas = l => { const w = W(l), ids = new Set([...gente().map(p => p.id), ...Object.keys((w.plan || {}).cuentas || {})]); return S().personas.filter(p => ids.has(p.id)); };
const saldoAntes = l => { const w = W(l), r = {}; for (const id in S().saldos) r[id] = S().saldos[id] - ((w.plan && w.plan.cuentas[id]) || 0); return r; };
const ctxDe = l => Motor.contexto({personas: activas(l), act: W(l).act, ajustes: S().ajustes, saldos: saldoAntes(l)});

function aviso(t) { const c = $("#aviso"); c.innerHTML = `<div>${esc(t)}</div>`; clearTimeout(aviso.t); aviso.t = setTimeout(() => c.innerHTML = "", 4200); }
const falla = e => { aviso(e.texto || "No se ha podido hacer"); if (e.codigo === "sesion") pintar(); };
async function hacer(op, d, ok) { guardando++; try { const r = await D.op(op, d); if (ok) aviso(ok); return r || true; } catch (e) { falla(e); if (e.codigo === "conflicto") D.traer().then(pintar, () => {}); return null; } finally { guardando--; pintar(); } }

/* ---- Dibujos ---- */
const COL = {c: "var(--azul)", a: "var(--verde)", h: "var(--ambar)", x: "var(--suave)", f: "var(--suave)"}, ROL = {c: "conduce", a: "acompañante", h: "otra hora", x: "por su cuenta", f: "otro sitio"};
const flecha = (r, sube, t = 22, aro) => `<svg width="${t * .8}" height="${t * 1.2}" viewBox="0 0 20 30" role="img" aria-label="${sube ? "Ida" : "Vuelta"}: ${ROL[r] || "sin repartir"}${aro ? ", lleva su coche hasta O Burgo" : ""}">${aro ? `<ellipse cx="10" cy="15" rx="9" ry="14" fill="none" stroke="var(--verde)" stroke-width="1.7"/>` : ""}<path d="M10 2 18 13H13V28H7V13H2Z" transform="${sube ? "" : "rotate(180 10 15)"}${aro ? " translate(3 4.5) scale(.7)" : ""}" fill="${r ? COL[r] : "none"}" ${r ? "" : 'stroke="var(--suave)" stroke-width="1.6"'}/></svg>`;
const raya = `<svg class="nove" width="20" height="20" viewBox="0 0 20 20" role="img" aria-label="No va"><path d="M3 17 17 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const onda = t => `<svg class="onda" viewBox="0 0 300 22" preserveAspectRatio="none" role="img" aria-label="${t}"><path d="M2 11q19-14 37 0t37 0 37 0 37 0 37 0 37 0 37 0 37 0" fill="none" stroke="currentColor" stroke-width="2.2" vector-effect="non-scaling-stroke"/></svg>`;
const ic = {viaje: '<path d="M5 16V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v9M4 16h16M5 11h14M7 16v3M17 16v3"/>', semana: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4"/>', tabla: '<path d="M8 20V5M4 9l4-4 4 4M16 4v15M12 15l4 4 4-4"/>', grupo: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3.5 3.5 0 0 1 0 6.500M18 14.500c2 .800 3 2.600 3 5.500"/>', izq: '<path d="M15 5l-7 7 7 7"/>', der: '<path d="M9 5l7 7-7 7"/>'};
const icono = n => `<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic[n]}</svg>`;

/* ---- Entrada ---- */
let ent = {paso: "clave", clave: "", lista: []};
function pintarEntrada() {
  if (D.demo) { ent.paso = "nombre"; ent.lista = D.nombres.filter(p => p.activo !== false); }
  const caja = {
    clave: () => `<form class="caja" id="f-clave"><label class="campo">Contraseña del grupo<input id="clave" type="password" autocomplete="current-password" value="${esc(D.clave())}" required></label><button class="btn todo">Entrar</button></form>`,
    nombre: () => `<div class="caja"><h2>¿Quién eres?</h2><div class="nombres">${ent.lista.map(p => `<button data-soy="${esc(p.id)}">${esc(p.nombre)}</button>`).join("")}</div>${D.demo ? '<p class="peq suave">Versión de prueba: lo que hagas se queda en este navegador.</p>' : ""}</div>`,
    crear: () => `<form class="caja" id="f-crear"><h2>El grupo está vacío</h2><p class="suave">Carga el archivo con vuestros datos o empieza de cero con tu nombre.</p><label class="campo">Archivo del grupo<input type="file" id="archivo" accept=".json,application/json"></label><label class="campo">O tu nombre<input id="nuevo" autocomplete="given-name" maxlength="24"></label><button class="btn todo">Crear el grupo</button></form>`
  }[ent.paso]();
  app.innerHTML = `<main class="entrada"><div><div><h1>HULA Bus</h1><p class="lema">De Coruña a Lugo, y vuelta a bailar.</p></div>${caja}</div></main>`;
  const espera = b => { b.disabled = true; b.textContent = "Abriendo…"; };
  if ($("#f-clave")) $("#f-clave").onsubmit = async e => { e.preventDefault(); ent.clave = $("#clave").value.trim(); espera($("#f-clave button")); try { const r = await D.hola(ent.clave); ent.lista = r.personas; ent.paso = r.vacio ? "crear" : "nombre"; } catch (x) { falla(x); } pintarEntrada(); };
  if ($("#f-crear")) $("#f-crear").onsubmit = async e => { e.preventDefault(); const f = $("#archivo").files[0], n = $("#nuevo").value.trim(); if (!f && !n) return aviso("Elige el archivo o escribe tu nombre"); espera($("#f-crear button"));
    try { let c; if (f) try { c = JSON.parse(await f.text()); } catch (x) { throw {texto: "Ese archivo no se puede leer"}; } await D.crear(ent.clave, c ? {copia: c} : {nombre: n}); const r = await D.hola(ent.clave); ent.lista = r.personas; ent.paso = "nombre"; } catch (x) { falla(x); } pintarEntrada(); };
  $$("[data-soy]").forEach(b => b.onclick = async () => { b.disabled = true; try { await D.entrar(ent.clave, b.dataset.soy); quienSem = null; pintar(); } catch (x) { b.disabled = false; falla(x); } });
}

/* ---- Marco ---- */
const navSem = (l, k) => `<div class="sem"><button data-sem="${k}|-7" aria-label="Semana anterior">${icono("izq")}</button><b>Semana del ${titSem(l)}</b><button data-sem="${k}|7" aria-label="Semana siguiente">${icono("der")}</button></div>`;
function pintar() {
  if (!D.dentro()) return pintarEntrada();
  if (!S() || !D.yo) { app.innerHTML = `<p class="arranque">Trayendo los datos del grupo…</p>`; return; }
  if (!semMia) { semMia = sem; if (!faltan(sem).some(p => p.id === D.yo.id)) semMia = mas(sem, 7); }
  if (diaV == null) { const n = (ahora().getDay() + 6) % 7; diaV = sem === lunesDe(ahora()) ? (ahora().getHours() >= 16 && n < 4 ? n + 1 : n) : 0; }
  const y = scrollY, foco = document.activeElement && document.activeElement.id;
  app.innerHTML = {viaje: vViaje, semana: vSemana, tabla: vTabla, grupo: vGrupo}[vista]() + `<nav class="barra" aria-label="Secciones">${[["viaje", "Viaje"], ["semana", "Mi semana"], ["tabla", "Tabla"], ["grupo", "Grupo"]].map(([v, t]) => `<button data-ir="${v}" ${vista === v ? 'aria-current="page"' : ""}>${icono(v)}${t}</button>`).join("")}</nav>`;
  scrollTo(0, y); if (foco && $("#" + CSS.escape(foco))) $("#" + CSS.escape(foco)).focus({preventScroll: true});
}

/* ---- Viaje ---- */
function vViaje() {
  const w = W(sem), k = diaV, h = ahora().getHours(), f = fest(sem), hola = h < 6 ? "A dormir" : h < 13 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches";
  const cab = `<header class="cab foto"><div><h1>${hola}, ${esc(D.yo.nombre)}</h1></div><div class="dias" role="group" aria-label="Día">${LET.map((x, i) => `<button data-dia="${i}" aria-pressed="${i === k}">${x}<b>${fecha(mas(sem, i)).getDate()}</b></button>`).join("")}</div></header>`;
  if (!w.plan) { const q = faltan(sem), yo = q.some(p => p.id === D.yo.id);
    return cab + `<main class="vista"><section class="pila"><h2>La semana del ${titSem(sem)} aún no está repartida</h2><p class="suave">${q.length ? `Falta${q.length > 1 ? "n" : ""} por rellenar: ${esc(lista(q.map(p => p.nombre)))}.` : "Ya ha rellenado todo el mundo. Cualquiera puede repartir los coches."}</p><div class="fila"><button class="btn" data-ir="${yo ? "semana" : "tabla"}" ${yo ? 'data-semmia="' + sem + '"' : ""}>${yo ? "Rellenar mi semana" : "Ir a la tabla"}</button></div></section></main>`; }
  const d = w.plan.dias[k], bloque = leg => { const l = d[leg], con = Object.keys(l).filter(id => l[id].r === "c").sort((a, b) => !!l[a].t - !!l[b].t), hr = S().ajustes;
    const enl = Object.keys(l).filter(q => l[q].r === "a" && l[q].e && Object.values(l).some(z => z.en === q) || (l[q].e && l[q].con && ctxDe(sem).lejos(l[q].con, k)));
    const tj = c => { const g = Object.keys(l).filter(q => l[q].con === c), lib = Math.max(0, ctxDe(sem).plazas(c, k) - 1 - g.length), p = puntoEl(sem, c, k);
      return `<article class="coche"><header><div><strong>${esc(nom(c))}</strong><div class="peq suave">${l[c].t ? "Vuelve por la tarde" : p ? (leg === "ida" ? "Sale de " : "Vuelve a ") + esc(p.nombre) : "Conduce"}</div></div><button class="hora" data-hora="${leg}|${esc(c)}" aria-label="Hora y enlace del coche de ${esc(nom(c))}">${l[c].h || "Hora y enlace"}</button></header>
      <ul class="plazas">${g.map(q => { const u = puntoEl(sem, q, k); return `<li><i></i>${esc(nom(q))}${l[q].en ? `<span class="peq suave">hasta O Burgo con ${esc(nom(l[q].en))}</span>` : l[q].e ? `<span class="peq suave">con su coche a O Burgo</span>` : u ? `<span class="peq suave">${esc(u.nombre)}</span>` : ""}</li>`; }).join("")}${lib ? `<li class="libre"><i></i>${lib} plaza${lib > 1 ? "s" : ""} libre${lib > 1 ? "s" : ""}</li>` : ""}</ul>${l[c].url ? `<a class="unir" href="${esc(l[c].url)}" target="_blank" rel="noopener noreferrer">Abrir el viaje en ${APP[appDe(l[c], c)]}</a>` : appDe(l[c], c) && g.length ? `<button class="unir falta" data-hora="${leg}|${esc(c)}">${APP[appDe(l[c], c)]}: falta el enlace</button>` : ""}</article>`; };
    const otros = Object.keys(l).filter(id => "hxf".includes(l[id].r)), sin = Object.keys(l).filter(id => l[id].r === "a" && !l[id].con);
    return `<section><div class="titleg">${flecha("x", leg === "ida", 20)}<h2>${leg === "ida" ? "Ida a Lugo" : "Vuelta a Coruña"}</h2><span class="suave peq">${leg === "ida" ? hr.saleDesde + "–" + hr.saleHasta : hr.vuelveDesde + "–" + hr.vuelveHasta}</span></div>
      ${con.length ? `<div class="coches">${con.map(tj).join("")}</div>` : '<p class="suave" style="margin-top:8px">No hay ningún coche del grupo.</p>'}
      ${sin.length ? `<p class="nota mal" style="margin-top:10px">Sin plaza: ${esc(lista(sin.map(nom)))}</p>` : ""}${otros.length ? `<p class="peq suave" style="margin-top:10px">${otros.map(id => `${esc(nom(id))}: ${({h: "a otra hora" + (l[id].h ? " (" + l[id].h + ")" : ""), x: "por su cuenta", f: leg === "ida" ? "viene de otro sitio" : "se va a otro sitio"})[l[id].r]}`).join(" · ")}</p>` : ""}</section>`; };
  const mia = leg => { const x = d[leg][D.yo.id], t = leg === "ida" ? "Ida" : "Vuelta"; let c = "nada", a = "No vas", b = "";
    if (x) { c = {c: "c", a: "a", h: "h"}[x.r] || "nada"; const g = Object.keys(d[leg]).filter(q => d[leg][q].con === D.yo.id).map(nom);
      if (x.r === "c") { a = "Conduces tú"; b = (g.length ? "Llevas a " + lista(g) : x.t ? "Vuelves por la tarde" : "De momento, sin nadie") + (x.h ? " · " + x.h : ""); }
      if (x.r === "a") { const h = x.con && d[leg][x.con].h; a = x.con ? "Con " + nom(x.con) : "Sin plaza"; const m = Object.keys(d[leg]).filter(q => d[leg][q].en === D.yo.id).map(nom); b = (x.e ? "Llevas tu coche hasta O Burgo" + (m.length ? " con " + lista(m) : "") : x.en ? "Hasta O Burgo, con " + nom(x.en) : (puntoEl(sem, D.yo.id, k) || {}).nombre || "") + (h ? " · " + h : ""); }
      if (x.r === "h") { a = "A otra hora"; b = "Con tu coche" + (x.h ? " · " + x.h : ""); } if (x.r === "x") { a = "Por tu cuenta"; b = x.h || ""; } if (x.r === "f") { a = leg === "ida" ? "Vienes de otro sitio" : "Te vas a otro sitio"; } }
    const y = x && (x.r === "a" ? x.con && d[leg][x.con] : x.r === "c" ? x : null), quien = x && x.r === "a" ? x.con : D.yo.id, ap = y ? appDe(y, quien) : "", llevo = x && x.r === "c" && Object.values(d[leg]).some(z => z.con === D.yo.id);
    const pie = !y ? "" : x.r === "a" ? (y.url ? `<a class="btn todo" href="${esc(y.url)}" target="_blank" rel="noopener noreferrer">Unirme en ${APP[ap]}</a>` : ap ? `<p class="peq suave pie">Va por ${APP[ap]}. ${esc(nom(quien))} aún no ha puesto el enlace.</p>` : "") : llevo ? `<button class="btn todo ${y.url ? "claro" : ""}" data-hora="${leg}|${esc(D.yo.id)}">${y.url ? "Cambiar el enlace de " + APP[ap] : "Poner el enlace de " + (ap ? APP[ap] : "naiss o TRIBBU")}</button>` : "";
    return `<div class="pila" style="gap:8px;align-content:start"><div class="senal ${c}"><div><svg width="40" height="54" viewBox="0 0 20 30" aria-hidden="true"><path d="M10 2 18 13H13V28H7V13H2Z" fill="currentColor" ${leg === "ida" ? "" : 'transform="rotate(180 10 15)"'}/></svg><p><span>${t}</span><b>${esc(a)}</b><span>${esc(b)}</span></p></div></div>${pie}</div>`; };
  return cab + `<main class="vista"><section class="pila"><h2>${cap(DIAS[k])} ${fecha(mas(sem, k)).getDate()} de ${MES[fecha(mas(sem, k)).getMonth()]}${f.includes(k) ? " · festivo" : ""}</h2><div class="senales">${mia("ida")}${mia("vta")}</div></section>${bloque("ida")}${bloque("vta")}<div class="fila"><button class="btn claro" data-resumen>Copiar el día para WhatsApp</button></div></main>`;
}
function resumen() {
  const d = W(sem).plan.dias[diaV], t = [`HULA Bus · ${cap(DIAS[diaV])} ${fecha(mas(sem, diaV)).getDate()}`];
  for (const leg of ["ida", "vta"]) { const l = d[leg]; t.push("", leg === "ida" ? "⬆️ Ida" : "⬇️ Vuelta");
    for (const c of Object.keys(l).filter(x => l[x].r === "c")) { const g = Object.keys(l).filter(q => l[q].con === c).map(nom); t.push(`🚗 ${nom(c)}${l[c].h ? " (" + l[c].h + ")" : l[c].t ? " (tarde)" : ""}${g.length ? ": " + lista(g) : ""}`); if (l[c].url) t.push(`   ${APP[appDe(l[c], c)]}: ${l[c].url}`); }
    const e = Object.keys(l).filter(q => l[q].e); if (e.length) t.push(`🔁 Coche hasta O Burgo: ${lista(e.map(nom))}`); }
  return t.join("\n");
}

/* ---- Mi semana ---- */
const base = t => ({normal: {ida: {m: "n"}, vta: {m: "n"}}, tarde: {ida: {m: "n"}, vta: {m: "t"}}, guardia: {ida: {m: "n"}, vta: {m: "-"}}, saliente: {ida: {m: "-"}, vta: {m: "n"}}, no: {ida: {m: "-"}, vta: {m: "-"}}, otro: {ida: {m: "n"}, vta: {m: "n"}}}[t]);
const nuevo = t => ({t, coche: "auto", ...JSON.parse(JSON.stringify(base(t)))});
const COCHE = {auto: "Lo que toque", si: "Llevo el mío", no: "Sin coche", lugo: "Ya lo tengo en Lugo", deja: "Lo dejo en Lugo"};
function frase(d, a) { const i = {n: `Ida ${a.saleDesde}–${a.saleHasta}`, h: "Ida a las " + d.ida.h, f: "Vienes de otro sitio", "-": ""}[d.ida.m], v = {n: `Vuelta ${a.vuelveDesde}–${a.vuelveHasta}`, t: "Vuelves por la tarde", h: "Vuelta a las " + d.vta.h, f: "Te vas a otro sitio", "-": d.t === "guardia" ? (d.ida.m === "-" ? "Ya estás en Lugo · Te quedas de guardia" : "Te quedas de guardia") : ""}[d.vta.m]; return [i, v, d.coche !== "auto" ? COCHE[d.coche] : "", d.nota].filter(Boolean).join(" · ") || "No cuentan contigo"; }
function vSemana() {
  const id = quienSem || D.yo.id, l = semMia, ds = diasDe(l, id), f = fest(l), a = S().ajustes, w = W(l), q = ds.filter((d, k) => !d && !f.includes(k)).length, ajeno = id !== D.yo.id, sucio = borr[l + id];
  const pts = (d, k) => `<label class="campo">Te recogen en<select data-d="${k}|punto"><option value="">${esc((punto(de(id).punto) || {nombre: "Sin elegir"}).nombre)} (siempre)</option>${a.puntos.filter(p => p.id !== de(id).punto).map(p => `<option value="${esc(p.id)}" ${d.punto === p.id ? "selected" : ""}>${esc(p.nombre)}</option>`).join("")}</select></label>`;
  const sel = (k, c, o, v, h) => `<label class="campo">${c === "ida" ? "Ida" : "Vuelta"}<div><select data-d="${k}|${c}">${o.map(([x, t]) => `<option value="${x}" ${x === v ? "selected" : ""}>${t}</option>`).join("")}</select>${v === "h" ? `<input type="time" data-d="${k}|${c}h" value="${h || ""}" aria-label="Hora de ${c === "ida" ? "ida" : "vuelta"}">` : ""}</div></label>`;
  return `<header class="cab"><h1>${ajeno ? "Semana de " + esc(nom(id)) : "Mi semana"}</h1>${navSem(l, "mia")}</header>${ajeno ? `<div class="franja">Estás rellenando la semana de ${esc(nom(id))}. <button data-miamia>Volver a la mía</button></div>` : ""}<main class="vista"><div class="fila entre"><span class="est">${sucio ? "Guardando…" : q ? `Te falta${q > 1 ? "n" : ""} ${q} día${q > 1 ? "s" : ""}` : "Semana completa y guardada"}</span><div class="fila"><button class="btn claro" data-copiar>Como la anterior</button><button class="btn claro" data-vacas>Vacaciones</button></div></div>
  ${LET.map((_, k) => { const d = ds[k], x = fecha(mas(l, k)); return `<section class="jorn"><div class="d"><b>${x.getDate()}</b>${DIAS[k]}</div><div class="ops" role="group" aria-label="${DIAS[k]}">${Object.entries(TIPO).map(([t, n]) => `<button data-t="${t}" data-k="${k}" aria-pressed="${d ? d.t === t : t === "no" && f.includes(k)}">${n}</button>`).join("")}</div>
    <div class="res"><span>${d ? esc(frase(d, a)) : f.includes(k) ? "Festivo" : "Sin rellenar"}</span>${d && d.t !== "no" ? `<button data-det="${k}" aria-expanded="${!!abierto[k]}">${abierto[k] ? "Cerrar" : "Cambiar"}</button>` : `<button data-fest="${k}">${f.includes(k) ? "No es festivo" : "Es festivo"}</button>`}</div>
    ${d && abierto[k] && d.t !== "no" ? `<div class="det">${sel(k, "ida", [["n", "A la hora de siempre"], ["h", "A otra hora"], ["f", "Vengo de otro sitio"], ["-", "No voy"]], d.ida.m, d.ida.h)}${sel(k, "vta", [["n", "A la hora de siempre"], ["t", "Por la tarde"], ["h", "A otra hora"], ["f", "Me voy a otro sitio"], ["-", "Me quedo en Lugo"]], d.vta.m, d.vta.h)}
      <label class="campo">Mi coche<select data-d="${k}|coche">${Object.entries(COCHE).map(([v, t]) => `<option value="${v}" ${d.coche === v ? "selected" : ""}>${t}</option>`).join("")}</select></label>${pts(d, k)}
      <label class="campo">Plazas de mi coche<select data-d="${k}|plazas">${["", 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}" ${(d.plazas || "") === n ? "selected" : ""}>${n || (de(id).plazas || 5) + " (siempre)"}</option>`).join("")}</select></label>
      <label class="campo">Nota<input data-d="${k}|nota" maxlength="80" value="${esc(d.nota || "")}" id="nota-${k}"></label></div>` : ""}</section>`; }).join("")}
  ${w.plan && Object.values(Motor.cambiados(w.plan, W(l).act)).some(x => x.includes(id)) ? `<div class="nota"><p>Esta semana ya estaba repartida. Para que cuente el cambio, hay que volver a repartir ese día.</p><button class="btn" data-ir="tabla" data-semtabla="${l}">Ir a la tabla</button></div>` : ""}</main>`;
}
let temp = {};
function anotar(l, id, ds) { const c = l + id; ds = Nucleo.guardias(ds, diasDe(l, id)); borr[c] = ds; pintar(); clearTimeout(temp[c]); temp[c] = setTimeout(() => enviar(l, id), 700); }
async function enviar(l, id) { const c = l + id, ds = borr[c]; if (!ds) return;
  const b = ds.map(d => { if (!d) return null; d = JSON.parse(JSON.stringify(d)); if (d.ida.m === "h" && !d.ida.h) d.ida.h = "06:30"; if (d.vta.m === "h" && !d.vta.h) d.vta.h = "13:00"; return d; });
  try { await D.op("actividad", {lunes: l, id, dias: b}); if (borr[c] === ds) delete borr[c]; } catch (e) { falla(e); if (["red", "kdrive"].includes(e.codigo)) temp[c] = setTimeout(() => enviar(l, id), 8000); else delete borr[c]; } if (document.activeElement && document.activeElement.matches("[id^=nota]")) return; pintar(); }
function poner(k, t) { const id = quienSem || D.yo.id, ds = diasDe(semMia, id).slice(); ds[k] = nuevo(t);
  if (t === "guardia" && k < 4 && (!ds[k + 1] || ["normal", "no"].includes(ds[k + 1].t))) ds[k + 1] = nuevo("saliente");
  if (t !== "guardia" && k < 4 && ds[k + 1] && ds[k + 1].t === "saliente" && diasDe(semMia, id)[k] && diasDe(semMia, id)[k].t === "guardia") ds[k + 1] = null;
  if (t === "otro") abierto[k] = true; anotar(semMia, id, ds); }

/* ---- Tabla ---- */
function celdas(l, id) { const w = W(l), f = fest(l), ds = diasDe(l, id);
  return LET.map((_, k) => { const d = ds[k]; let i, v, txt = "", sin = false;
    if (w.plan) { const a = w.plan.dias[k].ida[id], b = w.plan.dias[k].vta[id]; i = a && {r: a.r, e: a.e}; v = b && {r: b.r, e: b.e}; if (b && b.t) txt = "Tarde"; }
    else if (d) { i = d.ida.m !== "-" ? {r: ""} : null; v = d.vta.m !== "-" ? {r: ""} : null; } else sin = !f.includes(k);
    if (d && d.t === "tarde") txt = "Tarde"; if (d && d.t === "guardia") txt = "Guardia";
    return {i, v, txt, sin, fest: f.includes(k)}; }); }
function vTabla() {
  const l = sem, w = W(l), f = fest(l), hoy = iso(ahora()), q = faltan(l), av = w.plan ? Motor.avisos(w.plan, ctxDe(l)) : [], camb = w.plan ? Motor.cambiados(w.plan, w.act) : {}, ck = Object.keys(camb).map(Number), pers = activas(l);
  const cab = LET.map((x, k) => `<th scope="col" class="${mas(l, k) === hoy ? "hoy" : ""} ${f.includes(k) ? "fes" : ""}"><b>${x}</b>${fecha(mas(l, k)).getDate()}</th>`).join("");
  const filas = pers.map(p => { const c = celdas(l, p.id), fuera = c.every(x => !x.i && !x.v && !x.sin), nada = c.every(x => x.sin || (x.fest && !x.i && !x.v)) && c.some(x => x.sin);
    return `<tr><th scope="row"><button class="quien ${p.id === D.yo.id ? "yo" : ""}" data-ver="${esc(p.id)}"><b>${signo(S().saldos[p.id])}</b><span>${esc(p.nombre)}</span></button></th>${nada ? `<td colspan="5"><button class="cel suave" data-ver="${esc(p.id)}">Sin rellenar</button></td>` : fuera ? `<td colspan="5">${onda("Fuera toda la semana")}</td>` :
      c.map((x, k) => `<td class="${mas(l, k) === hoy ? "hoy" : ""} ${x.fest ? "fes" : ""}"><button class="cel" data-cel="${esc(p.id)}|${k}" aria-label="${esc(p.nombre)}, ${DIAS[k]}">${x.i || x.v ? `<span class="fl">${x.i ? flecha(x.i.r, true, 21, x.i.e) : '<i class="hueco"></i>'}${x.v ? flecha(x.v.r, false, 21, x.v.e) : '<i class="hueco"></i>'}</span>` : x.sin ? '<span class="suave">?</span>' : x.fest ? "" : raya}${x.txt ? `<small>${x.txt}</small>` : ""}</button></td>`).join("")}</tr>`; }).join("");
  const TXT = {plaza: a => `sin plaza ${lista(a.ids.map(nom))}`, lleno: a => `va demasiada gente con ${nom(a.ids[0])}`, olvidado: a => `${nom(a.ids[0])} sube con su coche pero no vuelve conduciendo`, sincoche: a => `${nom(a.ids[0])} vuelve conduciendo, pero no subió con su coche`, enlace: a => `${lista(a.ids.map(nom))} no tiene${a.ids.length > 1 ? "n" : ""} quien ${a.ids.length > 1 ? "los" : "le"} acerque a O Burgo`};
  const abajo = !w.plan ? `<section class="pila">${q.length ? `<div class="nota"><h3>Faltan por rellenar ${q.length}</h3><div class="falt">${q.map(p => `<button data-ver="${esc(p.id)}">${esc(p.nombre)}</button>`).join("")}</div>${D.demo ? '<button class="btn claro" data-ejemplo>Rellenar con un ejemplo</button>' : ""}</div>` : ""}<button class="btn todo" data-repartir>Repartir los coches</button><p class="peq suave">Puede hacerlo cualquiera. ${q.length ? "Los días que falten contarán como que no van." : "Está todo el mundo."}</p></section>`
    : `<section class="pila">${ck.length ? `<div class="nota mal"><h3>Hay cambios desde el reparto</h3><ul>${ck.map(k => `<li>${cap(DIAS[k])}: ${esc(lista(camb[k].map(nom)))}</li>`).join("")}</ul><button class="btn" data-rehacer="${ck.join(",")}">Volver a repartir ${ck.length > 1 ? "esos días" : "el " + DIAS[ck[0]]}</button></div>` : ""}
      ${av.length ? `<div class="nota mal"><h3>Esto no cuadra</h3><ul>${av.map(a => `<li>${cap(DIAS[a.k])}, ${a.leg === "ida" ? "ida" : "vuelta"}: ${esc(TXT[a.tipo](a))}</li>`).join("")}</ul></div>` : ""}<button class="btn todo" data-imagen>Compartir la tabla</button><div class="fila entre"><p class="peq suave">${w.plan.por && de(w.plan.por) ? "Repartida por " + esc(nom(w.plan.por)) + ". " : ""}Toca una casilla para cambiarla.</p><button class="btn rojo" data-deshacer>Deshacer el reparto</button></div></section>`;
  return `<header class="cab"><h1>Tabla</h1>${navSem(l, "sem")}</header><main class="vista"><div><table class="tabla"><thead><tr><th><span class="suave">Cuenta</span></th>${cab}</tr></thead><tbody>${filas}</tbody></table></div><div class="ley"><span>${flecha("c", true, 17)}conduce</span><span>${flecha("a", true, 17)}acompaña</span><span>${flecha("h", true, 17)}otra hora</span><span>${flecha("a", true, 17, 1)}lleva su coche a O Burgo</span></div>${abajo}</main>`;
}
async function repartir(l, libres) { const w = W(l), act = {}; for (const p of activas(l)) act[p.id] = {dias: diasDe(l, p.id)};
  const plan = Motor.resolver({personas: activas(l), act, ajustes: S().ajustes, saldos: saldoAntes(l), previo: libres ? w.plan : null, libres});
  await hacer("plan", {lunes: l, plan, base: w.v || 0}, libres ? "Repartido otra vez" : "Coches repartidos"); }
function ejemplo(l) { let s = 11; const az = () => (s = s * 16807 % 2147483647) / 2147483647, f = fest(l); return faltan(l).map(p => { const ds = [null, null, null, null, null]; for (let k = 0; k < 5; k++) { if (ds[k]) continue; if (f.includes(k)) { ds[k] = nuevo("no"); continue; } const r = az(); ds[k] = nuevo(r < .56 ? "normal" : r < .72 ? "tarde" : r < .8 ? "guardia" : "no"); if (ds[k].t === "guardia" && k < 4) ds[k + 1] = nuevo("saliente"); } return [p.id, ds]; }); }

/* ---- Hojas ---- */
const abrir = h => { hoja.innerHTML = h; if (!hoja.open) hoja.showModal(); }, cerrar = () => hoja.close();
hoja.addEventListener("click", e => { if (e.target === hoja || e.target.closest("[data-cerrar]")) cerrar(); });
function hCasilla(id, k) {
  const l = sem, w = W(l); if (!w.plan) { quienSem = id === D.yo.id ? null : id; semMia = l; vista = "semana"; return pintar(); }
  const d = w.plan.dias[k], grupo = leg => { const x = d[leg][id] || {r: "-"}, con = Object.keys(d[leg]).filter(c => c !== id && d[leg][c].r === "c"), v = x.r === "a" ? "a:" + (x.con || "") : x.r;
    return `<fieldset><legend>${flecha("x", leg === "ida", 18)}${leg === "ida" ? "Ida" : "Vuelta"}</legend><select class="ent" id="rol-${leg}" aria-label="${leg === "ida" ? "Ida" : "Vuelta"}">${[["c", "Conduce"], ...con.map(c => ["a:" + c, "Va con " + nom(c)]), ...(x.r === "a" && !x.con ? [["a:", "Sin plaza"]] : []), ["h", "Con su coche, a otra hora"], ["x", "Por su cuenta"], ["f", leg === "ida" ? "Viene de otro sitio" : "Se va a otro sitio"], ["-", "No va"]].map(([a, t]) => `<option value="${esc(a)}" ${a === v ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></fieldset>`; };
  const e = ["ida", "vta"].some(g => d[g][id] && d[g][id].e);
  abrir(`<form id="f-cas"><h2>${esc(nom(id))}, ${DIAS[k]}</h2>${grupo("ida")}${grupo("vta")}<label class="interr">Lleva su coche hasta O Burgo<input type="checkbox" id="enlace" ${e ? "checked" : ""}></label><button class="btn todo">Guardar</button><div class="fila entre"><button type="button" class="btn claro" data-actividad="${esc(id)}">Cambiar su semana</button><button type="button" class="btn claro" data-cerrar>Cerrar</button></div></form>`);
  $("#f-cas").onsubmit = async ev => { ev.preventDefault(); const p = JSON.parse(JSON.stringify(w.plan)), dd = p.dias[k], ctx = ctxDe(l);
    for (const leg of ["ida", "vta"]) { const v = $("#rol-" + leg).value, x = dd[leg][id] || {}; if (v === "-") delete dd[leg][id]; else { const n = {r: v[0]}; if (v[0] === "a" && v.length > 2) n.con = v.slice(2); if (x.t && "ca".includes(n.r)) n.t = 1; if (x.l) n.l = 1; if (n.r === x.r) for (const c of ["h", "app", "url"]) if (x[c]) n[c] = x[c]; if (n.con && dd[leg][n.con] && !dd[leg][n.con].t) delete n.t; if (n.con && dd[leg][n.con] && dd[leg][n.con].t) n.t = 1; dd[leg][id] = n; }
      for (const q in dd[leg]) { delete dd[leg][q].e; delete dd[leg][q].en; if ((w.plan.dias[k][leg][q] || {}).e && (q !== id)) dd[leg][q].e = 1; } if ($("#enlace").checked && dd[leg][id] && dd[leg][id].r === "a") { for (const q in dd[leg]) delete dd[leg][q].e; dd[leg][id].e = 1; }
      Motor.sentar(dd[leg], k, ctx); }
    if (!$("#enlace").checked && e) ctx.puede = (o => (q, z) => q !== id && o(q, z))(ctx.puede);
    Motor.enlazar(dd, k, ctx); Motor.contar(p); cerrar(); await hacer("plan", {lunes: l, plan: p, base: w.v}, "Cambio guardado"); };
}
function hHora(leg, c) { const x = W(sem).plan.dias[diaV][leg][c], l = sem, k = diaV, ap = appDe(x, c);
  abrir(`<form id="f-hora"><h2>${leg === "ida" ? "Ida" : "Vuelta"} con ${esc(nom(c))}, ${DIAS[k]}</h2><label class="campo">Hora ${leg === "ida" ? "de salida" : "de vuelta"}<input type="time" id="hh" value="${x.h || ""}"></label>
    <fieldset><legend>App para los gastos</legend><div class="ops tres">${[["", "Ninguna"], ...Object.entries(APP)].map(([v, t]) => `<button type="button" data-app="${v}" aria-pressed="${v === ap}">${t}</button>`).join("")}</div></fieldset>
    <div id="c-url" class="pila" ${ap ? "" : "hidden"}><label class="campo">Enlace de este viaje<input id="hu" inputmode="url" autocomplete="off" placeholder="https://…" value="${esc(x.url || "")}"></label>${!window.VISTA && navigator.clipboard && navigator.clipboard.readText ? `<button type="button" class="btn claro" id="hp">Pegar lo copiado</button>` : ""}<p class="peq suave">Vale solo para este viaje. Puedes pegar el mensaje entero que genera la app.</p></div>
    <button class="btn todo">Guardar</button><button type="button" class="btn claro" data-cerrar>Cerrar</button></form>`);
  let el = ap; const marca = v => { el = v; $$("[data-app]", hoja).forEach(z => z.setAttribute("aria-pressed", z.dataset.app === v)); $("#c-url").hidden = !el; };
  $$("[data-app]", hoja).forEach(b => b.onclick = () => marca(b.dataset.app));
  const mira = () => { const u = Nucleo.enlace($("#hu").value), h = u && new URL(u).hostname; if (h && /naiss/.test(h)) marca("naiss"); if (h && /tribbu|hoop/.test(h)) marca("tribbu"); }; $("#hu").oninput = mira;
  if ($("#hp")) $("#hp").onclick = async () => { try { $("#hu").value = Nucleo.enlace(await navigator.clipboard.readText()) || ""; if (!$("#hu").value) aviso("No hay ningún enlace copiado"); mira(); } catch (e) { $("#hu").focus(); } };
  $("#f-hora").onsubmit = async e => { e.preventDefault(); const u = $("#hu").value; if (el && u.trim() && !Nucleo.enlace(u)) return aviso("Ese enlace no vale: tiene que empezar por https://");
    if (await hacer("viaje", {lunes: l, k, leg, id: c, h: $("#hh").value, app: el, url: el ? u : ""}, "Guardado")) cerrar(); }; }
async function hImagen() { const l = sem; try { await Promise.all([document.fonts.load("800 40px Overpass"), document.fonts.load("600 24px Overpass")]); } catch (e) {}
  const cv = imagenSemana({titulo: "Semana del " + titSem(l), dias: LET.map((x, k) => ({l: x, n: fecha(mas(l, k)).getDate(), fest: fest(l).includes(k)})), filas: activas(l).map(p => { const c = celdas(l, p.id); return {nombre: p.nombre, saldo: signo(S().saldos[p.id]), fuera: c.every(x => !x.i && !x.v), cel: c.map(x => ({ida: x.i && x.i.r, vta: x.v && x.v.r, ei: x.i && x.i.e, ev: x.v && x.v.e, txt: x.txt, fest: x.fest}))}; })});
  const blob = await new Promise(r => cv.toBlob(r, "image/png")), url = URL.createObjectURL(blob), file = new File([blob], `hula-bus-${l}.png`, {type: "image/png"}), puede = navigator.canShare && navigator.canShare({files: [file]});
  abrir(`<div><h2>Tabla de la semana</h2><img src="${url}" alt="Tabla de la semana del ${titSem(l)}">${puede ? '<button class="btn todo" id="comp">Enviar por WhatsApp…</button>' : `<p class="suave">Mantén pulsada la imagen (o clic derecho) para copiarla y pegarla en WhatsApp.</p>`}${window.VISTA ? "" : `<a class="btn claro" download="hula-bus-${l}.png" href="${url}" style="text-decoration:none">Descargar</a>`}<button class="btn claro" data-cerrar>Cerrar</button></div>`);
  if (puede) $("#comp").onclick = () => navigator.share({files: [file]}).catch(() => {}); }
function hPersona(id) { const p = id ? de(id) : {nombre: "", punto: "", plazas: 5, conduce: true, activo: true}, med = Math.round(gente().reduce((t, x) => t + S().saldos[x.id], 0) / gente().length);
  abrir(`<form id="f-per"><h2>${id ? esc(p.nombre) : "Añadir a alguien"}</h2><label class="campo">Nombre<input id="pn" maxlength="24" value="${esc(p.nombre)}" required></label><label class="campo">Dónde se le recoge<select id="pp"><option value="">Sin elegir</option>${S().ajustes.puntos.map(x => `<option value="${esc(x.id)}" ${x.id === p.punto ? "selected" : ""}>${esc(x.nombre)}</option>`).join("")}</select></label><label class="campo">Plazas de su coche, contando a quien conduce<select id="pl">${[2, 3, 4, 5, 6, 7, 8, 9].map(n => `<option ${n === p.plazas ? "selected" : ""}>${n}</option>`).join("")}</select></label><label class="campo">App para los gastos cuando conduce<select id="pa"><option value="">Ninguna fija</option>${Object.entries(APP).map(([v, t]) => `<option value="${v}" ${p.app === v ? "selected" : ""}>${t}</option>`).join("")}</select></label><label class="interr">Puede llevar el coche<input type="checkbox" id="pc" ${p.conduce !== false ? "checked" : ""}></label><label class="campo">Cuenta<input id="ps" type="number" inputmode="numeric" value="${id ? S().saldos[id] : med}"></label>${id ? "" : '<p class="peq suave">Empieza con la media del grupo, para que no le toque conducir ni más ni menos que al resto.</p>'}<button class="btn todo">Guardar</button><div class="fila entre">${id ? `<button type="button" class="btn rojo" id="fuera">${p.activo === false ? "Volver a incluir" : "Quitar del grupo"}</button>` : "<span></span>"}<button type="button" class="btn claro" data-cerrar>Cerrar</button></div></form>`);
  $("#f-per").onsubmit = async e => { e.preventDefault(); const c = {nombre: $("#pn").value, punto: $("#pp").value, plazas: +$("#pl").value, app: $("#pa").value, conduce: $("#pc").checked}, s = Math.round(+$("#ps").value); if (!id || s !== S().saldos[id]) c.saldo = s; if (await hacer("persona", {id: id || undefined, cambios: c}, "Guardado")) cerrar(); };
  if (id) $("#fuera").onclick = async ev => { const b = ev.target; if (p.activo !== false && !b.dataset.si) { b.dataset.si = 1; b.textContent = "Pulsa otra vez para quitarlo"; return; } if (await hacer("persona", {id, cambios: {activo: p.activo === false}}, p.activo === false ? "Ya está de vuelta" : "Ya no sale en las semanas nuevas")) cerrar(); }; }
function hPuntos() { let l = S().ajustes.puntos.map(p => ({...p})); const pinta = () => { abrir(`<form id="f-pun"><h2>Puntos de recogida</h2><p class="suave peq">En el orden en que se pasa por ellos camino de Lugo. «Fuera» es para quien sale desde allí y no entra en Coruña.</p>${l.map((p, i) => `<div class="fila" style="flex-wrap:nowrap"><button type="button" class="btn claro" style="padding:8px 12px" data-sube="${i}" aria-label="Subir ${esc(p.nombre)}" ${i ? "" : "disabled"}>↑</button><input class="ent" data-n="${i}" value="${esc(p.nombre)}" maxlength="30" aria-label="Nombre del punto"><label class="fila peq" style="flex-wrap:nowrap;gap:5px"><input type="checkbox" data-f="${i}" ${p.fuera ? "checked" : ""}>Fuera</label></div>`).join("")}<button type="button" class="btn claro" id="mas">Añadir un punto</button><p class="peq suave">Para quitar uno, borra su nombre.</p><button class="btn todo">Guardar</button><button type="button" class="btn claro" data-cerrar>Cerrar</button></form>`);
    $$("[data-n]", hoja).forEach(x => x.oninput = () => l[x.dataset.n].nombre = x.value); $$("[data-f]", hoja).forEach(x => x.onchange = () => l[x.dataset.f].fuera = x.checked); $$("[data-sube]", hoja).forEach(x => x.onclick = () => { const i = +x.dataset.sube; [l[i - 1], l[i]] = [l[i], l[i - 1]]; pinta(); }); $("#mas").onclick = () => { l.push({nombre: ""}); pinta(); };
    $("#f-pun").onsubmit = async e => { e.preventDefault(); if (await hacer("ajustes", {cambios: {puntos: l}}, "Guardado")) cerrar(); }; }; pinta(); }

/* ---- Grupo ---- */
function vGrupo() {
  const s = S().saldos, g = gente().sort((a, b) => s[b.id] - s[a.id]), v = g.map(p => s[p.id]), lo = Math.min(0, ...v), hi = Math.max(1, ...v), R = hi - lo, med = v.reduce((a, b) => a + b, 0) / v.length, X = n => (n - lo) / R * 100, ex = S().personas.filter(p => p.activo === false);
  const OP = {actividad: x => x.de ? `rellenó la semana de ${nom(x.de)}` : "rellenó su semana", plan: () => "repartió o retocó los coches", abrir: () => "deshizo el reparto", persona: x => `cambió los datos de ${nom(x.de)}`, viaje: () => "puso la hora o el enlace de un coche", ajustes: () => "cambió los puntos de recogida", festivos: () => "cambió los festivos"};
  return `<header class="cab"><h1>Grupo</h1><p>A quien está más arriba le toca conducir antes.</p></header><main class="vista"><section><h2>Cuentas</h2><p class="peq suave" style="margin:4px 0 10px">Sube 1 cada trayecto de acompañante y baja 1 cada trayecto con el coche propio. La línea es la media, ${signo(Math.round(med))}.</p>${g.map(p => `<button class="sal" data-persona="${esc(p.id)}"><span>${esc(p.nombre)}</span><div class="pista" style="--m:${X(med)}%"><i style="left:${X(Math.min(0, s[p.id]))}%;width:${Math.max(1, Math.abs(s[p.id]) / R * 100)}%;background:${s[p.id] > med ? "var(--verde)" : "var(--azul)"}"></i></div><b>${signo(s[p.id])}</b></button>`).join("")}</section>
  <section class="pila"><h2>El grupo</h2><p class="suave">Toca un nombre para cambiar dónde se le recoge o su coche. Todos podéis tocar todo.</p><div class="fila"><button class="btn" data-persona="">Añadir a alguien</button><button class="btn claro" data-puntos>Puntos de recogida</button></div>${ex.length ? `<p class="peq suave">Ya no están: ${ex.map(p => `<button data-persona="${esc(p.id)}" style="text-decoration:underline;min-height:36px">${esc(p.nombre)}</button>`).join(", ")}</p>` : ""}</section>
  ${S().registro.length ? `<section class="pila" style="gap:6px"><h2>Últimos cambios</h2>${S().registro.slice(0, 8).map(x => `<p class="peq"><b>${esc(nom(x.id))}</b> ${esc((OP[x.op] || (() => x.op))(x))} <span class="suave">· ${new Date(x.t).toLocaleString("es-ES", {weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit"})}</span></p>`).join("")}</section>` : ""}
  <section class="pila"><h2>Este móvil</h2><p class="suave">Has entrado como ${esc(D.yo.nombre)}.</p><div class="fila"><button class="btn claro" data-salir>Cambiar de persona</button>${window.VISTA ? "" : '<button class="btn claro" data-copia>Guardar una copia</button>'}${D.demo ? '<button class="btn claro" data-cero>Empezar la prueba de nuevo</button>' : ""}</div></section></main>`;
}

/* ---- Pulsaciones ---- */
app.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if ("ir" in d) { if (d.semmia) semMia = d.semmia; if (d.semtabla) sem = d.semtabla; if (d.ir === "semana" && !d.semmia) quienSem = null; vista = d.ir; pintar(); scrollTo(0, 0); }
  else if (d.sem) { const [k, n] = d.sem.split("|"); if (k === "mia") { semMia = mas(semMia, +n); abierto = {}; } else sem = mas(sem, +n); pintar(); }
  else if (d.dia) { diaV = +d.dia; pintar(); }
  else if (d.t) poner(+d.k, d.t);
  else if (d.det) { abierto[d.det] = !abierto[d.det]; pintar(); }
  else if (d.fest) { const f = fest(semMia), k = +d.fest; hacer("festivos", {lunes: semMia, dias: f.includes(k) ? f.filter(x => x !== k) : [...f, k]}); }
  else if ("copiar" in d) { const id = quienSem || D.yo.id, a = diasDe(mas(semMia, -7), id); if (!a.some(Boolean)) return aviso("La semana anterior está vacía"); const f = fest(semMia); anotar(semMia, id, a.map((x, k) => f.includes(k) ? nuevo("no") : x && JSON.parse(JSON.stringify(x)))); }
  else if ("vacas" in d) anotar(semMia, quienSem || D.yo.id, LET.map(() => nuevo("no")));
  else if ("miamia" in d) { quienSem = null; pintar(); }
  else if (d.ver) { quienSem = d.ver === D.yo.id ? null : d.ver; semMia = sem; abierto = {}; vista = "semana"; pintar(); scrollTo(0, 0); }
  else if (d.cel) { const [id, k] = d.cel.split("|"); hCasilla(id, +k); }
  else if ("repartir" in d) { b.disabled = true; b.textContent = "Repartiendo…"; setTimeout(() => repartir(sem), 30); }
  else if (d.rehacer) { b.disabled = true; setTimeout(() => repartir(sem, d.rehacer.split(",").map(Number)), 30); }
  else if ("deshacer" in d) { if (!d.si) { b.dataset.si = 1; b.textContent = "Pulsa otra vez para deshacerlo"; return; } hacer("plan", {lunes: sem, plan: null, base: W(sem).v}, "Reparto deshecho"); }
  else if ("imagen" in d) hImagen();
  else if ("ejemplo" in d) { for (const [id, ds] of ejemplo(sem)) await D.op("actividad", {lunes: sem, id, dias: ds}); pintar(); }
  else if (d.hora) { const [leg, c] = d.hora.split("|"); hHora(leg, c); }
  else if ("resumen" in d) { try { await navigator.clipboard.writeText(resumen()); aviso("Copiado. Pégalo en el grupo de WhatsApp."); } catch (x) { abrir(`<div><h2>Resumen del día</h2><textarea class="ent" rows="10" readonly>${esc(resumen())}</textarea><button class="btn claro" data-cerrar>Cerrar</button></div>`); } }
  else if ("persona" in d) hPersona(d.persona); else if ("puntos" in d) hPuntos();
  else if ("salir" in d) { D.salir(); ent.paso = "clave"; vista = "viaje"; semMia = null; pintar(); } else if ("cero" in d) D.empezarDeCero();
  else if ("copia" in d) { try { const c = await D.copia(), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(c)], {type: "application/json"})); a.download = `hula-bus-copia-${iso(ahora())}.json`; a.click(); } catch (x) { falla(x); } }
});
hoja.addEventListener("click", e => { const b = e.target.closest("[data-actividad]"); if (b) { cerrar(); quienSem = b.dataset.actividad === D.yo.id ? null : b.dataset.actividad; semMia = sem; abierto = {}; vista = "semana"; pintar(); scrollTo(0, 0); } });
app.addEventListener("change", e => { const x = e.target; if (!x.dataset.d) return; const [k, c] = x.dataset.d.split("|"), id = quienSem || D.yo.id, ds = diasDe(semMia, id).slice(), d = JSON.parse(JSON.stringify(ds[k]));
  if (c === "ida" || c === "vta") { d[c] = {m: x.value}; if (x.value === "h") d[c].h = c === "ida" ? "06:30" : "13:00"; } else if (c === "idah") d.ida.h = x.value || "06:30"; else if (c === "vtah") d.vta.h = x.value || "13:00"; else if (c === "plazas") { if (x.value) d.plazas = +x.value; else delete d.plazas; } else if (x.value) d[c] = x.value.trim(); else delete d[c];
  ds[k] = d; anotar(semMia, id, ds); });

/* ---- Arranque y puesta al día ---- */
D.cuandoLento(si => { if (si) { $("#aviso").innerHTML = "<div>Despertando el servidor. La primera vez del día puede tardar un minuto…</div>"; clearTimeout(aviso.t); } else if ($("#aviso").textContent.startsWith("Despertando")) $("#aviso").innerHTML = ""; });
const tocando = () => hoja.open || guardando || (document.activeElement && document.activeElement.matches("input,select,textarea"));
async function alDia(primera) { if (document.hidden || !D.dentro()) return; try { if (await D.traer() && (primera || !tocando())) pintar(); } catch (e) { if (primera || e.codigo === "sesion") falla(e); } }
D.iniciar(); pintar(); alDia(true); setInterval(alDia, 15000); document.addEventListener("visibilitychange", () => alDia());
if ("serviceWorker" in navigator && !window.VISTA && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
