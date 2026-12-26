// Welcome screen motion: goods swinging on one rail, turning as they slide, with each side growing under the pointer.
const FRAMES = 15, WIDE = .62;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const cell = f => `${(f % 5) * 25}% ${Math.floor(f / 5) * 50}%`;
const place = (o, a, b) => { const m = Math.abs(o); return Math.sign(o) * (m < 1 ? m * a : a + (m - 1) * b); };

export function mountRail(root, sides, stage) {
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const panels = [...sides.querySelectorAll('.wl-side')], names = panels.map(p => p.querySelector('.wl-name'));
  const bars = [...stage.querySelectorAll('.wl-bar')], nodes = [...stage.querySelectorAll('.wl-item')];
  const items = nodes.map(() => ({ x: null, v: 0, a: 0, w: 0, f: -1 }));
  const sway = [0, 0], target = [0, 0];
  let on = -1, split = .5, speed = 0, W = 0, H = 0, pad = 0, stack = false, widths, dead = false, raf = 0;

  // Each name is as wide as its side: push one and the other gives way.
  const fit = () => panels.forEach((p, i) => {
    const room = (stack ? W : W * (i ? 1 - split : split)) - pad, [a, b, c] = widths[i];
    const v = room < b ? 50 + (room - a) / (b - a) * 50 : 100 + (room - b) / (c - b) * 50;
    names[i].style.fontStretch = clamp(v - .6, 50, 150).toFixed(1) + '%';
  });

  const size = () => {
    if (!sides.clientWidth) return;
    W = sides.clientWidth; stack = panels[1].offsetTop > 10;
    pad = parseFloat(getComputedStyle(panels[0]).paddingLeft) * 2;
    const m = names.map(e => { e.style.fontSize = '100px'; e.style.width = 'max-content'; const r = [50, 100, 150].map(v => { e.style.fontStretch = v + '%'; return e.offsetWidth; }); e.style.width = ''; return r; });
    const narrowest = Math.max(m[0][0], m[1][0]), normal = Math.max(m[0][1], m[1][1]);
    const font = Math.min(stack ? (W - pad) / normal * 100 : (W * (1 - WIDE) - pad) / narrowest * 98, root.clientHeight * .15);
    widths = m.map(r => r.map(v => v * font / 100));
    for (const e of names) e.style.fontSize = font.toFixed(1) + 'px';
    if (stack) { split = .5; speed = 0; panels[0].style.flexBasis = ''; }
    fit();
    // The goods hang in whatever height the words leave free.
    H = clamp(Math.min(...panels.map(p => p.firstElementChild.offsetTop)), 150, W * (stack ? 1.1 : .42));
    for (const n of nodes) Object.assign(n.firstElementChild.style, { width: H * .75 + 'px', height: H + 'px', left: -H * .375 + 'px', top: -H * .05 + 'px' });
  };

  const start = performance.now();
  let last = start;
  const step = t => {
    const still = mq.matches, dt = clamp((t - last) / 1000, .001, .034); last = t;
    if (!W) return;
    if (!stack) {
      const goal = on < 0 ? .5 : on ? 1 - WIDE : WIDE, was = split;
      if (still) split = goal;
      else { speed += ((goal - split) * 70 - speed * 13) * dt; split += speed * dt; if (Math.abs(goal - split) < .0002 && Math.abs(speed) < .001) { split = goal; speed = 0; } }
      if (split !== was) { panels[0].style.flexBasis = split * 100 + '%'; fit(); }
    }
    const age = (t - start) / 1000;
    for (let i = 0; i < 2; i++) {
      const width = stack ? W : W * (i ? 1 - split : split), centre = stack ? W / 2 : i ? W * split + width / 2 : width / 2, top = stack ? panels[i].offsetTop : 0;
      Object.assign(bars[i].style, stack ? { left: '0', width: '100%', top: top + 14 + 'px' } : { left: i ? '50%' : '0', width: '50%', top: '14px' });
      const live = on === i, want = still ? (live ? target[i] : 0) : live ? target[i] : Math.sin(t / 3400 + i * 2) * (stack ? 1.6 : .8);
      sway[i] += (want - sway[i]) * (still ? 1 : 1 - Math.exp(-dt * (live ? 7 : 2.2)));
      // Spread the row so its two ends stay inside this side.
      const u = (width - H * .30) / 2, k = u / 2.55, A = 1.55 * k, B = k, f = sway[i];
      const l = place(-2 - f, A, B), r = place(2 - f, A, B), z = 2 * u / (r - l), shift = -(l + r) / 2 * z;
      const turn = clamp(62 - (width / H - 1.2) * 14, 34, 66), enter = still ? 0 : Math.pow(1 - clamp((age - .1) / 1.5, 0, 1), 3) * W * .75 * (i ? 1 : -1);
      for (let j = 0; j < 5; j++) {
        const n = i * 5 + j, o = j - 2 - f, m = Math.min(1, Math.abs(o)), x = centre + place(o, A, B) * z + shift + enter, q = items[n], el = nodes[n];
        if (!still) {
          if (q.x != null && Math.abs(x - q.x) < 400) { const v = (x - q.x) / dt; q.w += clamp(v - q.v, -900, 900) * .001; q.v = v; } else q.v = 0;
          q.w += (-46 * q.a - 2.6 * q.w) * dt; q.a = clamp(q.a + q.w * dt, -.42, .42);
        }
        q.x = x;
        const yaw = clamp(-clamp(o, -1, 1) * turn + (still ? 0 : q.a * 30), -70, 70), raw = (yaw + 70) / 10;
        if (q.f < 0 || Math.abs(raw - q.f) > .62) { q.f = clamp(Math.round(raw), 0, FRAMES - 1); el.firstElementChild.style.backgroundPosition = cell(q.f); }
        el.style.transform = `translate(${x.toFixed(1)}px,${top}px) scale(${(1 - .1 * m).toFixed(3)})`;
        el.style.zIndex = 20 - Math.round(Math.abs(o) * 3);
        el.firstElementChild.style.transform = `rotate(${(q.a + (still ? 0 : Math.sin(t / 900 + n * 1.7) * .012)).toFixed(4)}rad)`;
      }
    }
  };
  const loop = t => { if (dead) return; step(t); raf = requestAnimationFrame(loop); };

  size();
  const ro = new ResizeObserver(size); ro.observe(root);
  document.fonts?.ready.then(() => !dead && size());
  raf = requestAnimationFrame(loop);

  return {
    move(e) {
      if (e.pointerType === 'touch' || !W) return;
      const b = sides.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      const i = stack ? (y > panels[1].offsetTop ? 1 : 0) : (x > W * split ? 1 : 0), left = stack || !i ? 0 : W * split, width = stack ? W : W * (i ? 1 - split : split);
      on = i; target[i] = clamp(((x - left) / width - .5) * 5, -2, 2);
    },
    leave() { on = -1; },
    focus(i) { on = i; target[i] = 0; },
    stop() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); }
  };
}
