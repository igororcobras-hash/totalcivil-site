/* ═══════════════════════════════════════════════════════════════════
   40-3d.js — visualização 3D (three r128 + OrbitControls do jsdelivr)
   Coordenadas: X = largura do lote (da esquerda), Z = da frente (rua) para o fundo, Y = altura.
   ═══════════════════════════════════════════════════════════════════ */
const T3 = { pav: 'todos', tel: true, lote: true, esg: true, ren: null, raf: 0 };
const T3CDN = 'https://cdn.jsdelivr.net/npm/three@0.128.0/';
async function t3Libs() {
  if (!window.THREE) await carregarScript(T3CDN + 'build/three.min.js');
  if (!THREE.OrbitControls) await carregarScript(T3CDN + 'examples/js/controls/OrbitControls.js');
}
function t3Parar() {
  if (T3.raf) cancelAnimationFrame(T3.raf); T3.raf = 0;
  if (T3.ro) { T3.ro.disconnect(); T3.ro = null; }
  if (T3.ren) { try { T3.ren.dispose(); T3.ren.forceContextLoss && T3.ren.forceContextLoss(); } catch (e) { } T3.ren = null; }
}
window.t3Parar = t3Parar;
async function t3Abrir(el) {
  if (!el) return;
  t3Parar();
  try { await t3Libs(); } catch (e) { el.innerHTML = '<div id="t3-msg">⚠ Não foi possível carregar o 3D (sem internet?). As plantas, cortes e pranchas continuam funcionando.</div>'; return; }
  if (!document.body.contains(el)) return;
  el.innerHTML = '';
  const ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(ren.domElement); T3.ren = ren;
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#cfe3f3'); sc.fog = new THREE.Fog('#cfe3f3', 80, 260);
  const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
  const ctl = new THREE.OrbitControls(cam, ren.domElement); ctl.enableDamping = true; ctl.dampingFactor = 0.12; ctl.maxPolarAngle = Math.PI * 0.495;
  T3.sc = sc; T3.cam = cam; T3.ctl = ctl;
  sc.add(new THREE.HemisphereLight('#ffffff', '#8a9a7a', 0.75));
  const sol = new THREE.DirectionalLight('#fff6e6', 0.8); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  sc.add(sol); sc.add(sol.target); T3.sol = sol;
  /* barra */
  const bar = document.createElement('div'); bar.id = 't3-bar';
  const ks = []; R.lista.forEach(l => { if (!ks.some(x => x.nome === l.nome)) ks.push(l); });
  bar.innerHTML = `<select class="bt peq" id="t3-pav" title="Pavimento"><option value="todos">Todos os pavimentos</option>${R.lista.map((l, i) => `<option value="${i}"${String(i) === T3.pav ? ' selected' : ''}>Até: ${h(l.nome)}</option>`).join('')}</select>
    <button class="bt peq${T3.tel ? ' on' : ''}" data-t3="tel">Telhado</button><button class="bt peq${T3.lote ? ' on' : ''}" data-t3="lote">Lote</button><button class="bt peq${T3.esg ? ' on' : ''}" data-t3="esg">Esgoto</button>
    <button class="bt peq" data-t3="v-persp">Perspectiva</button><button class="bt peq" data-t3="v-topo">Topo</button><button class="bt peq" data-t3="v-frente">Frente</button><button class="bt peq" data-t3="png">⬇ PNG</button>`;
  el.appendChild(bar);
  const leg = document.createElement('div'); leg.id = 't3-leg'; el.appendChild(leg);
  bar.addEventListener('click', ev => {
    const b = ev.target.closest('[data-t3]'); if (!b) return; const k = b.dataset.t3;
    if (k === 'tel' || k === 'lote' || k === 'esg') { T3[k] = !T3[k]; b.classList.toggle('on', T3[k]); t3Montar(); }
    else if (k === 'png') t3PNG();
    else t3Vista(k.slice(2));
  });
  bar.querySelector('#t3-pav').addEventListener('change', ev => { T3.pav = ev.target.value; t3Montar(); });
  const ajusta = () => { const w = el.clientWidth || 600, hh = el.clientHeight || 400; ren.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix(); };
  ajusta(); T3.ro = new ResizeObserver(ajusta); T3.ro.observe(el);
  t3Montar(); t3Vista('persp');
  const loop = () => { if (!T3.ren) return; T3.raf = requestAnimationFrame(loop); ctl.update(); ren.render(sc, cam); };
  loop();
}
window.t3Abrir = t3Abrir;

