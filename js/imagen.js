/* HULA Bus · Dibuja la tabla de la semana como imagen, para mandarla por WhatsApp */
function imagenSemana({titulo, dias, filas}) {
  const A = 1080, c0 = 330, cw = (A - c0 - 30) / 5, alto = 104, y0 = 214, H = y0 + filas.length * alto + 84, c = document.createElement("canvas"); c.width = A; c.height = H;
  const x = c.getContext("2d"), F = (p, n) => x.font = `${p} ${n}px Overpass, "Trebuchet MS", sans-serif`, C = {c: "#1560d4", a: "#15803f", h: "#eba300", x: "#7a8aa0", f: "#7a8aa0"};
  x.fillStyle = "#fff"; x.fillRect(0, 0, A, H); x.fillStyle = "#143a6b"; x.fillRect(0, 0, A, 116); x.fillStyle = "#fff"; x.textBaseline = "middle"; F(800, 46); x.fillText("HULA Bus", 34, 60); F(650, 34); x.textAlign = "right"; x.fillText(titulo, A - 34, 60);
  const flecha = (cx, cy, r, sube, e) => { if (e) { x.strokeStyle = C.a; x.lineWidth = 3.5; x.beginPath(); x.ellipse(cx, cy, 22, 33, 0, 0, 7); x.stroke(); } x.save(); x.translate(cx, cy); if (!sube) x.rotate(Math.PI); if (e) x.scale(.72, .72); x.fillStyle = C[r]; x.beginPath(); for (const [i, p] of [[0, -26], [18, 0], [6, 0], [6, 26], [-6, 26], [-6, 0], [-18, 0]].entries()) i ? x.lineTo(...p) : x.moveTo(...p); x.fill(); x.restore(); };
  x.textAlign = "center"; dias.forEach((d, k) => { const cx = c0 + cw * (k + .5); if (d.fest) { x.fillStyle = "#eef2f7"; x.fillRect(c0 + cw * k, 116, cw, H - 200); } x.fillStyle = "#0f2440"; F(800, 40); x.fillText(d.l, cx, 156); x.fillStyle = "#52657d"; F(600, 25); x.fillText(d.fest ? "festivo" : d.n, cx, 192); });
  filas.forEach((f, i) => { const y = y0 + i * alto, my = y + alto / 2; x.strokeStyle = "#cbd6e4"; x.lineWidth = 2; x.beginPath(); x.moveTo(20, y); x.lineTo(A - 20, y); x.stroke();
    x.textAlign = "right"; x.fillStyle = "#0f2440"; F(800, 34); x.fillText(f.saldo, 104, my + 2); x.textAlign = "left"; F(650, 34); x.fillText(f.nombre, 124, my + 2, c0 - 134);
    if (f.fuera) { x.strokeStyle = "#c8322b"; x.lineWidth = 4; x.beginPath(); for (let q = 0; q <= 120; q++) { const px = c0 + 40 + (cw * 5 - 80) * q / 120, py = my + Math.sin(q / 6) * 9; q ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); return; }
    f.cel.forEach((e, k) => { const cx = c0 + cw * (k + .5), dy = e.txt ? -13 : 0; if (!e.ida && !e.vta && !e.fest) { x.strokeStyle = "#c8322b"; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 15, my + 15); x.lineTo(cx + 15, my - 15); x.stroke(); }
      if (e.ida) flecha(cx - 24, my + dy, e.ida, true, e.ei); if (e.vta) flecha(cx + 24, my + dy, e.vta, false, e.ev); if (e.txt) { x.fillStyle = "#c8322b"; x.textAlign = "center"; F(650, 24); x.fillText(e.txt, cx, my + 32, cw - 6); } }); });
  x.strokeStyle = "#cbd6e4"; x.lineWidth = 2; for (let k = 0; k <= 5; k++) { x.beginPath(); x.moveTo(c0 + cw * k, 124); x.lineTo(c0 + cw * k, H - 84); x.stroke(); } x.beginPath(); x.moveTo(20, H - 84); x.lineTo(A - 20, H - 84); x.stroke();
  x.textAlign = "left"; F(600, 24); let lx = 60; for (const [r, t] of [["c", "conduce"], ["a", "acompañante"], ["h", "otra hora"], ["e", "su coche a O Burgo"]]) { flecha(lx, H - 42, r === "e" ? "a" : r, true, r === "e"); x.fillStyle = "#52657d"; x.fillText(t, lx + 28, H - 40); lx += x.measureText(t).width + 74; }
  return c;
}
