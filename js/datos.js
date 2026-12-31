/* HULA Bus · Datos: habla con el servidor o, sin él, usa el mismo núcleo en el navegador (modo de prueba) */
const Datos = (() => {
  const URL_ = ((window.COCHE && window.COCHE.servidor) || "").trim().replace(/\/+$/, ""), demo = !URL_, K = demo ? "hulabus-prueba" : "hulabus";
  const lee = k => { try { return JSON.parse(localStorage.getItem(K + k)); } catch (e) { return null; } };
  const pon = (k, v) => { try { v == null ? localStorage.removeItem(K + k) : localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) {} };
  let ses = lee("-sesion"), local = null, lento = () => {};
  const D = {demo, estado: null, get yo() { return D.estado && ses && D.estado.personas.find(p => p.id === ses.id); }, cuandoLento(f) { lento = f; }};

  async function pedir(d) {
    const t = setTimeout(() => lento(true), 3500);
    try {
      let r; try { r = await fetch(URL_ + "/coche", {method: "POST", headers: {"Content-Type": "application/json", ...(ses ? {Authorization: "Bearer " + ses.token} : {})}, body: JSON.stringify(d)}); }
      catch (e) { throw {codigo: "red", texto: "Sin conexión con el servidor"}; }
      const j = await r.json().catch(() => ({error: "red"}));
      if (r.ok) return j;
      if (j.error === "sesion") { ses = null; pon("-sesion", null); D.estado = null; }
      throw {codigo: j.error, texto: j.texto || {origen: "Este servidor solo admite la web oficial de la app (variable ORIGEN en Render)", kdrive: "El servidor no ha podido guardar en kDrive. Prueba otra vez.", sesion: "Vuelve a entrar con la contraseña del grupo", red: "El servidor no contesta"}[j.error] || "No se ha podido hacer"};
    } finally { clearTimeout(t); lento(false); }
  }
  const arregla = e => { for (const l in e.semanas) for (const a of Object.values(e.semanas[l].act || {})) a.dias = Nucleo.guardias(a.dias); return e; }; // guardias seguidas ya guardadas
  const poner = e => { const {hecho, ...x} = e; D.estado = arregla(x); if (!demo) pon("-estado", x); };
  const guardarLocal = () => { pon("-datos", local); poner(Nucleo.publico(local)); };

  D.iniciar = () => {
    if (demo) { local = lee("-datos"); if (!local || !local.personas || local.base !== EJEMPLO.base) { local = Nucleo.importar(JSON.parse(JSON.stringify(EJEMPLO))); local.base = EJEMPLO.base; ses = EJEMPLO.yo ? {id: EJEMPLO.yo} : null; } D.nombres = local.personas; if (ses) poner(Nucleo.publico(local)); }
    else if (ses) { const e = lee("-estado"); if (e) D.estado = arregla(e); }
  };
  D.dentro = () => !!ses;
  D.traer = async () => { if (demo || !ses) return false; const r = await pedir({op: "estado", rev: D.estado && D.estado.rev}); if (r.igual) return false; poner(r); return true; };
  D.hola = clave => pedir({op: "hola", clave});
  D.crear = (clave, x) => pedir({op: "crear", clave, ...x});
  D.entrar = async (clave, id) => {
    if (demo) { ses = {id}; pon("-sesion", ses); return poner(Nucleo.publico(local)); }
    const r = await pedir({op: "entrar", clave, id}); ses = {id: r.id, token: r.token}; pon("-sesion", ses); pon("-clave", clave); await D.traer();
  };
  D.clave = () => lee("-clave") || "";
  D.salir = () => { ses = null; pon("-sesion", null); if (!demo) { D.estado = null; pon("-estado", null); } };
  D.op = async (op, d) => {
    if (demo) { const b = JSON.parse(JSON.stringify(local)); try { const r = Nucleo.aplicar(b, op, d, b.personas.find(p => p.id === ses.id)); local = b; guardarLocal(); return r; } catch (e) { throw {codigo: e.codigo, texto: e.message}; } }
    const r = await pedir({op, ...d}); if (!D.estado || r.rev >= D.estado.rev) poner(r); return r.hecho;
  };
  D.copia = async () => demo ? local : (await pedir({op: "copia"})).copia;
  D.empezarDeCero = () => { pon("-datos", null); pon("-sesion", null); location.reload(); };
  return D;
})();
