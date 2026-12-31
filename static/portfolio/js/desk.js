/* The work desk in "How we work together". Scroll position (0 to 1) edits a talking-head clip:
   three strips of footage, a plan, the chosen shots cut out, a timeline, the finished video. */
(() => {
  const section = document.querySelector('.process');
  /* Very low screens (a phone on its side) also get the simple version. */
  if (!section || matchMedia('(prefers-reduced-motion: reduce), (max-height: 479px)').matches) return;
  const $ = (s) => section.querySelector(s);
  const $$ = (s) => [...section.querySelectorAll(s)];

  /* Places are [centre x, centre y in % of the desk, scale, rotation], first for a wide desk, then for a phone.
     pick: the frame of the strip that ends up in the edit. */
  const strips = {
    a: { pick: 1, raw: [[50, 17, 1, -2.5], [50, 18, 1, -3]], plan: [[32, 15, 0.7, -0.8], [50, 10.5, 0.74, -0.8]] },
    b: { pick: 2, raw: [[52, 50, 1, 1.5], [50, 50, 1, 2]], plan: [[32, 46, 0.7, 0.6], [50, 31, 0.74, 0.6]] },
    c: { pick: 1, raw: [[49, 83, 1, -1.2], [50, 82, 1, -1.5]], plan: [[32, 77, 0.7, -0.5], [50, 51.5, 0.74, -0.5]] },
  };
  const sketches = {
    d: { plan: [[76, 27, 1, 3], [30, 82, 1, -3]] },
    e: { plan: [[89, 72, 1, -2.5], [72, 82, 1, 3]] },
  };
  /* The cut, as parts of the timeline: where each shot starts and how long it is. Row 1 is graphics, row 2 video. */
  const cut = { a: [2, 0, 0.17], b: [2, 0.17, 0.21], d: [1, 0.38, 0.2], e: [1, 0.58, 0.26], c: [2, 0.84, 0.16] };
  const rows = [0.13, 0.31, 0.51, 0.71, 0.88];
  const clips = [
    ['clip', ...cut.d], ['clip', ...cut.e], ['clip', ...cut.a], ['clip', ...cut.b], ['clip', ...cut.c],
    ['word', 0, 0.02, 0.14, 'success metric?'], ['word', 0, 0.18, 0.12, 'Paddy Galloway'], ['word', 0, 0.31, 0.06, 'breaking'],
    ['word', 0, 0.4, 0.17, '50K to 100K'], ['word', 0, 0.6, 0.22, 'first-week views'], ['word', 0, 0.85, 0.14, 'in my opinion'],
    ['wave voice', 3, 0, 1], ['wave', 4, 0, 1],
  ];
  /* When each still shows up under the playhead. */
  const beats = [0, 0.08, 0.17, 0.23, 0.31, 0.38, 0.45, 0.58, 0.66, 0.74, 0.84];

  const desk = $('.desk'), scene = $('.scene'), layers = $('.layers'), head = $('.head');
  const plan = $('.plan'), string = $('.string'), rings = $$('.ring'), pins = $$('.plan u'), notes = $$('.plan p');
  const final = $('.final'), video = $('video'), stills = $$('.final img'), steps = $$('li');
  const films = Object.entries(strips).map(([name, s]) => ({ ...s, name, el: $(`[data-strip="${name}"]`) }));
  const shots = ['a', 'b', 'd', 'e', 'c'].map((name) => ({ name, film: films.find((f) => f.name === name), ...sketches[name], el: $(`[data-shot="${name}"]`), img: $(`[data-shot="${name}"] img:last-of-type`) }));
  const bars = clips.map(([kind, row, from, length, text = '']) => {
    const el = document.createElement('b');
    el.className = kind;
    el.textContent = text;
    layers.append(el);
    return { el, row, from, length };
  });
  section.classList.add('live');

  const line = (u, a, b) => Math.min(1, Math.max(0, (u - a) / (b - a)));
  const span = (u, a, b) => { const t = line(u, a, b); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

  let W = 0, H = 0, small = false, cell = 0, frames = 4, track = null, corner = null;
  const place = (p) => [(p[0] / 100) * W, (p[1] / 100) * H, p[2], p[3]];
  /* Where the chosen frame of a strip is, when the strip lies at "at". */
  const inStrip = (film, at) => {
    const off = (film.pick + 0.5 - frames / 2) * cell * at[2], a = (at[3] * Math.PI) / 180;
    return [at[0] + off * Math.cos(a), at[1] + off * Math.sin(a), at[2], at[3]];
  };
  const size = (el, w, h) => Object.assign(el.style, { width: `${w}px`, height: `${h}px`, left: `${-w / 2}px`, top: `${-h / 2}px` });
  const move = (el, [x, y, scale, turn]) => { el.style.transform = `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${scale})`; };

  const measure = () => {
    W = scene.clientWidth;
    H = scene.clientHeight;
    small = matchMedia('(max-width: 720px), (max-width: 1000px) and (orientation: portrait)').matches;
    const i = small ? 1 : 0;
    frames = small ? 3 : 4;
    cell = small ? Math.min(0.31 * W, 0.3 * H) : 0.225 * W;
    films.forEach((f) => {
      size(f.el, cell * frames, cell / 1.2);
      f.at = place(f.raw[i]);
      f.to = place(f.plan[i]);
    });

    /* The editor: the picture on the left and the timeline on the right; on a phone one above the other. */
    const wide = (H * 9) / 16;
    const box = small ? { x: 0, y: 0.56 * H, w: W, h: 0.44 * H } : { x: wide + 0.03 * W, y: 0, w: W - wide - 0.03 * W, h: H };
    corner = small ? [0, -0.235 * H, 0.53] : [wide / 2 - W / 2, 0, 1];
    Object.assign(layers.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
    const from = small ? 0.04 : 0.2;
    track = { x: box.x + box.w * from, w: box.w * (0.965 - from), y: box.y, h: box.h, row: box.h * (small ? 0.14 : 0.1) };
    bars.forEach(({ el, row, from: start, length }) => Object.assign(el.style, {
      left: `${track.x - box.x + start * track.w}px`, width: `${length * track.w - 2}px`, top: `${rows[row] * 100}%`, height: `${row === 0 ? track.row * 0.62 : track.row}px`,
    }));
    Object.assign(head.style, { top: `${box.y + box.h * 0.04}px`, height: `${box.h * 0.92}px` });

    shots.forEach((s) => {
      const w = s.film ? cell : small ? Math.min(0.24 * W, 0.19 * H) : 0.205 * W, h = s.film ? cell / 1.2 : (w * 16) / 9;
      size(s.el, w, h);
      s.at = s.film ? inStrip(s.film, s.film.to) : place(s.plan[i]);
      s.high = h * s.at[2];
      const [row, start, length] = cut[s.name];
      const scale = Math.min(track.row / h, (length * track.w - 2) / w);
      s.slot = [track.x + start * track.w + (w * scale) / 2, track.y + rows[row] * track.h, scale, 0];
    });

    /* The plan is drawn in real pixels: a red ring around each chosen frame and one string in story order. */
    plan.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`);
    shots.filter((s) => s.film).forEach((s, n) => {
      const [x, y, k] = s.at, rx = cell * k * 0.57, ry = (cell / 1.2) * k * 0.62;
      rings[n].setAttribute('d', `M${x - rx * 0.5} ${y - ry * 0.98}C${x + rx * 0.7} ${y - ry * 1.25} ${x + rx * 1.25} ${y - ry * 0.4} ${x + rx} ${y + ry * 0.35}S${x - rx * 0.2} ${y + ry * 1.15} ${x - rx * 0.75} ${y + ry * 0.8}S${x - rx * 1.2} ${y - ry * 0.5} ${x - rx * 0.25} ${y - ry * 1.08}`);
    });
    const spots = shots.map((s, n) => {
      const spot = [s.at[0], s.at[1] - s.high / 2 + (s.film ? 2 : 6)];
      Object.assign(pins[n].style, { left: `${spot[0]}px`, top: `${spot[1]}px` });
      return spot;
    });
    string.setAttribute('d', `M${spots[0].join(' ')}` + spots.slice(1).map((p, n) => `Q${(spots[n][0] + p[0]) / 2} ${(spots[n][1] + p[1]) / 2 + H * 0.05} ${p.join(' ')}`).join(''));
  };

  let replay = 0, playing = false;
  const play = () => { video.currentTime = 0; video.play().catch(() => {}); };
  video.addEventListener('ended', () => { replay = setTimeout(play, 1800); });
  const show = (on) => {
    if (playing === on) return;
    playing = on;
    clearTimeout(replay);
    if (on) play(); else video.pause();
  };

  let shown = null;
  const draw = (u) => {
    const toPlan = span(u, 0.13, 0.23);
    films.forEach((f, i) => {
      const lag = i * 0.014, drop = span(u, -0.16 + lag, -0.02 + lag), away = span(u, 0.42 + lag, 0.5 + lag);
      const now = blend(f.at, f.to, toPlan);
      now[0] += (1 - drop) * W * (i % 2 ? 0.9 : -0.9);
      now[1] += away * H * 1.25;
      now[3] += (1 - drop) * (i % 2 ? 9 : -9) + away * (i % 2 ? 14 : -14);
      move(f.el, now);
      f.el.style.opacity = away === 1 ? 0 : Math.min(1, drop * 3);
    });

    const out = span(u, 0.85, 0.9);
    shots.forEach((s, i) => {
      const lag = i * 0.012, grade = span(u, 0.37 + lag, 0.44 + lag), fly = span(u, 0.47 + lag, 0.56 + lag);
      let now = s.at, alpha = 1;
      if (s.film) alpha = u > 0.345 ? 1 : 0;
      else {
        const enter = span(u, 0.17 + lag, 0.26 + lag);
        now = [...s.at];
        now[1] += (1 - enter) * H * (small ? 0.6 : i % 2 ? 1.1 : -1);
        now[3] += (1 - enter) * 16;
        alpha = enter ? 1 : 0;
      }
      now = blend(now, s.slot, fly);
      now[2] *= 1 + 0.12 * grade * (1 - fly);
      move(s.el, now);
      s.el.style.opacity = alpha * (1 - out);
      s.img.style.clipPath = `inset(0 ${(1 - grade) * 100}% 0 0)`;
      s.el.style.setProperty('--cut', Math.min(1, line(u, 0.345, 0.375) * 1, (1 - fly) * 2));
    });

    plan.style.opacity = 1 - span(u, 0.345, 0.38);
    rings.forEach((r, i) => { r.style.strokeDashoffset = 1 - span(u, 0.2 + i * 0.02, 0.25 + i * 0.02); });
    pins.forEach((p, i) => { p.style.scale = span(u, 0.245 + i * 0.008, 0.265 + i * 0.008); });
    string.style.strokeDashoffset = 1 - span(u, 0.26, 0.33);
    notes.forEach((n, i) => { n.style.scale = span(u, 0.24 + i * 0.022, 0.265 + i * 0.022); });

    const panel = span(u, 0.43, 0.5) * (1 - out);
    layers.style.opacity = panel;
    layers.style.transform = `translate(${(1 - panel) * (small ? 0 : 8)}%, ${(1 - panel) * (small ? 14 : 0)}%)`;
    bars.forEach(({ el }, i) => { el.style.transform = `translateY(-50%) scaleX(${span(u, 0.52 + i * 0.008, 0.57 + i * 0.008)})`; });
    const time = line(u, 0.62, 0.85);
    head.style.transform = `translateX(${track.x + time * track.w}px)`;
    head.style.opacity = u > 0.61 ? 1 - out : 0;

    const still = beats.findLastIndex((b) => time >= b);
    if (still !== shown) { stills.forEach((img, i) => { img.style.opacity = i === still ? 1 : 0; }); shown = still; }
    /* The finished picture grows out of the editor into the middle of the desk. */
    const open = span(u, 0.45, 0.53), grow = span(u, 0.86, 0.92);
    const [x, y, k] = blend(corner, [0, 0, 1], grow);
    final.style.opacity = open;
    final.style.transform = `translate(calc(-50% + ${x - (1 - open) * W * (small ? 0 : 0.12)}px), ${y - (1 - open) * H * (small ? 0.12 : 0)}px) scale(${k})`;
    final.classList.toggle('on', u > 0.915);
    show(u > 0.915);

    const step = u < 0.13 ? 0 : u < 0.36 ? 1 : u < 0.865 ? 2 : 3;
    steps.forEach((li, i) => {
      li.classList.toggle('on', i === step);
      li.classList.toggle('past', i < step);
    });
  };

  /* The picture follows the scroll with a little weight, like paper being pushed. */
  let current = null, frame = 0, last = 0;
  const target = () => {
    const top = parseFloat(getComputedStyle(desk).top) || 0;
    const u = (top - section.getBoundingClientRect().top) / (section.clientHeight - desk.offsetHeight);
    return Math.min(1.2, Math.max(-0.4, u));
  };
  const tick = (now) => {
    const goal = target();
    current = current === null || Math.abs(goal - current) < 0.0006 ? goal : current + (goal - current) * (1 - Math.exp(-Math.min(100, now - last) / 85));
    last = now;
    draw(current);
    frame = current === goal ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => { if (frame) return; last = performance.now(); frame = requestAnimationFrame(tick); };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { measure(); current = null; wake(); });
  measure();
  current = target();
  draw(current);
})();
