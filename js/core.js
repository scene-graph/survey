/* Shared pieces: data loading, routing, and the interactive scene panel. */
const SG = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') n.className = v; else if (k === 'html') n.innerHTML = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v !== false && v != null) n.setAttribute(k, v);
    }
    for (const k of kids.flat()) if (k != null) n.append(k.nodeType ? k : document.createTextNode(k));
    return n;
  };
  const svg = (tag, attrs = {}, ...kids) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
    for (const k of kids.flat()) if (k != null) n.append(k.nodeType ? k : document.createTextNode(k));
    return n;
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* Sections of the survey: the lanes and colors of the atlas. */
  const SECS = [
    { id: 0, secs: [1, 2], name: 'Foundations', long: 'Sections 1 and 2: definitions and world state', color: '#9A8FB5' },
    { id: 3, secs: [3], name: 'Images and text', long: 'Section 3: observation-centric scene graphs', color: '#6FA8FF' },
    { id: 4, secs: [4], name: 'Environments', long: 'Section 4: from observations to environments', color: '#35D0BA' },
    { id: 5, secs: [5], name: 'Time', long: 'Section 5: episodic and persistent scene graphs', color: '#FFB238' },
    { id: 6, secs: [6], name: 'Use', long: 'Section 6: from description to use', color: '#FF5C8A' },
    { id: 7, secs: [7], name: 'Foundation models', long: 'Section 7: explicit scene graphs and implicit representations', color: '#B48CFF' },
    { id: 8, secs: [8], name: 'Evaluation', long: 'Section 8: evaluation and evidence', color: '#C9D36B' },
  ];
  const secOf = s => SECS.find(x => x.secs.includes(s)) || SECS[0];

  // photo and role are from each author's own page (`src`) or supplied by the author of the site; `topics` are the author's research directions that concern this survey, read off their works in the atlas
  const TEAM = [
    { name: 'Shengqiong Wu', inst: 'University of Oxford', role: 'Postdoctoral Researcher', photo: 'wu.jpg', src: 'http://sqwu.top/', match: ['Shengqiong Wu'],
      topics: ['Universal scene graph generation', '4D panoptic scene graphs', 'Scene-graph-guided visual generation', 'Multimodal large language models'], },
    { name: 'Michael Ying Yang', inst: 'University of Bath', role: 'Professor', photo: 'yang.jpeg', src: 'https://sites.google.com/site/michaelyingyang', match: ['Michael Ying Yang', 'Michael Yang'],
      topics: ['Scene graph generation', 'Dynamic scene graphs in video', '3D scene graphs and scene synthesis', 'Scene understanding'], },
    { name: 'Long Chen', inst: 'The Hong Kong University of Science and Technology', role: 'Assistant Professor', photo: 'chen.webp', src: 'https://zjuchenlong.github.io/', match: ['Long Chen'],
      topics: ['Unbiased scene graph generation', 'Open-vocabulary relation detection', 'Video relation detection', 'Multimodal reasoning and generation'], },
    { name: 'Angela Dai', inst: 'Technical University of Munich', role: 'Professor', photo: 'dai.jpg', src: 'https://www.professoren.tum.de/en/dai-angela/', match: ['Angela Dai'],
      topics: ['3D reconstruction of indoor scenes', '3D scene understanding', 'Human-object interaction generation', 'Generative 3D learning'], },
    { name: 'Ranjay Krishna', inst: 'University of Washington', role: 'Assistant Professor', photo: 'krishna.jpg', src: 'https://ranjaykrishna.com/', match: ['Ranjay Krishna'],
      topics: ['Scene graph datasets and benchmarks', 'Spatio-temporal scene graphs', 'Compositional vision-language reasoning', 'Scene-graph-based evaluation of generation'], },
    { name: 'Hao Fei', inst: 'University of Oxford', role: 'Senior Postdoctoral Researcher', photo: 'fei.jpg', src: 'https://haofei.vip/', match: ['Hao Fei'],
      topics: ['Universal scene graph generation', 'Scene-graph-guided video generation', 'Video reasoning', 'Multimodal large language models'], },
  ];

  const cache = {};
  const load = name => cache[name] || (cache[name] = fetch(`data/${name}.json`).then(r => {
    if (!r.ok) throw new Error(`data/${name}.json: ${r.status}`); return r.json();
  }));
  const image = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

  /* ---------------- routing ---------------- */
  const routes = {};
  // Addresses are plain paths (/survey/team). The local preview server cannot serve them, so it keeps #/team.
  const ROOT = new URL(document.baseURI).pathname, HASH = /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);
  const href = (name, qs) => (HASH ? '#/' : ROOT) + (name === 'home' ? '' : name) + (qs ? '?' + qs : '');
  const parseHash = () => {
    if (HASH) { const [path, qs] = location.hash.replace(/^#\/?/, '').split('?'); return { route: path || 'home', params: new URLSearchParams(qs || '') }; }
    const path = location.pathname.slice(ROOT.length).replace(/(index)?\.html$/, '').replace(/\/$/, '');
    return { route: path || 'home', params: new URLSearchParams(location.search) };
  };
  const go = () => {
    const { route, params } = parseHash();
    const name = routes[route] ? route : 'home';
    $$('.view').forEach(v => v.hidden = v.id !== `view-${name}`);
    $$('.bar nav a').forEach(a => a.toggleAttribute('aria-current', a.dataset.route === name));
    document.body.dataset.route = name;
    routes[name] && routes[name](params);
    if (name !== 'atlas') window.scrollTo(0, 0);
  };
  const route = (name, fn) => { routes[name] = fn; };
  const setParams = (name, obj) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(obj)) if (v !== '' && v != null) p.set(k, v);
    history.replaceState(null, '', href(name, p.toString()));
  };
  if (HASH) window.addEventListener('hashchange', go);
  else {
    // an old address with #/ still opens, and links written as #/route move to the path without loading the page again
    const fromHash = h => ROOT + h.replace(/^#\/?/, '');
    if (location.hash.startsWith('#/')) history.replaceState(null, '', fromHash(location.hash));
    window.addEventListener('popstate', go);
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault(); history.pushState(null, '', fromHash(a.getAttribute('href'))); go();
    });
  }
  window.addEventListener('DOMContentLoaded', go);

  /* ---------------- scene panel: a photograph whose objects and relations respond ----------------
     opts: { scene, rels: [[subject, predicate, object, flag?]], labels: bool, onSelect(sel) }
     sel:  { nodes: [ids], edge: index|null }                                                     */
  function scenePanel(host, opts) {
    host.classList.add('scene');
    host.innerHTML = '';
    const cv = el('canvas', { class: 'scene-photo' });
    const ov = svg('svg', { class: 'scene-graph', preserveAspectRatio: 'none' });
    host.append(cv, ov);
    const ctx = cv.getContext('2d');
    let S = null, photo = null, ids = null, masks = {}, sel = { nodes: [], edge: null }, hover = null, pinned = false, token = 0;
    let rels = opts.rels || [], extra = {}; let frameSrc = null;

    async function setScene(name, newRels, ex) {
      extra = ex || {};
      const my = ++token;
      const all = await load('scenes');
      const [p, m] = await Promise.all([image(`assets/scenes/${name}.jpg`), image(`assets/scenes/${name}_ids.png`)]);
      if (my !== token) return;
      S = all[name]; photo = p; masks = {};
      cv.width = S.w; cv.height = S.h;
      host.style.aspectRatio = `${S.w} / ${S.h}`;
      const off = el('canvas'); off.width = S.w; off.height = S.h;
      const octx = off.getContext('2d', { willReadFrequently: true });
      octx.imageSmoothingEnabled = false; octx.drawImage(m, 0, 0, S.w, S.h);
      ids = octx.getImageData(0, 0, S.w, S.h).data;
      if (newRels) rels = newRels;
      sel = { nodes: sel.nodes.filter(n => S.objects.some(o => o.id === n)), edge: null };
      ov.setAttribute('viewBox', `0 0 ${S.w} ${S.h}`);
      drawGraph(); paint();
    }
    const obj = id => S.objects.find(o => o.id === id);
    const C = o => (extra.pos && extra.pos[o.id]) || o.c;
    const objAt = (x, y) => {
      if (!ids) return null;
      const v = Math.round(ids[(Math.floor(y) * S.w + Math.floor(x)) * 4] / 20);
      const o = S.objects.find(o => o.i === v); return o ? o.id : null;
    };
    function mask(o) {
      if (masks[o.id]) return masks[o.id];
      const c = el('canvas'); c.width = S.w; c.height = S.h;
      const x = c.getContext('2d'); const d = x.createImageData(S.w, S.h); const a = d.data;
      for (let i = 0, n = S.w * S.h; i < n; i++) if (Math.round(ids[i * 4] / 20) === o.i) { a[i * 4 + 3] = 255; }
      x.putImageData(d, 0, 0);
      const cut = el('canvas'); cut.width = S.w; cut.height = S.h; const cx = cut.getContext('2d');
      cx.drawImage(c, 0, 0); cx.globalCompositeOperation = 'source-in'; cx.drawImage(photo, 0, 0, S.w, S.h);
      const tint = el('canvas'); tint.width = S.w; tint.height = S.h; const tx = tint.getContext('2d');
      tx.drawImage(c, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = o.color; tx.fillRect(0, 0, S.w, S.h);
      return masks[o.id] = { cut, tint };
    }
    const active = () => { const a = new Set(sel.nodes); if (hover) a.add(hover); return [...a]; };
    function paint() {
      if (!photo) return;
      const act = active();
      ctx.clearRect(0, 0, S.w, S.h); ctx.drawImage(!act.length && frameSrc ? frameSrc : photo, 0, 0, S.w, S.h);
      if (!act.length) return;
      ctx.fillStyle = 'rgba(20,10,34,.62)'; ctx.fillRect(0, 0, S.w, S.h);
      for (const id of act) {
        const o = obj(id); if (!o) continue; const m = mask(o);
        ctx.save(); ctx.shadowColor = o.color; ctx.shadowBlur = 26; ctx.drawImage(m.cut, 0, 0); ctx.restore();
        ctx.globalAlpha = .2; ctx.drawImage(m.tint, 0, 0); ctx.globalAlpha = 1;
      }
    }
    function drawGraph() {
      ov.innerHTML = '';
      if (!S) return;
      const fs = S.w / 46, act = active();
      const gE = svg('g', { class: 'edges' }), gN = svg('g', { class: 'nodes' });
      rels.forEach((r, i) => {
        const a = obj(r[0]), b = obj(r[2]); if (!a || !b) return;
        const ca = C(a), cb = C(b); const x1 = ca[0] * S.w, y1 = ca[1] * S.h, x2 = cb[0] * S.w, y2 = cb[1] * S.h;
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        const on = sel.edge === i, near = act.includes(r[0]) || act.includes(r[2]);
        const g = svg('g', { class: `edge${on ? ' on' : ''}${near ? ' near' : ''}${r[3] ? ' ' + r[3] : ''}`, tabindex: 0, role: 'button', 'aria-label': `${r[0]} ${r[1]} ${r[2]}` });
        g.append(svg('line', { x1, y1, x2, y2, class: 'hit', 'stroke-width': fs * 1.6 }), svg('line', { x1, y1, x2, y2, 'stroke-width': fs * .12 }));
        const tw = r[1].length * fs * .56 + fs * .9;
        g.append(svg('rect', { x: mx - tw / 2, y: my - fs * .75, width: tw, height: fs * 1.5, rx: fs * .75 }), svg('text', { x: mx, y: my + fs * .32, 'font-size': fs * .9, 'text-anchor': 'middle' }, r[1]));
        const pick = e => { e.stopPropagation(); select({ nodes: [r[0], r[2]], edge: i }); };
        g.addEventListener('click', pick); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
        g._r = r; gE.append(g);
      });
      const placed = [], dots = S.objects.map(o => [C(o)[0] * S.w, C(o)[1] * S.h]);
      const shown = S.objects.filter(o => !(opts.only && !opts.only.includes(o.id) && !rels.some(r => r[0] === o.id || r[2] === o.id)));
      for (const o of shown.slice().sort((a, b) => C(a)[1] - C(b)[1])) {
        const x = C(o)[0] * S.w, y = C(o)[1] * S.h, on = act.includes(o.id), stale = (extra.stale || []).includes(o.id);
        const tw = o.id.length * fs * .6 + fs * 1.1, h = fs * 1.6, gap = fs * .75;
        const cand = [[x + gap, y - h / 2], [x - gap - tw, y - h / 2], [x - tw / 2, y - gap - h], [x - tw / 2, y + gap], [x + gap, y - h * 1.3], [x + gap, y + h * .3], [x - gap - tw, y - h * 1.3], [x - gap - tw, y + h * .3], [x + gap, y - h * 2.3], [x + gap, y + h * 1.3], [x - gap - tw, y - h * 2.3], [x - gap - tw, y + h * 1.3], [x - tw / 2, y - gap - h * 2.2], [x - tw / 2, y + gap + h * 1.2]];
        const clash = ([lx, ly]) => lx < 4 || ly < 4 || lx + tw > S.w - 4 || ly + h > S.h - 4 || placed.some(q => lx < q[0] + q[2] && q[0] < lx + tw && ly < q[1] + q[3] && q[1] < ly + h) || dots.some(d => (d[0] !== x || d[1] !== y) && d[0] > lx - fs * .5 && d[0] < lx + tw + fs * .5 && d[1] > ly - fs * .5 && d[1] < ly + h + fs * .5);
        const [lx, ly] = cand.find(c => !clash(c)) || cand[0]; placed.push([lx, ly, tw, h]);
        const g = svg('g', { class: `node${on ? ' on' : ''}${stale ? ' stale' : ''}`, tabindex: 0, role: 'button', 'aria-label': o.id });
        g.append(svg('rect', { x: lx, y: ly, width: tw, height: h, rx: h / 2 }), svg('text', { x: lx + tw / 2, y: ly + h / 2 + fs * .33, 'font-size': fs * .95, 'text-anchor': 'middle' }, o.id),
          svg('circle', { cx: x, cy: y, r: fs * .42, fill: o.color }));
        const pick = e => { e.stopPropagation(); select({ nodes: [o.id], edge: null }); };
        g.addEventListener('click', pick); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
        g.addEventListener('mouseenter', () => { hover = o.id; refresh(); }); g.addEventListener('mouseleave', () => { hover = null; refresh(); });
        gN.append(g);
      }
      ov.append(gE, gN);
    }
    function refresh() {
      paint();
      const act = active();
      $$('.node', ov).forEach(n => n.classList.toggle('on', act.includes(n.getAttribute('aria-label'))));
      $$('.edge', ov).forEach(e => { const [a, , b] = e._r; e.classList.toggle('near', act.includes(a) || act.includes(b)); });
      ov.classList.toggle('has-sel', act.length > 0);
    }
    function select(s, silent) {
      const same = s.edge === sel.edge && s.nodes.join() === sel.nodes.join();
      sel = same ? { nodes: [], edge: null } : s; pinned = !same && s.nodes.length > 0;
      drawGraph(); paint(); ov.classList.toggle('has-sel', active().length > 0);
      if (!silent && opts.onSelect) opts.onSelect(sel, api);
    }
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * S.w, (e.clientY - r.top) / r.height * S.h]; };
    ov.addEventListener('mousemove', e => { if (!S || e.target.closest('.node,.edge')) return; const h = objAt(...pos(e)); if (h !== hover) { hover = h; refresh(); ov.style.cursor = h ? 'pointer' : ''; } });
    ov.addEventListener('mouseleave', () => { hover = null; refresh(); });
    ov.addEventListener('click', e => { if (!S) return; const h = objAt(...pos(e)); select(h ? { nodes: [h], edge: null } : { nodes: [], edge: null }); });
    const api = { setScene, select, frame(src) { frameSrc = src; if (photo) paint(); }, setRels(r) { rels = r; sel.edge = null; drawGraph(); paint(); }, get sel() { return sel; }, get rels() { return rels; }, get scene() { return S; }, host };
    setScene(opts.scene);
    return api;
  }

  /* triple as HTML */
  const triple = (s, p, o, cls = '') => `<span class="triple ${cls}">&lang;<b>${esc(s)}</b>, <i>${esc(p)}</i>, <b>${esc(o)}</b>&rang;</span>`;
  const copy = (text, btn) => navigator.clipboard.writeText(text).then(() => { const t = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => btn.textContent = t, 1400); });

  return { $, $$, el, svg, esc, SECS, secOf, TEAM, load, image, route, setParams, parseHash, scenePanel, triple, copy };
})();