function t3Mat(cor, op) {
  const o = Object.assign({ color: new THREE.Color(cor || '#dddddd'), roughness: 0.85, metalness: 0 }, op || {});
  return new THREE.MeshStandardMaterial(o);
}
function t3Box(g, x0, y0, z0, x1, y1, z1, mat) {
  const w = Math.abs(x1 - x0), hh = Math.abs(y1 - y0), d = Math.abs(z1 - z0);
  if (w < 1e-3 || hh < 1e-3 || d < 1e-3) return null;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
}
function t3Montar() {
  const sc = T3.sc; if (!sc) return;
  if (T3.grp) { sc.remove(T3.grp); T3.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  const g = new THREE.Group(); T3.grp = g; sc.add(g);
  const Tn = P.terreno, tes = +Tn.testada || 10, prof = +Tn.prof || 25, rL = +Tn.recL || 0, rF = +Tn.recF || 0;
  const W = R.G.W, D = R.G.D, AG = RES.acabGeral(P);
  const X = x => rL + x, Z = y => rF + y;
  /* terreno, passeio e rua */
  if (T3.lote) {
    t3Box(g, 0, -0.06, 0, tes, -0.01, prof, t3Mat('#7fae5a'));
    const ps = +Tn.passeio || 2, lr = +Tn.largRua || 10;
    t3Box(g, -8, -0.06, -ps, tes + 8, 0.08, 0, t3Mat('#c9c6bd'));
    t3Box(g, -8, -0.14, -ps - lr, tes + 8, -0.04, -ps, t3Mat('#55595f'));
    const linha = t3Mat('#f1f1f1');
    for (let x = -7; x < tes + 7; x += 3) t3Box(g, x, -0.039, -ps - lr / 2 - 0.06, x + 1.5, -0.035, -ps - lr / 2 + 0.06, linha);
    /* muro baixo de divisa (só desenho) */
    const muro = t3Mat('#e9e3d6');
    t3Box(g, -0.08, 0, 0, 0.0, 1.8, prof, muro); t3Box(g, tes, 0, 0, tes + 0.08, 1.8, prof, muro); t3Box(g, 0, 0, prof, tes, 1.8, prof + 0.08, muro);
  }
  /* pavimentos */
  const ate = T3.pav === 'todos' ? R.lista.length - 1 : +T3.pav;
  const corFach = AG.corFach || '#e8e0d0';
  const vidro = t3Mat('#9cc9e6', { transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.1 });
  const porta = t3Mat('#8a5a35');
  const lj = R.niv.laje || 0.12;
  R.lista.forEach((l, i) => {
    if (i > ate) return;
    const d = l.d; if (!d) return;
    const z0 = l.z, pd = l.pd;
    /* pisos */
    d.rooms.forEach(r => {
      if (r.t === 'poco') return;
      let ac = null; try { ac = RES.acabDe(P, r); } catch (e) { }
      const cor = r.aberto ? '#bdb8ad' : ((ac && ac.corPiso) || '#d8cbb3');
      t3Box(g, X(r.x), z0 - 0.02, Z(r.y), X(r.x + r.w), z0 + 0.01, Z(r.y + r.h), t3Mat(cor));
    });
    if (i === 0) t3Box(g, X(-0.1), -0.25, Z(-0.1), X(W + 0.1), z0 - 0.02, Z(D + 0.1), t3Mat('#b9b3a8'));
    /* paredes com vãos */
    d.segs.forEach(s => {
      if (s.tipo !== 'int' && s.tipo !== 'ext') return;
      const e = s.e || 0.15;
      let cor = corFach;
      if (s.tipo === 'int') { const rr = s.P || s.N; try { cor = (RES.acabDe(P, rr) || {}).corP || '#f2efe8'; } catch (er) { cor = '#f2efe8'; } }
      const mat = t3Mat(cor);
      const caixa = (a, b, y0, y1, m) => {
        if (s.o === 'h') t3Box(g, X(a), z0 + y0, Z(s.c - e / 2), X(b), z0 + y1, Z(s.c + e / 2), m || mat);
        else t3Box(g, X(s.c - e / 2), z0 + y0, Z(a), X(s.c + e / 2), z0 + y1, Z(b), m || mat);
      };
      const abs = s.ab.slice().sort((p, q) => p.c - q.c);
      let a = s.a;
      abs.forEach(ab => {
        const a0 = ab.c - ab.w / 2, a1 = ab.c + ab.w / 2;
        if (a0 > a) caixa(a, a0, 0, pd);
        const top = Math.min(pd, ab.peit + ab.h);
        if (ab.peit > 0) caixa(a0, a1, 0, ab.peit);
        if (top < pd) caixa(a0, a1, top, pd);
        if (ab.tipo === 'janela' || ab.tipo === 'portajanela') {
          if (s.o === 'h') t3Box(g, X(a0), z0 + ab.peit, Z(s.c - 0.015), X(a1), z0 + top, Z(s.c + 0.015), vidro);
          else t3Box(g, X(s.c - 0.015), z0 + ab.peit, Z(a0), X(s.c + 0.015), z0 + top, Z(a1), vidro);
        } else if (ab.entrada && s.tipo === 'ext') {
          if (s.o === 'h') t3Box(g, X(a0 + 0.02), z0, Z(s.c - 0.02), X(a1 - 0.02), z0 + top, Z(s.c + 0.02), porta);
          else t3Box(g, X(s.c - 0.02), z0, Z(a0 + 0.02), X(s.c + 0.02), z0 + top, Z(a1 - 0.02), porta);
        }
        a = Math.max(a, a1);
      });
      if (a < s.b) caixa(a, s.b, 0, pd);
    });
    /* laje do teto (só a do último pavimento mostrado e as intermediárias) */
    const laje = t3Mat('#d9d6cf');
    if (i < ate || T3.pav === 'todos') {
      d.rooms.forEach(r => { if (r.t === 'escada' && i < R.lista.length - 1) return; t3Box(g, X(r.x), z0 + pd, Z(r.y), X(r.x + r.w), z0 + pd + lj, Z(r.y + r.h), laje); });
    }
  });
  /* cobertura */
  if (T3.tel && T3.pav === 'todos') {
    const top = R.niv.topo + lj, E = P.edif, cob = RES.COBERTURAS[E.cob] || RES.COBERTURAS.ceramica;
    const corTel = { ceramica: '#b5562d', fibro: '#9aa0a6', metalica: '#8fa3b8', laje: '#cfcac0' }[E.cob] || '#b5562d';
    if (cob.laje) {
      const pl = +E.platibanda || 1, m = t3Mat(corFach);
      t3Box(g, X(0), top, Z(0), X(W), top + pl, Z(0.15), m); t3Box(g, X(0), top, Z(D - 0.15), X(W), top + pl, Z(D), m);
      t3Box(g, X(0), top, Z(0), X(0.15), top + pl, Z(D), m); t3Box(g, X(W - 0.15), top, Z(0), X(W), top + pl, Z(D), m);
      if (E.caixa !== false) { const cw = Math.min(3, W * 0.3); t3Box(g, X(W / 2 - cw / 2), top, Z(D / 2 - 1), X(W / 2 + cw / 2), top + 1.6, Z(D / 2 + 1), t3Mat('#dcdcdc')); }
    } else {
      const b = +E.beiral || 0.6, inc = cob.inc, hR = (D / 2 + b) * inc;
      const geo = new THREE.BufferGeometry();
      const x0 = X(-b), x1 = X(W + b), zf = Z(-b), zm = Z(D / 2), zb = Z(D + b), y0 = top, y1 = top + hR;
      const v = [x0, y0, zf, x1, y0, zf, x1, y1, zm, x0, y0, zf, x1, y1, zm, x0, y1, zm,
        x0, y1, zm, x1, y1, zm, x1, y0, zb, x0, y1, zm, x1, y0, zb, x0, y0, zb];
      geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
      const tel = new THREE.Mesh(geo, t3Mat(corTel, { side: THREE.DoubleSide })); tel.castShadow = true; g.add(tel);
      /* oitões */
      const og = new THREE.BufferGeometry(), y = top, yy = top + (D / 2) * inc;
      og.setAttribute('position', new THREE.Float32BufferAttribute([X(0), y, Z(0), X(0), y, Z(D), X(0), yy, Z(D / 2), X(W), y, Z(0), X(W), yy, Z(D / 2), X(W), y, Z(D)], 3));
      og.computeVertexNormals(); g.add(new THREE.Mesh(og, t3Mat(corFach, { side: THREE.DoubleSide })));
    }
  }
  /* esgoto */
  if (T3.esg && T3.lote) {
    const S = sitLayout(P, R), m = t3Mat('#3b7dc4'), ms = t3Mat('#c8a46a');
    S.itens.forEach(it => {
      if (it.t === 'ci') { t3Box(g, it.x - 0.3, -0.02, it.y - 0.3, it.x + 0.3, 0.05, it.y + 0.3, m); return; }
      if (it.ret) { t3Box(g, it.x - it.d / 2, -0.02, it.y - it.w / 2, it.x + it.d / 2, 0.06, it.y + it.w / 2, m); return; }
      const c = new THREE.Mesh(new THREE.CylinderGeometry(it.d / 2, it.d / 2, 0.08, 32), it.t === 'sum' ? ms : m);
      c.position.set(it.x, 0.02, it.y); g.add(c);
    });
  }
  /* sol e legenda */
  const cx = X(W / 2), cz = Z(D / 2), Rr = Math.max(tes, prof, 20);
  T3.sol.position.set(cx + Rr * 0.8, Rr * 1.4, cz - Rr * 0.9); T3.sol.target.position.set(cx, 0, cz);
  const s = T3.sol.shadow.camera; s.left = s.bottom = -Rr; s.right = s.top = Rr; s.near = 1; s.far = Rr * 5; s.updateProjectionMatrix();
  const leg = document.getElementById('t3-leg');
  if (leg) leg.innerHTML = `${h(P.nome || '')}<br>Área construída ${n2(R.areas.tot)} m² · ${R.niv.L.length} pav. · altura ${n2(R.niv.topo + lj)} m`;
}
function t3Vista(v) {
  const Tn = P.terreno, cx = (+Tn.recL || 0) + R.G.W / 2, cz = (+Tn.recF || 0) + R.G.D / 2, H = R.niv.topo + 1;
  const d = Math.max(R.G.W, R.G.D, H) * 2.1 + 6;
  T3.ctl.target.set(cx, H * 0.35, cz);
  if (v === 'topo') T3.cam.position.set(cx, d * 1.4, cz + 0.01);
  else if (v === 'frente') T3.cam.position.set(cx, H * 0.6, cz - d * 1.1);
  else T3.cam.position.set(cx - d * 0.75, d * 0.6, cz - d * 0.85);
  T3.ctl.update();
}
function t3PNG() {
  if (!T3.ren) return toast('Abra a aba 3D primeiro.');
  T3.ren.render(T3.sc, T3.cam);
  T3.ren.domElement.toBlob(b => baixar(nomeArq('_3d.png'), b, 'image/png'), 'image/png');
}
window.t3PNG = t3PNG;
