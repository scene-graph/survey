/* Survey page: hero scene, the five stages, and the sufficiency ladder. */
(() => {
  const { $, $$, el, svg, esc, route, scenePanel, triple, TEAM, copy } = SG;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let built = false, stop = () => { };

  const ROOM = [['mug', 'on', 'table'], ['table', 'in front of', 'sofa'], ['lamp', 'next to', 'sofa'], ['plant', 'next to', 'shelf'], ['shelf', 'next to', 'window']];

  const describe = (sel, rels, empty) => {
    if (sel.edge != null) { const r = rels[sel.edge]; return `Relation ${triple(r[0], r[1], r[2])}: an edge between two nodes.`; }
    if (sel.nodes.length) {
      const n = sel.nodes[0], rs = rels.filter(r => r[0] === n || r[2] === n);
      return `Node <b>${esc(n)}</b>, tied to the pixels that show it. ` + (rs.length ? rs.map(r => triple(r[0], r[1], r[2])).join(' ') : 'No relation to another object is recorded.');
    }
    return empty;
  };

  function tripleList(rels, panel, extraCls = () => '') {
    const ul = el('ul', { class: 'triples' });
    rels.forEach((r, i) => ul.append(el('li', {}, el('button', {
      class: 'triple-btn ' + extraCls(r), html: triple(r[0], r[1], r[2]),
      onclick: () => panel().select({ nodes: [r[0], r[2]], edge: i }),
    }))));
    return ul;
  }
  const markList = (ul, sel) => $$('button', ul).forEach((b, i) => b.classList.toggle('on', sel.edge === i));

  /* ---------- stage: image ---------- */
  function stageImage(host) {
    const left = el('div', {}), note = el('p', { class: 'note' });
    let ul;
    const empty = '';
    const p = scenePanel(left, { scene: 'wA1', rels: ROOM, onSelect: s => { note.innerHTML = describe(s, ROOM, empty); markList(ul, s); } });
    ul = tripleList(ROOM, () => p);
    note.innerHTML = empty;
    host.append(el('div', { class: 'stage-main' }, left), el('div', { class: 'stage-side' },
      el('p', {}, 'The camera in the apartment takes one photograph, so the image shows one viewpoint at one moment. In its scene graph, the nodes are the objects, the edges are the relations between them, and each node is tied to the pixels that show the object.'),
      ul, note));
  }

  /* ---------- stage: text ---------- */
  function stageText(host) {
    const T = [['A '], ['red', 'a:mug'], [' '], ['mug', 'n:mug'], [' '], ['stands on', 'e:0'], [' an '], ['orange', 'a:table'], [' '], ['table', 'n:table'], [' '], ['in front of', 'e:1'], [' a '], ['blue', 'a:sofa'], [' '], ['sofa', 'n:sofa'],
    ['. A '], ['lamp', 'n:lamp'], [' '], ['stands next to', 'e:2'], [' the sofa.']];
    const R = [['mug', 'stands on', 'table'], ['table', 'in front of', 'sofa'], ['lamp', 'stands next to', 'sofa']];
    const A = { mug: 'red', table: 'orange', sofa: 'blue' };
    const P = { mug: [80, 80], table: [320, 80], sofa: [560, 80], lamp: [560, 205] };
    const COL = { mug: '#D62828', table: '#F77F00', sofa: '#3A86FF', lamp: '#E0A000' };
    let cur = null, photo;
    const sent = el('p', { class: 'sentence' });
    T.forEach(([t, k]) => sent.append(k ? el('button', { class: 'tok tok-' + k[0], 'data-k': k, onclick: () => pick(k) }, t) : t));
    const g = svg('svg', { class: 'textgraph', viewBox: '0 0 640 245', role: 'img', 'aria-label': 'Scene graph parsed from the sentence' });
    svg; g.append(svg('defs', {}, svg('marker', { id: 'arr', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, svg('path', { d: 'M0 0L10 5L0 10z', fill: 'currentColor' }))));
    R.forEach((r, i) => {
      const [x1, y1] = P[r[0]], [x2, y2] = P[r[2]], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      const e = svg('g', { class: 'tg-edge', 'data-k': 'e:' + i });
      e.append(svg('line', { x1: x1 + ux * 58, y1: y1 + uy * 26, x2: x2 - ux * 62, y2: y2 - uy * 28, 'marker-end': 'url(#arr)' }),
        svg('text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 9, 'text-anchor': 'middle' }, r[1]));
      e.addEventListener('click', () => pick('e:' + i)); g.append(e);
    });
    Object.entries(P).forEach(([n, [x, y]]) => {
      const nd = svg('g', { class: 'tg-node', 'data-k': 'n:' + n });
      nd.append(svg('rect', { x: x - 56, y: y - 22, width: 112, height: 44, rx: 22 }), svg('circle', { cx: x - 36, cy: y, r: 7, fill: COL[n] }), svg('text', { x: x - 20, y: y + 6 }, n));
      nd.addEventListener('click', () => pick('n:' + n)); g.append(nd);
      if (A[n]) {
        const a = svg('g', { class: 'tg-attr', 'data-k': 'a:' + n });
        a.append(svg('line', { x1: x + 30, y1: y - 22, x2: x + 62, y2: y - 40 }), svg('rect', { x: x + 50, y: y - 62, width: 62, height: 26, rx: 6 }), svg('text', { x: x + 81, y: y - 44, 'text-anchor': 'middle' }, A[n]));
        a.addEventListener('click', () => pick('a:' + n)); g.append(a);
      }
    });
    const note = el('p', { class: 'note' });
    const empty = '';
    function pick(k) {
      cur = cur === k ? null : k;
      const [t, v] = (cur || ':').split(':'); let nodes = [], keys = new Set(cur ? [cur] : []);
      if (t === 'n') { nodes = [v]; if (A[v]) keys.add('a:' + v); }
      if (t === 'a') { nodes = [v]; keys.add('n:' + v); }
      if (t === 'e') { const r = R[+v]; nodes = [r[0], r[2]]; keys.add('n:' + r[0]); keys.add('n:' + r[2]); }
      $$('[data-k]', host).forEach(x => x.classList.toggle('on', keys.has(x.dataset.k)));
      host.classList.toggle('has-pick', !!cur);
      photo.select({ nodes, edge: null }, true); if (!nodes.length) photo.select({ nodes: [], edge: null }, true);
      note.innerHTML = !cur ? empty : t === 'e' ? `The verb phrase becomes an edge: ${triple(...R[+v])}.` : t === 'a' ? `The adjective becomes an attribute of the node <b>${esc(v)}</b>.` : `The noun becomes the node <b>${esc(v)}</b>${A[v] ? ` with the attribute <b>${A[v]}</b>` : ''}.`;
    }
    const ph = el('div', {});
    photo = scenePanel(ph, { scene: 'wA1', rels: [], only: Object.keys(P), onSelect: s => { const n = s.nodes[0]; cur = null; if (n && P[n]) pick('n:' + n); else pick(null); } });
    note.innerHTML = empty;
    host.append(el('div', { class: 'stage-main text-main' }, sent, g), el('div', { class: 'stage-side' },
      el('p', {}, 'A sentence describes the same moment in words. A parser turns nouns into nodes, adjectives into attributes, and verb phrases into edges, and aligning the nodes with the regions of the photograph connects the two descriptions.'),
      ph, note));
  }

  /* ---------- stage: video (the scene graph is drawn in the video itself) ---------- */
  function stageVideo(host) {
    const vid = el('video', { src: 'assets/world/clip.mp4', muted: '', loop: '', playsinline: '', preload: 'auto' }); vid.muted = true;
    const cv = el('canvas', { class: 'vg-cv' }), box = el('div', { class: 'vg' }, vid, cv), ctx = cv.getContext('2d');
    const chips = el('div', { class: 'vg-chips' }), log = el('ol', { class: 'vg-log' });
    const playBtn = el('button', { class: 'btn play', onclick: () => setPlay(!playing) });
    const bar = el('div', { class: 'vg-bar', role: 'slider', tabindex: 0, 'aria-label': 'Position in the clip', 'aria-valuemin': 0 }), head = el('i', { class: 'vg-head' }), clock = el('span', { class: 'vg-clock mono' });
    bar.append(head);
    let D, sel = null, hov = null, playing = !reduce, raf, W = 0, H = 0;
    const KEYS = ['table', 'shelf', 'person', 'mug'], NAME = { dining: 'dining table' };
    const color = k => (D.objs[k] || {}).color || D.colors[k];
    const inside = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
    // what the clip shows at time t: outline and anchor of every key object that is in view
    function state(t) {
      const f = Math.min(D.person.length - 1, Math.max(0, t * D.fps)), i = Math.floor(f), j = Math.min(D.person.length - 1, i + 1), u = f - i, o = {};
      for (const k of ['table', 'shelf']) o[k] = { poly: D.objs[k].poly, c: D.objs[k].c, since: 0 };
      const a = D.person[i], b = D.person[j];
      if (a) { const poly = b && b.length === a.length ? a.map((p, n) => [p[0] + (b[n][0] - p[0]) * u, p[1] + (b[n][1] - p[1]) * u]) : a, pa = D.pc[i], pb = D.pc[j] || pa; o.person = { poly, c: [pa[0] + (pb[0] - pa[0]) * u, pa[1] + (pb[1] - pa[1]) * u], since: D.ev.enter }; }
      const m = D.mug[i], n = D.mug[j]; o.mug = { c: [m[0] + (n[0] - m[0]) * u, m[1] + (n[1] - m[1]) * u], r: .021, since: 0 };
      return o;
    }
    const relsAt = t => D.rels.filter(r => t >= r[3] && t < r[4] + (r[4] >= D.dur ? 1 : 0) && (r[0] !== 'person' || t >= D.ev.enter));
    function pill(text, x, y, bg, fg, alpha) {
      ctx.font = `600 ${Math.round(W * .0165)}px "IBM Plex Sans", sans-serif`; const w = ctx.measureText(text).width + W * .022, h = W * .03;
      x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x)); y = Math.max(h / 2 + 4, y);
      ctx.globalAlpha = alpha; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill(); ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 1); ctx.globalAlpha = 1;
    }
    function draw() {
      if (!D) return; const r = box.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); } W = cv.width; H = cv.height;
      const t = vid.currentTime || 0, o = state(t), rels = relsAt(t), k = sel || hov; ctx.clearRect(0, 0, W, H);
      const linked = id => !k || id === k || rels.some(q => (q[0] === k && q[2] === id) || (q[2] === k && q[0] === id));
      for (const id of KEYS) {
        const ob = o[id]; if (!ob) continue; const c = color(id), on = linked(id), age = t - ob.since, pop = id === 'person' && age < 1 ? 1 - age : 0;
        ctx.globalAlpha = on ? 1 : .25; ctx.lineJoin = 'round';
        if (ob.poly) { ctx.beginPath(); ob.poly.forEach((p, n) => n ? ctx.lineTo(p[0] * W, p[1] * H) : ctx.moveTo(p[0] * W, p[1] * H)); ctx.closePath(); }
        else { ctx.beginPath(); ctx.arc(ob.c[0] * W, ob.c[1] * H, ob.r * W, 0, 7); }
        ctx.fillStyle = c + (id === k ? '70' : '38'); ctx.fill(); ctx.lineWidth = W * (id === k ? .005 : .003); ctx.strokeStyle = c; ctx.stroke();
        if (pop > 0) { ctx.lineWidth = W * .004; ctx.globalAlpha = pop; ctx.beginPath(); ctx.arc(ob.c[0] * W, ob.c[1] * H, W * (.05 + .12 * (1 - pop)), 0, 7); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
      // relations: an arrow from subject to object with the predicate on it
      rels.forEach((q, qn) => {
        if (!o[q[0]] || !o[q[2]]) return; if (k && q[0] !== k && q[2] !== k) return;
        const a = o[q[0]].c, b = o[q[2]].c, age = Math.min(1, (t - q[3]) / .5), ax = a[0] * W, ay = a[1] * H, bx = ax + (b[0] * W - ax) * age, by = ay + (b[1] * H - ay) * age;
        ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = W * .0035; ctx.setLineDash([W * .012, W * .008]); ctx.lineDashOffset = -t * W * .03; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
        for (const [x, y, id] of [[ax, ay, q[0]], [b[0] * W, b[1] * H, q[2]]]) { ctx.fillStyle = color(id); ctx.strokeStyle = '#fff'; ctx.lineWidth = W * .0025; ctx.beginPath(); ctx.arc(x, y, W * .008, 0, 7); ctx.fill(); ctx.stroke(); }
        const near = Math.hypot(bx - ax, by - ay) < W * .09, mx = (ax + bx) / 2, my = (ay + by) / 2 - (near ? W * .045 : 0) - (k ? 0 : qn * W * .036);
        pill(q[1], mx, my, '#FFB238', '#1A1026', age);
      });
      // names, drawn last so that they stay readable
      for (const id of KEYS) {
        const ob = o[id]; if (!ob || !linked(id)) continue; const top = ob.poly ? Math.min(...ob.poly.map(p => p[1])) : ob.c[1] - ob.r * W / H;
        const lx = ob.poly ? ob.poly.reduce((s_, p) => s_ + p[0], 0) / ob.poly.length : ob.c[0], age = t - ob.since;
        pill((NAME[id] || id) + (id === 'person' && age < 1.2 ? ' \u00b7 appears' : ''), lx * W, id === 'mug' ? (ob.c[1] + ob.r * 1.9 * W / H) * H : top * H - W * .022, color(id), '#fff', 1);
      }
      head.style.left = `${t / D.dur * 100}%`; clock.textContent = `${t.toFixed(1)} s`; bar.setAttribute('aria-valuenow', t.toFixed(1));
      $$('li', log).forEach((li, n) => li.classList.toggle('on', rels.includes(D.rels[n])));
      $$('button', chips).forEach(b => { b.classList.toggle('in', !!o[b.dataset.id]); b.setAttribute('aria-pressed', sel === b.dataset.id); });
    }
    const loop = () => { draw(); if (playing && host.isConnected) raf = requestAnimationFrame(loop); };
    function setPlay(p) { playing = p; playBtn.textContent = p ? 'Pause' : 'Play'; cancelAnimationFrame(raf); if (p) { vid.play().catch(() => { }); loop(); } else { vid.pause(); draw(); } }
    const seek = t => { vid.currentTime = Math.max(0, Math.min(D.dur - .05, t)); setTimeout(draw, 60); };
    const hit = e => { const r = cv.getBoundingClientRect(), pt = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height], o = state(vid.currentTime || 0);
      if (Math.hypot((pt[0] - o.mug.c[0]) * r.width, (pt[1] - o.mug.c[1]) * r.height) < r.width * .035) return 'mug';
      return ['person', 'table', 'shelf'].find(id => o[id] && inside(pt, o[id].poly)) || null; };
    cv.addEventListener('pointermove', e => { const h = hit(e); if (h !== hov) { hov = h; cv.style.cursor = h ? 'pointer' : ''; draw(); } });
    cv.addEventListener('pointerleave', () => { hov = null; draw(); });
    cv.addEventListener('click', e => { const h = hit(e); sel = h === sel ? null : h; draw(); });
    vid.addEventListener('seeked', draw);
    const at = e => { const r = bar.getBoundingClientRect(); return (e.clientX - r.left) / r.width * D.dur; };
    bar.addEventListener('pointerdown', e => { setPlay(false); seek(at(e)); bar.setPointerCapture(e.pointerId); bar.onpointermove = ev => seek(at(ev)); });
    bar.addEventListener('pointerup', () => { bar.onpointermove = null; });
    bar.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { setPlay(false); seek(vid.currentTime + .5); } if (e.key === 'ArrowLeft') { setPlay(false); seek(vid.currentTime - .5); } });
    host.append(el('div', { class: 'stage-main' }, box, el('div', { class: 'video-ctl vg-ctl' }, playBtn, bar, clock), chips), el('div', { class: 'stage-side' },
      el('p', {}, 'The same camera keeps recording for eight seconds, so the temporal scope grows from one moment to an episode. A video model generated this clip from the photograph. Every object is segmented in each frame and keeps its identity, and a relation is drawn while it holds.'),
      log));
    SG.load('video').then(v => {
      D = v.clip; bar.setAttribute('aria-valuemax', D.dur);
      for (const [name, tt] of [['person appears', D.ev.enter], ['picks up the mug', D.ev.pick], ['puts it on the shelf', D.ev.place]]) bar.append(el('b', { class: 'vg-ev', style: `left:${tt / D.dur * 100}%` }, el('span', {}, name)));
      for (const id of ['person', 'mug', 'table', 'shelf']) chips.append(el('button', { type: 'button', 'data-id': id, style: `--c:${color(id)}`, onclick: () => { sel = sel === id ? null : id; if (id === 'person' && vid.currentTime < D.ev.enter) seek(D.ev.enter + .3); draw(); } }, el('i', {}), id, el('small', {}, id === 'person' ? `from ${D.ev.enter.toFixed(1)} s` : 'whole clip')));
      D.rels.forEach(q => log.append(el('li', { tabindex: 0, onclick: () => { setPlay(false); sel = null; seek(q[3] + .35); }, html: `${triple(q[0], q[1], q[2])}<span class="mono">${q[3].toFixed(1)} to ${q[4].toFixed(1)} s</span>` })));
      setPlay(playing); draw();
    });
    addEventListener('resize', draw);
  }

  /* ---------- stage: world state ---------- */
  function stageWorld(host) {
    const T1 = [['mug', 'on', 'table'], ['lamp', 'next to', 'sofa'], ['plant', 'next to', 'shelf']];
    const T2 = [['mug', 'on', 'shelf'], ['person', 'next to', 'dining'], ['lamp', 'next to', 'sofa'], ['plant', 'next to', 'shelf']];
    let step = 0, panel, mugT1 = null;
    const left = el('div', {}), note = el('p', { class: 'note' }), ans = el('p', { class: 'answer' }), trip = el('div', { class: 'triples-live' });
    const STEPS = [['Observe at t₁', 'The system observes the room and builds the scene graph.'], ['Time passes', 'A person moves the mug while nobody observes. The photograph shows the world, and the scene graph still holds what was seen at t₁.'], ['Observe again', 'A new observation contradicts the stored relation, and the system updates the node.']];
    const btns = el('ol', { class: 'steps' }, ...STEPS.map(([t], i) => el('li', {}, el('button', { onclick: () => set(i) }, t))));
    panel = scenePanel(left, { scene: 'wW1', rels: T1 });
    SG.load('scenes').then(s => { mugT1 = s.wW1.objects.find(o => o.id === 'mug').c; });
    ['wW2'].forEach(n => { SG.image(`assets/scenes/${n}.jpg`); SG.image(`assets/scenes/${n}_ids.png`); });
    function set(i) {
      step = i; ans.innerHTML = '';
      $$('button', btns).forEach((b, k) => b.setAttribute('aria-current', k === i ? 'step' : 'false'));
      if (i === 0) panel.setScene('wW1', T1);
      if (i === 1) panel.setScene('wW2', [['mug', 'on', 'table', 'stale'], ...T1.slice(1)], { pos: mugT1 ? { mug: mugT1 } : {}, stale: ['mug'] });
      if (i === 2) panel.setScene('wW2', T2);
      const rels = i === 2 ? T2 : T1;
      trip.innerHTML = '<span class="lab">Scene graph that the system holds</span>' + rels.map(r => triple(r[0], r[1], r[2], i === 1 && r[0] === 'mug' ? 'stale' : '')).join('');
      note.textContent = STEPS[i][1];
    }
    const ask = el('button', { class: 'btn', onclick: () => {
      const where = step === 2 ? 'shelf' : 'table';
      ans.innerHTML = `Read from the scene graph: ${triple('mug', 'on', where)}. ` + (step === 1 ? '<b class="bad">Wrong.</b> The mug is on the shelf now, and the node is stale.' : '<b class="good">Correct.</b>');
      panel.select({ nodes: ['mug', where], edge: 0 }, true);
    } }, 'Ask: where is the mug?');
    host.append(el('div', { class: 'stage-main' }, left), el('div', { class: 'stage-side' },
      el('p', {}, 'Both scopes grow together: the scene graph covers the environment and is kept up to the present. A system that reads it to decide its actions treats it as its estimate of the state of the world, and the estimate is only as good as its last update.'),
      btns, note, trip, ask, ans));
    set(0);
  }

  const STAGES = { image: stageImage, text: stageText, video: stageVideo, space: SG.stageSpace, world: stageWorld };
  // the graph derived from each observation of the world carries the name of the scene graph
  const GRAPH = { image: 'Single-observation (image) scene graph', text: 'Textual scene graph', video: 'Episodic (video) scene graph', space: 'Environment-centric (3D) scene graph', world: 'World-state abstraction' };
  let wm = null;
  function setStage(name) {
    stop(); const host = $('#stage'); host.innerHTML = ''; host.className = 'stage stage-' + name;
    $$('.wm-card').forEach(b => b.setAttribute('aria-pressed', b.dataset.stage === name));
    $$('.wm-links line').forEach(l => l.classList.toggle('on', l.dataset.stage === name)); if (wm) wm.refresh();
    stop = STAGES[name](host) || (() => { });
    host.prepend(el('p', { class: 'stage-name' }, GRAPH[name]));
  }

  /* ---------- state sufficiency: three questions decide the level ---------- */
  const LEVELS = [
    ['L0', 'The schema does not represent the variables that the task needs.', 'The scene graph lists the door but has no state for it, so it cannot say whether the door is open.'],
    ['L1', 'The schema represents these variables, but their values come from sources that the task does not allow, such as annotation, simulation, or privileged state.', 'The scene graph holds \u27e8door, state, open\u27e9, but the value is copied from the simulator.'],
    ['L2', 'The values come from inputs that the task allows, such as observations at run time, and are estimated online where the task needs a maintained scene graph, but no experiment isolates what the scene graph contributes.', 'The robot estimates \u27e8door, state, open\u27e9 from its own camera, and no experiment removes the scene graph to see what it adds.'],
    ['L3', 'Under the conditions of L2, ablations or controlled comparisons attribute a gain to the scene graph, which shows that the scene graph contributes but not that it suffices.', 'The same robot runs with and without the scene graph, and it succeeds more often with it.'],
  ];
  const QS = ['Does the scene graph represent the variables that the task needs?', 'Do their values come from inputs that the task allows, such as observations at run time?', 'Does a controlled comparison attribute a gain to the scene graph?'];
  function sufficiency() {
    const host = $('#suff'), ans = [true, true, false];
    const qs = el('ol', { class: 'suff-q' }), out = el('div', { class: 'suff-out', 'aria-live': 'polite' }), scale = el('div', { class: 'suff-scale' });
    const draw = () => {
      const lv = !ans[0] ? 0 : !ans[1] ? 1 : !ans[2] ? 2 : 3;
      $$('li', qs).forEach((li, i) => { const off = i > lv; li.classList.toggle('off', off); $$('button', li).forEach(b => { b.disabled = off; b.setAttribute('aria-pressed', !off && (b.dataset.v === 'y') === ans[i]); }); });
      $$('span', scale).forEach((s, i) => s.classList.toggle('on', i === lv));
      out.innerHTML = `<b class="lv">${LEVELS[lv][0]}</b><p>${LEVELS[lv][1]}</p><p class="ex">In the example: ${LEVELS[lv][2]}</p>`;
    };
    QS.forEach((q, i) => qs.append(el('li', {}, el('span', {}, q), el('span', { class: 'yn' },
      el('button', { 'data-v': 'y', onclick: () => { ans[i] = true; draw(); } }, 'Yes'), el('button', { 'data-v': 'n', onclick: () => { ans[i] = false; draw(); } }, 'No')))));
    LEVELS.forEach(l => scale.append(el('span', {}, l[0])));
    host.append(el('p', { class: 'suff-def' }, 'A scene graph is sufficient as the state for a task when it keeps all the information that the task needs. The survey grades the published evidence for this on four levels, and three questions decide the level. Take a robot that must close the door if it is open.'),
      el('div', { class: 'suff-body' }, qs, el('div', {}, scale, out)));
    draw();
  }

  /* ---------- the film: plays in place with sound, and shows its first picture again at the end ---------- */
  function film() {
    const box = $('#film'), v = $('video', box), b = $('button', box);
    b.addEventListener('click', () => { b.hidden = true; v.controls = true; v.play().catch(() => { }); v.focus(); });
    v.addEventListener('contextmenu', e => e.preventDefault());   // no "save video as"
    v.addEventListener('ended', () => { if (document.fullscreenElement) document.exitFullscreen(); v.controls = false; b.hidden = false; v.load(); });
    new IntersectionObserver(() => { if (!v.offsetParent) v.pause(); }).observe(box);   // another page of the site is open
  }

  route('home', () => {
    if (built) return; built = true; film();
    SG.load('papers').then(P => { $('#explore').textContent = `Explore ${P.length} works`; }).catch(() => { });
    const insts = [...new Set(TEAM.map(t => t.inst))];
    $('#hero-authors').innerHTML = TEAM.map(t => `<a href="#/team?a=${encodeURIComponent(t.name)}">${esc(t.name)}<sup>${insts.indexOf(t.inst) + 1}</sup></a>`).join('');
    $('#hero-affil').innerHTML = insts.map((n, i) => `<span><sup>${i + 1}</sup>${esc(n)}</span>`).join('');
    setStage('image'); sufficiency();
    SG.worldMap($('#worldmap'), setStage).then(w => { wm = w; $$('.wm-card').forEach(b => b.setAttribute('aria-pressed', b.dataset.stage === 'image')); w.refresh(); });
    $('#copy-bib').addEventListener('click', e => copy($('#bibtex').textContent, e.currentTarget));
  });
})();
