/* ═══════════════════════════════════════════════════════════════════
   DESENHOS — cada desenho é uma "cena" de primitivas em METROS (y para
   cima, como no AutoCAD). A mesma cena vira SVG (tela) e DXF/DWG.
   ═══════════════════════════════════════════════════════════════════ */
const LAY = {
  PAREDE: [7, '#2b2b2b', 0.6], CORTE: [7, '#1a1a1a', 0.9], ABERTURA: [4, '#1f6f9f', 0.5], PISO: [9, '#bbbbbb', 0.2],
  TEXTO: [7, '#14202e', 0], COTA: [1, '#b42318', 0.35], MOBILIA: [8, '#8a8f98', 0.35], EIXO: [1, '#c2410c', 0.4],
  TERRENO: [3, '#2f7d32', 0.6], RUA: [8, '#6b7280', 0.5], ESGOTO: [5, '#0f5fa8', 0.6], TELHADO: [30, '#a24a1f', 0.6],
  ESTRUTURA: [8, '#555555', 0.5], SOLO: [33, '#8a6a4a', 0.4], VIDRO: [4, '#5fa8d3', 0.4], CARIMBO: [7, '#14202e', 0.5], FACHADA: [7, '#3a3a3a', 0.5]
};
function cena(tf) {
  const E = [];
  tf = tf || cena.tfPadrao || 1;
  const c = {
    E, tf, esc: 50 * tf,
    L(x1, y1, x2, y2, l, o) { E.push(Object.assign({ t: 'L', x1, y1, x2, y2, l }, o || {})); },
    P(pts, cl, l, o) { E.push(Object.assign({ t: 'P', pts, c: !!cl, l }, o || {})); },
    R(x, y, w, h, l, o) { c.P([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], 1, l, o); },
    T(x, y, txt, h, l, o) { E.push(Object.assign({ t: 'T', x, y, txt: String(txt), h: h * tf, l, ang: 0, al: 'm' }, o || {})); },
    C(x, y, r, l, o) { E.push(Object.assign({ t: 'C', x, y, r, l }, o || {})); },
    A(x, y, r, a0, a1, l, o) { E.push(Object.assign({ t: 'A', x, y, r, a0, a1, l }, o || {})); },
    cota(x1, y1, x2, y2, off, txt, o) {
      o = o || {};
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L, ny = dx / L;
      const a1 = [x1 + nx * off, y1 + ny * off], a2 = [x2 + nx * off, y2 + ny * off];
      const s = Math.sign(off) || 1, ext = 0.12 * tf * s;
      c.L(x1 + nx * (off * 0.15), y1 + ny * (off * 0.15), a1[0] + nx * ext, a1[1] + ny * ext, 'COTA');
      c.L(x2 + nx * (off * 0.15), y2 + ny * (off * 0.15), a2[0] + nx * ext, a2[1] + ny * ext, 'COTA');
      c.L(a1[0], a1[1], a2[0], a2[1], 'COTA');
      const tk = 0.09 * tf;
      [a1, a2].forEach(p => c.L(p[0] - (dx / L + nx) * tk, p[1] - (dy / L + ny) * tk, p[0] + (dx / L + nx) * tk, p[1] + (dy / L + ny) * tk, 'COTA'));
      let ang = Math.atan2(dy, dx) * 180 / Math.PI; if (ang > 90.1 || ang < -89.9) ang += 180;
      const h = o.h || 0.16;
      c.T((a1[0] + a2[0]) / 2 + nx * h * tf * 0.75 * s, (a1[1] + a2[1]) / 2 + ny * h * tf * 0.75 * s, txt == null ? nf(L) : txt, h, 'COTA', { ang, al: 'm', vm: 1 });
    },
    bbox() {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      const ad = (x, y) => { if (!isFinite(x) || !isFinite(y)) return; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
      E.forEach(o => {
        if (o.t === 'L') { ad(o.x1, o.y1); ad(o.x2, o.y2); }
        else if (o.t === 'P') o.pts.forEach(p => ad(p[0], p[1]));
        else if (o.t === 'C' || o.t === 'A') { ad(o.x - o.r, o.y - o.r); ad(o.x + o.r, o.y + o.r); }
        else if (o.t === 'T') { const w = o.txt.length * o.h * 0.55; ad(o.x - w / 2, o.y - o.h); ad(o.x + w / 2, o.y + o.h); }
      });
      return { x0, y0, x1, y1 };
    },
    escala(f) {
      E.forEach(o => {
        if (o.t === 'L') { o.x1 *= f; o.x2 *= f; o.y1 *= f; o.y2 *= f; }
        else if (o.t === 'P') o.pts = o.pts.map(p => [p[0] * f, p[1] * f]);
        else { o.x *= f; o.y *= f; if (o.r) o.r *= f; if (o.h) o.h *= f; }
      });
      return c;
    },
    mover(dx, dy) {
      E.forEach(o => {
        if (o.t === 'L') { o.x1 += dx; o.x2 += dx; o.y1 += dy; o.y2 += dy; }
        else if (o.t === 'P') o.pts = o.pts.map(p => [p[0] + dx, p[1] + dy]);
        else { o.x += dx; o.y += dy; }
      });
      return c;
    }
  };
  return c;
}
const TIPOS_RES = RES.TIPOS;
function nf(v, d) { d = d == null ? 2 : d; return (+v).toFixed(d).replace('.', ','); }
function esc(s) { return String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
function clareia(hex, f) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#f4f1ea';
  const n = parseInt(m[1], 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  r = Math.round(r + (255 - r) * f); g = Math.round(g + (255 - g) * f); b = Math.round(b + (255 - b) * f);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

/* ── cena → SVG ── */
function svgDe(C, op) {
  op = op || {};
  const b = C.bbox(), pad = op.pad == null ? 0.8 : op.pad;
  const x0 = b.x0 - pad, y1 = b.y1 + pad, W = (b.x1 - b.x0) + 2 * pad, H = (b.y1 - b.y0) + 2 * pad;
  const s = 40;
  const X = x => ((x - x0) * s).toFixed(1), Y = y => ((y1 - y) * s).toFixed(1);
  let out = '';
  const st = (o, fillDef) => {
    const L = LAY[o.l] || LAY.TEXTO;
    const cor = o.cor || L[1];
    const sw = (o.sw != null ? o.sw : L[2]) * 1.6;
    const fill = o.fill || fillDef || 'none';
    return `stroke="${o.semLinha ? 'none' : cor}" stroke-width="${sw}" fill="${fill}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}${o.op ? ` fill-opacity="${o.op}"` : ''}`;
  };
  C.E.forEach(o => {
    const data = o.id ? ` data-id="${esc(o.id)}"` : '';
    if (o.t === 'L') out += `<line x1="${X(o.x1)}" y1="${Y(o.y1)}" x2="${X(o.x2)}" y2="${Y(o.y2)}" ${st(o)}${data}/>`;
    else if (o.t === 'P') out += `<${o.c ? 'polygon' : 'polyline'} points="${o.pts.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" ${st(o)}${data}/>`;
    else if (o.t === 'C') out += `<circle cx="${X(o.x)}" cy="${Y(o.y)}" r="${(o.r * s).toFixed(1)}" ${st(o)}${data}/>`;
    else if (o.t === 'A') {
      const a0 = o.a0 * Math.PI / 180, a1 = o.a1 * Math.PI / 180;
      const p0 = [o.x + o.r * Math.cos(a0), o.y + o.r * Math.sin(a0)], p1 = [o.x + o.r * Math.cos(a1), o.y + o.r * Math.sin(a1)];
      let da = o.a1 - o.a0; while (da < 0) da += 360;
      out += `<path d="M${X(p0[0])},${Y(p0[1])} A${(o.r * s).toFixed(1)},${(o.r * s).toFixed(1)} 0 ${da > 180 ? 1 : 0} 0 ${X(p1[0])},${Y(p1[1])}" ${st(o)}/>`;
    } else if (o.t === 'T') {
      const L = LAY[o.l] || LAY.TEXTO;
      const anc = o.al === 'e' ? 'end' : (o.al === 's' ? 'start' : 'middle');
      const fs = (o.h * s).toFixed(1);
      out += `<text x="${X(o.x)}" y="${Y(o.y)}" font-size="${fs}" text-anchor="${anc}" ${o.vm ? 'dominant-baseline="central"' : ''} fill="${o.cor || L[1]}" font-family="Arial,Helvetica,sans-serif"${o.b ? ' font-weight="700"' : ''}${o.ang ? ` transform="rotate(${(-o.ang).toFixed(1)} ${X(o.x)} ${Y(o.y)})"` : ''}${data}>${esc(o.txt)}</text>`;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${(W * s).toFixed(0)} ${(H * s).toFixed(0)}" data-x0="${x0}" data-y1="${y1}" data-s="${s}" ${op.attr || ''}>${op.fundo === false ? '' : `<rect width="100%" height="100%" fill="#ffffff"/>`}${out}</svg>`;
}

/* ═════════ PLANTA BAIXA ═════════ */
function moveis(C, r, u0) {
  const x = r.x, y = r.y, w = r.w, h = r.h, M = 'MOBILIA';
  const cx = x + w / 2, cy = y + h / 2;
  const box = (bx, by, bw, bh) => C.R(bx, by, bw, bh, M);
  if (r.t === 'quarto' || r.t === 'suite') {
    const cam = r.t === 'suite' || Math.min(w, h) > 2.8 ? [1.60, 2.00] : [0.90, 1.90];
    const bw = cam[0], bh = cam[1];
    if (w >= h) { box(cx - bw / 2, y + h - 0.12 - bh, bw, bh); box(cx - bw / 2 + 0.1, y + h - 0.12 - 0.4, bw - 0.2, 0.32); }
    else { box(x + 0.12, cy - bw / 2, bh, bw); box(x + 0.12 + 0.08, cy - bw / 2 + 0.1, 0.32, bw - 0.2); }
    if (Math.max(w, h) > 2.9) box(x + 0.12, y + 0.12, Math.min(1.6, w - 0.4), 0.55);
  } else if (r.t === 'sala') {
    const sw = Math.min(2.2, w - 0.6); box(cx - sw / 2, y + h - 0.95, sw, 0.85); box(cx - 0.45, y + h - 1.9, 0.9, 0.5);
  } else if (r.t === 'jantar') {
    const tw = Math.min(1.6, w - 1.2), th = 0.9; box(cx - tw / 2, cy - th / 2, tw, th);
    for (let i = 0; i < 2; i++) { C.C(cx - tw / 4 + i * tw / 2, cy - th / 2 - 0.25, 0.18, M); C.C(cx - tw / 4 + i * tw / 2, cy + th / 2 + 0.25, 0.18, M); }
  } else if (r.t === 'cozinha') {
    const L = Math.min(Math.max(w, h) - 0.4, 2.6);
    if (w >= h) { box(x + 0.1, y + h - 0.7, L, 0.6); C.C(x + 0.5, y + h - 0.4, 0.15, M); C.R(x + 1.1, y + h - 0.6, 0.5, 0.4, M); }
    else { box(x + w - 0.7, y + 0.1, 0.6, L); C.R(x + w - 0.6, y + 0.9, 0.4, 0.5, M); }
  } else if (r.t === 'servico') { box(x + w - 0.7, y + h - 0.65, 0.6, 0.55); box(x + 0.1, y + h - 0.7, 0.6, 0.6); C.C(x + 0.4, y + h - 0.4, 0.22, M); }
  else if (TIPOS_RES[r.t] && TIPOS_RES[r.t].wc) {
    const vx = x + w - 0.45, vy = y + h - 0.35; C.R(vx - 0.18, vy, 0.36, 0.2, M); C.P([[vx - 0.18, vy], [vx + 0.18, vy], [vx + 0.15, vy - 0.45], [vx - 0.15, vy - 0.45]], 1, M);
    C.R(x + 0.1, y + h - 0.5, 0.5, 0.4, M); C.C(x + 0.35, y + h - 0.3, 0.12, M);
    if (r.t !== 'lavabo' && r.t !== 'wcLoja' && h > 1.9) { C.R(x + 0.08, y + 0.08, Math.min(0.9, w - 0.16), 0.9, M, { dash: '4 3' }); }
  } else if (r.t === 'garagem' || (r.t === 'pilotis' && w > 3)) {
    const n = r.t === 'pilotis' ? Math.max(1, Math.floor(w / 2.6)) : 1;
    for (let i = 0; i < n; i++) { const vx = x + (w / n) * i + (w / n - 1.8) / 2; C.P([[vx, y + 0.4], [vx + 1.8, y + 0.4], [vx + 1.8, y + 4.3], [vx + 1.2, y + 4.6], [vx + 0.6, y + 4.6], [vx, y + 4.3]], 1, M); }
  }
}
function desenhaEscada(C, r) {
  const e = r.esc || { n: 16, tipo: 'reta' };
  const x = r.x, y = r.y, w = r.w, h = r.h;
  if (e.tipo === 'U' || w > 2) {
    const meio = x + w / 2, n1 = Math.ceil(e.n / 2), p = e.p || 0.28;
    C.L(meio, y + 0.1, meio, y + h - 1.2, 'ESTRUTURA');
    for (let i = 0; i <= n1; i++) { const yy = y + 0.1 + i * p; if (yy > y + h - 1.2) break; C.L(x + 0.08, yy, meio - 0.05, yy, 'ESTRUTURA'); C.L(meio + 0.05, yy, x + w - 0.08, yy, 'ESTRUTURA'); }
    C.L(x + w * 0.25, y + 0.3, x + w * 0.25, y + h - 1.0, 'EIXO'); C.L(x + w * 0.25, y + h - 1.0, x + w * 0.75, y + h - 1.0, 'EIXO'); C.L(x + w * 0.75, y + h - 1.0, x + w * 0.75, y + 0.3, 'EIXO');
    C.T(x + w * 0.25, y + 0.15, 'SOBE', 0.14, 'TEXTO');
  } else {
    const p = e.p || 0.28, n = Math.min(e.n || 16, Math.floor((h - 0.2) / p));
    for (let i = 0; i <= n; i++) C.L(x + 0.05, y + 0.1 + i * p, x + w - 0.05, y + 0.1 + i * p, 'ESTRUTURA');
    C.L(x + w / 2, y + 0.25, x + w / 2, y + 0.1 + n * p, 'EIXO');
    C.L(x + w / 2, y + 0.1 + n * p, x + w / 2 - 0.12, y + n * p - 0.1, 'EIXO'); C.L(x + w / 2, y + 0.1 + n * p, x + w / 2 + 0.12, y + n * p - 0.1, 'EIXO');
    C.T(x + w / 2, y + 0.12, 'SOBE', 0.13, 'TEXTO', { cor: '#c2410c' });
  }
}
/* pedaços de uma parede sem os vãos */
function pedacos(s) {
  const ini = s.a - s.e / 2, fim = s.b + s.e / 2;
  const vs = s.ab.map(a => [a.c - a.w / 2, a.c + a.w / 2]).sort((p, q) => p[0] - q[0]);
  const L = []; let x = ini;
  vs.forEach(v => { if (v[0] > x + 1e-6) L.push([x, v[0]]); x = Math.max(x, v[1]); });
  if (fim > x + 1e-6) L.push([x, fim]);
  return L;
}
function retaParede(s, a, b, off0, off1) {
  /* retângulo de a→b ao longo do eixo, de off0 a off1 em volta da linha c */
  if (s.o === 'h') return [[a, s.c + off0], [b, s.c + off0], [b, s.c + off1], [a, s.c + off1]];
  return [[s.c + off0, a], [s.c + off0, b], [s.c + off1, b], [s.c + off1, a]];
}
function plantaCena(P, R, k, op) {
  op = op || {};
  const d = R.pav[k]; const C = cena();
  if (!d) return C;
  const vis = P.vis || {};
  const eInt = +P.estr.eInt || 0.15;
  /* pisos */
  d.rooms.forEach(r => {
    const ac = RES.acabDe(P, r);
    const cor = r.t === 'poco' ? '#e8f2f8' : (r.aberto ? clareia(ac.corPiso, 0.75) : clareia(ac.corPiso, 0.6));
    C.R(r.x, r.y, r.w, r.h, 'PISO', { fill: cor, semLinha: 1, id: 'r:' + r.id });
  });
  /* paredes */
  d.segs.forEach(s => {
    if (s.tipo !== 'int' && s.tipo !== 'ext') return;
    pedacos(s).forEach(([a, b]) => C.P(retaParede(s, a, b, -s.e / 2, s.e / 2), 1, 'PAREDE', { fill: '#3a3a3a', sw: 0.2 }));
  });
  /* ambientes abertos: contorno fino */
  d.rooms.filter(r => r.aberto).forEach(r => C.R(r.x, r.y, r.w, r.h, 'PISO', { dash: '6 4', sw: 0.5, cor: '#9a9a9a' }));
  /* aberturas */
  d.ab.forEach(a => {
    const s = d.segs[a.s]; if (!s) return;
    const a0 = a.c - a.w / 2, a1 = a.c + a.w / 2, e = s.e;
    const pt = (u, v) => s.o === 'h' ? [u, s.c + v] : [s.c + v, u];
    if (a.tipo === 'janela' || a.tipo === 'portajanela') {
      [-e / 2, 0, e / 2].forEach(v => { const p = pt(a0, v), q = pt(a1, v); C.L(p[0], p[1], q[0], q[1], a.tipo === 'janela' ? 'ABERTURA' : 'VIDRO'); });
      [a0, a1].forEach(u => { const p = pt(u, -e / 2), q = pt(u, e / 2); C.L(p[0], p[1], q[0], q[1], 'ABERTURA'); });
      if (a.tipo === 'portajanela') { const p = pt(a.c, -e / 2), q = pt(a.c, e / 2); C.L(p[0], p[1], q[0], q[1], 'ABERTURA'); }
    } else if (a.tipo === 'porta') {
      const lado = a.abre ? (s.P === a.abre ? 1 : -1) : 1;
      const dob = pt(a0, lado * e / 2);
      const ponta = s.o === 'h' ? [dob[0], dob[1] + lado * a.w] : [dob[0] + lado * a.w, dob[1]];
      C.L(dob[0], dob[1], ponta[0], ponta[1], 'ABERTURA', { sw: 0.7 });
      const fim = pt(a1, lado * e / 2);
      let ang0, ang1;
      if (s.o === 'h') { ang0 = 0; ang1 = lado > 0 ? 90 : -90; } else { ang0 = lado > 0 ? 0 : 180; ang1 = 90; }
      /* arco do giro: do batente (fim) até a ponta da folha */
      const A0 = Math.atan2(fim[1] - dob[1], fim[0] - dob[0]) * 180 / Math.PI, A1 = Math.atan2(ponta[1] - dob[1], ponta[0] - dob[0]) * 180 / Math.PI;
      let da = A1 - A0; while (da > 180) da -= 360; while (da < -180) da += 360;
      if (da > 0) C.A(dob[0], dob[1], a.w, A0, A1, 'ABERTURA', { sw: 0.3, dash: '3 3' }); else C.A(dob[0], dob[1], a.w, A1, A0, 'ABERTURA', { sw: 0.3, dash: '3 3' });
      void ang0; void ang1;
    }
    if (vis.cotas !== false && a.tipo !== 'vao') {
      const lab = a.cod ? a.cod : a.tipo === 'janela' ? 'J ' + nf(a.w, 2) + '×' + nf(a.h, 2) + '/' + nf(a.peit, 2) : (a.tipo === 'portajanela' ? 'PJ ' + nf(a.w, 2) + '×' + nf(a.h, 2) : 'P ' + nf(a.w, 2) + '×' + nf(a.h, 2));
      const lado = (s.P && !s.N) ? -1 : (s.N && !s.P ? 1 : 1);
      const p = pt(a.c, lado * (e / 2 + 0.16));
      C.T(p[0], p[1], lab, 0.1, 'ABERTURA', { ang: s.o === 'v' ? 90 : 0, vm: 1 });
    }
  });
  /* escadas e elevador */
  d.rooms.forEach(r => {
    if (r.t === 'escada') desenhaEscada(C, r);
    if (r.t === 'elevador') { C.L(r.x + 0.1, r.y + 0.1, r.x + r.w - 0.1, r.y + r.h - 0.1, 'ESTRUTURA'); C.L(r.x + 0.1, r.y + r.h - 0.1, r.x + r.w - 0.1, r.y + 0.1, 'ESTRUTURA'); }
  });
  if (vis.moveis !== false) d.rooms.forEach(r => moveis(C, r));
  /* nomes */
  if (vis.nomes !== false) d.rooms.forEach(r => {
    if (r.t === 'poco' && r.w < 1) return;
    const u = RES.util(r, { eInt });
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const hT = Math.max(0.12, Math.min(0.2, r.w / 10));
    const ac = RES.acabDe(P, r);
    C.T(cx, cy + hT * 0.9, r.nome.toUpperCase(), hT, 'TEXTO', { b: 1, vm: 1, id: 'r:' + r.id });
    if (!['escada', 'elevador'].includes(r.t)) C.T(cx, cy - hT * 0.4, 'A = ' + nf(u.a) + ' m²', hT * 0.75, 'TEXTO', { vm: 1 });
    if (vis.cotas !== false && !['escada', 'elevador', 'poco'].includes(r.t)) C.T(cx, cy - hT * 1.4, nf(u.w) + ' × ' + nf(u.h), hT * 0.65, 'COTA', { vm: 1 });
    if (vis.acab && RES.PISOS[ac.piso]) C.T(cx, cy - hT * 2.3, 'Piso: ' + RES.PISOS[ac.piso].n, hT * 0.55, 'MOBILIA', { vm: 1 });
  });
  /* cotas externas */
  const xs = new Set(), ys = new Set();
  let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9;
  d.rooms.forEach(r => { X0 = Math.min(X0, r.x); Y0 = Math.min(Y0, r.y); X1 = Math.max(X1, r.x + r.w); Y1 = Math.max(Y1, r.y + r.h); });
  const eE = +P.estr.eExt || 0.15;
  if (vis.cotas !== false && isFinite(X0)) {
    d.rooms.forEach(r => { if (Math.abs(r.y - Y0) < 0.01) { xs.add(Math.round(r.x * 1000)); xs.add(Math.round((r.x + r.w) * 1000)); } if (Math.abs(r.x - X0) < 0.01) { ys.add(Math.round(r.y * 1000)); ys.add(Math.round((r.y + r.h) * 1000)); } });
    const XS = [...xs].sort((a, b) => a - b).map(v => v / 1000), YS = [...ys].sort((a, b) => a - b).map(v => v / 1000);
    for (let i = 0; i < XS.length - 1; i++) if (XS[i + 1] - XS[i] > 0.3) C.cota(XS[i], Y0 - eE / 2, XS[i + 1], Y0 - eE / 2, -0.7);
    C.cota(X0 - eE / 2, Y0 - eE / 2, X1 + eE / 2, Y0 - eE / 2, -1.3, nf(X1 - X0 + eE));
    for (let i = 0; i < YS.length - 1; i++) if (YS[i + 1] - YS[i] > 0.3) C.cota(X0 - eE / 2, YS[i], X0 - eE / 2, YS[i + 1], 0.7);
    C.cota(X0 - eE / 2, Y0 - eE / 2, X0 - eE / 2, Y1 + eE / 2, 1.3, nf(Y1 - Y0 + eE));
  }
  /* linhas de corte */
  if (vis.corte !== false && isFinite(X0)) {
    const CL = corteLinhas(R), sa = 0.22;
    CL.lista.forEach((ct, i) => {
      const L1 = ct.id[0], ex = 0.35 * i;
      if (ct.eixo === 'A') {
        const y = ct.v;
        C.L(X0 - 1.0 - ex, y, X1 + 1.0 + ex, y, 'EIXO', { dash: '14 4 3 4' });
        [X0 - 1.0 - ex, X1 + 1.0 + ex].forEach(xx => C.P([[xx - sa, y + 0.05], [xx + sa, y + 0.05], [xx, y + 0.05 + sa * 1.6]], 1, 'EIXO', { fill: '#c2410c' }));
        C.T(X0 - 1.3 - ex, y, L1, 0.3, 'EIXO', { b: 1, vm: 1 }); C.T(X1 + 1.3 + ex, y, L1, 0.3, 'EIXO', { b: 1, vm: 1 });
      } else {
        const x = ct.v;
        C.L(x, Y0 - 1.6 - ex, x, Y1 + 1.0 + ex, 'EIXO', { dash: '14 4 3 4' });
        [Y0 - 1.6 - ex, Y1 + 1.0 + ex].forEach(yy => C.P([[x + 0.05, yy - sa], [x + 0.05, yy + sa], [x + 0.05 + sa * 1.6, yy]], 1, 'EIXO', { fill: '#c2410c' }));
        C.T(x, Y0 - 1.85 - ex, L1, 0.3, 'EIXO', { b: 1, vm: 1 }); C.T(x, Y1 + 1.3 + ex, L1, 0.3, 'EIXO', { b: 1, vm: 1 });
      }
    });
  }
  if (op.titulo !== false) {
    const l = R.lista.find(l => l.k === k);
    const rep = R.lista.filter(l => l.k === k).length;
    const tit = 'PLANTA BAIXA — ' + (k === 'tipo' ? 'PAVIMENTO TIPO (' + rep + '×)' : (l ? l.nome.toUpperCase() : k));
    const ty = Y0 - 1.9 - 0.7 * C.tf;
    C.T((X0 + X1) / 2, ty, tit, 0.32, 'TEXTO', { b: 1 });
    C.T((X0 + X1) / 2, ty - 0.45 * C.tf, 'ESCALA 1:' + C.esc, 0.18, 'TEXTO');
  }
  return C;
}
function corteLinhas(R) {
  /* As linhas de corte são escolhidas para atravessar as JANELAS dos ambientes que a prefeitura
     mais confere (banheiro, lavabo, cozinha, serviço) e a escada. AA = linha horizontal (y fixo),
     corta paredes verticais; BB = linha vertical (x fixo), corta paredes horizontais. */
  if (R._corte) return R._corte;
  const G = R.G, D = G.D, W = G.W;
  const pavs = Object.keys(R.pav).map(k => R.pav[k]);
  const peso = t => (/banheiro|lavabo|wc|suite_wc|banho/.test(t) || (RES.TIPOS[t] || {}).wc) ? 5 : (t === 'cozinha' ? 5 : (t === 'servico' ? 3 : 1));
  const tipoDe = a => (a.r1 && a.r1.t) || '';
  const mol = t => peso(t) >= 3;
  function avalia(eixo, v, cobertos) {
    /* eixo 'A': v = y; 'B': v = x */
    let sc = 0; const tipos = new Set();
    for (const d of pavs) {
      for (const s of d.segs) {
        const paralela = eixo === 'A' ? s.o === 'h' : s.o === 'v';
        if (paralela && Math.abs(s.c - v) < 0.22 && s.tipo !== 'integrado') return null; /* corre junto de uma parede */
        if (paralela) continue;
        if (v < s.a || v > s.b) continue;
        for (const a of s.ab) {
          if (Math.abs(a.c - v) > a.w / 2 - 0.04) continue;
          if (a.tipo === 'janela' || a.tipo === 'portajanela') { const t = tipoDe(a); let w = peso(t); if (cobertos && cobertos.has(t)) w *= 0.35; sc += w; tipos.add(t); }
          else sc += 0.3;
        }
      }
      for (const r of d.rooms) if (r.t === 'escada') { const dentro = eixo === 'A' ? (v > r.y + 0.1 && v < r.y + r.h - 0.1) : (v > r.x + 0.1 && v < r.x + r.w - 0.1); if (dentro) sc += eixo === 'B' ? 4 : 2; }
    }
    return { sc, tipos };
  }
  function melhor(eixo, cobertos) {
    const cand = [];
    for (const d of pavs) for (const s of d.segs) {
      if (eixo === 'A' ? s.o !== 'v' : s.o !== 'h') continue;
      s.ab.forEach(a => { if (a.tipo === 'janela' || a.tipo === 'portajanela') cand.push(a.c); });
    }
    for (const d of pavs) for (const r of d.rooms) if (r.t === 'escada') cand.push(eixo === 'A' ? r.y + r.h * 0.5 : r.x + r.w * 0.35);
    let best = null;
    cand.forEach(v0 => [0, 0.1, -0.1, 0.2, -0.2].forEach(dv => {
      const v = Math.round((v0 + dv) * 100) / 100;
      const lim = eixo === 'A' ? D : W; if (v < 0.3 || v > lim - 0.3) return;
      const r = avalia(eixo, v, cobertos); if (!r) return;
      if (!best || r.sc > best.sc + 1e-9) best = { v, sc: r.sc, tipos: r.tipos };
    }));
    return best;
  }
  /* escolhe o PAR de linhas que cobre mais ambientes molhados diferentes (banheiro e cozinha) */
  function candidatos(eixo) {
    const vs = new Set();
    for (const d of pavs) for (const s of d.segs) {
      if (eixo === 'A' ? s.o !== 'v' : s.o !== 'h') continue;
      s.ab.forEach(a => { if (a.tipo === 'janela' || a.tipo === 'portajanela') [0, 0.1, -0.1, 0.2, -0.2].forEach(dv => vs.add(Math.round((a.c + dv) * 100) / 100)); });
    }
    for (const d of pavs) for (const r of d.rooms) if (r.t === 'escada') vs.add(Math.round((eixo === 'A' ? r.y + r.h * 0.5 : r.x + r.w * 0.35) * 100) / 100);
    const lim = eixo === 'A' ? D : W, out = [];
    vs.forEach(v => { if (v < 0.3 || v > lim - 0.3) return; const r = avalia(eixo, v); if (r) out.push({ v, sc: r.sc, tipos: r.tipos }); });
    return out;
  }
  const grupoMol = t => (peso(t) === 5 && t !== 'cozinha') ? 'banho' : (t === 'cozinha' ? 'cozinha' : (t === 'servico' ? 'servico' : null));
  const cA = candidatos('A'), cB = candidatos('B');
  let A = null, B = null, bestS = -1;
  const vazio = { v: null, sc: 0, tipos: new Set() };
  (cA.length ? cA : [vazio]).forEach(a => (cB.length ? cB : [vazio]).forEach(b => {
    const gs = new Set(); [...a.tipos, ...b.tipos].forEach(t => { const g = grupoMol(t); if (g) gs.add(g); });
    const sc = a.sc + b.sc + 8 * gs.size + (gs.has('banho') ? 4 : 0) + (gs.has('cozinha') ? 4 : 0);
    if (sc > bestS + 1e-9) { bestS = sc; A = a.v == null ? null : a; B = b.v == null ? null : b; }
  }));
  void melhor;
  /* reserva: antiga regra (meio da faixa íntima / escada) */
  const k0 = Object.keys(R.pav)[0];
  const rooms = (R.pav.superior || R.pav.tipo || R.pav[k0]).rooms;
  const q = rooms.filter(r => r.t === 'quarto' || r.t === 'suite').sort((a, b) => b.y - a.y)[0];
  const es = rooms.find(r => r.t === 'escada');
  const out = {
    yA: A ? A.v : Math.round((q ? q.y + q.h * 0.55 : D * 0.6) * 100) / 100,
    xB: B ? B.v : Math.round((es ? es.x + es.w * 0.3 : W * 0.45) * 100) / 100,
    tiposA: A ? [...A.tipos] : [], tiposB: B ? [...B.tipos] : []
  };
  out.lista = [{ id: 'AA', eixo: 'A', v: out.yA, tipos: out.tiposA }, { id: 'BB', eixo: 'B', v: out.xB, tipos: out.tiposB }];
  /* janela de banheiro ou cozinha que nenhum dos dois cortes pegou: corte extra (CC, DD) */
  const cob = new Set(); out.lista.forEach(c => c.tipos.forEach(t => { const g = grupoMol(t); if (g) cob.add(g); }));
  const ids = ['CC', 'DD'];
  ['banho', 'cozinha'].forEach(gr => {
    if (cob.has(gr) || !ids.length) return;
    let m = null, ax = null;
    cA.forEach(c => { if ([...c.tipos].some(t => grupoMol(t) === gr) && (!m || c.sc > m.sc)) { m = c; ax = 'A'; } });
    cB.forEach(c => { if ([...c.tipos].some(t => grupoMol(t) === gr) && (!m || c.sc > m.sc)) { m = c; ax = 'B'; } });
    if (!m) return;
    out.lista.push({ id: ids.shift(), eixo: ax, v: m.v, tipos: [...m.tipos] });
    m.tipos.forEach(t => { const g = grupoMol(t); if (g) cob.add(g); });
  });
  try { Object.defineProperty(R, '_corte', { value: out, enumerable: false, configurable: true }); } catch (e) { }
  return out;
}

/* ═════════ CORTES ═════════ */
function corteCena(P, R, qual) {
  const C = cena();
  const CL = corteLinhas(R);
  const ct = CL.lista.find(c => c.id === qual) || CL.lista[qual === 'BB' ? 1 : 0];
  const AA = ct.eixo === 'A';
  const yA = ct.v, xB = ct.v;
  const W = R.G.W, D = R.G.D;
  const Lx = AA ? W : D;
  const niv = R.niv, E = P.edif;
  const lj = niv.laje;
  /* solo */
  C.L(-2.5, -0.05, Lx + 2.5, -0.05, 'SOLO', { sw: 0.9 });
  for (let x = -2.4; x < Lx + 2.4; x += 0.4) C.L(x, -0.05, x - 0.25, -0.3, 'SOLO', { sw: 0.3 });
  const topo = niv.L.length ? niv.L[niv.L.length - 1].z + niv.L[niv.L.length - 1].pd : 2.8;
  R.lista.forEach((l, i) => {
    const d = l.d; if (!d) return;
    const z0 = l.z, pd = l.pd;
    /* contrapiso / laje de piso */
    if (i === 0) C.R(0, z0 - 0.08, Lx, 0.08, 'CORTE', { fill: '#bdbdbd' });
    /* laje do teto */
    C.R(-0.0, z0 + pd, Lx, lj, 'CORTE', { fill: '#9e9e9e' });
    /* paredes cortadas */
    d.segs.forEach(s => {
      if (s.tipo !== 'int' && s.tipo !== 'ext') return;
      const perp = AA ? s.o === 'v' : s.o === 'h';
      const cut = AA ? yA : xB;
      if (!perp || cut < s.a - 1e-6 || cut > s.b + 1e-6) return;
      const x = s.c - s.e / 2;
      const ab = s.ab.find(a => Math.abs(a.c - cut) <= a.w / 2);
      if (!ab) C.R(x, z0, s.e, pd, 'CORTE', { fill: '#e0b9a3' });
      else {
        if (ab.peit > 0) C.R(x, z0, s.e, ab.peit, 'CORTE', { fill: '#e0b9a3' });
        const tz = ab.peit + ab.h;
        if (tz < pd) C.R(x, z0 + tz, s.e, pd - tz, 'CORTE', { fill: '#e0b9a3' });
        if (ab.tipo === 'janela' || ab.tipo === 'portajanela') {
          C.L(s.c, z0 + ab.peit, s.c, z0 + tz, 'VIDRO', { sw: 0.8 }); C.L(x, z0 + ab.peit, x + s.e, z0 + ab.peit, 'ABERTURA');
          /* cotas da janela: peitoril, altura do vão e verga até o teto (conferência da prefeitura) */
          const esq = s.c < Lx / 2, xf = esq ? x : x + s.e, sg = esq ? 1 : -1;
          if (ab.peit > 0.05) C.cota(xf, z0, xf, z0 + ab.peit, 0.45 * sg, 'PEIT. ' + nf(ab.peit), { h: 0.12 });
          C.cota(xf, z0 + ab.peit, xf, z0 + tz, 0.45 * sg, 'JAN. ' + nf(ab.h), { h: 0.12 });
          if (pd - tz > 0.05) C.cota(xf, z0 + tz, xf, z0 + pd, 0.45 * sg, nf(pd - tz), { h: 0.11 });
          const dono = ab.r1 && ab.r1.nome ? ab.r1.nome : '';
          const tx = esq ? xf - 1.05 : xf + 1.05;
          C.T(tx, z0 + ab.peit + ab.h / 2 + 0.12, (ab.tipo === 'janela' ? 'J ' : 'PJ ') + nf(ab.w) + '×' + nf(ab.h), 0.11, 'ABERTURA', { al: esq ? 'e' : 's', b: 1 });
          if (dono) C.T(tx, z0 + ab.peit + ab.h / 2 - 0.1, dono.toUpperCase(), 0.1, 'ABERTURA', { al: esq ? 'e' : 's' });
        } else if (ab.tipo === 'porta' && tz < pd - 0.05) {
          C.T(s.c, z0 + tz + 0.12, 'P ' + nf(ab.w) + '×' + nf(ab.h), 0.09, 'ABERTURA');
        }
      }
      if (i === 0) { C.R(x - 0.05, -0.55, s.e + 0.1, 0.5, 'ESTRUTURA', { fill: '#cfcfcf' }); if (P.estr.fund !== 'radier') C.R(x - 0.25, -0.75, s.e + 0.5, 0.2, 'ESTRUTURA', { fill: '#cfcfcf' }); }
    });
    /* nomes dos ambientes no corte */
    d.rooms.forEach(r => {
      const inside = AA ? (yA > r.y && yA < r.y + r.h) : (xB > r.x && xB < r.x + r.w);
      if (!inside) return;
      const a = AA ? r.x : r.y, b = AA ? r.x + r.w : r.y + r.h;
      if (b - a < 0.8) return;
      C.T((a + b) / 2, z0 + pd * 0.45, r.nome.toUpperCase(), 0.13, 'TEXTO', { b: 1 });
      if (!r.aberto) C.T((a + b) / 2, z0 + pd * 0.45 - 0.22, 'PD = ' + nf(pd), 0.11, 'COTA');
      /* barra impermeável (azulejo) nas áreas molhadas */
      let ac = null; try { ac = RES.acabDe ? RES.acabDe(P, r) : null; } catch (e) { }
      if (ac && +ac.azH > 0 && !r.aberto && b - a > 0.6) {
        const za = z0 + Math.min(+ac.azH, pd);
        C.L(a + 0.03, za, b - 0.03, za, 'ESTRUTURA', { dash: '5 3', sw: 0.35 });
        C.T((a + b) / 2, za + 0.1, 'REVEST. CERÂMICO ATÉ ' + nf(Math.min(+ac.azH, pd)), 0.085, 'ESTRUTURA');
      }
    });
    /* nível */
    C.L(-3.0, z0, -1.7, z0, 'COTA'); C.P([[-1.7, z0], [-1.85, z0 + 0.12], [-1.55, z0 + 0.12]], 1, 'COTA');
    C.T(-2.4, z0 + 0.15, (z0 >= 0 ? '+' : '') + nf(z0), 0.14, 'COTA');
    C.cota(Lx, z0, Lx, z0 + pd, -1.0, nf(pd));
  });
  /* radier */
  if (P.estr.fund === 'radier') C.R(-0.3, -0.35, Lx + 0.6, 0.27, 'ESTRUTURA', { fill: '#cfcfcf' });
  /* cobertura */
  const ztop = topo + lj;
  const cob = (RES.COBERTURAS[E.cob] || RES.COBERTURAS.ceramica);
  if (cob.laje) {
    const pl = +E.platibanda || 1;
    C.R(0, ztop, 0.15, pl, 'CORTE', { fill: '#e0b9a3' }); C.R(Lx - 0.15, ztop, 0.15, pl, 'CORTE', { fill: '#e0b9a3' });
    C.L(0.15, ztop + 0.03, Lx - 0.15, ztop + 0.03, 'TELHADO', { sw: 0.6, dash: '6 3' });
    C.T(Lx / 2, ztop + 0.3, 'LAJE IMPERMEABILIZADA (caimento 1 %)', 0.13, 'TELHADO');
    if (E.caixa !== false) { const cw = Math.min(3, Lx * 0.3), cx = Lx / 2 - cw / 2; C.R(cx, ztop, cw, 1.6, 'ESTRUTURA', { fill: '#dcdcdc' }); C.T(Lx / 2, ztop + 0.8, "CAIXA D'ÁGUA", 0.13, 'TEXTO'); }
  } else {
    const b = +E.beiral || 0.6, inc = cob.inc;
    if (AA) {
      const hR = (D / 2) * inc;
      C.P([[-b, ztop + 0.05], [Lx + b, ztop + 0.05], [Lx + b, ztop + hR], [-b, ztop + hR]], 1, 'TELHADO', { fill: '#c9764a', op: 0.35 });
      C.T(Lx / 2, ztop + hR / 2, cob.n.toUpperCase() + ' — i = ' + Math.round(inc * 100) + ' %', 0.13, 'TELHADO');
    } else {
      const hR = (Lx / 2) * inc;
      C.P([[-b, ztop - b * inc], [Lx / 2, ztop + hR], [Lx + b, ztop - b * inc], [Lx + b, ztop - b * inc + 0.06], [Lx / 2, ztop + hR + 0.06], [-b, ztop - b * inc + 0.06]], 1, 'TELHADO', { fill: '#c9764a' });
      C.L(Lx / 2, ztop, Lx / 2, ztop + hR, 'ESTRUTURA', { dash: '4 3' });
      C.T(Lx / 2, ztop + hR + 0.35, cob.n.toUpperCase() + ' — i = ' + Math.round(inc * 100) + ' %', 0.13, 'TELHADO');
      C.cota(-b, ztop - b * inc, 0, ztop - b * inc, -0.4, nf(b));
    }
  }
  C.cota(0, -0.9, Lx, -0.9, 0, nf(Lx));
  /* altura total da edificação (até o topo da laje de cobertura) */
  C.cota(Lx, 0, Lx, ztop, -2.0, 'H LAJE = ' + nf(ztop));
  const ty = -1.2 - 0.4 * C.tf;
  C.T(Lx / 2, ty, 'CORTE ' + ct.id, 0.32, 'TEXTO', { b: 1 });
  C.T(Lx / 2, ty - 0.45 * C.tf, 'ESCALA 1:' + C.esc, 0.18, 'TEXTO');
  return C;
}

/* ═════════ FACHADA FRONTAL ═════════ */
function fachadaCena(P, R) {
  const C = cena();
  const W = R.G.W, D = R.G.D, E = P.edif, niv = R.niv, lj = niv.laje;
  const AG = RES.acabGeral(P);
  const topo = niv.L.length ? niv.L[niv.L.length - 1].z + niv.L[niv.L.length - 1].pd : 2.8;
  const ztop = topo + lj;
  C.L(-3, 0, W + 3, 0, 'SOLO', { sw: 1 });
  R.lista.forEach(l => {
    const d = l.d; if (!d) return;
    /* trechos de fachada visíveis de frente: parede com o lado de fora para a rua */
    const front = d.segs.filter(s => s.o === 'h' && (s.tipo === 'ext') && s.P && !s.P.aberto && (!s.N || s.N.aberto));
    front.forEach(s => {
      C.R(s.a - s.e / 2, l.z, s.b - s.a + s.e, l.pd + lj, 'FACHADA', { fill: AG.corFach });
      s.ab.forEach(a => {
        const x = a.c - a.w / 2;
        if (a.tipo === 'janela' || a.tipo === 'portajanela') {
          C.R(x, l.z + a.peit, a.w, a.h, 'ABERTURA', { fill: '#9cc6e0' });
          C.L(a.c, l.z + a.peit, a.c, l.z + a.peit + a.h, 'ABERTURA');
          if (a.tipo === 'janela') C.R(x - 0.05, l.z + a.peit - 0.05, a.w + 0.1, 0.05, 'ABERTURA', { fill: '#ffffff' });
        } else if (a.tipo === 'porta') { C.R(x, l.z, a.w, a.h, 'ABERTURA', { fill: AG.corDet }); C.C(x + a.w - 0.1, l.z + 1.05, 0.03, 'ABERTURA'); }
      });
    });
    /* abertos (garagem, varanda, pilotis) no térreo: vão com pilares */
    d.rooms.filter(r => r.aberto && r.t !== 'poco' && r.y < 0.05).forEach(r => {
      C.R(r.x, l.z, 0.15, l.pd, 'ESTRUTURA', { fill: '#d6d2c8' }); C.R(r.x + r.w - 0.15, l.z, 0.15, l.pd, 'ESTRUTURA', { fill: '#d6d2c8' });
      C.R(r.x, l.z + l.pd, r.w, lj, 'ESTRUTURA', { fill: '#d6d2c8' });
      C.T(r.x + r.w / 2, l.z + 0.4, r.nome.toUpperCase(), 0.13, 'TEXTO');
    });
    C.T(-0.9, l.z + 0.15, (l.z >= 0 ? '+' : '') + nf(l.z), 0.13, 'COTA');
  });
  const cob = (RES.COBERTURAS[E.cob] || RES.COBERTURAS.ceramica);
  if (cob.laje) { C.R(-0.0, ztop, W, +E.platibanda || 1, 'FACHADA', { fill: clareia(AG.corFach, 0.25) }); }
  else {
    const b = +E.beiral || 0.6, hR = (D / 2) * cob.inc;
    C.P([[-b, ztop - b * cob.inc], [W + b, ztop - b * cob.inc], [W + b, ztop + hR], [-b, ztop + hR]], 1, 'TELHADO', { fill: '#b8653c' });
    for (let z = ztop; z < ztop + hR; z += 0.25) C.L(-b, z, W + b, z, 'TELHADO', { sw: 0.2 });
  }
  C.cota(-0.2, 0, -0.2, ztop, 1.6, nf(ztop) + ' (até a laje)');
  C.cota(0, -0.5, W, -0.5, 0, nf(W));
  C.T(W / 2, -1.3, 'FACHADA FRONTAL', 0.32, 'TEXTO', { b: 1 });
  C.T(W / 2, -1.7, 'Cor: ' + AG.corFach + ' — ' + ((RES.FACHADAS[AG.fachada] || {}).n || ''), 0.15, 'TEXTO');
  return C;
}

/* ═════════ SITUAÇÃO / LOCALIZAÇÃO NO TERRENO ═════════ */
function sitLayout(P, R) {
  /* onde ficam fossa, filtro e sumidouros (coordenadas do lote: x da esquerda, y a partir da frente) */
  const T = P.terreno, es = R.esg, out = { itens: [], avisos: [] };
  if (!es) return out;
  const bx0 = +T.recL || 0, by0 = +T.recF || 0, bx1 = bx0 + R.G.W, by1 = by0 + R.G.D;
  const tes = +T.testada || 10, prof = +T.prof || 25;
  if (es.destino === 'rede') {
    out.itens.push({ t: 'ci', x: bx0 + 0.5, y: Math.max(0.5, by0 - 1.0), w: 0.6, nome: 'CI-1' });
    out.itens.push({ t: 'ci', x: Math.min(tes - 0.6, bx0 + R.G.W * 0.5), y: 0.6, w: 0.6, nome: 'CI-2' });
    out.ramal = [[bx0 + 0.5, Math.max(0.5, by0 - 1.0)], [Math.min(tes - 0.6, bx0 + R.G.W * 0.5), 0.6], [Math.min(tes - 0.6, bx0 + R.G.W * 0.5), -(+T.passeio || 2) - (+T.largRua || 10) / 2]];
    return out;
  }
  const dF = es.fossa ? (es.fossa.D || es.fossa.L || 1.5) + 0.2 : 1.5;
  const wF = es.fossa ? (es.fossa.D || es.fossa.W || 1.5) + 0.2 : 1.5;
  const dFi = es.filtro ? es.filtro.D + 0.2 : 0;
  const dS = es.sum ? es.sum.D + 0.2 : 1.5, nS = es.sum ? es.sum.n : 1;
  const gap = 0.6, sep = Math.max(1.5, es.sum ? es.sum.dist - dS : 1.5);
  const linha = dF + (dFi ? gap + dFi : 0) + gap + nS * dS + (nS - 1) * sep;
  const prof1 = Math.max(wF, dS);
  /* frente (recuo frontal) ou fundos: precisa de 1,5 m da construção e da divisa para o sumidouro */
  const zonas = [
    { nome: 'recuo de frente', y0: 0.3, y1: by0 - 1.5, x0: 0.3, x1: tes - 0.3 },
    { nome: 'fundos', y0: by1 + 1.5, y1: prof - 1.5, x0: 1.5, x1: tes - 1.5 }
  ];
  let z = zonas.find(z => z.y1 - z.y0 >= prof1 && z.x1 - z.x0 >= linha) || zonas.sort((a, b) => (b.y1 - b.y0) - (a.y1 - a.y0))[0];
  if (!(z.y1 - z.y0 >= prof1 && z.x1 - z.x0 >= linha)) out.avisos.push({ n: 'alerta', t: 'Fossa, filtro e sumidouro não couberam com folga no ' + z.nome + ' (precisa de ' + nf(linha) + ' × ' + nf(prof1) + ' m e 1,50 m da construção). Confira a locação.' });
  const yc = (z.y0 + z.y1) / 2;
  let x = z.x0 + (z.x1 - z.x0 - linha) / 2; if (x < z.x0) x = z.x0;
  out.itens.push({ t: 'fossa', x: x + dF / 2, y: yc, d: dF, w: wF, ret: !es.fossa.D, nome: 'Tanque séptico' }); x += dF + gap;
  if (dFi) { out.itens.push({ t: 'filtro', x: x + dFi / 2, y: yc, d: dFi, nome: 'Filtro anaeróbio' }); x += dFi + gap; }
  for (let i = 0; i < nS; i++) { out.itens.push({ t: 'sum', x: x + dS / 2, y: yc, d: dS, nome: 'Sumidouro ' + (i + 1) }); x += dS + sep; }
  out.zona = z.nome;
  out.cg = { x: bx0 + 0.8, y: z.nome === 'fundos' ? by1 + 0.6 : by0 - 0.6 };
  return out;
}
function situacaoCena(P, R) {
  const C = cena(4);
  const T = P.terreno, tes = +T.testada || 10, prof = +T.prof || 25;
  const ps = +T.passeio || 2, lr = +T.largRua || 10;
  /* y do desenho = profundidade (frente embaixo) */
  C.R(0, 0, tes, prof, 'TERRENO', { fill: '#eef6ea', sw: 0.9 });
  C.R(-6, -ps, tes + 12, ps, 'RUA', { fill: '#ecebe6' });
  C.R(-6, -ps - lr, tes + 12, lr, 'RUA', { fill: '#cfd2d6' });
  C.L(-6, -ps - lr / 2, tes + 6, -ps - lr / 2, 'RUA', { dash: '12 8', cor: '#ffffff', sw: 1 });
  C.T(tes / 2, -ps - lr / 2 - 0.9, (T.rua || 'RUA').toUpperCase(), 0.2, 'RUA', { b: 1 });
  C.T(tes / 2, -ps / 2, 'PASSEIO ' + nf(ps) + ' m', 0.1, 'RUA', { vm: 1 });
  /* recuos */
  const rL = +T.recL || 0, rLD = +T.recLD || 0, rF = +T.recF || 0, rFu = +T.recFu || 0;
  C.P([[rL, rF], [tes - rLD, rF], [tes - rLD, prof - rFu], [rL, prof - rFu]], 1, 'COTA', { dash: '6 5', sw: 0.4 });
  /* projeção da construção */
  const k = R.pav.tipo ? 'tipo' : (R.pav.superior ? 'superior' : Object.keys(R.pav)[0]);
  const kk = [...new Set(Object.keys(R.pav))];
  kk.forEach(kp => R.pav[kp].rooms.forEach(r => C.R(rL + r.x, rF + r.y, r.w, r.h, 'PAREDE', { fill: r.aberto ? '#e6e2d8' : '#d9cbb4', sw: 0.3 })));
  C.R(rL - 0.075, rF - 0.075, R.G.W + 0.15, R.G.D + 0.15, 'PAREDE', { sw: 1.1 });
  C.T(rL + R.G.W / 2, rF + R.G.D / 2 + 0.4, (P.edif.tipo === 'edificio' ? 'EDIFÍCIO' : (P.edif.tipo === 'sobrado' ? 'SOBRADO' : 'CASA')), 0.2, 'TEXTO', { b: 1 });
  C.T(rL + R.G.W / 2, rF + R.G.D / 2 - 0.4, R.niv.L.length + ' pavimento(s)', 0.12, 'TEXTO');
  void k;
  /* cotas */
  C.cota(0, 0, tes, 0, -(ps + lr + 1.8), nf(tes));
  C.cota(tes, 0, tes, prof, -1.2, nf(prof));
  if (rF > 0.05) C.cota(rL + R.G.W / 2 + 1.2, 0, rL + R.G.W / 2 + 1.2, rF, 0, nf(rF));
  if (rFu > 0.05) C.cota(rL + R.G.W / 2 + 1.2, prof - rFu, rL + R.G.W / 2 + 1.2, prof, 0, nf(rFu));
  if (rL > 0.05) C.cota(0, rF + R.G.D / 2, rL, rF + R.G.D / 2, 0, nf(rL));
  if (tes - rL - R.G.W > 0.05) C.cota(rL + R.G.W, rF + R.G.D / 2, tes, rF + R.G.D / 2, 0, nf(tes - rL - R.G.W));
  /* esgoto */
  const S = sitLayout(P, R);
  S.itens.forEach(it => {
    if (it.t === 'ci') { C.R(it.x - 0.3, it.y - 0.3, 0.6, 0.6, 'ESGOTO', { fill: '#dbe9f7' }); C.T(it.x + 0.9, it.y, it.nome, 0.09, 'ESGOTO', { vm: 1 }); return; }
    if (it.ret) C.R(it.x - it.d / 2, it.y - it.w / 2, it.d, it.w, 'ESGOTO', { fill: '#dbe9f7' });
    else C.C(it.x, it.y, it.d / 2, 'ESGOTO', { fill: it.t === 'sum' ? '#f0e4cf' : '#dbe9f7' });
    C.T(it.x, it.y - Math.max(it.d, it.w || 0) / 2 - 0.35, it.nome.toUpperCase(), 0.08, 'ESGOTO');
  });
  if (S.ramal) { C.P(S.ramal, 0, 'ESGOTO', { sw: 0.9 }); C.T(S.ramal[2][0] + 0.3, S.ramal[2][1] + 0.6, 'LIGAÇÃO À REDE — PVC DN 100, i ≥ 1 %', 0.09, 'ESGOTO', { al: 's' }); }
  else if (S.itens.length) {
    const its = S.itens;
    C.P([[S.cg.x, S.cg.y]].concat(its.map(i => [i.x, i.y])), 0, 'ESGOTO', { sw: 0.7, dash: '6 3' });
    C.R(S.cg.x - 0.25, S.cg.y - 0.25, 0.5, 0.5, 'ESGOTO', { fill: '#ffffff' }); C.T(S.cg.x, S.cg.y + 0.55, 'CG', 0.08, 'ESGOTO');
  }
  /* norte */
  const nx = tes + 3.2, ny = prof - 2.5, an = (+T.norte || 0) * Math.PI / 180;
  const pt = (dx, dy) => [nx + dx * Math.cos(an) - dy * Math.sin(an), ny + dx * Math.sin(an) + dy * Math.cos(an)];
  C.C(nx, ny, 1.0, 'TEXTO', { sw: 0.4 });
  C.P([pt(0, 1.0), pt(0.35, -0.6), pt(0, -0.3), pt(-0.35, -0.6)], 1, 'TEXTO', { fill: '#14202e' });
  const pn = pt(0, 1.45); C.T(pn[0], pn[1], 'N', 0.14, 'TEXTO', { b: 1, vm: 1 });
  C.T(tes / 2, -ps - lr - 7, 'PLANTA DE SITUAÇÃO E LOCAÇÃO', 0.32, 'TEXTO', { b: 1 });
  C.T(tes / 2, -ps - lr - 9, 'ESCALA 1:200' + (T.quadra || T.lote ? '  —  Quadra ' + (T.quadra || '-') + ', Lote ' + (T.lote || '-') : ''), 0.16, 'TEXTO');
  return { C, S };
}

/* ═════════ DETALHE DO ESGOTO (cortes esquemáticos) ═════════ */
function esgotoCena(P, R) {
  const C = cena(), es = R.esg;
  if (!es || es.destino === 'rede') {
    C.R(0, -0.6, 0.6, 0.6, 'ESGOTO', { fill: '#dbe9f7' }); C.T(0.3, 0.3, 'CAIXA DE INSPEÇÃO 60 × 60 cm', 0.15, 'ESGOTO');
    C.L(0.6, -0.4, 4, -0.44, 'ESGOTO', { sw: 1 }); C.T(2.3, -0.2, 'PVC DN 100 — i ≥ 1 %', 0.13, 'ESGOTO');
    C.T(2, -1.4, 'LIGAÇÃO À REDE PÚBLICA (esquema)', 0.25, 'TEXTO', { b: 1 });
    return C;
  }
  let x = 0;
  const solo = (x0, x1) => { C.L(x0 - 0.5, 0, x1 + 0.5, 0, 'SOLO', { sw: 0.9 }); };
  /* tanque séptico */
  const f = es.fossa, hu = f.h, larg = f.D || f.L;
  const ar = 0.30;
  solo(x, x + larg + 0.3);
  C.R(x, -(hu + ar + 0.15), larg + 0.3, hu + ar + 0.15, 'ESTRUTURA', { sw: 0.8 });
  C.R(x + 0.15, -(hu + ar), larg, hu, 'ESGOTO', { fill: '#cfe3f3', semLinha: 1 });
  C.R(x - 0.05, -0.12, larg + 0.4, 0.12, 'ESTRUTURA', { fill: '#cfcfcf' });
  C.L(x - 0.6, -ar + 0.05, x + 0.4, -ar + 0.05, 'ESGOTO', { sw: 1 }); C.L(x + 0.4, -ar + 0.25, x + 0.4, -(ar + hu * 0.35), 'ESGOTO', { sw: 1 });
  C.L(x + larg - 0.1, -ar - 0.0, x + larg + 0.9, -ar - 0.0, 'ESGOTO', { sw: 1 }); C.L(x + larg - 0.1, -ar + 0.2, x + larg - 0.1, -(ar + hu * 0.35), 'ESGOTO', { sw: 1 });
  C.cota(x + 0.15, -(hu + ar), x + 0.15, -ar, 0.55, 'h útil ' + nf(hu));
  C.cota(x + 0.15, -(hu + ar + 0.45), x + 0.15 + larg, -(hu + ar + 0.45), 0, (f.D ? 'Ø ' : '') + nf(larg));
  C.T(x + larg / 2 + 0.15, 0.6, 'TANQUE SÉPTICO', 0.2, 'TEXTO', { b: 1 });
  C.T(x + larg / 2 + 0.15, 0.32, 'V útil = ' + nf(f.Vm3, 3) + ' m³', 0.15, 'TEXTO');
  x += larg + 1.6;
  /* filtro */
  if (es.filtro) {
    const fi = es.filtro, D = fi.D;
    solo(x, x + D + 0.3);
    C.R(x, -(fi.htot + 0.1), D + 0.3, fi.htot + 0.1, 'ESTRUTURA', { sw: 0.8 });
    C.R(x + 0.15, -(fi.htot - 0.3), D, 1.2, 'SOLO', { fill: '#d9d2c3' });
    for (let i = 0; i < 18; i++) C.C(x + 0.3 + (i % 6) * (D - 0.3) / 5, -(fi.htot - 0.5) + Math.floor(i / 6) * 0.35, 0.07, 'SOLO');
    C.L(x + 0.15, -(fi.htot - 0.3), x + 0.15 + D, -(fi.htot - 0.3), 'ESTRUTURA', { dash: '4 2' });
    C.cota(x + D + 0.15, -(fi.htot - 0.3), x + D + 0.15, -(fi.htot - 1.5), -0.5, 'leito 1,20');
    C.cota(x + 0.15, -(fi.htot + 0.45), x + 0.15 + D, -(fi.htot + 0.45), 0, 'Ø ' + nf(D));
    C.T(x + D / 2 + 0.15, 0.6, 'FILTRO ANAERÓBIO', 0.2, 'TEXTO', { b: 1 });
    C.T(x + D / 2 + 0.15, 0.32, 'V útil = ' + nf(fi.Vm3, 3) + ' m³ (brita nº 4)', 0.15, 'TEXTO');
    x += D + 1.6;
  }
  /* sumidouro */
  const s = es.sum, D = s.D, prof = +P.esg.prof || 0.6;
  solo(x, x + D + 0.6);
  C.R(x + 0.3, -(prof + s.h), D, prof + s.h, 'ESTRUTURA', { sw: 0.8, dash: '6 3' });
  C.R(x, -(prof + s.h + 0.3), D + 0.6, s.h + 0.3, 'SOLO', { fill: '#efe3c9', op: 0.7 });
  C.R(x + 0.25, -0.12, D + 0.1, 0.12, 'ESTRUTURA', { fill: '#cfcfcf' });
  C.cota(x + D + 0.6, -(prof + s.h), x + D + 0.6, -prof, -0.5, 'h útil ' + nf(s.h));
  C.cota(x + 0.3, -(prof + s.h + 0.6), x + 0.3 + D, -(prof + s.h + 0.6), 0, 'Ø ' + nf(D));
  C.T(x + D / 2 + 0.3, 0.6, (s.n > 1 ? s.n + ' × ' : '') + 'SUMIDOURO', 0.2, 'TEXTO', { b: 1 });
  C.T(x + D / 2 + 0.3, 0.32, 'Área de infiltração = ' + nf(s.A) + ' m²', 0.15, 'TEXTO');
  C.L(x - 0.4, -(prof + s.h + 1.55), x + D + 1.0, -(prof + s.h + 1.55), 'ESGOTO', { dash: '10 4' });
  C.T(x + D / 2 + 0.3, -(prof + s.h + 1.85), 'fundo ≥ 1,50 m acima do lençol freático', 0.13, 'ESGOTO');
  C.T((x + D) / 2, -(prof + s.h + 2.6), 'DETALHE — TRATAMENTO DO ESGOTO (NBR 7229 / NBR 13969) — sem escala', 0.25, 'TEXTO', { b: 1 });
  return C;
}

/* ═════════ PLANTA DE COBERTURA ═════════ */
function coberturaCena(P, R) {
  const C = cena(2), W = R.G.W, D = R.G.D, E = P.edif;
  const cob = RES.COBERTURAS[E.cob] || RES.COBERTURAS.ceramica;
  const seta = (x1, y1, x2, y2, txt) => {
    C.L(x1, y1, x2, y2, 'COTA'); const a = Math.atan2(y2 - y1, x2 - x1);
    const k = 0.25 * C.tf; C.P([[x2, y2], [x2 - k * Math.cos(a - 0.35), y2 - k * Math.sin(a - 0.35)], [x2 - k * Math.cos(a + 0.35), y2 - k * Math.sin(a + 0.35)]], 1, 'COTA', { fill: '#b42318' });
    if (txt) C.T((x1 + x2) / 2 + 0.35, (y1 + y2) / 2, txt, 0.15, 'COTA', { al: 's', vm: 1 });
  };
  /* contorno das paredes externas (projeção) */
  const k0 = R.pav.tipo ? 'tipo' : (R.pav.superior ? 'superior' : 'terreo');
  R.pav[k0].rooms.forEach(r => C.R(r.x, r.y, r.w, r.h, 'PISO', { dash: '4 4', sw: 0.3 }));
  if (cob.laje) {
    const pl = 0.15;
    C.R(-pl / 2, -pl / 2, W + pl, D + pl, 'TELHADO', { fill: '#efe7dc', sw: 0.8 });
    C.R(pl / 2, pl / 2, W - pl, D - pl, 'TELHADO', { sw: 0.5 });
    const xr = [W * 0.25, W * 0.75];
    xr.forEach(x => { C.C(x, D - 0.4, 0.12, 'ESGOTO', { fill: '#dbe9f7' }); C.T(x, D - 0.75, 'RALO Ø100', 0.12, 'ESGOTO'); seta(x, D * 0.35, x, D - 0.6, 'i = 1 %'); });
    if (E.caixa !== false) { const cw = Math.min(3, W * 0.3); C.R(W / 2 - cw / 2, D * 0.4 - 0.9, cw, 1.8, 'ESTRUTURA', { fill: '#dcdcdc' }); C.T(W / 2, D * 0.4, "CAIXA D'ÁGUA", 0.15, 'TEXTO', { vm: 1 }); }
    C.T(W / 2, D * 0.12, 'LAJE IMPERMEABILIZADA COM PLATIBANDA h = ' + nf(+E.platibanda || 1), 0.16, 'TELHADO');
  } else {
    const b = +E.beiral || 0.6;
    C.R(-b, -b, W + 2 * b, D + 2 * b, 'TELHADO', { fill: '#ead2bf', sw: 0.8 });
    C.L(-b, D / 2, W + b, D / 2, 'TELHADO', { sw: 1 });
    C.T(W / 2, D / 2 + 0.25, 'CUMEEIRA', 0.15, 'TELHADO');
    for (let x = W * 0.2; x < W; x += W * 0.3) { seta(x, D / 2 - 0.3, x, -b + 0.4, 'i = ' + Math.round(cob.inc * 100) + ' %'); seta(x, D / 2 + 0.6, x, D + b - 0.4, 'i = ' + Math.round(cob.inc * 100) + ' %'); }
    C.L(-b, -b + 0.1, W + b, -b + 0.1, 'ESGOTO', { dash: '6 3' }); C.L(-b, D + b - 0.1, W + b, D + b - 0.1, 'ESGOTO', { dash: '6 3' });
    C.T(W / 2, -b - 0.35, 'CALHA (opcional) — beiral ' + nf(b) + ' m', 0.13, 'ESGOTO');
    C.T(W / 2, D * 0.25, cob.n.toUpperCase(), 0.17, 'TELHADO', { b: 1 });
    C.cota(-b, D + b, W + b, D + b, 0.6, nf(W + 2 * b));
  }
  C.cota(0, 0, W, 0, -1.1, nf(W)); C.cota(0, 0, 0, D, 1.1, nf(D));
  C.T(W / 2, -3.4, 'PLANTA DE COBERTURA', 0.32, 'TEXTO', { b: 1 }); C.T(W / 2, -4.6, 'ESCALA 1:100', 0.18, 'TEXTO');
  return C;
}

/* ═════════ TABELAS (quadros) ═════════ */
function tabela(C, x, y, larg, linhas, op) {
  op = op || {}; const h = op.h || 0.42, tx = op.tx || 0.15;
  const W = larg.reduce((a, b) => a + b, 0);
  if (op.titulo) { C.R(x, y, W, h, 'CARIMBO', { fill: '#12263f' }); C.T(x + W / 2, y + h / 2, op.titulo, tx * 1.05, 'CARIMBO', { b: 1, vm: 1, cor: '#ffffff' }); y -= h; }
  linhas.forEach((ln, i) => {
    const cab = op.cab && i === 0;
    C.R(x, y, W, h, 'CARIMBO', { sw: 0.3, fill: cab ? '#e9e6df' : (ln._tot ? '#f5efe3' : '#ffffff') });
    let xx = x;
    ln.forEach((c, j) => {
      const num = typeof c === 'number';
      const t = num ? nf(c, (op.dec && op.dec[j] != null) ? op.dec[j] : 2) : String(c == null ? '' : c);
      const maxCh = Math.floor(larg[j] / (tx * 0.56));
      const tt = t.length > maxCh ? t.slice(0, Math.max(3, maxCh - 1)) + '…' : t;
      C.T(num ? xx + larg[j] - 0.08 : xx + 0.08, y + h / 2, tt, tx, 'CARIMBO', { al: num ? 'e' : 's', vm: 1, b: cab || ln._tot ? 1 : 0 });
      if (j) C.L(xx, y, xx, y + h, 'CARIMBO', { sw: 0.3 });
      xx += larg[j];
    });
    y -= h;
  });
  return y;
}
function quadroAreasCena(C, P, R, x, y) {
  const Q = RES.quadroAreas(P, R), T = P.terreno;
  const L = [['Descrição', 'Área (m²)']].concat(Q.linhas.map(l => { const o = [l[0], l[1]]; if (/total constru/i.test(l[0])) o._tot = 1; return o; }));
  y = tabela(C, x, y, [6.2, 2.0], L, { titulo: 'QUADRO DE ÁREAS', cab: 1 }) - 0.3;
  const I = [['Índice', 'Projeto', 'Permitido', '']].concat(Q.ind.map(i => [i.n, i.fmt(i.v), (i.tipo === 'max' ? 'máx. ' : 'mín. ') + i.fmt(i.max), i.ok ? 'OK' : 'NÃO']));
  I.push(['Número de pavimentos', String(Q.nPav), '', '']); I.push(['Altura da edificação (até o topo)', nf(Q.altura) + ' m', '', '']);
  if (P.edif.tipo === 'edificio') I.push(['Unidades habitacionais', String(Q.unidades), '', '']);
  I.push(['Uso', Q.uso, '', '']);
  y = tabela(C, x, y, [4.6, 1.6, 1.6, 0.4], I, { titulo: 'ÍNDICES URBANÍSTICOS' + (T.zona || (P.legal || {}).zona ? ' — ZONA ' + ((P.legal || {}).zona || T.zona) : ''), cab: 1 });
  return y;
}
function quadroEsqCena(C, P, R, x, y) {
  const E = RES.esquadrias(P, R);
  const L = [['Cód.', 'Tipo', 'Larg.', 'Alt.', 'Peitoril', 'Qt.', 'Local / material']].concat(E.map(e => [e.cod, e.tipo === 'porta' ? 'Porta' : (e.tipo === 'janela' ? 'Janela' : 'Porta-janela'), e.w, e.h, e.tipo === 'janela' ? e.peit : '—', String(e.qt), e.locais + ' — ' + e.mat]));
  return tabela(C, x, y, [0.9, 1.6, 0.9, 0.9, 1.0, 0.7, 9.0], L, { titulo: 'QUADRO DE ESQUADRIAS', cab: 1, tx: 0.13, h: 0.36 });
}

/* ═════════ CARIMBO PADRÃO DE PREFEITURA ═════════ */
function carimboPref(C, P, R, x, y, num, tot, conteudo, escala, fmt) {
  const L = RES.legal(P), T = P.terreno, w = 18, Lh = [0.9, 0.9, 0.9, 0.9, 1.4, 0.9];
  let yy = y; const Hs = Lh.reduce((a, b) => a + b, 0);
  C.R(x, y, w, Hs, 'CARIMBO', { sw: 0.8, fill: '#ffffff' });
  const linha = (h) => { yy += h; C.L(x, yy, x + w, yy, 'CARIMBO', { sw: 0.4 }); };
  const cel = (cx, cy, rot, val, bw) => { C.T(cx + 0.12, cy + 0.62, rot, 0.11, 'CARIMBO', { al: 's', cor: '#5a6573' }); C.T(cx + 0.12, cy + 0.25, val || '—', bw ? 0.2 : 0.17, 'CARIMBO', { al: 's', b: bw ? 1 : 0 }); };
  /* de baixo para cima */
  cel(x, yy, 'PRANCHA', String(num).padStart(2, '0') + '/' + String(tot).padStart(2, '0'), 1); cel(x + 3, yy, 'ESCALA', escala); cel(x + 7.5, yy, 'DATA', L.data || new Date().toLocaleDateString('pt-BR')); cel(x + 11, yy, 'FORMATO', fmt || L.prancha || 'A1');
  C.L(x + 3, yy, x + 3, yy + Lh[0], 'CARIMBO', { sw: 0.4 }); C.L(x + 7.5, yy, x + 7.5, yy + Lh[0], 'CARIMBO', { sw: 0.4 }); C.L(x + 11, yy, x + 11, yy + Lh[0], 'CARIMBO', { sw: 0.4 }); C.L(x + 14, yy, x + 14, yy + Lh[0], 'CARIMBO', { sw: 0.4 });
  cel(x + 14, yy, 'ÁREA TOTAL CONSTRUÍDA', RES.f2(R.areas.tot) + ' m²');
  linha(Lh[0]);
  cel(x, yy, 'RESPONSÁVEL TÉCNICO — ' + (L.titulo || '').toUpperCase(), (L.resp || '') + (L.registro ? '  ' + L.conselho + ' ' + L.registro : ''));
  cel(x + 11, yy, (L.conselho === 'CAU' ? 'RRT' : 'ART') + ' Nº', L.art);
  C.L(x + 11, yy, x + 11, yy + Lh[1], 'CARIMBO', { sw: 0.4 });
  linha(Lh[1]);
  cel(x, yy, 'PROPRIETÁRIO', L.proprietario); cel(x + 11, yy, 'CPF / CNPJ', L.docProp);
  C.L(x + 11, yy, x + 11, yy + Lh[2], 'CARIMBO', { sw: 0.4 });
  linha(Lh[2]);
  cel(x, yy, 'ENDEREÇO DA OBRA', [T.endereco || T.rua, T.bairro, (T.cidade || '') + (T.uf ? '/' + T.uf : '')].filter(Boolean).join(' — '));
  cel(x + 11, yy, 'QUADRA / LOTE / INSCRIÇÃO', [T.quadra && 'Q ' + T.quadra, T.lote && 'L ' + T.lote, L.inscricao].filter(Boolean).join(' · '));
  C.L(x + 11, yy, x + 11, yy + Lh[3], 'CARIMBO', { sw: 0.4 });
  linha(Lh[3]);
  C.T(x + 0.15, yy + 0.95, (RES.PROCESSOS[L.proc] || '').toUpperCase(), 0.2, 'CARIMBO', { al: 's', b: 1 });
  C.T(x + 0.15, yy + 0.45, conteudo, 0.26, 'CARIMBO', { al: 's', b: 1, cor: '#c2410c' });
  C.T(x + w - 0.15, yy + 0.45, (RES.USOS[L.uso] || '').toUpperCase(), 0.15, 'CARIMBO', { al: 'e' });
  linha(Lh[4]);
  C.T(x + 0.15, yy + 0.45, 'PREFEITURA MUNICIPAL DE ' + (T.cidade || '').toUpperCase() + '  —  ' + (P.nome || 'PROJETO').toUpperCase(), 0.2, 'CARIMBO', { al: 's', b: 1, vm: 1 });
  /* assinaturas acima do carimbo */
  const ya = y + Hs + 1.4;
  C.L(x + 0.5, ya, x + 8.5, ya, 'CARIMBO', { sw: 0.4 }); C.T(x + 4.5, ya - 0.3, 'PROPRIETÁRIO', 0.14, 'CARIMBO');
  C.L(x + 9.5, ya, x + 17.5, ya, 'CARIMBO', { sw: 0.4 }); C.T(x + 13.5, ya - 0.3, 'RESPONSÁVEL TÉCNICO', 0.14, 'CARIMBO');
  C.R(x, ya + 0.6, w, 3.2, 'CARIMBO', { sw: 0.4, dash: '6 4' }); C.T(x + w / 2, ya + 2.2, 'ESPAÇO RESERVADO À PREFEITURA (aprovação)', 0.16, 'CARIMBO', { cor: '#8a8f98' });
  return w;
}
/* junta blocos lado a lado (ou em linhas) e põe moldura + carimbo */
function montaPrancha(P, R, blocos, num, tot, conteudo, escala) {
  const PR = cena(); let x = 0, yTopo = 0, alt = 0;
  blocos.forEach(B => { if (B.tf && B.tf !== 1) { B.escala(1 / B.tf); B.tf = 1; } });
  const caixas = blocos.map(B => { const b = B.bbox(); return { B, w: b.x1 - b.x0, h: b.y1 - b.y0, b }; });
  const area = caixas.reduce((s, c) => s + (c.w + 3) * (c.h + 3), 0) + 20 * 14;
  const maxW = Math.max(34, Math.max(...caixas.map(c => c.w)) + 1, Math.sqrt(area * 1.5));
  let linhaH = 0, y = 0;
  const pos = [];
  caixas.forEach(c => {
    if (x > 0 && x + c.w > maxW) { y -= linhaH + 3; x = 0; linhaH = 0; }
    pos.push([c, x, y]); x += c.w + 3; linhaH = Math.max(linhaH, c.h); alt = Math.max(alt, -y + c.h);
  });
  let largura = 0;
  pos.forEach(([c, px, py]) => { c.B.mover(px - c.b.x0, py - c.b.y1); PR.E.push(...c.B.E); largura = Math.max(largura, px + c.w); });
  void yTopo;
  const CC = cena(); carimboPref(CC, P, R, 0, 0, num, tot, conteudo, escala);
  const cb = CC.bbox(), cw = cb.x1 - cb.x0, ch = cb.y1 - cb.y0;
  const W = Math.max(largura, cw + 2, 30) + 1;
  /* carimbo e espaço da prefeitura no canto inferior direito, sempre ABAIXO dos desenhos */
  CC.mover(W - 0.5 - cb.x1, -alt - 1.5 - cb.y1);
  PR.E.push(...CC.E);
  const yb = -alt - 1.5 - ch;
  PR.R(-1, yb - 0.8, W + 1, alt + 1.5 + ch + 1.8, 'CARIMBO', { sw: 1.2 });
  return PR;
}
function pranchas(P, R) {
  RES.esquadrias(P, R);
  const out = [];
  /* 01 situação + quadros */
  const S = situacaoCena(P, R).C;
  const Q = cena(); let y = quadroAreasCena(Q, P, R, 0, 0);
  const T = P.terreno;
  const loc = cena();
  loc.R(0, 0, 8, 6, 'TERRENO', { sw: 0.4 }); loc.R(2.5, 1.8, 3, 2.4, 'TERRENO', { fill: '#ffd9c2' });
  loc.L(-1, 1.2, 9, 1.2, 'RUA', { sw: 1.4 }); loc.T(4, 0.7, (T.rua || 'RUA').toUpperCase(), 0.25, 'RUA');
  loc.T(4, 3, 'LOTE ' + (T.lote || '—'), 0.25, 'TEXTO', { b: 1 }); loc.T(4, 2.5, 'QUADRA ' + (T.quadra || '—'), 0.2, 'TEXTO');
  loc.T(4, 5.4, (T.bairro || '').toUpperCase(), 0.25, 'TEXTO'); loc.T(4, -0.6, 'PLANTA DE LOCALIZAÇÃO (sem escala)', 0.28, 'TEXTO', { b: 1 });
  if (T.lat && T.lng) loc.T(4, -1.0, 'Coordenadas: ' + (+T.lat).toFixed(6) + ', ' + (+T.lng).toFixed(6), 0.18, 'TEXTO');
  void y;
  out.push({ n: 'Situação, localização e quadro de áreas', C: montaPrancha(P, R, [S, loc, Q], 1, 4, 'SITUAÇÃO / LOCALIZAÇÃO / QUADRO DE ÁREAS', '1:200'), esc: '1:200' });
  /* 02 plantas + esquadrias */
  const pls = Object.keys(R.pav).map(k => plantaCena(P, R, k));
  const qe = cena(); quadroEsqCena(qe, P, R, 0, 0);
  out.push({ n: 'Plantas baixas e quadro de esquadrias', C: montaPrancha(P, R, pls.concat([qe]), 2, 4, 'PLANTA(S) BAIXA(S) E QUADRO DE ESQUADRIAS', '1:50'), esc: '1:50' });
  /* 03 cobertura, cortes, fachada */
  out.push({ n: 'Cobertura, cortes e fachada', C: montaPrancha(P, R, [coberturaCena(P, R)].concat(corteLinhas(R).lista.map(c => corteCena(P, R, c.id))).concat([fachadaCena(P, R)]), 3, 4, 'COBERTURA / CORTES / FACHADA', 'indicadas'), esc: 'indicadas' });
  /* 04 esgoto */
  out.push({ n: 'Esgoto sanitário', C: montaPrancha(P, R, [esgotoCena(P, R), esgotoQuadro(P, R)], 4, 4, R.esg.destino === 'rede' ? 'LIGAÇÃO À REDE DE ESGOTO' : 'TANQUE SÉPTICO, FILTRO E SUMIDOURO', 'sem escala'), esc: 's/ escala' });
  return out;
}
/* ═════════ PRANCHA ÚNICA DE LEGALIZAÇÃO (A1 ou A0) ═════════
   Tudo numa folha: plantas, cortes AA/BB (pelas janelas de banheiro e cozinha), fachada,
   cobertura, situação, localização, quadros de áreas e esquadrias, esgoto, notas e carimbo.
   Unidades: metros da folha na escala-base 1:50 (1 m = 20 mm de papel). */
const PAPEL = { A0: [1189, 841], A1: [841, 594], A2: [594, 420], A3: [420, 297] };
function notasCena(P, R) {
  const C = cena(1), L = [
    'Cotas e níveis em metros. Níveis referidos ao piso acabado do térreo (± 0,00).',
    'Medidas a conferir na obra antes da execução.',
    'Janelas de banheiro/lavabo com peitoril de 1,50 m; cozinha e serviço 1,10 m (ver cortes e quadro de esquadrias).',
    'Iluminação e ventilação: vãos ≥ 1/6 do piso (permanência prolongada) e ≥ 1/8 (demais), conforme Código de Obras.',
    'Áreas molhadas com revestimento cerâmico até a altura indicada nos cortes.',
    'Águas pluviais por calhas e condutores, sem ligação à rede de esgoto.',
    R.esg.destino === 'rede' ? 'Esgoto ligado à rede pública (NBR 8160).' : 'Esgoto: tanque séptico' + (R.esg.filtro ? ', filtro anaeróbio' : '') + ' e sumidouro (NBR 7229 / NBR 13969), ver memória de cálculo.',
    'Estrutura e fundações conforme projeto estrutural próprio (NBR 6118 / NBR 6122).'
  ];
  const w = 15;
  C.R(0, -0.42, w, 0.42, 'CARIMBO', { fill: '#12263f' }); C.T(w / 2, -0.21, 'NOTAS', 0.16, 'CARIMBO', { b: 1, vm: 1, cor: '#ffffff' });
  let y = -0.42;
  L.forEach((t, i) => { y -= 0.36; C.T(0.1, y + 0.18, (i + 1) + '. ' + t, 0.12, 'CARIMBO', { al: 's', vm: 1 }); });
  C.R(0, y - 0.1, w, -y + 0.1, 'CARIMBO', { sw: 0.3 });
  return C;
}
function localizacaoCena(P) {
  const T = P.terreno, loc = cena(1);
  loc.R(0, 0, 8, 6, 'TERRENO', { sw: 0.4 }); loc.R(2.5, 1.8, 3, 2.4, 'TERRENO', { fill: '#ffd9c2' });
  loc.L(-1, 1.2, 9, 1.2, 'RUA', { sw: 1.4 }); loc.T(4, 0.7, (T.rua || 'RUA').toUpperCase(), 0.25, 'RUA');
  loc.T(4, 3, 'LOTE ' + (T.lote || '—'), 0.25, 'TEXTO', { b: 1 }); loc.T(4, 2.5, 'QUADRA ' + (T.quadra || '—'), 0.2, 'TEXTO');
  loc.T(4, 5.4, (T.bairro || '').toUpperCase(), 0.25, 'TEXTO'); loc.T(4, -0.6, 'PLANTA DE LOCALIZAÇÃO (sem escala)', 0.28, 'TEXTO', { b: 1 });
  if (T.lat && T.lng) loc.T(4, -1.0, 'Coordenadas: ' + (+T.lat).toFixed(6) + ', ' + (+T.lng).toFixed(6), 0.18, 'TEXTO');
  return loc;
}
function pranchaUnica(P, R, pedido) {
  RES.esquadrias(P, R);
  pedido = pedido || (P.legal || {}).formatoUnica || 'auto';
  const fmts = pedido === 'auto' ? ['A1', 'A0'] : [pedido];
  const dens = [50, 75, 100, 125, 150, 200];
  const tent = [];
  dens.forEach(d => fmts.forEach(f => tent.push([f, d])));
  let ultimo = null;
  for (const [fmt, den] of tent) {
    const r = tentaUnica(P, R, fmt, den);
    ultimo = r;
    if (r.cabe) return r;
  }
  ultimo.aviso = 'O desenho não coube na folha ' + ultimo.fmt + ' nem em 1:' + ultimo.den + '. Escolha o formato A0 ou separe em 4 pranchas.';
  return ultimo;
}
function tentaUnica(P, R, fmt, den) {
  const tf = den / 50;
  const ant = cena.tfPadrao; cena.tfPadrao = tf;
  let des;
  try {
    des = Object.keys(R.pav).map(k => plantaCena(P, R, k))
      .concat(corteLinhas(R).lista.map(c => corteCena(P, R, c.id))).concat([fachadaCena(P, R)]);
  } finally { cena.tfPadrao = ant; }
  const cob = coberturaCena(P, R); /* 1:100 (ou a escala da folha, se maior) */
  const sit = situacaoCena(P, R).C; /* 1:200 */
  const loc = localizacaoCena(P).escala(0.6);
  const qa = cena(1); quadroAreasCena(qa, P, R, 0, 0); qa.escala(0.85);
  const qe = cena(1); quadroEsqCena(qe, P, R, 0, 0); qe.escala(0.85);
  const blocos = des.concat([cob, sit, loc, qa, qe]);
  if (R.esg.destino !== 'rede') { const ec = esgotoCena(P, R); if (ec.tf && ec.tf !== 1) ec.escala(1 / ec.tf); blocos.push(ec); }
  blocos.push(esgotoQuadro(P, R).escala(0.85)); blocos.push(notasCena(P, R).escala(0.85));
  blocos.forEach(B => { if (B.tf && B.tf !== 1) { B.escala(1 / B.tf); B.tf = 1; } });
  /* folha: margem esquerda 25 mm, demais 10 mm (NBR 16752) */
  const pp = PAPEL[fmt], mm = 1 / 20;
  const Wi = (pp[0] - 35) * mm, Hi = (pp[1] - 20) * mm, g = 0.6;
  const CC = cena(1);
  carimboPref(CC, P, R, 0, 0, 1, 1, 'PROJETO DE LEGALIZAÇÃO — PLANTA, CORTES, FACHADA, SITUAÇÃO', den === 50 ? '1:50 (indicadas)' : '1:' + den + ' (indicadas)', fmt);
  CC.escala(0.72);
  const cb = CC.bbox(), cw = cb.x1 - cb.x0 + 0.4, ch = cb.y1 - cb.y0 + 0.4;
  const cx = blocos.map(B => { const b = B.bbox(); return { B, w: b.x1 - b.x0, h: b.y1 - b.y0, b }; });
  /* encaixe "canto superior esquerdo" (y para baixo a partir do topo da folha) */
  const zonaC = { x: Wi - cw, y: Hi - ch, w: cw, h: ch };
  function empacota(lista, modo) {
    const rects = [zonaC], pos = [];
    const bate = (x, y, w, h) => rects.some(r => x < r.x + r.w + g - 1e-6 && x + w + g > r.x + 1e-6 && y < r.y + r.h + g - 1e-6 && y + h + g > r.y + 1e-6);
    for (const c of lista) {
      const xs = [0], ys = [0], pts = [];
      rects.forEach(r => { xs.push(r.x + r.w + g); ys.push(r.y + r.h + g); });
      xs.forEach(x => ys.forEach(y => pts.push([x, y])));
      pts.sort(modo === 1 ? (a, b) => a[0] - b[0] || a[1] - b[1] : (modo === 2 ? (a, b) => (a[0] + a[1]) - (b[0] + b[1]) || a[1] - b[1] : (a, b) => a[1] - b[1] || a[0] - b[0]));
      let ok = null;
      for (const [x, y] of pts) {
        if (x + c.w > Wi + 1e-6 || y + c.h > Hi + 1e-6) continue;
        if (bate(x, y, c.w, c.h)) continue;
        ok = [x, y]; break;
      }
      if (!ok) return null;
      rects.push({ x: ok[0], y: ok[1], w: c.w, h: c.h }); pos.push([c, ok[0], -ok[1]]);
    }
    return pos;
  }
  let pos = null;
  const ordens = [cx, cx.slice().sort((a, b) => b.w * b.h - a.w * a.h), cx.slice().sort((a, b) => b.h - a.h), cx.slice().sort((a, b) => b.w - a.w)];
  let sem = 7 + den;
  const rnd = () => { sem = (sem * 9301 + 49297) % 233280; return sem / 233280; };
  for (let k = 0; k < 40; k++) { const o = cx.slice(); o.sort(() => rnd() - 0.5); ordens.push(o); }
  for (const o of ordens) { for (const m of [0, 1, 2]) { pos = empacota(o, m); if (pos) break; } if (pos) break; }
  const F = cena(1);
  const cabe = !!pos;
  if (!pos) { /* não coube: arruma em linhas sem limite, para a pessoa ver o problema */
    pos = []; let y = 0, x = 0, sh = 0;
    cx.forEach(c => { if (x && x + c.w > Wi) { y -= sh + g; x = 0; sh = 0; } pos.push([c, x, y]); x += c.w + g; sh = Math.max(sh, c.h); });
  }
  pos.forEach(([c, px, py]) => { c.B.mover(px - c.b.x0, py - c.b.y1); F.E.push(...c.B.E); });
  CC.mover(Wi - 0.2 - cb.x1, -Hi + 0.2 - cb.y0);
  F.E.push(...CC.E);
  /* moldura interna e borda do papel */
  F.R(0 - 0.3, -Hi - 0.3, Wi + 0.6, Hi + 0.6, 'CARIMBO', { sw: 1.4 });
  F.R(-0.3 - 15 * mm, -Hi - 0.3 - 10 * mm, pp[0] * mm, pp[1] * mm, 'CARIMBO', { sw: 0.2, cor: '#9aa3ad' });
  return { n: 'Prancha única de legalização (' + fmt + ')', C: F, esc: '1:' + den, fmt, den, cabe, unica: 1 };
}
function esgotoQuadro(P, R) {
  const C = cena(), e = R.esg, S = P.esg;
  const L = [['Parâmetro', 'Valor']];
  L.push(['Contribuintes N (' + e.dorm + ' dorm. × ' + S.pq + ' pessoas' + (+S.extra ? ' + ' + S.extra : '') + ')', String(e.N)]);
  L.push(['Contribuição por pessoa C (L/dia)', String(e.C)]); L.push(['Contribuição diária N·C (L/dia)', String(e.Cd)]);
  L.push(['Caixa de gordura (NBR 8160)', e.cg.tipo]);
  if (e.fossa) {
    L.push(['Tanque séptico: T (dia) / K', RES.f2(e.fossa.T).replace(',00', '') + ' / ' + e.fossa.K]);
    L.push(['V = 1000 + N(C·T + K·Lf) (L)', RES.f2(e.fossa.V)]); L.push(['Dimensões do tanque', e.fossa.dim]);
  }
  if (e.filtro) { L.push(['Filtro: Vu = 1,6·N·C·T (L)', RES.f2(e.filtro.V)]); L.push(['Dimensões do filtro', e.filtro.dim]); }
  if (e.sum) { L.push(['Coef. de infiltração Ci (L/m²·dia)', RES.f2(e.sum.Ci)]); L.push(['Área de infiltração A = N·C/Ci (m²)', RES.f2(e.sum.A)]); L.push(['Sumidouro(s)', e.sum.dim]); L.push(['Distância entre sumidouros (mín.)', RES.f2(e.sum.dist) + ' m']); }
  if (e.texto) L.push(['Ligação à rede', 'PVC DN ' + e.ramal.dn + ', i ≥ 1 %']);
  tabela(C, 0, 0, [7.5, 6.0], L, { titulo: 'MEMÓRIA DE CÁLCULO — ESGOTO', cab: 1 });
  return C;
}

function arcoPts(o) {
  let a0 = o.a0, a1 = o.a1; while (a1 < a0) a1 += 360;
  const n = Math.max(6, Math.ceil((a1 - a0) / 10)), pts = [];
  for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; pts.push([o.x + o.r * Math.cos(a), o.y + o.r * Math.sin(a)]); }
  return pts;
}
function dxfDe(C) {
  const n = v => (Math.round(v * 10000) / 10000).toString();
  const tx = s => String(s).replace(/[^\x20-\x7e]/g, ch => '\\U+' + ('0000' + ch.charCodeAt(0).toString(16).toUpperCase()).slice(-4));
  let e = '';
  C.E.forEach(o => {
    if (o.t === 'L') e += `0\nLINE\n8\n${o.l}\n10\n${n(o.x1)}\n20\n${n(o.y1)}\n30\n0\n11\n${n(o.x2)}\n21\n${n(o.y2)}\n31\n0\n`;
    else if (o.t === 'C') e += `0\nCIRCLE\n8\n${o.l}\n10\n${n(o.x)}\n20\n${n(o.y)}\n30\n0\n40\n${n(o.r)}\n`;
    else if (o.t === 'A') e += `0\nARC\n8\n${o.l}\n10\n${n(o.x)}\n20\n${n(o.y)}\n30\n0\n40\n${n(o.r)}\n50\n${n(o.a0)}\n51\n${n(o.a1)}\n`;
    else if (o.t === 'T') {
      const al = o.al === 'e' ? 2 : (o.al === 's' ? 0 : 1);
      e += `0\nTEXT\n8\n${o.l}\n10\n${n(o.x)}\n20\n${n(o.y)}\n30\n0\n40\n${n(o.h)}\n1\n${tx(o.txt)}\n50\n${n(o.ang || 0)}\n` + (al ? `72\n${al}\n11\n${n(o.x)}\n21\n${n(o.y)}\n31\n0\n` : '') + (o.vm ? `73\n2\n` : '');
    } else if (o.t === 'P') { e += `0\nPOLYLINE\n8\n${o.l}\n66\n1\n70\n${o.c ? 1 : 0}\n`; o.pts.forEach(p => { e += `0\nVERTEX\n8\n${o.l}\n10\n${n(p[0])}\n20\n${n(p[1])}\n30\n0\n`; }); e += `0\nSEQEND\n8\n${o.l}\n`; }
  });
  const L = Object.keys(LAY);
  return `0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n9\n$INSUNITS\n70\n6\n0\nENDSEC\n0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLTYPE\n70\n1\n0\nLTYPE\n2\nCONTINUOUS\n70\n0\n3\nSolid line\n72\n65\n73\n0\n40\n0.0\n0\nENDTAB\n0\nTABLE\n2\nLAYER\n70\n${L.length}\n` +
    L.map(k => `0\nLAYER\n2\nRES-${k}\n70\n0\n62\n${LAY[k][0]}\n6\nCONTINUOUS\n`).join('') + `0\nENDTAB\n0\nTABLE\n2\nSTYLE\n70\n1\n0\nSTYLE\n2\nSTANDARD\n70\n0\n40\n0.0\n41\n1.0\n50\n0.0\n71\n0\n42\n2.5\n3\ntxt\n4\n\n0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n${e.replace(/\n8\n([A-Z]+)\n/g, '\n8\nRES-$1\n')}0\nENDSEC\n0\nEOF\n`;
}
async function dwgDe(C) {
  if (!window.TCDWG) await carregarScript(location.origin + '/tc-dwg.min.js');
  const A = window.TCDWG, doc = new A.CadDocument(), lay = {};
  Object.keys(LAY).forEach(k => { const nm = 'RES-' + k; const l = new A.Layer(nm); l.name = nm; l.color = new A.Color(LAY[k][0]); doc.layers.add(l); lay[k] = l; });
  const add = (o, l) => { o.layer = lay[l] || lay.TEXTO; doc.modelSpace.entities.add(o); };
  const poly = (pts, cl, l) => { const p = new A.LwPolyline(); pts.forEach(q => { const v = new A.LwPolylineVertex(); v.location = new A.XY(q[0], q[1]); p.vertices.push(v); }); p.isClosed = cl; add(p, l); };
  C.E.forEach(o => {
    if (o.t === 'L') { const l = new A.Line(); l.startPoint = new A.XYZ(o.x1, o.y1, 0); l.endPoint = new A.XYZ(o.x2, o.y2, 0); add(l, o.l); }
    else if (o.t === 'C') { const c = new A.Circle(); c.center = new A.XYZ(o.x, o.y, 0); c.radius = o.r; add(c, o.l); }
    else if (o.t === 'A') poly(arcoPts(o), false, o.l);
    else if (o.t === 'T') {
      const w = o.al === 'm' ? o.txt.length * o.h * 0.5 : (o.al === 'e' ? o.txt.length * o.h : 0);
      const an = (o.ang || 0) * Math.PI / 180;
      const t = new A.TextEntity(o.txt); t.insertPoint = new A.XYZ(o.x - w * Math.cos(an) + (o.vm ? o.h / 2 * Math.sin(an) : 0), o.y - w * Math.sin(an) - (o.vm ? o.h / 2 * Math.cos(an) : 0), 0); t.height = o.h; t.rotation = an; add(t, o.l);
    } else if (o.t === 'P') poly(o.pts, o.c, o.l);
  });
  doc.header.version = A.ACadVersion.AC1015;
  return A.DwgWriter.writeToBuffer(doc);
}
function carregarScript(src) {
  return new Promise((ok, falha) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => falha(new Error('não carregou ' + src)); document.head.appendChild(s); });
}
