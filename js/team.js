/* Team: the authors travel on one ring around the survey; the one in front is described on the right. */
(() => {
  const { $, $$, el, esc, route, TEAM, load } = SG;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HUE = ['#FF5C8A', '#FFB238', '#35D0BA', '#6FA8FF', '#B48CFF', '#C9D36B'];
  const N = TEAM.length, STEP = Math.PI * 2 / N;
  const short = v => ({ 'IEEE/CVF Conference on Computer Vision and Pattern Recognition': 'CVPR', 'IEEE Conference on Computer Vision and Pattern Recognition': 'CVPR', 'IEEE/CVF International Conference on Computer Vision': 'ICCV',
    'IEEE Transactions on Pattern Analysis and Machine Intelligence': 'TPAMI', 'International Journal of Computer Vision': 'IJCV', 'Advances in Neural Information Processing Systems': 'NeurIPS', 'International Conference on Machine Learning': 'ICML' })[v] || v;
  const initials = n => n.split(' ').map(w => w[0]).join('').slice(0, 3);
  let built = false, byKey = {}, sel = 0, rot = 0, target = 0, grow = 0, auto = true, timer, raf, items = [], last = 0;

  const face = (t, i, cls) => t.photo ? `<img class="${cls}" src="assets/team/${t.photo}" alt="Portrait of ${esc(t.name)}" style="--hue:${HUE[i]}">` : `<span class="${cls} mono" style="--hue:${HUE[i]}">${initials(t.name)}</span>`;

  function build() {
    const o = $('#orbit'); o.innerHTML = '';
    o.append(el('div', { class: 'ring r1' }), el('div', { class: 'ring r2' }), el('div', { class: 'core', html: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 18V6h12M46 6h12v12M58 46v12H46M18 58H6V46" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><g stroke="currentColor" stroke-width="2"><path d="M32 32L18 20M32 32l15-10M32 32L20 46M32 32l14 13"/></g><circle cx="32" cy="32" r="6" fill="#FF5C8A"/><circle cx="18" cy="20" r="4" fill="#35D0BA"/><circle cx="47" cy="22" r="4" fill="#FFB238"/><circle cx="20" cy="46" r="4" fill="#6FA8FF"/><circle cx="46" cy="45" r="4" fill="#B48CFF"/></svg><b>the survey</b>' }));
    const links = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); links.setAttribute('class', 'spokes'); o.append(links);
    items = TEAM.map((t, i) => {
      const b = el('button', { class: 'member', type: 'button', 'aria-label': `${t.name}, ${t.inst}`, html: `${face(t, i, 'pic')}<span class="nm">${esc(t.name)}</span><span class="in">${esc(t.inst.replace('The Hong Kong University of Science and Technology', 'HKUST').replace('Technical University of Munich', 'TU Munich'))}</span>` });
      b.style.setProperty('--hue', HUE[i]); b.onclick = () => { auto = false; choose(i); };
      const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); ln.setAttribute('stroke', HUE[i]); links.append(ln);
      o.append(b); return { b, ln };
    });
    o.onpointerenter = () => { clearInterval(timer); }; o.onpointerleave = () => { if (auto) cycle(); };
  }
  // the chosen author comes to the front of the ring by the shorter way round
  function choose(i) { sel = i; let d = (-i * STEP - target) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; target += d; card(); history.replaceState(null, '', '#/team?a=' + encodeURIComponent(TEAM[i].name)); if (reduce) { rot = target; grow = 1; place(); } }
  function cycle() { clearInterval(timer); if (!reduce) timer = setInterval(() => { if ($('#view-team').hidden) return; choose((sel + 1) % N); }, 4200); }
  function place() {
    const o = $('#orbit'), W = o.clientWidth, H = o.clientHeight, cx = W / 2, cy = H * .44, rx = W * .38 * grow, ry = H * .25 * grow;
    $('.spokes', o).setAttribute('viewBox', `0 0 ${W} ${H}`);
    items.forEach(({ b, ln }, i) => {
      const a = rot + i * STEP + (1 - grow) * 5, depth = Math.cos(a), x = cx + Math.sin(a) * rx, y = cy + depth * ry, k = .56 + .44 * (depth + 1) / 2;
      b.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${(k * (i === sel ? 1.12 : 1)).toFixed(3)})`; b.style.zIndex = Math.round(100 + depth * 50);
      b.style.opacity = (.45 + .55 * (depth + 1) / 2) * grow; b.classList.toggle('on', i === sel);
      ln.setAttribute('x1', cx); ln.setAttribute('y1', cy); ln.setAttribute('x2', x); ln.setAttribute('y2', y); ln.setAttribute('opacity', i === sel ? .9 : .22);
    });
  }
  function loop() {
    cancelAnimationFrame(raf); if ($('#view-team').hidden) return;
    const now = performance.now(), dt = Math.min(.5, (now - last) / 1000); last = now;
    rot += (target - rot) * (1 - Math.exp(-dt * 4.5)); grow += (1 - grow) * (1 - Math.exp(-dt * 2.6)); place(); raf = requestAnimationFrame(loop);
  }
  function card() {
    const t = TEAM[sel], w = $('#who');
    w.style.setProperty('--hue', HUE[sel]);
    w.innerHTML = `<div class="who-top">${face(t, sel, 'big')}<div><h2>${esc(t.name)}</h2><p class="role">${esc(t.role)}</p><p class="inst">${esc(t.inst)}</p></div></div>
      <h3>Research directions</h3><ol class="dirs">${t.topics.map(x => `<li><a href="#/atlas?q=${encodeURIComponent(t.name)}&in=author">${esc(x)}</a></li>`).join('')}</ol>
      <a class="home" href="${esc(t.src)}" target="_blank" rel="noopener">Homepage</a>
      <div class="dots">${TEAM.map((_, i) => `<button type="button" aria-label="${esc(TEAM[i].name)}" class="${i === sel ? 'on' : ''}" data-i="${i}" style="--hue:${HUE[i]}"></button>`).join('')}</div>`;
    w.classList.remove('in'); void w.offsetWidth; w.classList.add('in');
    $$('.dots button', w).forEach(b => b.onclick = () => { auto = false; clearInterval(timer); choose(+b.dataset.i); });
  }
  route('team', async params => {
    if (!built) { built = true; (await load('papers')).forEach(p => byKey[p.k] = p); build(); addEventListener('resize', place); }
    const a = params.get('a'), i = TEAM.findIndex(t => t.name === a);
    if (i >= 0) { auto = false; sel = i; target = -i * STEP; } else { auto = true; }
    grow = reduce ? 1 : 0; rot = target - (reduce ? 0 : 2.4); card(); place(); last = performance.now(); loop(); if (auto) cycle(); else clearInterval(timer);
  });
})();
