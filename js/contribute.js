/* Contribute: build an entry, see where it lands in the spiral, and send it as a GitHub issue. */
(() => {
  const { $, $$, el, esc, route, SECS, copy } = SG;
  const REPO = 'https://github.com/scene-graph/Awesome-Scene-Graph-Generation';
  const AXES = {
    modality: ['image', 'text', 'video', '3D', '4D'],
    spatial: ['one observation', 'environment'],
    temporal: ['snapshot', 'recorded episode', 'persistent'],
    role: ['description', 'instrument for another model', 'state for acting'],
  };
  const LABEL = { modality: 'Input', spatial: 'Spatial scope', temporal: 'Temporal scope', role: 'Functional role' };
  const HELP = { spatial: 'How much of the environment the scene graph represents.', temporal: 'The time that the scene graph represents.', role: 'What the scene graph is used for.' };
  const TOPICS = SECS.filter(s => s.id).map(s => s.name);
  let built = false, way = 'add', data = {}, papers = [];

  const field = (id, label, opts = {}) => el('label', { class: 'f' + (opts.wide ? ' wide' : '') }, el('span', {}, label, opts.req ? el('em', {}, ' required') : null),
    opts.area ? el('textarea', { id: 'f-' + id, rows: opts.area, placeholder: opts.ph || '' }) : el('input', { id: 'f-' + id, type: opts.type || 'text', placeholder: opts.ph || '', inputmode: opts.mode || null }),
    opts.hint ? el('small', {}, opts.hint) : null, el('small', { class: 'err', id: 'e-' + id }));
  const chips = (id, list, multi) => el('fieldset', { class: 'f wide chips', id: 'c-' + id }, el('legend', {}, LABEL[id] || id, HELP[id] ? el('small', {}, ' ' + HELP[id]) : null),
    ...list.map(v => el('button', { type: 'button', 'aria-pressed': 'false', 'data-v': v, onclick: e => { const b = e.currentTarget; if (!multi) $$('button', b.parentNode).forEach(x => x !== b && x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); update(); } }, v)));

  function form() {
    const f = $('#cform'); f.innerHTML = '';
    if (way === 'add') f.append(
      field('title', 'Title', { req: 1, wide: 1 }),
      field('authors', 'Authors', { req: 1, wide: 1, ph: 'Ada Lovelace, Alan Turing', hint: 'Full names, separated by commas, in the order of the paper.' }),
      field('inst', 'Institutions', { wide: 1, ph: 'University of Oxford, Technical University of Munich', hint: 'Separated by commas.' }),
      field('venue', 'Venue', { ph: 'CVPR, TPAMI, arXiv' }), field('date', 'Year and month', { req: 1, ph: '2026-03', hint: 'The month places the tile on its turn of the spiral.' }),
      field('link', 'arXiv identifier or link', { req: 1, wide: 1, ph: '2603.21559' }),
      chips('modality', AXES.modality, true), chips('spatial', AXES.spatial), chips('temporal', AXES.temporal), chips('role', AXES.role),
      el('fieldset', { class: 'f wide chips', id: 'c-topic' }, el('legend', {}, 'Part of the survey where it belongs'), ...TOPICS.map(v => el('button', { type: 'button', 'aria-pressed': 'false', 'data-v': v, onclick: e => { $$('#c-topic button').forEach(x => x.setAttribute('aria-pressed', x === e.currentTarget)); update(); } }, v))),
      field('keywords', 'Keywords', { wide: 1, ph: 'open vocabulary, navigation' }),
      field('code', 'Code or project page', { wide: 1, ph: 'https://' }));
    else if (way === 'fix') f.append(
      field('entry', 'Entry to correct', { req: 1, wide: 1, ph: 'Start typing a title', hint: 'Pick the work from the atlas by its title.' }), el('datalist', { id: 'titles' }, ...papers.map(p => el('option', { value: p.t }))),
      field('wrong', 'What is wrong', { req: 1, wide: 1, area: 3, ph: 'The institution list misses ...' }),
      field('source', 'Source for the correction', { wide: 1, ph: 'Link to the published version' }));
    else f.append(
      field('title', 'Name of the dataset or benchmark', { req: 1, wide: 1 }), field('link', 'Link', { req: 1, wide: 1, ph: 'https://' }),
      chips('modality', AXES.modality, true), field('wrong', 'What it measures', { wide: 1, area: 3 }));
    const e = $('#f-entry'); if (e) e.setAttribute('list', 'titles');
    f.addEventListener('input', update); update();
  }
  const val = id => { const n = $('#f-' + id); return n ? n.value.trim() : ''; };
  const picked = id => $$(`#c-${id} button[aria-pressed="true"]`).map(b => b.dataset.v);
  const split = s => s.split(',').map(x => x.trim()).filter(Boolean);

  function update() {
    const err = (id, msg) => { const n = $('#e-' + id); if (n) n.textContent = msg || ''; return !msg; };
    let ok = true, lane = -1;
    if (way === 'add') {
      const date = val('date'), m = date.match(/^(19|20)\d\d(-(0[1-9]|1[0-2]))?$/), ax = val('link').match(/(\d{4}\.\d{4,5})/);
      data = { kind: 'paper', title: val('title'), authors: split(val('authors')), institutions: split(val('inst')), venue: val('venue'), date, arxiv: ax ? ax[1] : '', link: ax ? '' : val('link'),
        modality: picked('modality'), spatial_scope: picked('spatial')[0] || '', temporal_scope: picked('temporal')[0] || '', functional_role: picked('role')[0] || '', part: picked('topic')[0] || '', keywords: split(val('keywords')), code: val('code') };
      ok = err('date', date && !m ? 'Write the year and, if you know it, the month, as in 2026-03.' : '') && ok;
      ok = !!(data.title && data.authors.length && m && val('link')) && ok;
      lane = SECS.findIndex(s => s.name === data.part);
      const dup = data.title.length > 12 && papers.find(p => p.t.toLowerCase() === data.title.toLowerCase());
      err('title', dup ? 'This work is already in the atlas. Choose "Correct an entry" if something is wrong.' : ''); if (dup) ok = false;
      mini(m ? +date.slice(0, 4) : null, m && m[3] ? +m[3] : null, lane);
    } else if (way === 'fix') {
      const p = papers.find(p => p.t === val('entry'));
      data = { kind: 'correction', entry: p ? p.k : '', title: val('entry'), problem: val('wrong'), source: val('source') };
      err('entry', val('entry') && !p ? 'No work in the atlas has exactly this title. Pick one from the list.' : ''); ok = !!(p && data.problem);
      mini(p ? p.y : null, p ? p.m : null, p ? SECS.findIndex(s => s.secs.includes(p.s)) : -1);
    } else {
      data = { kind: 'benchmark', name: val('title'), link: val('link'), modality: picked('modality'), measures: val('wrong') }; ok = !!(data.name && data.link); mini(null, null, -1);
    }
    for (const k of Object.keys(data)) if (data[k] === '' || (Array.isArray(data[k]) && !data[k].length)) delete data[k];
    const json = JSON.stringify(data, null, 2); $('#json').textContent = json;
    const title = way === 'add' ? `Add: ${data.title || ''}` : way === 'fix' ? `Correct: ${data.title || ''}` : `Benchmark: ${data.name || ''}`;
    const a = $('#open-issue'); a.href = `${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent('Submitted from the survey website.\n\n```json\n' + json + '\n```\n')}`;
    a.classList.toggle('disabled', !ok); a.setAttribute('aria-disabled', !ok);
    a.title = ok ? '' : 'Fill in the required fields first';
  }

  /* small spiral that shows where the entry lands */
  function mini(year, month, lane) {
    const c = $('#mini-helix'), x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H);
    const F = (year || 2025) + .5, ca = Math.cos(1), sa = Math.sin(1);
    const pr = (tau, r) => { const th = (tau % 1) * Math.PI * 2, d = (tau - F) * 1.2, e2 = Math.sin(th) * r, X = d * ca + e2 * sa, Z = -d * sa + e2 * ca + 4.4, f = H * .4 * 4.4 / Z; return [W * .64 + X * f, H * .5 - Math.cos(th) * r * f, Z]; };
    for (let y = Math.floor(F) - 4; y <= Math.floor(F); y++) {
      x.beginPath(); for (let i = 0; i <= 60; i++) { const q = pr(y + i / 60, 1); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }
      x.strokeStyle = `rgba(243,236,247,${y === Math.floor(F) ? .55 : .16})`; x.lineWidth = 1.2; x.stroke();
      const l = pr(y + .5, .5); x.fillStyle = 'rgba(243,236,247,.6)'; x.font = '13px "Bricolage Grotesque", sans-serif'; x.textAlign = 'center'; x.fillText(y, l[0], l[1]);
    }
    for (const p of papers) { if (p.y < F - 4.5 || p.y > F) continue; const l = Math.max(0, SECS.findIndex(s => s.secs.includes(p.s))); const q = pr(p.y + ((p.m || 6) - .5) / 12, 1 + .085 * (l - 3)); x.globalAlpha = p.y === Math.floor(F) ? .55 : .2; x.fillStyle = SECS[l].color; x.fillRect(q[0] - 3, q[1] - 3, 6, 6); }
    x.globalAlpha = 1;
    const cap = $('#mini-cap');
    if (!year) { cap.textContent = way === 'other' ? 'Datasets and benchmarks are listed with Section 8 of the survey.' : 'Fill in the year and the part of the survey, and the tile appears where the atlas would place it.'; return; }
    const L = lane < 0 ? 3 : lane, q = pr(year + ((month || 6) - .5) / 12, 1 + .085 * (L - 3)), col = lane < 0 ? '#F3ECF7' : SECS[L].color;
    x.shadowColor = col; x.shadowBlur = 18; x.fillStyle = col; x.beginPath(); x.arc(q[0], q[1], 7, 0, 7); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke();
    cap.textContent = `${year}${month ? ', month ' + month : ''}${lane >= 0 ? ', in the lane of "' + SECS[L].name + '"' : '. Choose the part of the survey to set its lane and color'}.`;
  }

  route('contribute', async () => {
    if (built) return; built = true;
    try { papers = await SG.load('papers'); } catch (e) { papers = []; }
    $$('.ways button').forEach(b => b.addEventListener('click', () => { way = b.dataset.way; $$('.ways button').forEach(x => x.setAttribute('aria-selected', x === b)); form(); }));
    $('#copy-json').addEventListener('click', e => copy($('#json').textContent, e.currentTarget));
    $('#dl-json').addEventListener('click', () => { const a = el('a', { href: URL.createObjectURL(new Blob([$('#json').textContent], { type: 'application/json' })), download: 'scene-graph-entry.json' }); a.click(); URL.revokeObjectURL(a.href); });
    $('#open-issue').addEventListener('click', e => { if (e.currentTarget.classList.contains('disabled')) e.preventDefault(); });
    form();
  });
})();
