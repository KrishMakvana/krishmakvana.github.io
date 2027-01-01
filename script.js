const $ = s => document.querySelector(s);

// ---------- Navigation ----------
const bar = $('#top-bar'), nav = $('#nav'), menu = $('#menu-btn');
const setMenu = open => {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  onScroll();
};
function onScroll() { bar.classList.toggle('solid', scrollY > 40 || nav.classList.contains('open')); }
menu.onclick = () => setMenu(!nav.classList.contains('open'));
nav.onclick = e => { if (e.target.closest('a')) setMenu(false); };
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const spy = new IntersectionObserver(list => {
  for (const e of list) nav.querySelector(`a[href="#${e.target.id}"]`)?.classList.toggle('on', e.isIntersecting);
}, { rootMargin: '-49.9% 0px -50% 0px' });
document.querySelectorAll('main > section').forEach(s => spy.observe(s));

// ---------- Screenshot viewer ----------
const viewer = $('#viewer');
document.querySelectorAll('.shots button').forEach(b => b.onclick = () => {
  const from = b.querySelector('img'), to = viewer.querySelector('img');
  to.src = from.src; to.alt = from.alt;
  viewer.showModal();
});
viewer.onclick = e => { if (e.target.tagName !== 'IMG') viewer.close(); };

// ---------- Copy email ----------
$('#copy').onclick = async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('krishmakvana2354@gmail.com'); b.textContent = 'Copied'; }
  catch { b.textContent = 'Press and hold the address'; }
  setTimeout(() => b.textContent = 'Copy email', 2000);
};

