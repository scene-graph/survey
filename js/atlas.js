/* Atlas: the works that the survey reviews on a spiral, one turn per year. */
(() => {
  const { $, $$, el, esc, route, setParams, SECS, secOf, load } = SG;
  const T0 = 2013, T1 = 2027.2, MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let P = [], byKey = {}, ready = false, cv, ctx, W = 0, H = 0, dpr = 1;
  const SRC = { asgg: ['Awesome Scene Graph Generation', 'https://github.com/scene-graph/Awesome-Scene-Graph-Generation'], '3dsg': ['Awesome 3D Scene Graphs', 'https://github.com/DennisRotondi/awesome-3D-scene-graphs'], mqjyl: ['awesome-scene-graph', 'https://github.com/mqjyl/awesome-scene-graph'], hx: ['Awesome-Scene-Graphs', 'https://github.com/huoxingmeishi/Awesome-Scene-Graphs'] };
  let only = false, tag = '', TAGLIST = [];
  let F = 2024.5, Ft = 2024.5, lanes = new Set(SECS.map(s => s.id)), q = '', scope = 'all', sel = null, hover = null, raf = 0, dirty = true, quads = [], urlTimer;

  function prepare(list) {
    const bins = {};
    list.forEach((p, i) => {
      p.lane = SECS.findIndex(s => s.secs.includes(p.s)); if (p.lane < 0) p.lane = 0;
      p.col = SECS[p.lane].color;
      let h = 0; for (const c of p.k) h = (h * 31 + c.charCodeAt(0)) % 9973;
      p.old = p.y < 2014;
      p.mm = p.m || (h % 12) + 1;
      p.H = { author: norm(p.a.join(' | ')), inst: norm(p.inst.join(' | ')), kw: norm([...p.tags, ...p.kw, ...p.sub.map(s => s[1]), ...p.ls, p.lm, SECS[p.lane].name, p.v].join(' | ')), title: norm(p.t + ' ' + p.v + ' ' + p.y) };
      p.H.all = [p.H.title, p.H.author, p.H.inst, p.H.kw].join(' | ');
      const key = p.old ? 'old' : `${p.y}-${p.mm}-${p.lane}`; (bins[key] = bins[key] || []).push(p);
    });
    for (const [k, b] of Object.entries(bins)) b.forEach((p, j) => {
      p.tau = k === 'old' ? 2013.15 + (j + .5) / b.length * .7 : p.y + (p.mm - 1 + (j + .5) / b.length) / 12;
      p.r = 1 + .085 * (p.lane - 3); p.hw = Math.min(.05, Math.PI / 6 / b.length * .42);
    });
    P = list; byKey = Object.fromEntries(list.map(p => [p.k, p]));
  }

  /* ---------- matching ---------- */
  const tokens = () => norm(q).split(/\s+/).filter(Boolean);
  const matchQ = (p, tk) => tk.every(t => p.H[scope === 'all' ? 'all' : scope].includes(t));
  let tk = [], nMatch = 0;
  function refilter() {
    tk = tokens(); nMatch = 0;
    for (const p of P) { p.vis = lanes.has(SECS[p.lane].id) && (!only || p.sv) && (!tag || p.tags.includes(tag)); p.hit = p.vis && (!tk.length || matchQ(p, tk)); if (p.hit) nMatch++; }
    dirty = true; drawHist(); yearPanel(); results(); syncUrl();
  }

  /* ---------- projection ---------- */
  const AL = .8, S = .9, DC = 4.6, ca = Math.cos(AL), sa = Math.sin(AL);
  function proj(tau, th, r) {
    const d = (tau - F) * S, sy = Math.cos(th) * r, e2 = Math.sin(th) * r;
    const X = d * ca + e2 * sa, Z = -d * sa + e2 * ca + DC, f = Math.min(H * .25, W * .165) * DC / Z;
    return [W * .46 + X * f, H * .5 - sy * f, Z, f];
  }
  const ang = tau => (tau - Math.floor(tau)) * Math.PI * 2;
  const fade = d => d > 0 ? Math.max(0, 1 - Math.max(0, d - .5) / .8) : Math.max(.13, 1 + d * .16);

  function draw() {
    dirty = false;
    const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
    W = cv.width; H = cv.height; ctx.clearRect(0, 0, W, H);
    // spiral line and year labels
    ctx.lineWidth = 1 * dpr;
    for (let y = Math.floor(T0); y <= 2026; y++) {
      const d = y + .5 - F, a = fade(d); if (a <= 0.02 || y - F > 2.2) continue;
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) { const tau = y + i / 72, q = proj(tau, ang(tau), 1); if (q[2] < .9) continue; i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }
      const focus = Math.abs(d) < .5;
      ctx.strokeStyle = `rgba(243,236,247,${(focus ? .5 : .16) * a})`; ctx.lineWidth = (focus ? 1.6 : 1) * dpr; ctx.stroke();
      const l = proj(y + .5, Math.PI, .52);
      if (l[2] > 1) { ctx.font = `${focus ? 600 : 400} ${Math.max(11, l[3] * .16)}px "Bricolage Grotesque", sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = `rgba(243,236,247,${(focus ? .9 : .45) * a})`; ctx.fillText(y === 2013 ? 'earlier' : y, l[0], l[1]); }
    }
    // months around the focused turn
    const fy = Math.floor(F);
    if (fy >= 2014) for (let m = 0; m < 12; m++) {
      const tau = fy + (m + .5) / 12, a = fade(tau - F) * Math.max(0, 1 - Math.abs(tau - F) * 1.1), q = proj(tau, ang(tau), 1.52);
      if (a < .05 || q[2] < 1) continue;
      ctx.font = `${11 * dpr}px "IBM Plex Sans", sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = `rgba(169,157,184,${a})`; ctx.fillText(MONTHS[m], q[0], q[1]);
    }
    // tiles
    quads = [];
    const hx = .036;
    for (const p of P) {
      if (!p.vis) continue;
      const d = p.tau - F; let a = fade(d); if (a <= .02) continue;
      const th = ang(p.tau), c = proj(p.tau, th, p.r); if (c[2] < 1.1) continue;
      const hth = p.hw, k = [[-hx, -hth], [hx, -hth], [hx, hth], [-hx, hth]].map(([dx, dt]) => proj(p.tau + dx / S, th + dt / p.r, p.r));
      quads.push({ p, c, k, a, d });
    }
    quads.sort((a, b) => b.c[2] - a.c[2]);
    for (const { p, c, k, a, d } of quads) {
      const near = Math.abs(d) < .55, on = p.k === sel || p.k === hover, lit = p.hit && (tk.length || tag);
      let al = a * (near || lit ? 1 : .55) * (p.sv || lit ? 1 : .72); if (!p.hit) al *= .1;
      ctx.beginPath(); k.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
      ctx.globalAlpha = Math.min(1, al);
      if (on || (lit && Math.abs(d) < 1.6)) { ctx.shadowColor = p.col; ctx.shadowBlur = 16 * dpr; } else ctx.shadowBlur = 0;
      ctx.fillStyle = p.col; ctx.fill();
      if (on) { ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * dpr; ctx.stroke(); }
      if (p.lm && p.hit && !on) { ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1 * dpr; ctx.stroke(); }
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    // landmark labels
    const boxes = [], lms = quads.filter(x => x.p.lm && x.p.hit && Math.abs(x.d) < 1.3 && x.d < .6).sort((a, b) => Math.abs(a.d) - Math.abs(b.d));
    ctx.font = `500 ${13 * dpr}px "IBM Plex Sans", sans-serif`; ctx.textBaseline = 'middle';
    for (const { p, c, d } of lms) {
      const o = proj(p.tau, ang(p.tau), 1.62), tw = ctx.measureText(p.lm).width; if (o[2] < 1) continue;
      const bad = b => b[0] < 215 * dpr || b[0] + b[2] > W - 420 * dpr || b[1] < 70 * dpr || b[1] + b[3] > H - 90 * dpr || boxes.some(q => b[0] < q[0] + q[2] && q[0] < b[0] + b[2] && b[1] < q[1] + q[3] && q[1] < b[1] + b[3]);
      const sides = o[0] >= c[0] ? [1, -1] : [-1, 1]; let x = null, b = null;
      for (const sd of sides) { const xx = sd > 0 ? o[0] + 8 * dpr : o[0] - 8 * dpr - tw, bb = [xx - 4, o[1] - 11 * dpr, tw + 8, 22 * dpr]; if (!bad(bb)) { x = xx; b = bb; break; } }
      if (!b) continue;
      boxes.push(b); const a = Math.max(.25, 1 - Math.abs(d) * .75);
      ctx.strokeStyle = `rgba(243,236,247,${a * .45})`; ctx.lineWidth = 1 * dpr; ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(o[0], o[1]); ctx.stroke();
      ctx.fillStyle = p.col; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(o[0], o[1], 3.2 * dpr, 0, 7); ctx.fill();
      ctx.fillStyle = '#F3ECF7'; ctx.textAlign = 'left'; ctx.fillText(p.lm, x, o[1]); ctx.globalAlpha = 1;
      p._lb = b;
    }
    ctx.textBaseline = 'alphabetic';
    const y = Math.floor(F); $('#bigyear').textContent = y < 2014 ? 'Earlier' : y;
  }
  function loop() {
    if (Math.abs(Ft - F) > .0005) { F += (Ft - F) * (reduce ? 1 : .16); dirty = true; if (Math.floor(F) !== loop.y) { loop.y = Math.floor(F); yearPanel(); drawHist(); } else drawHead(); }
    if (dirty) draw();
    raf = requestAnimationFrame(loop);
  }
  const setF = (v, jump) => { Ft = Math.max(T0 + .2, Math.min(2026.95, v)); if (jump) F = Ft - .001; syncUrl(); };

  /* ---------- histogram scrubber ---------- */
  const years = () => { const ys = ['earlier']; for (let y = 2014; y <= 2026; y++) ys.push(y); return ys; };
  let histGeom = null;
  function drawHist() {
    const c = $('#hist'), r = c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); if (!r.width) return;
    c.width = r.width * k; c.height = 56 * k; const x = c.getContext('2d'), ys = years(), bw = c.width / ys.length;
    const cnt = ys.map(y => SECS.map((s, i) => P.filter(p => (y === 'earlier' ? p.old : p.y === y) && p.lane === i && p.hit).length));
    const tot = ys.map(y => P.filter(p => (y === 'earlier' ? p.old : p.y === y) && p.vis).length), max = Math.max(...tot, 1);
    x.clearRect(0, 0, c.width, c.height);
    ys.forEach((y, i) => {
      const base = 38 * k; let h0 = 0;
      x.fillStyle = 'rgba(243,236,247,.1)'; x.fillRect(i * bw + 3 * k, base - tot[i] / max * 34 * k, bw - 6 * k, tot[i] / max * 34 * k);
      cnt[i].forEach((n, l) => { const h = n / max * 34 * k; x.fillStyle = SECS[l].color; x.fillRect(i * bw + 3 * k, base - h0 - h, bw - 6 * k, h); h0 += h; });
      x.fillStyle = 'rgba(169,157,184,.95)'; x.font = `${11 * k}px "IBM Plex Sans", sans-serif`; x.textAlign = 'center'; x.fillText(y, i * bw + bw / 2, 52 * k);
    });
    histGeom = { bw: bw / k, n: ys.length }; drawHead();
  }
  function drawHead() { if (!histGeom) return; const pos = F < 2014 ? .5 : F - 2014 + 1; $('#scrub').style.setProperty('--head', `${pos * histGeom.bw}px`); }
  const histToF = e => { const r = $('#hist').getBoundingClientRect(), u = (e.clientX - r.left) / histGeom.bw; return u < 1 ? 2013.5 : 2014 + (u - 1); };

  /* ---------- panels ---------- */
  const row = p => `<button class="work" data-k="${p.k}"><i style="background:${p.col}"></i><span><b>${esc(p.t)}</b><small>${esc(p.a[0] || '')}${p.a.length > 1 || p.etal ? ' et al.' : ''}, ${esc(p.v || '')} ${p.vy || p.y}${p.sv ? '' : ' <em>listed</em>'}</small></span></button>`;
  function yearPanel() {
    const y = Math.floor(F), list = P.filter(p => p.hit && (y < 2014 ? p.old : p.y === y)), lm = list.filter(p => p.lm);
    const bar = SECS.map((s, i) => { const n = list.filter(p => p.lane === i).length; return n ? `<span style="flex:${n};background:${s.color}" title="${s.name}: ${n}"></span>` : ''; }).join('');
    $('#yearpanel').innerHTML = `<h2>${y < 2014 ? 'Before 2014' : y}</h2>
      <p class="count">${list.length} ${list.length === 1 ? 'work' : 'works'}${tk.length ? ' matching the search' : ''}, ${list.filter(p => p.sv).length} reviewed in the survey</p>
      <div class="stack">${bar}</div>
      ${lm.length ? `<h3>Turning points</h3>${lm.map(p => `<button class="work lm" data-k="${p.k}"><i style="background:${p.col}"></i><span><b>${esc(p.lm)}</b><small>${esc(p.t)}</small></span></button>`).join('')}` : ''}
      <h3>${lm.length ? 'All works of the year' : 'Works'}</h3>
      <div class="worklist">${list.length ? list.map(row).join('') : '<p class="empty">No work in this year passes the filters. Clear the search or turn a section back on.</p>'}</div>`;
  }
  function results() {
    const box = $('#results'); if (!tk.length) { box.hidden = true; return; }
    const hits = P.filter(p => p.hit), facet = (get, label, sc) => {
      const m = new Map(); for (const p of P) if (p.vis) for (const v of get(p)) if (tk.every(t => norm(v).includes(t))) m.set(v, (m.get(v) || 0) + 1);
      return [...m].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([v, n]) => `<button class="facet" data-v="${esc(v)}" data-s="${sc}"><span>${esc(v)}</span><small>${label}, ${n} ${n === 1 ? 'work' : 'works'}</small></button>`).join('');
    };
    const f = (scope === 'all' || scope === 'author' ? facet(p => p.a, 'Author', 'author') : '') + (scope === 'all' || scope === 'inst' ? facet(p => p.inst, 'Institution', 'inst') : '') + (scope === 'all' || scope === 'kw' ? facet(p => p.tags, 'Keyword', 'kw') : '');
    box.hidden = document.activeElement !== $('#q');
    box.innerHTML = f + `<p class="rcount">${hits.length} ${hits.length === 1 ? 'work matches' : 'works match'}</p>` + (hits.length ? hits.slice().sort((a, b) => b.tau - a.tau).slice(0, 40).map(row).join('') : '<p class="empty">Nothing matches. Try a surname, an institution, or a topic such as "navigation".</p>');
  }
  function openDetail(k, fly = true) {
    const p = byKey[k], d = $('#detail'); sel = p ? k : null; dirty = true;
    if (!p) { d.hidden = true; syncUrl(); return; }
    if (fly) setF(p.tau + .02);
    const s = SECS[p.lane], chip = (v, sc) => `<button class="chip" data-v="${esc(v)}" data-s="${sc}">${esc(v)}</button>`;
    const rel = P.filter(o => o !== p && o.a.some(a => p.a.includes(a))).sort((a, b) => b.a.filter(x => p.a.includes(x)).length - a.a.filter(x => p.a.includes(x)).length).slice(0, 6);
    d.hidden = false;
    d.innerHTML = `<button class="close" aria-label="Close">&times;</button>
      <p class="where"><i style="background:${s.color}"></i>${p.sv ? esc(s.long) : esc(s.name) + ', not reviewed in the survey'}</p>
      <h2>${esc(p.t)}</h2>
      <p class="venue">${esc(p.v || 'Preprint')}, ${p.vy || p.y}${p.lm ? ` <span class="lmtag">${esc(p.lm)}</span>` : ''}</p>
      <dl>
        <dt>Authors</dt><dd>${p.a.map(a => chip(a, 'author')).join('')}${p.etal ? ' <span class="more">and others</span>' : ''}</dd>
        ${p.inst.length ? `<dt>Institutions</dt><dd>${p.inst.map(a => chip(a, 'inst')).join('')}</dd>` : ''}
        ${p.tags.length ? `<dt>Keywords</dt><dd>${p.tags.map(t => `<button class="chip" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}</dd>` : ''}
      </dl>
      <p class="links">${p.ax ? `<a class="btn" href="https://arxiv.org/abs/${p.ax}" target="_blank" rel="noopener">arXiv ${p.ax}</a>` : ''}${p.doi ? `<a class="btn" href="https://doi.org/${p.doi}" target="_blank" rel="noopener">Publisher page</a>` : ''}${!p.ax && !p.doi && /^https?:/.test(p.url) ? `<a class="btn" href="${esc(p.url)}" target="_blank" rel="noopener">Paper</a>` : ''}${/^https?:/.test(p.code) ? `<a class="btn" href="${esc(p.code)}" target="_blank" rel="noopener">Code or project</a>` : ''}</p>
      ${p.src.length ? `<p class="srcs">Listed in ${p.src.map(x => `<a href="${SRC[x][1]}" target="_blank" rel="noopener">${SRC[x][0]}</a>`).join(', ')}.</p>` : ''}
      ${rel.length ? `<h3>Other works by these authors</h3>${rel.map(row).join('')}` : ''}`;
    syncUrl();
  }
  function setQuery(v, sc) {
    q = v; if (sc) scope = sc; $('#q').value = q;
    $$('.scope button').forEach(b => b.setAttribute('aria-pressed', b.dataset.scope === scope));
    refilter();
    const hits = P.filter(p => p.hit); if (hits.length && !hits.some(p => Math.abs(p.tau - Ft) < .5)) setF(hits.sort((a, b) => b.tau - a.tau)[0].tau);
  }
  function kwPanel() {
    const host = $('#kwpanel'); host.innerHTML = ''; host.classList.toggle('has-tag', !!tag);
    host.append(el('ul', { class: 'kw-src', 'aria-label': 'Works shown' }, el('li', {}, el('button', { 'aria-pressed': !only, onclick: () => { only = false; kwPanel(); refilter(); } }, el('span', {}, 'All works'), el('small', {}, P.length))),
      el('li', {}, el('button', { 'aria-pressed': only, onclick: () => { only = true; kwPanel(); refilter(); } }, el('span', {}, 'Reviewed in the survey'), el('small', {}, P.filter(p => p.sv).length)))));
    const count = t => P.filter(p => p.tags.includes(t) && (!only || p.sv)).length;
    for (const [g, title] of [['type', 'Scene graph'], ['task', 'Task'], ['other', 'Also']]) {
      const ul = el('ul', { class: 'kw-tags', 'aria-label': title });
      for (const [gg, t] of TAGLIST) { if (gg !== g) continue; const n = count(t); if (!n) continue; ul.append(el('li', {}, el('button', { 'data-tag': t, 'aria-pressed': t === tag }, el('span', {}, t), el('small', {}, n)))); }
      host.append(ul);
    }
  }
  function setTag(t) {
    tag = t; kwPanel(); refilter();
    const hits = P.filter(p => p.hit); if (t && hits.length && !hits.some(p => Math.abs(p.tau - Ft) < .5)) setF(hits.sort((a, b) => b.tau - a.tau)[0].tau);
  }
  function syncUrl() {
    clearTimeout(urlTimer); urlTimer = setTimeout(() => {
      if (SG.parseHash().route !== 'atlas') return;
      setParams('atlas', { y: Ft.toFixed(1), k: tag, only: only ? 1 : '', q, in: scope === 'all' ? '' : scope, s: lanes.size === SECS.length ? '' : [...lanes].join(','), p: sel });
    }, 250);
  }

  function legend() { }

  function hitTest(e) {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr; let best = null, bd = 16 * dpr;
    for (const qd of quads) {
      if (!qd.p.hit || qd.a < .15) continue;
      const b = qd.p._lb; if (qd.p.lm && b && Math.abs(qd.d) < 1.3 && x > b[0] && x < b[0] + b[2] && y > b[1] && y < b[1] + b[3]) return qd.p;
      const d = Math.hypot(qd.c[0] - x, qd.c[1] - y) - (Math.abs(qd.d) < .55 ? 4 * dpr : 0); if (d < bd) { bd = d; best = qd.p; }
    }
    return best;
  }

  function init() {
    cv = $('#helix'); ctx = cv.getContext('2d');
    let drag = null, moved = false;
    cv.addEventListener('wheel', e => { e.preventDefault(); setF(Ft + (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * .0022); $('#atlas-hint').classList.add('gone'); }, { passive: false });
    cv.addEventListener('pointerdown', e => { drag = [e.clientX, Ft]; moved = false; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      if (drag) { const dx = e.clientX - drag[0]; if (Math.abs(dx) > 4) { moved = true; cv.style.cursor = 'grabbing'; setF(drag[1] - dx * .006); } return; }
      const p = hitTest(e), k = p ? p.k : null, tip = $('#tip');
      if (k !== hover) { hover = k; dirty = true; cv.style.cursor = k ? 'pointer' : 'grab'; }
      if (p) { tip.hidden = false; tip.innerHTML = `<b>${esc(p.t)}</b><small>${esc(p.a[0] || '')}${p.a.length > 1 ? ' et al.' : ''}, ${p.y}${p.m ? ', ' + MONTHS[p.m - 1] : ''}</small>`; const r = cv.getBoundingClientRect(); tip.style.left = Math.min(r.width - 300, e.clientX - r.left + 14) + 'px'; tip.style.top = (e.clientY - r.top + 16) + 'px'; } else tip.hidden = true;
    });
    cv.addEventListener('pointerup', e => { if (!moved) { const p = hitTest(e); openDetail(p ? p.k : null); } drag = null; cv.style.cursor = 'grab'; });
    cv.addEventListener('pointerleave', () => { hover = null; $('#tip').hidden = true; dirty = true; });
    const hist = $('#hist');
    hist.addEventListener('pointerdown', e => { setF(histToF(e)); hist.setPointerCapture(e.pointerId); hist.onpointermove = ev => setF(histToF(ev)); });
    hist.addEventListener('pointerup', () => hist.onpointermove = null);
    $('#q').addEventListener('input', e => { q = e.target.value; refilter(); });
    $('#q').addEventListener('keydown', e => { if (e.key === 'Enter') { const b = $('#results .work'); if (b) openDetail(b.dataset.k); } if (e.key === 'Escape') { setQuery(''); e.target.blur(); } });
    $$('.scope button').forEach(b => b.addEventListener('click', () => { scope = b.dataset.scope; $$('.scope button').forEach(x => x.setAttribute('aria-pressed', x === b)); refilter(); }));
    document.addEventListener('click', e => {
      if (document.body.dataset.route !== 'atlas') return;
      const w = e.target.closest('.work'); if (w) { openDetail(w.dataset.k); if (w.closest('#results')) $('#results').hidden = true; return; }
      const tg = e.target.closest('[data-tag]'); if (tg) { setTag(tg.dataset.tag === tag ? '' : tg.dataset.tag); return; }
      const c = e.target.closest('.chip, .facet'); if (c) { if (c.dataset.s === 'kw') { setQuery(''); setTag(c.dataset.v); } else setQuery(c.dataset.v, c.dataset.s); return; }
      if (e.target.closest('#detail .close')) openDetail(null);
      if (!e.target.closest('.atlas-search')) $('#results').hidden = true;
    });
    $('#q').addEventListener('focus', () => { if (tk.length) $('#results').hidden = false; });
    document.addEventListener('keydown', e => {
      if (document.body.dataset.route !== 'atlas' || e.target.matches('input,textarea')) return;
      if (e.key === 'ArrowRight') setF(Ft + 1 / 12); if (e.key === 'ArrowLeft') setF(Ft - 1 / 12);
      if (e.key === 'PageDown' || e.key === 'ArrowDown') setF(Ft + 1); if (e.key === 'PageUp' || e.key === 'ArrowUp') setF(Ft - 1);
      if (e.key === 'Escape') openDetail(null); if (e.key === '/') { e.preventDefault(); $('#q').focus(); }
    });
    new ResizeObserver(() => { dirty = true; drawHist(); }).observe(cv);
    document.fonts && document.fonts.ready.then(() => { dirty = true; drawHist(); });
  }

  route('atlas', async params => {
    if (!ready) {
      try { TAGLIST = await load('tags'); prepare(await load('papers')); } catch (err) { $('#yearpanel').innerHTML = `<h2>The list of works did not load</h2><p class="empty">${esc(err.message)}. Serve the folder over HTTP, for example with <code>python -m http.server</code>.</p>`; return; }
      init(); ready = true;
    }
    if (params.get('s')) lanes = new Set(params.get('s').split(',').map(Number).map(n => (n <= 2 ? 0 : n)).filter(n => SECS.some(s => s.id === n)));
    only = params.get('only') === '1'; tag = params.get('k') || '';
    q = params.get('q') || ''; scope = params.get('in') || 'all';
    if (params.get('a')) { q = params.get('a'); scope = 'author'; }
    $('#q').value = q; $$('.scope button').forEach(b => b.setAttribute('aria-pressed', b.dataset.scope === scope));
    if (params.get('y')) { Ft = Math.max(T0 + .2, Math.min(2026.95, parseFloat(params.get('y')) || 2024.5)); F = Ft - .6; }
    else if (q) { /* placed below */ }
    legend(); kwPanel(); refilter();
    if (q && !params.get('y')) { const hits = P.filter(p => p.hit).sort((a, b) => b.tau - a.tau); if (hits[0]) { Ft = hits[0].tau; F = Ft - .6; } }
    if (params.get('p') && byKey[params.get('p')]) openDetail(params.get('p'));
    cancelAnimationFrame(raf); dirty = true; loop.y = null; loop();
  });
})();
