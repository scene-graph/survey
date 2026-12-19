/* The world in the middle of the home page, and the 3D stage. Both read the Blender data in data/tracks.json and data/cloud.json. */
(() => {
  'use strict';
  const { $, $$, el, svg, triple } = SG;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COL = { sofa: '#3A86FF', table: '#F77F00', mug: '#D62828', lamp: '#E0A000', shelf: '#8338EC', plant: '#2A9D4F', door: '#9C6644', window: '#4FA3B0', person: '#FF2E88', dining: '#C8A27A', counter: '#8D99AE', bed: '#B7C4D6' };
  const DUR = 12, MOMENT = 2, CLIP = [1, 9], SCAN = .5;
  const STATIC = [['table', 'in front of', 'sofa'], ['lamp', 'next to', 'sofa'], ['plant', 'next to', 'shelf']];
  // what holds in the world at time t (seconds)
  let EV = { enter: 2, pick: 4.8, place: 7.8, leave: 9.4, dine: 11.5 };   // replaced by the times read off the world video (tracks.json)
  const dynAt = t => [t < EV.pick ? ['mug', 'on', 'table'] : t < EV.place ? ['person', 'holding', 'mug'] : ['mug', 'on', 'shelf'],
  ...(t >= EV.enter + .3 && t < EV.pick ? [['person', 'approaching', 'table']] : t >= EV.place && t < EV.leave ? [['person', 'next to', 'shelf']] : t >= EV.dine ? [['person', 'next to', 'dining']] : [])];
  const fmt = t => `${t.toFixed(1)} s`;

  /* ---------- the world, its timeline, and the five descriptions around it ---------- */
  SG.worldMap = async (host, setStage) => {
    const T = await SG.load('tracks'); if (T.ev) EV = { ...EV, ...T.ev };
    const at = (key, id, t) => { const a = T[key][id], x = Math.max(0, Math.min(a.length - 1.001, t * T.fps)), i = Math.floor(x), u = x - i; return [a[i][0] + (a[i + 1][0] - a[i][0]) * u, a[i][1] + (a[i + 1][1] - a[i][1]) * u]; };
    const VW = 1200, VH = 760, IDS = Object.keys(T.world), MAIN = ['mug', 'table', 'shelf', 'person'];
    let sel = null, hov = null, raf, hotStage = null;

    const vid = el('video', { src: 'assets/world/world.mp4', loop: '', playsinline: '', preload: 'auto', 'aria-label': 'The apartment over twelve seconds: a person comes in, moves the mug from the table to the shelf, and walks to the kitchen' });
    vid.muted = true;
    const ov = svg('svg', { viewBox: `0 0 ${VW} ${VH}`, class: 'wm-ov', role: 'group', 'aria-label': 'Scene graph of the world at this moment' });
    const gCam = svg('g', { class: 'wm-cam' }), gE = svg('g'), gN = svg('g'); ov.append(gCam, gE, gN);
    // the camera of the photograph and the video
    const cp = T.cams.A.p, ct = T.cams.A.t, cx = cp[0] * VW, cy = cp[1] * VH, dx = ct[0] * VW - cx, dy = ct[1] * VH - cy, dl = Math.hypot(dx, dy), ux = dx / dl, uy = dy / dl, L = 250, wd = 120;
    gCam.append(svg('path', { d: `M${cx} ${cy} L${cx + ux * L - uy * wd} ${cy + uy * L + ux * wd} L${cx + ux * L + uy * wd} ${cy + uy * L - ux * wd} Z`, class: 'cone' }),
      svg('circle', { cx, cy, r: 17 }), svg('text', { x: cx - 40, y: cy + 48 }, 'camera'));
    const nodes = {};
    for (const id of IDS) {
      const g = svg('g', { class: 'wn' + (MAIN.includes(id) ? ' main' : ''), tabindex: 0, role: 'button', 'aria-label': id });
      const lab = svg('text', { x: 24, y: 9 }, id), left = id === 'table' || id === 'door';
      g.append(svg('circle', { r: 30, class: 'hit' }), svg('rect', { x: 14, y: -19, height: 38, rx: 19, class: 'bg' }), svg('circle', { r: 12, fill: COL[id] }), lab);
      g.addEventListener('click', e => { e.stopPropagation(); sel = sel === id ? null : id; frame(); });
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel = sel === id ? null : id; frame(); } });
      g.addEventListener('pointerenter', () => { hov = id; frame(); }); g.addEventListener('pointerleave', () => { hov = null; frame(); });
      gN.append(g); nodes[id] = g;
      const size = () => { try { const w = lab.getComputedTextLength() || id.length * 14; $('rect', g).setAttribute('width', w + 24); if (left) { lab.setAttribute('x', -(w + 26)); $('rect', g).setAttribute('x', -(w + 38)); } } catch (e) { } };
      requestAnimationFrame(size); document.fonts && document.fonts.ready.then(size);
    }
    const screen = el('div', { class: 'wm-screen' }, vid, ov);
    ov.addEventListener('click', () => { sel = null; frame(); });

    // timeline: one row per description, placed at the part of the world's time that it covers
    const ROWS = [['image', 'single observation, text', 'one viewpoint', MOMENT, MOMENT], ['video', 'episodic observation', 'one viewpoint', CLIP[0], CLIP[1]], ['space', 'multi-view observation', 'whole apartment', SCAN, SCAN], ['world', 'persistent state', 'whole apartment', 0, null]];
    const playBtn = el('button', { class: 'btn play', onclick: () => (vid.paused ? vid.play() : vid.pause()) }, 'Pause');
    const head = el('i', { class: 'wt-head' }), clock = el('span', { class: 'wt-clock' });
    const rows = el('div', { class: 'wt-rows' }, ...ROWS.map(([st, name, scope, a, b]) => el('button', { class: 'wt-row', 'data-stage': st, onclick: () => { vid.currentTime = b == null ? vid.currentTime : a; go(st); } },
      el('span', { class: 'wt-lab' }, name), el('span', { class: 'wt-track' }, el('i', { class: 'wt-bar' + (a === b ? ' tick' : '') + (b == null ? ' grow' : ''), style: `left:${a / DUR * 100}%;width:${b == null ? 0 : (b - a) / DUR * 100}%` })), el('span', { class: 'wt-scope' }, scope))), head);
    const time = el('div', { class: 'wm-time' }, el('div', { class: 'wt-top' }, playBtn, el('span', { class: 'wt-title' }, 'Time in the world'), clock), rows);
    const seekAt = e => { const r = $('.wt-track', rows).getBoundingClientRect(); vid.currentTime = Math.max(0, Math.min(DUR - .05, (e.clientX - r.left) / r.width * DUR)); frame(); };
    rows.addEventListener('pointerdown', e => { if (!e.target.closest('.wt-track')) return; seekAt(e); rows.onpointermove = seekAt; });
    addEventListener('pointerup', () => { rows.onpointermove = null; });
    vid.addEventListener('play', () => { playBtn.textContent = 'Pause'; loop(); }); vid.addEventListener('pause', () => { playBtn.textContent = 'Play'; });

    // cards
    const live = el('span', { class: 'wm-thumb wm-live' });
    const clip = el('video', { class: 'wm-thumb', src: 'assets/world/clip.mp4', loop: '', playsinline: '', preload: 'metadata' }); clip.muted = true;
    const mini = el('canvas', { class: 'wm-thumb wm-mini' });
    const img = src => el('span', { class: 'wm-thumb', style: `background-image:url(${src})` });
    const go = st => { setStage(st); };
    const card = (stage, thumb, from, to) => el('button', { class: 'wm-card', 'data-stage': stage, 'aria-pressed': 'false', onclick: () => go(stage) }, thumb, el('span', { class: 'wm-lab' }, el('b', {}, from)));
    const world = el('div', { class: 'wm-world' }, screen, time);
    const links = svg('svg', { class: 'wm-links', 'aria-hidden': 'true' });
    host.append(
      el('div', { class: 'wm-x' }, el('span', {}, 'one viewpoint'), el('em', {}, 'spatial scope'), el('span', {}, 'the whole environment')),
      el('div', { class: 'wm-y' }, el('span', {}, 'one moment'), el('em', {}, 'temporal scope'), el('span', {}, 'over time')),
      el('div', { class: 'wm-cell c11' }, card('image', img('assets/scenes/wA1.jpg'), 'Single observation of the world'),
        card('text', el('span', { class: 'wm-thumb wm-quote' }, '\u201cA red mug stands on an orange table \u2026\u201d'), 'Textual description of the world')),
      el('div', { class: 'wm-cell c12' }, card('video', clip, 'Episodic observation of the world')),
      world,
      el('div', { class: 'wm-cell c31' }, card('space', mini, 'Multi-view observation of the world')),
      el('div', { class: 'wm-cell c32' }, card('world', live, 'Persistent state of the world')),
      links);
    $$('.wm-card, .wt-row', host).forEach(b => { b.addEventListener('pointerenter', () => { hotStage = b.dataset.stage; frame(); }); b.addEventListener('pointerleave', () => { hotStage = null; frame(); }); });

    let lastRel = '';
    function frame() {
      const t = vid.currentTime || 0, dyn = dynAt(t), rels = [...dyn, ...STATIC], k = sel || hov;
      const here = id => id !== 'person' || t >= EV.enter;
      for (const id of IDS) {
        const [x, y] = at('world', id, t), g = nodes[id];
        g.setAttribute('transform', `translate(${x * VW} ${y * VH})`);
        g.style.display = here(id) ? '' : 'none';
        const inRel = rels.some(r => (r[0] === id || r[2] === id) && (r[0] === k || r[2] === k));
        g.classList.toggle('on', id === k || (k && inRel)); g.classList.toggle('dim', !!k && id !== k && !inRel);
        g.classList.toggle('lab', MAIN.includes(id) || id === k || (!!k && inRel));
      }
      const sig = rels.map(r => r.join()).join('|') + k;
      if (sig !== lastRel) { lastRel = sig; gE.innerHTML = ''; rels.forEach((r, i) => gE.append(svg('g', { class: 'we' + (i < dyn.length ? ' dyn' : '') + (k && (r[0] === k || r[2] === k) ? ' on' : '') + (k && r[0] !== k && r[2] !== k ? ' dim' : '') }, svg('line', {}), svg('rect', { height: 34, rx: 6 }), svg('text', {}, r[1])))); }
      rels.forEach((r, i) => {
        const g = gE.children[i], a = at('world', r[0], t), b = at('world', r[2], t), ln = g.children[0], tx = g.children[2], bg = g.children[1];
        ln.setAttribute('x1', a[0] * VW); ln.setAttribute('y1', a[1] * VH); ln.setAttribute('x2', b[0] * VW); ln.setAttribute('y2', b[1] * VH);
        const mx = (a[0] + b[0]) / 2 * VW, my = (a[1] + b[1]) / 2 * VH - 34; tx.setAttribute('x', mx); tx.setAttribute('y', my + 8);
        const w = r[1].length * 14.6 + 22; bg.setAttribute('x', mx - w / 2); bg.setAttribute('y', my - 17); bg.setAttribute('width', w);
      });
      head.style.left = `calc(var(--wl) + (100% - var(--wl) - var(--wr)) * ${t / DUR})`;
      const grow = $('.wt-bar.grow', rows); if (grow) grow.style.width = `${t / DUR * 100}%`;
      clock.textContent = fmt(t);
      live.innerHTML = `<small>now, ${fmt(t)}</small>` + dyn.map(r => triple(...r)).join('');
      const cur = hotStage || ($('.wm-card[aria-pressed="true"]', host) || {}).dataset?.stage;
      gCam.classList.toggle('on', cur === 'image' || cur === 'text' || cur === 'video');
      $$('.wt-row', rows).forEach(r => r.classList.toggle('on', r.dataset.stage === cur || (cur === 'text' && r.dataset.stage === 'image')));
    }
    function loop() { cancelAnimationFrame(raf); const f = () => { frame(); if (!vid.paused && document.body.dataset.route === 'home') raf = requestAnimationFrame(f); else if (!vid.paused) setTimeout(f, 600); }; f(); }

    // slowly turning point cloud on the 3D card
    SG.load('cloud').then(C => {
      const ctx = mini.getContext('2d'), P = C.pts.filter((p, i) => i % 3 === 0); let a = -.6;
      const draw = () => {
        const r = mini.getBoundingClientRect(); if (!r.width) return; const d = Math.min(2, devicePixelRatio || 1);
        if (mini.width !== Math.round(r.width * d)) { mini.width = Math.round(r.width * d); mini.height = Math.round(r.height * d); }
        const W = mini.width, H = mini.height, c = Math.cos(a), s = Math.sin(a), f = W / 11.5; ctx.clearRect(0, 0, W, H);
        for (const p of P) { const X = (p[0] - 4.3) * c - (p[2] - 2.1) * s, Z = (p[0] - 4.3) * s + (p[2] - 2.1) * c; ctx.fillStyle = `rgb(${p[3]},${p[4]},${p[5]})`; ctx.fillRect(W / 2 + X * f, H * .62 - p[1] * f * .8 + Z * f * .42, 1.6 * d, 1.6 * d); }
      };
      draw(); if (!reduce) setInterval(() => { if (document.body.dataset.route === 'home' && mini.getBoundingClientRect().bottom > 0) { a += .012; draw(); } }, 60);
    });

    const lay = () => {
      const R = host.getBoundingClientRect(), w = screen.getBoundingClientRect(); links.innerHTML = '';
      links.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`);
      $$('.wm-card', host).forEach(c => {
        const r = c.getBoundingClientRect(), left = r.left < w.left; if (r.right > w.left && r.left < w.right) return;
        links.append(svg('line', { x1: (left ? r.right : r.left) - R.left, y1: r.top + r.height / 2 - R.top, x2: (left ? w.left : w.right) - R.left, y2: Math.max(w.top + 20, Math.min(w.bottom - 20, r.top + r.height / 2)) - R.top, 'data-stage': c.dataset.stage, class: c.getAttribute('aria-pressed') === 'true' ? 'on' : '' }));
      });
    };
    new ResizeObserver(lay).observe(host); setTimeout(lay, 500);
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !reduce) { vid.play().catch(() => { }); clip.play().catch(() => { }); } else { vid.pause(); clip.pause(); } }), { threshold: .15 }).observe(world);
    frame(); if (reduce) playBtn.textContent = 'Play';
    return { refresh: frame };
  };

  /* ---------- stage: the 3D environment, seen from several viewpoints and fused ---------- */
  SG.stageSpace = host => {
    const cv = el('canvas', { class: 'cloud', tabindex: 0, 'aria-label': 'Point cloud of the apartment with the cameras that recorded it and its hierarchical scene graph. Drag to rotate.' });
    const note = el('p', { class: 'note' }), views = el('div', { class: 'views', role: 'group', 'aria-label': 'Viewpoints' }), side = el('div', { class: 'stage-side' });
    host.append(el('div', { class: 'stage-main' }, cv), side);
    let raf, ro, dead = false;
    SG.load('cloud').then(C => { if (!dead) init(C); });
    function init(C) {
      const ROOMS = [{ id: 'living room', x: [0, 5], z: [0, 4.2] }, { id: 'kitchen', x: [5, 8.6], z: [0, 2.1] }, { id: 'bedroom', x: [5, 8.6], z: [2.1, 4.2] }];
      const v3 = a => [a[0], a[2], a[1]];   // Blender (x, depth, height) to (x, height, depth)
      const OBJ = Object.entries(C.boxes).map(([id, [lo, hi]]) => { const p = [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2, (lo[1] + hi[1]) / 2]; return { id, p, top: hi[2], c: COL[id], room: (ROOMS.find(r => p[0] >= r.x[0] && p[0] <= r.x[1] && p[2] >= r.z[0] && p[2] <= r.z[1]) || ROOMS[0]).id }; });
      const REL = [['mug', 'on', 'table'], ['lamp', 'next to', 'sofa'], ['plant', 'next to', 'shelf'], ['table', 'in front of', 'sofa']];
      const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nrm = a => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const CAMS = Object.entries(C.cams).map(([k, c]) => { const p = v3(c.p), f = nrm(sub(v3(c.t), p)), r = nrm(crs(f, [0, 1, 0])), u = crs(r, f), th = Math.tan(c.fov * Math.PI / 360); return { k, id: 'view ' + k, p, f, r, u, th }; });
      const sees = (c, q) => { const d = sub(q, c.p), z = dot(d, c.f); return z > .15 && z < 7.5 && Math.abs(dot(d, c.r)) < z * c.th && Math.abs(dot(d, c.u)) < z * c.th * .65; };
      const pts = C.pts.map(a => { const q = [a[0], a[1], a[2]]; let m = 0, first = CAMS.length - 1; CAMS.forEach((c, i) => { if (sees(c, q)) { if (!m) first = i; m |= 1 << i; } }); return { x: a[0], y: a[1], z: a[2], c: [a[3], a[4], a[5]], o: a[6] >= 0 ? C.sids[a[6]] : null, r: C.rooms[a[7]], m, first }; });
      OBJ.forEach(o => { o.seen = CAMS.filter(c => sees(c, o.p)).map(c => c.id); });
      const nodes = [{ id: 'apartment', kind: 'building', p: [4.3, 4.4, 2.1] }, ...ROOMS.map(r => ({ id: r.id, kind: 'room', p: [(r.x[0] + r.x[1]) / 2, 3.1, (r.z[0] + r.z[1]) / 2] })),
      ...OBJ.map(o => ({ id: o.id, kind: 'object', room: o.room, c: o.c, p: [o.p[0], o.top + .4, o.p[2]] })), ...CAMS.map(c => ({ id: c.id, kind: 'camera', p: c.p, cam: c }))];
      const edges = [...ROOMS.map(r => ['apartment', r.id, 'contains']), ...OBJ.map(o => [o.room, o.id, 'contains']), ['living room', 'kitchen', 'connected to'], ['living room', 'bedroom', 'connected to'], ...REL.map(r => [r[0], r[2], r[1]])];
      const ctx = cv.getContext('2d');
      let yaw = -.5, pitch = .72, dist = 10.2, sel = null, hov = null, auto = !reduce, W = 0, H = 0, proj = [], layers = { object: true, room: true, building: true, camera: true }, cap = reduce ? CAMS.length : 0, capT = 0;
      const center = [4.3, .9, 2.0];
      const P = (x, y, z) => {
        const dx = x - center[0], dy = y - center[1], dz = z - center[2];
        const cx = Math.cos(yaw), sx = Math.sin(yaw), X = dx * cx - dz * sx, Z = dx * sx + dz * cx;
        const cp = Math.cos(pitch), sp = Math.sin(pitch), Y = dy * cp - Z * sp, D = dy * sp + Z * cp + dist;
        const f = H * 1.25 / D; return [W / 2 + X * f, H * .56 - Y * f, D, f];
      };
      const activeSet = () => {
        const k = sel || hov; if (!k) return null; const n = nodes.find(n => n.id === k); if (!n) return null;
        if (n.kind === 'camera') return { cam: CAMS.indexOf(n.cam), objs: new Set(OBJ.filter(o => o.seen.includes(n.id)).map(o => o.id)), rooms: new Set() };
        if (n.kind === 'building') return { objs: new Set(OBJ.map(o => o.id)), rooms: new Set(ROOMS.map(r => r.id)) };
        if (n.kind === 'room') return { objs: new Set(OBJ.filter(o => o.room === n.id).map(o => o.id)), rooms: new Set([n.id]) };
        return { objs: new Set([n.id]), rooms: new Set() };
      };
      function frustum(c, on, dpr) {
        const d = on ? 1.5 : .8, o = P(...c.p), cor = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => P(...[0, 1, 2].map(i => c.p[i] + (c.f[i] + c.r[i] * a * c.th + c.u[i] * b * c.th * .65) * d)));
        ctx.strokeStyle = on ? '#FFB238' : 'rgba(243,236,247,.7)'; ctx.lineWidth = (on ? 2.2 : 1.2) * dpr; ctx.beginPath();
        cor.forEach(q => { ctx.moveTo(o[0], o[1]); ctx.lineTo(q[0], q[1]); }); ctx.moveTo(cor[3][0], cor[3][1]); cor.forEach(q => ctx.lineTo(q[0], q[1])); ctx.stroke();
        if (on) { ctx.fillStyle = 'rgba(255,178,56,.13)'; ctx.beginPath(); ctx.moveTo(cor[3][0], cor[3][1]); cor.forEach(q => ctx.lineTo(q[0], q[1])); ctx.fill(); }
      }
      function draw() {
        const dpr = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect(); if (!r.width) return;
        if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
        W = cv.width; H = cv.height; ctx.clearRect(0, 0, W, H);
        const act = activeSet(), capI = Math.floor(cap), capturing = cap < CAMS.length;
        const pr = []; for (const p of pts) { if (capturing && p.first > capI) continue; const q = P(p.x, p.y, p.z); pr.push([q[0], q[1], q[2], q[3], p]); }
        pr.sort((a, b) => b[2] - a[2]);
        for (const [x, y, d, f, p] of pr) {
          let a = 1, lit = false;
          if (act) { lit = act.cam != null ? !!(p.m & (1 << act.cam)) : p.o ? act.objs.has(p.o) : act.rooms.has(p.r); a = lit ? 1 : .12; }
          else if (capturing && p.first === capI) { lit = true; }
          const s = Math.max(1.3, f * (p.o ? .034 : .026)), sh = lit && capturing ? 1.25 : 1;
          ctx.fillStyle = `rgba(${Math.min(255, p.c[0] * sh) | 0},${Math.min(255, p.c[1] * sh) | 0},${Math.min(255, p.c[2] * sh) | 0},${a})`;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
        const k = sel || hov;
        if (layers.camera) CAMS.forEach((c, i) => { if (!capturing || i <= capI) frustum(c, k === c.id || (capturing && i === capI), dpr); });
        proj = nodes.filter(n => layers[n.kind] && !(n.kind === 'camera' && capturing && CAMS.indexOf(n.cam) > capI) && !(capturing && n.kind !== 'camera')).map(n => ({ n, q: P(...n.p) }));
        const Q = id => proj.find(p => p.n.id === id);
        ctx.lineCap = 'round';
        for (const [a, b, lab] of edges) {
          const A = Q(a), B = Q(b); if (!A || !B) continue;
          const on = k && (a === k || b === k), rel = lab !== 'contains';
          ctx.strokeStyle = on ? '#fff' : rel ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.2)'; ctx.lineWidth = (on ? 2.4 : rel ? 1.6 : 1) * dpr;
          ctx.setLineDash(lab === 'connected to' ? [6 * dpr, 5 * dpr] : []);
          ctx.beginPath(); ctx.moveTo(A.q[0], A.q[1]); ctx.lineTo(B.q[0], B.q[1]); ctx.stroke(); ctx.setLineDash([]);
          if (rel && on) {
            ctx.font = `${12 * dpr}px "IBM Plex Mono", monospace`; ctx.textAlign = 'center';
            const mx = (A.q[0] + B.q[0]) / 2, my = (A.q[1] + B.q[1]) / 2, tw = ctx.measureText(lab).width + 12 * dpr;
            ctx.fillStyle = 'rgba(26,16,38,.88)'; ctx.fillRect(mx - tw / 2, my - 9 * dpr, tw, 18 * dpr); ctx.fillStyle = '#fff'; ctx.fillText(lab, mx, my + 4 * dpr);
          }
        }
        for (const { n, q } of proj.sort((a, b) => b.q[2] - a.q[2])) {
          const on = n.id === k || (act && act.cam == null && (act.objs.has(n.id) || act.rooms.has(n.id))) || (act && act.cam != null && act.objs.has(n.id));
          const cam = n.kind === 'camera', rad = (cam ? 7 : n.kind === 'object' ? 6 : n.kind === 'room' ? 9 : 12) * dpr;
          ctx.beginPath();
          if (n.kind === 'object') ctx.arc(q[0], q[1], rad, 0, 7); else if (cam) { ctx.moveTo(q[0], q[1] - rad); ctx.lineTo(q[0] + rad, q[1]); ctx.lineTo(q[0], q[1] + rad); ctx.lineTo(q[0] - rad, q[1]); ctx.closePath(); } else ctx.roundRect(q[0] - rad, q[1] - rad, rad * 2, rad * 2, n.kind === 'room' ? 4 * dpr : 0);
          ctx.fillStyle = cam ? '#FFB238' : n.kind === 'object' ? n.c : n.kind === 'room' ? '#35D0BA' : '#F3ECF7'; ctx.globalAlpha = k && !on ? .35 : 1; ctx.fill();
          ctx.lineWidth = (on ? 3 : 1.5) * dpr; ctx.strokeStyle = on ? '#fff' : 'rgba(26,16,38,.9)'; ctx.stroke();
          if (n.kind !== 'object' || on) {
            ctx.font = `${n.kind === 'object' || cam ? 500 : 600} ${(n.kind === 'object' || cam ? 12.5 : 14) * dpr}px "IBM Plex Sans", sans-serif`; ctx.textAlign = 'left';
            const tw = ctx.measureText(n.id).width; ctx.fillStyle = 'rgba(26,16,38,.85)'; ctx.fillRect(q[0] + rad + 4 * dpr, q[1] - 10 * dpr, tw + 10 * dpr, 20 * dpr);
            ctx.fillStyle = '#F3ECF7'; ctx.fillText(n.id, q[0] + rad + 9 * dpr, q[1] + 4.5 * dpr);
          }
          ctx.globalAlpha = 1; n._q = q; n._r = rad;
        }
        cv._pr = pr;
        $$('button', views).forEach((b, i) => { b.classList.toggle('on', k === CAMS[i].id || (capturing && i === capI)); b.classList.toggle('wait', capturing && i > capI); });
      }
      const hit = e => {
        const r = cv.getBoundingClientRect(), s = cv.width / r.width, x = (e.clientX - r.left) * s, y = (e.clientY - r.top) * s;
        let best = null, bd = 1e9;
        for (const { n } of proj) { if (!n._q) continue; const d = Math.hypot(n._q[0] - x, n._q[1] - y); if (d < n._r + 8 * s && d < bd) { bd = d; best = n.id; } }
        if (best) return best;
        bd = 7 * s; const pr = cv._pr || [];
        for (let i = pr.length - 1; i >= 0; i--) { const p = pr[i]; if (!p[4].o) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = p[4].o; } }
        return best;
      };
      const explain = () => {
        const n = nodes.find(n => n.id === sel);
        if (cap < CAMS.length) return note.textContent = 'Each camera adds the points that it sees to one map.';
        if (!n) return note.textContent = '';
        if (n.kind === 'camera') { const o = OBJ.filter(o => o.seen.includes(n.id)).map(o => `<b>${o.id}</b>`); return note.innerHTML = `From <b>${n.id}</b> the camera sees ${o.length ? o.join(', ') : 'no object'}. The bright points are the part of the apartment in its field of view.`; }
        if (n.kind === 'building') return note.innerHTML = `The <b>apartment</b> is the root of the hierarchy and contains three rooms.`;
        if (n.kind === 'room') return note.innerHTML = `Room <b>${n.id}</b> contains ${OBJ.filter(o => o.room === n.id).map(o => `<b>${o.id}</b>`).join(', ')}. ` + edges.filter(e => e[2] === 'connected to' && (e[0] === n.id || e[1] === n.id)).map(e => triple(e[0], e[2], e[1])).join(' ');
        const o = OBJ.find(o => o.id === n.id);
        note.innerHTML = `Object <b>${n.id}</b> is one node, although ${o.seen.length > 1 ? `${o.seen.length} cameras see it (${o.seen.join(', ')})` : o.seen.length ? `only ${o.seen[0]} sees it` : 'no camera centers on it'}. ${triple(n.room, 'contains', n.id)} ` + REL.filter(r => r[0] === n.id || r[2] === n.id).map(r => triple(...r)).join(' ');
      };
      const pick = id => { sel = sel === id ? null : id; auto = false; cap = CAMS.length; explain(); draw(); };
      CAMS.forEach(c => views.append(el('button', { 'aria-label': c.id, onclick: () => pick(c.id) }, el('img', { src: `assets/world/view${c.k}.jpg`, alt: '' }), el('span', {}, c.id))));
      let drag = null, moved = false;
      cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, yaw, pitch]; moved = false; auto = false; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener('pointermove', e => {
        if (drag) { const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; yaw = drag[2] + dx * .008; pitch = Math.max(.12, Math.min(1.35, drag[3] + dy * .006)); draw(); }
        else { const h = hit(e); if (h !== hov) { hov = h; cv.style.cursor = h ? 'pointer' : 'grab'; draw(); } }
      });
      cv.addEventListener('pointerup', e => { if (!moved) { const h = hit(e); if (h) pick(h); else { sel = null; explain(); draw(); } } drag = null; });
      cv.addEventListener('pointerleave', () => { if (hov) { hov = null; draw(); } });
      cv.addEventListener('wheel', e => { if (!e.ctrlKey && Math.abs(e.deltaY) < 40) return; e.preventDefault(); dist = Math.max(6, Math.min(18, dist + e.deltaY * .01)); draw(); }, { passive: false });
      cv.addEventListener('keydown', e => { const m = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (m) { e.preventDefault(); yaw += m[0]; pitch = Math.max(.12, Math.min(1.35, pitch + m[1])); auto = false; draw(); } });
      const loop = now => {
        if (cap < CAMS.length) { if (!capT) capT = now; cap = Math.min(CAMS.length, (now - capT) / 1100); yaw += .003; if (cap >= CAMS.length) explain(); draw(); }
        else if (auto) { yaw += .0016; draw(); }
        raf = requestAnimationFrame(loop);
      };
      const replay = el('button', { class: 'btn', onclick: () => { sel = null; cap = 0; capT = 0; explain(); } }, 'Replay the capture');
      const tog = el('div', { class: 'layers', role: 'group', 'aria-label': 'Layers of the graph' }, ...[['building', 'Building'], ['room', 'Rooms'], ['object', 'Objects'], ['camera', 'Cameras']].map(([k, t]) =>
        el('button', { 'aria-pressed': 'true', onclick: e => { layers[k] = !layers[k]; e.currentTarget.setAttribute('aria-pressed', layers[k]); draw(); } }, t)));
      side.append(el('p', {}, 'Five cameras record the still apartment from different viewpoints, and their points are fused into one 3D map. The spatial scope grows from one view to the whole environment: an object seen from several viewpoints is one node, and layers for rooms and the building sit above the objects.'),
        views, el('div', { class: 'space-ctl' }, replay, tog), note);
      explain(); raf = requestAnimationFrame(loop);
      ro = new ResizeObserver(draw); ro.observe(cv);
    }
    return () => { dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); };
  };
})();