// ---------- Zig-zag road ----------
{
  const hero = $('.hero'), cv = $('#road'), c = cv.getContext('2d'), hud = $('#hud'), drive = $('#drive');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, A, B, U, ox, oy;            // view size, tile half-width/height, unit height, car position on screen
  let cells, onRoad, towers, car, cam, mode, score, best = 0, last = 0, visible = true, endAt = 0;
  const key = (x, z) => x + ',' + z;

  function resize() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    const small = W < 861;
    A = small ? 46 : Math.min(78, W / 17); B = A * .56; U = A * .8;
    ox = W * (small ? .5 : .73); oy = H * (small ? .83 : .68);
  }

  // Add road until the last cell has index n
  function extend(n) {
    while (cells[cells.length - 1].i < n) {
      const p = cells[cells.length - 1], side = p.x - p.z;
      let alongX = p.run > 0 ? p.alongX : !p.alongX;
      let run = p.run > 0 ? p.run - 1 : Math.floor(Math.random() * 3);
      if (side > 2) { alongX = false; } else if (side < -2) { alongX = true; }
      const q = { x: p.x + (alongX ? 1 : 0), z: p.z + (alongX ? 0 : 1), alongX, run, drop: 0, i: p.i + 1 };
      cells.push(q); onRoad.add(key(q.x, q.z));
      if (q.i % 2 === 0) addTower(q);
    }
  }

  function addTower(q) {
    const s = Math.random() < .5 ? -1 : 1, off = 3 + Math.random() * 5, m = (q.x + q.z) / 2;
    towers.push({ x: m + s * off / 2, z: m - s * off / 2, r: .55 + Math.random() * .5, top: -1.6 - Math.random() * 2.6,
      hue: Math.random(), win: Array.from({ length: 15 }, () => Math.random()) });
  }

  function reset(next) {
    mode = next; score = 0;
    cells = [{ x: 0, z: 0, alongX: true, run: 3, drop: 0, i: 0 }]; onRoad = new Set(['0,0']); towers = [];
    for (let i = -7; i < 0; i++) { const q = { x: i, z: i }; addTower(q); }
    extend(44);
    car = { x: 0, z: 0, y: 0, vy: 0, alongX: true, turn: 0, at: 0 };
    cam = { s: 0, l: 0 };
  }

  const P = (x, y, z) => [ox + (x - z - cam.l) * A, oy - (x + z - cam.s) * B - y * U];
  function poly(pts, fill) {
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  // Upright prism from a counter-clockwise footprint; only sides facing the camera are drawn.
  function prism(foot, y0, y1, top, right, left) {
    foot.forEach((a, i) => {
      const b = foot[(i + 1) % foot.length], nx = b[1] - a[1], nz = a[0] - b[0];
      if (nx + nz < -1e-6) poly([P(a[0], y0, a[1]), P(b[0], y0, b[1]), P(b[0], y1, b[1]), P(a[0], y1, a[1])], nz < nx ? right : left);
    });
    poly(foot.map(p => P(p[0], y1, p[1])), top);
  }
  const square = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];

  function drawTower(t) {
    const y = P(t.x, t.top, t.z)[1];
    if (y > H + 40 || y < -H * .4) return;
    const deep = t.top - 9, [, y0] = P(t.x, t.top, t.z), [, y1] = P(t.x, deep, t.z);
    const fade = (a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    prism(square(t.x, t.z, t.r), deep, t.top, t.hue < .5 ? '#7a3cae' : '#8b3f9f', fade('#5d2a94', '#5d2a9400'), fade('#41207a', '#41207a00'));
    const w = t.r * 2 / 3;
    t.win.forEach((v, i) => {
      if (v < .45) return;
      const col = i % 3, row = Math.floor(i / 3), x = t.x - t.r + w * (col + .25), yy = t.top - .5 - row * .7, z = t.z - t.r;
      c.globalAlpha = 1 - row * .17;
      poly([P(x, yy, z), P(x + w * .5, yy, z), P(x + w * .5, yy - .35, z), P(x, yy - .35, z)], v > .8 ? '#ffd97a' : '#e77fc0');
    });
    c.globalAlpha = 1;
  }

  function drawCell(q) {
    const y = -q.drop, h = .5, { x, z } = q;
    const sy = P(x, y, z)[1];
    if (sy < -60 || sy > H + 120) return;
    prism(square(x, z, h), y - .45, y, '#3d3358', '#2c2342', '#211a35');
    // lane dash along the direction of travel
    const n = cells[q.i + 1 - cells[0].i], dx = n && n.x > x;
    const d = .2, e = .035, [lx, lz] = dx ? [d, e] : [e, d];
    poly([P(x - lx, y, z - lz), P(x + lx, y, z - lz), P(x + lx, y, z + lz), P(x - lx, y, z + lz)], '#ffffffb0');
    // red and white kerbs on open edges
    const k = .09;
    [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([ex, ez]) => {
      if (onRoad.has(key(x + ex, z + ez))) return;
      for (let i = 0; i < 4; i++) {
        const a = -h + i / 4, b = a + .25, col = i % 2 ? '#fff' : '#e5352b', o = h - k;
        const f = ex ? [[x + ex * o, z + a], [x + ex * h, z + a], [x + ex * h, z + b], [x + ex * o, z + b]]
                     : [[x + a, z + ez * o], [x + b, z + ez * o], [x + b, z + ez * h], [x + a, z + ez * h]];
        poly(f.map(p => P(p[0], y, p[1])), col);
      }
    });
  }

  function drawCar() {
    const t = car.turn * Math.PI / 2, cs = Math.cos(t), sn = Math.sin(t);
    // local box: f = forward, s = sideways
    const box = (f0, f1, s0, s1, y0, y1, a, b, d) =>
      prism([[f0, s0], [f1, s0], [f1, s1], [f0, s1]].map(([f, s]) => [car.x + f * cs - s * sn, car.z + f * sn + s * cs]), car.y + y0, car.y + y1, a, b, d);
    if (car.y > -.1) box(-.44, .44, -.27, .27, 0, .001, '#00000055', '#0000', '#0000');
    const wheels = [[.18, .36, -.27, -.17], [.18, .36, .17, .27], [-.36, -.18, -.27, -.17], [-.36, -.18, .17, .27]];
    wheels.forEach(w => box(...w, 0, .16, '#15101f', '#15101f', '#0c0814'));
    box(-.42, .42, -.24, .24, .09, .32, '#ffc21a', '#f2a900', '#cf8600');
    box(-.43, -.42, -.2, -.1, .2, .28, '#ff5a4d', '#ff5a4d', '#ff5a4d');
    box(-.43, -.42, .1, .2, .2, .28, '#ff5a4d', '#ff5a4d', '#ff5a4d');
    box(-.27, .15, -.2, .2, .32, .5, '#2b2550', '#3b3a78', '#25224d');
    box(-.25, .13, -.19, .19, .5, .55, '#ffd34d', '#f2a900', '#cf8600');
    box(-.1, -.02, -.1, .1, .55, .65, '#fff', '#fff', '#e3dcf5');
  }

  const steer = () => { car.alongX = !car.alongX; };

  function step(dt) {
    const v = mode === 'auto' ? 2.3 : Math.min(2.6 + score * .03, 5.2);
    if (mode !== 'over') {
      let move = v * dt;
      if (mode === 'auto') {                     // follow the cells exactly, turning at each centre
        while (move > 0) {
          const n = cells.find(q => q.i === car.at + 1), left = Math.abs(n.x - car.x) + Math.abs(n.z - car.z);
          car.alongX = n.alongX;
          const m = Math.min(move, left);
          if (n.alongX) car.x += m; else car.z += m;
          move -= m;
          if (m === left) { car.x = n.x; car.z = n.z; car.at++; }
        }
      } else {
        if (car.alongX) car.x += move; else car.z += move;
        const cx = Math.round(car.x), cz = Math.round(car.z);
        if (onRoad.has(key(cx, cz))) { car.at = cx + cz; score = car.at; hud.textContent = `Score ${score}. Tap or press space to turn.`; }
        else {
          mode = 'over'; best = Math.max(best, score); endAt = performance.now() + 1800;
          hud.textContent = `Off the edge! Score ${score}, best ${best}.`;
          drive.textContent = 'Try again'; hero.classList.remove('playing');
        }
      }
    } else {
      car.vy -= 9 * dt; car.y += car.vy * dt;
      if (car.alongX) car.x += v * dt * .7; else car.z += v * dt * .7;
      if (performance.now() > endAt) reset('auto');
    }
    const target = car.alongX ? 0 : 1;
    car.turn += (target - car.turn) * Math.min(1, dt * 14);
    const f = Math.min(1, dt * 4);
    if (mode !== 'over') { cam.s += (car.x + car.z - cam.s) * Math.min(1, dt * 8); cam.l += (car.x - car.z - cam.l) * f * .6; }
    for (const q of cells) if (q.i < car.at - 1) q.drop += dt * (1 + q.drop * 4);
    while (cells[0].i < car.at - 9) { const q = cells.shift(); onRoad.delete(key(q.x, q.z)); }
    extend(car.at + 40);
    towers = towers.filter(t => t.x + t.z > cam.s - 16);
  }
  function draw() {
    c.clearRect(0, 0, W, H);
    towers.sort((a, b) => b.x + b.z - a.x - a.z).forEach(drawTower);
    let drawn = false;
    for (let i = cells.length - 1; i >= 0; i--) {
      if (mode === 'over' && !drawn && cells[i].i < Math.floor(car.x + car.z)) { drawCar(); drawn = true; }
      drawCell(cells[i]);
    }
    if (!drawn) drawCar();
  }

  function frame(t) {
    const dt = Math.min((t - last) / 1000, .05); last = t;
    if (visible && (!calm || mode !== 'auto')) { step(dt); draw(); }
    requestAnimationFrame(frame);
  }

  function play() {
    reset('play'); hero.classList.add('playing');
    hud.textContent = 'Tap or press space to turn.'; drive.textContent = 'Restart'; drive.blur();
  }
  drive.onclick = play;
  cv.addEventListener('pointerdown', () => { if (mode === 'play') steer(); });
  addEventListener('keydown', e => {
    if (mode !== 'play' || !visible || e.repeat) return;
    if (e.code === 'Space' && !e.target.closest('a,button')) { e.preventDefault(); steer(); }
  });
  new IntersectionObserver(l => { visible = l[0].isIntersecting; }).observe(hero);
  new ResizeObserver(() => { resize(); draw(); }).observe(hero);
  resize(); reset('auto'); draw();
  requestAnimationFrame(t => { last = t; frame(t); });
}
