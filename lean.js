// The Day the Sea Leaned In, to lean with. The pictures are the book's own, cut into layers; the sea is worked out here.
import { Eyes } from './eyes.js';
import { Sound } from './sound.js';
if (location.protocol === 'http:' && !/^(localhost|127\.)/.test(location.hostname)) location.replace('https:' + location.href.slice(5));      // a camera only opens on a safe address
const W = 1100, H = 640, Y = ft => 560 - 26 * ft, FT = y => (560 - y) / 26;
const $ = id => document.getElementById(id), body = document.body, cv = $('c'), cx = cv.getContext('2d');
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const art = {}, NAMES = 'cover heron_bg heron_mid town town_mid pier_bg pier_mid river room_off room_on brother babylegs babytop caught end boat_red boat_red_see boat_blue boat_blue_see boat_gold boat_gold_see seal seal_swim crab ruler tag1 tag2 tag3'.split(' ');
let RIVER = [];
const pause = ms => new Promise(ok => setTimeout(ok, ms));
async function again(what, tries = 6) { for (let i = 0; ; i++) try { return await what(i); } catch (e) { if (i >= tries - 1) throw e; await pause(300 * 2 ** i); } }      // the web drops things now and then: ask again
const picture = n => again(i => new Promise((ok, no) => { const im = new Image(); im.onload = () => { art[n] = im; ok(); }; im.onerror = () => no(new Error('no picture ' + n)); im.src = `art/${n}.webp${i ? '?' + i : ''}`; }));
const load = Promise.all([...NAMES.map(picture), again(i => fetch('art/river.json' + (i ? '?' + i : '')).then(r => { if (!r.ok) throw new Error('no river'); return r.json(); })).then(j => RIVER = j)]);

// ---------------------------------------------------------------- the sea
const N = 111, DX = 10;
const sea = { h: new Float32Array(N), v: new Float32Array(N), t: new Float32Array(N), left: 0, motion: 0,
  still() { this.h.fill(0); this.v.fill(0); },
  step(dt, S) {
    const { bulge = 60, width = 230, rise = 0 } = S; let mean = 0, lift = 0;
    const m = moons.filter(m => m.pull > .01).sort((a, b) => b.near * b.pull - a.near * a.pull);
    m.forEach((a, k) => lift += a.near * a.pull * (k ? .4 : 1));
    for (let i = 0; i < N; i++) { let s = 0; for (const a of m) { const d = (i * DX - mX(a, S)) / width; s += a.pull * (.55 + .75 * a.near) * Math.exp(-d * d); } this.t[i] = bulge * s; mean += this.t[i] / N; }
    const up = S.lock != null ? S.lock : null;
    for (let i = 0; i < N; i++) this.t[i] = up != null ? up : this.t[i] - .6 * mean + rise * Math.min(lift, 1.25);
    this.left = Math.min(this.left + dt, .1); const q = 1 / 120, { h, v, t } = this; let mo = 0;
    while (this.left >= q) { this.left -= q;
      for (let i = 0; i < N; i++) { const a = h[i ? i - 1 : 0], b = h[i < N - 1 ? i + 1 : N - 1]; v[i] += q * (900 * (a - 2 * h[i] + b) + (S.pull ?? 13) * (t[i] - h[i]) - (S.drag ?? 2.4) * v[i]); }
      for (let i = 0; i < N; i++) h[i] += q * v[i]; }
    for (let i = 0; i < N; i++) mo += Math.abs(v[i]) / N; this.motion = mix(this.motion, mo, .1); },
  at(x) { const u = clamp(x / DX, 0, N - 1.001), i = u | 0; return mix(this.h[i], this.h[i + 1], u - i); },
  slope(x) { return (this.at(x + 25) - this.at(x - 25)) / 50; } };       // positive: higher on the right
let amp = 1;                                                             // how rough the little waves are
const top = (x, S, k = 1) => S.base - k * sea.at(x) + 4 * amp * (Math.sin(x / 30 + clock * .9) + .45 * Math.sin(x / 13 - clock * 1.3) + .3 * Math.sin(x / 70 + clock * .4));
function water(S, dy, col, a = 1, k = 1, ph = 0) {
  cx.beginPath(); for (let x = -10; x <= W + 10; x += 10) { const y = top(clamp(x + ph, 0, W), S, k) + dy; x < 0 ? cx.moveTo(x, y) : cx.lineTo(x, y); }
  cx.lineJoin = 'round'; for (const [w, o] of [[13, .05], [8, .07], [4, .09]]) { cx.lineWidth = w; cx.strokeStyle = `rgba(0,8,20,${o * a})`; cx.stroke(); }
  cx.lineTo(W + 10, H + 10); cx.lineTo(-10, H + 10); cx.closePath(); cx.globalAlpha = a; cx.fillStyle = col; cx.fill(); cx.globalAlpha = 1; }

// ---------------------------------------------------------------- the moon, or moons: you
const moons = [0, 1].map(() => ({ x: .5, near: .3, vx: 0, pull: 0, seen: 0, face: null, pic: Object.assign(document.createElement('canvas'), { width: 260, height: 260 }) }));
let mode = 'none', eyes = null, hand = { x: .74, near: .35, on: false }, lost = 0, clock = 0;
function follow(dt) {
  const want = [null, null];
  if (mode === 'camera' && eyes) eyes.people.forEach((p, i) => { if (p && p.here) want[i] = { x: clamp(.5 + (p.x - .5) * 1.7, .08, .92), near: p.near, face: p }; });
  else want[0] = hand;
  moons.forEach((m, i) => { const w = want[i], k = 1 - Math.exp(-dt * (mode === 'camera' ? 9 : 16));
    if (w) { if (m.pull < .02 && mode === 'camera') { m.x = w.x; m.near = w.near; } const x = m.x; m.x = mix(m.x, w.x, k); m.near = mix(m.near, w.near, k); m.vx = (m.x - x) / Math.max(dt, .001); if (w.face) m.face = w.face; } else m.vx = 0;
    m.pull = clamp(m.pull + (w ? 1.6 : -.7) * dt); m.seen = clamp(m.seen + (w && w.face ? 2 : -1.4) * dt); });
  lost = mode === 'camera' && !want[0] && !want[1] ? lost + dt : 0; }
const spots = [[-.35, -.3, .27, .22], [.12, -.42, .19, .15], [.33, -.08, .2, .24], [-.45, .2, .18, .27], [-.05, .12, .12, .1], [.18, .5, .24, .13]];
function paintMoon(m) {
  const g = m.pic.getContext('2d'), c = 130, r = 126; g.save(); g.clearRect(0, 0, 260, 260); g.beginPath(); g.arc(c, c, r, 0, 7); g.clip(); g.fillStyle = '#f8eed2'; g.fillRect(0, 0, 260, 260);
  const f = m.face, v = eyes && eyes.video;
  if (m.seen > .01 && f && v && v.videoWidth) { const s = f.size * 2; g.save(); g.globalAlpha = .92 * m.seen; g.globalCompositeOperation = 'luminosity'; g.translate(260, 0); g.scale(-1, 1); try { g.drawImage(v, f.cx - s / 2, f.cy - s * .54, s, s, 0, 0, 260, 260); } catch {} g.restore(); g.globalAlpha = .2 * m.seen; g.fillStyle = '#fff3cf'; g.fillRect(0, 0, 260, 260); }
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = .55 - .27 * m.seen; g.fillStyle = '#d6c49a'; for (const [a, b, p, q] of spots) { g.beginPath(); g.ellipse(c + a * r, c + b * r, p * r, q * r, 0, 0, 7); g.fill(); }
  const e = g.createRadialGradient(c, c, r * .55, c, c, r); e.addColorStop(0, '#fff'); e.addColorStop(1, '#cfbd92'); g.globalAlpha = .75; g.fillStyle = e; g.fillRect(0, 0, 260, 260); g.restore(); }
function halo(x, y, r, a, c = '255,240,196') { const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(.36, `rgba(${c},${a * .55})`); g.addColorStop(1, `rgba(${c},0)`); cx.fillStyle = g; cx.fillRect(x - r, y - r, 2 * r, 2 * r); }
const mX = (m, p = page) => p.mx ? p.mx[0] + p.mx[1] * m.x : m.x * W, moonY = (m, p = page) => p.my ? p.my[0] + p.my[1] * m.near : 96 + 125 * m.near, moonR = (m, p = page) => 54 + (p.mr || 44) * m.near;
function drawMoons(o = {}) {
  moons.forEach(m => { if (m.pull < .01) return; paintMoon(m); const x = o.x ? o.x(m) : mX(m), y = o.y ? o.y(m) : moonY(m), r = o.r ? o.r(m) : moonR(m), a = m.pull * (o.alpha ?? 1);
    cx.globalAlpha = a; halo(x, y, r * 2.9, o.day ? .3 : .6); cx.fillStyle = 'rgba(0,8,20,.2)'; cx.beginPath(); cx.arc(x, y + 4, r, 0, 7); cx.fill(); cx.drawImage(m.pic, x - r, y - r, 2 * r, 2 * r);
    const p = o.plainRing ? 0 : hold; if (p > .01) { cx.lineWidth = 7; cx.lineCap = 'round'; cx.strokeStyle = '#ffcf7d'; cx.beginPath(); cx.arc(x, y, r + 9, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * p); cx.stroke(); } cx.globalAlpha = 1; }); }
const glints = (S, off) => moons.forEach(m => { if (m.pull < .05) return; const x = m.x * W; off.forEach((dy, i) => { const w = [90, 130, 80, 110, 64][i % 5] * (.7 + .6 * m.near), y = top(x, S) + dy; cx.globalAlpha = m.pull * (.66 - .08 * i); cx.fillStyle = '#f8eed2'; round(x - w / 2 + 8 * Math.sin(clock * .8 + i * 2), y, w, 5, 2.5); cx.fill(); }); cx.globalAlpha = 1; });
function round(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); }
const pic = (n, x = 0, y = 0) => cx.drawImage(art[n], x, y, art[n].width / 2, art[n].height / 2);
function boat(n, x, y, s, rot, flip = 1) { cx.save(); cx.translate(x, y); cx.rotate(rot); cx.scale(s * flip, s); pic(n, -165, -215); cx.restore(); }

// ---------------------------------------------------------------- the pages
const NIGHT = [['#3f769b', 0, 1], ['#33668c', 34, .92], ['#275475', 74, .84], ['#1c425f', 122, .72], ['#14334c', 178, .6]];
const DAY = ['#6f97a0', '#4f7e8b', '#356673'], NOON = ['#5f9ca3', '#3f838d', '#2a6974'];
const ship = { x: 420, v: 0 };
function sail(dt, S) { const far = moons.reduce((t, m) => t + m.pull * Math.tanh((m.x * W - ship.x) / 160), 0); ship.v += dt * (sea.slope(ship.x) * 900 + 210 * far - ship.v * 1.15); ship.x += ship.v * dt; if (ship.x < 90) { ship.x = 90; ship.v = Math.abs(ship.v) * .3; } if (ship.x > W - 90) { ship.x = W - 90; ship.v = -Math.abs(ship.v) * .3; } }
function openSea(S) { pic('cover', 0, -40); drawMoons(); NIGHT.forEach(([c, dy, k], i) => { water(S, dy, c, 1, k, i * 60); if (i === 0) boat('boat_red', ship.x, top(ship.x, S) + 14, .52, clamp(-Math.atan(sea.slope(ship.x)) * .9 + .03 * Math.sin(clock), -.4, .4), ship.v < -14 ? -1 : 1); }); glints(S, [22, 54, 90, 132, 180]); }
function lamp(x, S, lit) { const y = top(x, S) + 10, r = -sea.slope(x) * .8 + .05 * Math.sin(clock * 1.1 + x); cx.save(); cx.translate(x, y); cx.rotate(r); if (lit > 0) { cx.globalAlpha = lit; halo(0, -74, 120, .95, '255,198,92'); cx.globalAlpha = 1; } cx.fillStyle = '#d8452f'; cx.beginPath(); cx.moveTo(-20, 12); cx.lineTo(-9, -58); cx.lineTo(9, -58); cx.lineTo(20, 12); cx.fill(); cx.fillStyle = '#f3ead6'; cx.fillRect(-14.5, -26, 29, 13); cx.fillStyle = lit > .3 ? '#ffe9ae' : '#5b6d7c'; cx.beginPath(); cx.arc(0, -70, 12, 0, 7); cx.fill(); cx.restore(); }
let hold = 0;                                                            // how far the thing being asked for has got, drawn as a ring round the moon
const keep = (ok, secs, dt) => (hold = clamp(hold + (ok ? dt / secs : -dt / (secs * .7)))) >= 1;
const swim = { x: 500, y: 600, v: 0 };

const PAGES = [
 { id: 'lean', my: [92, 40], mr: 32, base: 436, bulge: 105, width: 230, rise: 22, lamps: [0, 0],
   say: 'The sea noticed. The sea always notices the moon.', do: 'You’re the moon. Lean, and take the boat to both lights.', do2: 'You’re the moon. Slide it along, and take the boat to both lights.', after: 'It leaned.',
   start() { this.lit = [0, 0]; this.lamps = [0, 0]; ship.x = 550; ship.v = 0; },
   tick(dt) { sail(dt, this); [170, 930].forEach((x, i) => { if (Math.abs(ship.x - x) < 62 && !this.lit[i]) { this.lit[i] = 1; sound.bell(i ? 5 : 3); } }); this.glow(dt); return this.lit[0] && this.lit[1]; },
   glow(dt) { this.lamps.forEach((_, i) => this.lamps[i] = clamp(this.lamps[i] + (this.lit[i] ? dt * 1.5 : 0))); }, done(dt) { sail(dt, this); this.glow(dt); },
   draw() { pic('cover', 0, -40); drawMoons(); NIGHT.forEach(([c, dy, k], i) => { water(this, dy, c, 1, k, i * 60); if (i === 0) { lamp(120, this, this.lamps[0]); lamp(980, this, this.lamps[1]); boat('boat_red', ship.x, top(ship.x, this) + 14, .52, clamp(-Math.atan(sea.slope(ship.x)) * .9, -.4, .4), ship.v < -14 ? -1 : 1); } }); glints(this, [22, 54, 90, 132, 180]); } },
 { id: 'heron', mx: [70, 490], my: [100, 90], base: Y(6.6), bulge: 52, width: 260, rise: 84,
   say: 'It got to the heron.', do: 'Lean in close. Bring the water up to its knees.', do2: 'Slide the moon toward the heron and pull it down. Bring the water up to its knees.', after: '“I’m up to your knees,” said the sea. “Sorry.”\n“Those are my ankles,” said the heron. “Everybody gets that wrong.”',
   tick(dt) { return keep(this.base - sea.at(690) < 326, 1.4, dt); },
   draw() { pic('heron_bg'); drawMoons({ day: 1, alpha: .86 }); water(this, -7, DAY[0], 1, 1, 40); pic('heron_mid'); water(this, 0, DAY[1], .5); water(this, 34, DAY[2], .6, .9, 90); } },
 { id: 'boats', my: [88, 44], base: Y(6.2), bulge: 42, width: 420, rise: 92, see: [0, 0, 0],
   say: 'All morning the boats had been looking up at the town.', do: 'Lift all three, till they can see over the wall.', after: 'Now they could look it in the eye.\n“What are you after?” said the boats.\n“I’ll know when I get there,” said the sea.',
   start() { this.see = [0, 0, 0]; },
   tick(dt) { let all = true; this.B.forEach(([, x], i) => { const y = this.base - sea.at(x); const was = this.see[i]; this.see[i] = y < (was ? 344 : 334) ? 1 : 0; if (this.see[i] && !was) sound.bell(i * 2); all = all && this.see[i]; }); return keep(all, 1.4, dt); },
   B: [['boat_red', 330, 1.0, 1], ['boat_blue', 655, .96, 1], ['boat_gold', 960, .86, -1]],
   draw(done) { pic('town'); drawMoons({ day: 1, alpha: .9 }); water(this, -7, DAY[0], 1, 1, 40); pic('town_mid'); this.B.forEach(([n, x, s, f], i) => boat(this.see[i] || done ? n + '_see' : n, x, top(x, this) + 20, s, clamp(-Math.atan(sea.slope(x)) * .8 + .02 * Math.sin(clock * 1.2 + i * 2), -.2, .2), f)); water(this, 0, DAY[1], .5); water(this, 34, DAY[2], .6, .9, 90); } },
 { id: 'pier', mx: [103, 330], my: [92, 60], base: Y(7.4), bulge: 34, width: 420, rise: 92, calm: 0,
   say: 'It came up the pier.', do: 'Lean right in, till the water gets to the red line. Then hold as still as you can.', do2: 'Pull the moon right down, till the water gets to the red line. Then hold still.', after: 'It stopped. It was the highest tide in the whole of that year’s tide book.\nNothing moved.',
   start() { this.lock = null; this.calm = 0; },
   tick(dt) { const y = this.base - sea.at(60), m = moons[0].pull > moons[1].pull ? moons[0] : moons[1]; this.up = y < Y(10.0); return keep(this.up && Math.abs(m.vx) < .28, 2.4, dt); },
   done(dt) { this.lock = this.base - Y(10.38); this.calm = clamp(this.calm + dt * .8); amp = 1 - .93 * this.calm; },
   draw() { pic('pier_bg'); drawMoons({ day: 1, alpha: .86 }); water(this, -7, NOON[0], 1, 1, 40); pic('pier_mid'); cx.save(); cx.globalAlpha = .88; cx.translate(330, top(330, this) + 131); cx.scale(1.05, 1.05); pic('seal', -60, -150); cx.restore(); water(this, 0, NOON[1], .5); water(this, 34, NOON[2], .6, .9, 90);
     pic('ruler', 0, 200); const a = Y(10.38), y = top(60, this); cx.fillStyle = '#d8452f'; cx.fillRect(24, a - 2, 54, 4); cx.beginPath(); cx.moveTo(74, y); cx.lineTo(90, y - 10); cx.lineTo(90, y + 10); cx.fill(); round(90, y - 15, 82, 30, 4); cx.fill(); cx.fillStyle = '#fff7e6'; cx.font = 'bold 18px "Bookman Old Style",Georgia,serif'; cx.textAlign = 'center'; cx.fillText(FT(y).toFixed(1) + ' feet', 131, y + 6); } },
 { id: 'river', base: 640, bulge: 0, rise: 0, p: 0,
   say: 'Then the sea started home. But some of the leaning kept going, up the river, the wrong way.', do: 'Keep it going. Lean left and right, like pushing a swing.', do2: 'Keep it going. Slide the moon left and right, like pushing a swing.', after: 'It went past Astoria, and past St Helens, and at nineteen minutes to five, just as the lights came on, it got to the middle of Portland.\nNobody on the bridge looked down, except a dog.',
   T: [[0.145, 'tag1', 90, 62, 186, 206], [0.641, 'tag2', 450, 244, 742, 262], [0.993, 'tag3', 868, 488, 824, 560]], start() { this.p = this.q = 0; hold = 0; this.seen = [0, 0, 0]; },
   tick(dt) { const mv = moons.reduce((s, m) => s + Math.abs(m.vx) * m.pull, 0), floor = this.T.reduce((f, [a], i) => this.seen[i] ? a : f, 0); this.p = Math.max(floor, clamp(this.p + dt * (Math.min(mv, 1.2) * .2 - .008))); this.q = mix(this.q, this.p, 1 - Math.exp(-dt * 5)); this.T.forEach(([a], i) => { if (this.q >= a && !this.seen[i]) { this.seen[i] = .01; sound.bell(i * 2 + 1); } }); hold = clamp(this.q / 0.993); return this.q >= 0.993; },
   draw() { pic('river'); const n = RIVER.length - 1, end = this.q * n, P = s => { const i = Math.min(s | 0, n - 1), u = s - i; return [mix(RIVER[i][0], RIVER[i + 1][0], u), mix(RIVER[i][1], RIVER[i + 1][1], u)]; };
     cx.lineCap = cx.lineJoin = 'round'; for (const [w, c] of [[40, 'rgba(248,238,210,.16)'], [22, 'rgba(248,238,210,.2)']]) { cx.beginPath(); RIVER.forEach(([x, y], i) => i <= end && (i ? cx.lineTo(x, y) : cx.moveTo(x, y))); cx.lineTo(...P(end)); cx.lineWidth = w; cx.strokeStyle = c; cx.stroke(); }
     for (let s = 4; s <= end; s += n * .062) { const [x, y] = P(s), [a, b] = P(Math.min(s + 1, n)), f = 1 - (end - s) / n * .55; cx.save(); cx.translate(x, y); cx.rotate(Math.atan2(b - y, a - x)); cx.globalAlpha = clamp((end - s) / 2) * f; cx.strokeStyle = '#f8eed2'; cx.lineWidth = 6; cx.beginPath(); cx.moveTo(-10, -26); cx.quadraticCurveTo(12, 0, -10, 26); cx.moveTo(8, -22); cx.quadraticCurveTo(26, 0, 8, 22); cx.stroke(); cx.restore(); }
     if (end > .5) { const [x, y] = P(end); halo(x, y, 90, .8); }
     drawMoons({ y: m => 70, r: m => 48 + 10 * m.near });
     this.T.forEach(([, t, x, y, px, py], i) => { if (!this.seen[i]) return; this.seen[i] = Math.min(1, this.seen[i] + .05); const k = ease(this.seen[i]); cx.globalAlpha = k; cx.strokeStyle = '#23303a'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(x + 90, y + 50); cx.stroke(); cx.fillStyle = '#d8452f'; cx.strokeStyle = '#fff7e6'; cx.beginPath(); cx.arc(px, py, 8, 0, 7); cx.fill(); cx.stroke(); pic(t, x, y + 14 * (1 - k)); cx.globalAlpha = 1; }); } },
 { id: 'tree', base: 640, bulge: 0, rise: 0,
   say: 'Not far from the river there was a person who had been in the world for two hundred and ten days. He looked at the tree the way the sea looks at the moon.', do: 'Lean toward the tree.', do2: 'Slide the moon toward the tree.', after: 'When you are two hundred and ten days old and you lean that hard, you fall over.\nSo his brother got hold of him.\nThat’s what a shore is for.',
   start() { this.a = 0; this.w = 0; this.t = 0; this.fell = 0; },
   tick(dt) { this.t += dt; const m = moons.reduce((a, b) => b.pull * Math.abs(b.x - .5) > a.pull * Math.abs(a.x - .5) ? b : a), to = this.t < 2.2 ? 0 : clamp((m.x - .5) * 2.35, -.4, 1) * 34 * m.pull; for (let i = 0; i < 4; i++) { this.w += dt / 4 * (26 * (to - this.a) - 4.6 * this.w); this.a += dt / 4 * this.w; } return keep(this.a > 25, .5, dt); },
   done(dt) { this.fell = clamp(this.fell + dt * 2.2); },
   draw() { const on = clamp((this.t - .9) * 3); pic('room_off'); if (on) { cx.globalAlpha = on; pic('room_on'); cx.globalAlpha = 1; } cx.save(); cx.beginPath(); cx.rect(126, 90, 208, 218); cx.clip(); drawMoons({ x: m => 230 + (m.x - .5) * 150, y: m => 186, r: m => 46 + 14 * m.near, plainRing: 1 }); cx.restore(); cx.strokeStyle = '#cdb48e'; cx.lineWidth = 11; cx.strokeRect(120, 84, 220, 230); cx.beginPath(); cx.moveTo(230, 84); cx.lineTo(230, 314); cx.moveTo(120, 199); cx.lineTo(340, 199); cx.stroke();
     pic('brother'); pic('babylegs'); const px = 560 - 10 * 1.12, py = 586 - 4 * 1.12; cx.save(); cx.translate(px, py); cx.rotate(this.a * Math.PI / 180); cx.translate(-px, -py); pic('babytop'); cx.restore(); if (this.fell) { cx.globalAlpha = ease(this.fell); pic('caught'); cx.globalAlpha = 1; } } },
 { id: 'end', base: 640, bulge: 0, rise: 0, say: 'Then the sea turned round, and leaned in again.', draw() { pic('end'); }, tick() { return false; } },
];
const COVER = { id: 'cover', base: 408, bulge: 120, width: 250, rise: 0, draw() { openSea(this); }, tick(dt) { sail(dt, this); if (ship.x < 660) { ship.x = 660; ship.v = Math.abs(ship.v) * .3; } } };
const CALM = { id: 'calm', my: [92, 40], mr: 32, base: 462, bulge: 110, width: 210, rise: 60, say: 'Nothing to win here. Lean about, and the sea will come along.\nTwo people make two moons.', do2: 'Nothing to win here. Slide the moon about, and the sea will come along.', do: '', start() { this.met = 0; swim.y = 620; },
  tick(dt) { sail(dt, this); const m = moons[0].pull >= moons[1].pull ? moons[0] : moons[1], tx = m.x * W + (m.x > .6 ? -170 : 170), up = m.near > .72 ? 1 : 0; swim.x = mix(swim.x, tx, 1 - Math.exp(-dt * 1.1)); swim.up = mix(swim.up || 0, up, 1 - Math.exp(-dt * 3));
    const two = moons[0].pull > .8 && moons[1].pull > .8 && Math.abs(moons[0].x - moons[1].x) < .24; this.met = clamp(this.met + (two ? dt : -dt)); return false; },
  draw() { pic('cover', 0, -40); drawMoons({ plainRing: 1 }); if (this.met) moons.forEach(m => { cx.globalAlpha = this.met; halo(mX(m), moonY(m), 330, .5, '255,207,125'); cx.globalAlpha = 1; });
    NIGHT.forEach(([c, dy, k], i) => { if (i === 1) { const x = swim.x, y = top(x, this) + mix(150, 26, swim.up || 0); cx.save(); cx.translate(x, y); if ((swim.up || 0) > .35) { cx.translate(0, 26 - 12 * Math.sin(clock * 1.5)); cx.scale(.8, .8); pic('seal', -60, -150); } cx.restore(); }
      water(this, dy, c, 1, k, i * 60); if (i === 0) boat('boat_red', ship.x, top(ship.x, this) + 14, .52, clamp(-Math.atan(sea.slope(ship.x)) * .9, -.4, .4), ship.v < -14 ? -1 : 1); }); glints(this, [22, 54, 90, 132, 180]); } };

// ---------------------------------------------------------------- turning the pages
const sound = new Sound(); let page = COVER, no = -1, finished = 0, rest = 0, prev = null, turn = 1, lastSay = '';
const words = (s, d) => { const k = s + '|' + d; if (k === lastSay) return; lastSay = k; $('say').textContent = s || ''; $('do').textContent = d || ''; };
function show(p) {
  if (art.cover && turn >= 1) { prev = prev || Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height }); prev.width = cv.width; prev.height = cv.height; prev.getContext('2d').drawImage(cv, 0, 0); turn = 0; }
  page = p; hold = 0; finished = 0; amp = 1; page.lock = null; sea.still(); page.start && page.start(); body.dataset.at = p.id; body.dataset.next = PAGES.includes(p) && p.id !== 'end' ? '1' : '0'; words(...line(p)); }
const ask = p => mode === 'camera' ? p.do : p.do2 || p.do, line = p => p === CALM ? [mode === 'camera' ? p.say : p.do2, ''] : [p.say, ask(p)];
function go(i) { no = i; show(PAGES[i]); if (PAGES[i].id === 'end') { stopEyes(); sound.bell(3); } }
function home() { stopEyes(); mode = 'none'; hand = { x: .74, near: .35, on: false }; no = -1; ship.x = 760; show(COVER); }
const GULL = '“Where’s the moon?” said the gull, when it couldn’t stand it any more.';
let was = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min((now - was) / 1000, .1); was = now; if (!(dt > 0)) return; clock += dt;
  if (mode === 'none') { hand.x = .70 + .2 * Math.sin(clock * .32); hand.near = .42 + .16 * Math.sin(clock * .21); }
  follow(dt); sea.step(dt, page); sound.sea(sea.motion);
  if (!finished) { if (page.tick(dt)) { finished = .001; hold = 1; sound.chord(); words(page.after, ''); rest = Math.max(4, page.after.split(/\s+/).length * .36 + 1.6); }
    else if (PAGES.includes(page) || page === CALM) lost > 3 && page.id !== 'end' ? words(GULL, 'Come back where the camera can see you.') : words(...line(page)); }
  else { finished += dt; hold = clamp(1 - finished * 1.5); page.done && page.done(dt); if (finished > rest && no >= 0 && no < PAGES.length - 1) go(no + 1); }
  cx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); cx.globalAlpha = 1; page.draw(finished > 0);
  if (turn < 1) { turn = Math.min(1, turn + dt / .8); cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1 - ease(turn); cx.drawImage(prev, 0, 0, cv.width, cv.height); cx.globalAlpha = 1; } }
function size() { const r = cv.getBoundingClientRect(), w = Math.round(clamp(r.width * Math.min(devicePixelRatio || 1, 2), 550, 1650)); if (Math.abs(w - cv.width) > 2) { cv.width = w; cv.height = Math.round(w * H / W); } }
addEventListener('resize', size);

// ---------------------------------------------------------------- hands, keys and the camera
const at = e => { const r = cv.getBoundingClientRect(); const [a, b] = page.mx || [0, W], [c, d] = page.my || [96, 125]; hand.x = clamp(((e.clientX - r.left) / r.width * W - a) / b, .06, .94); hand.near = clamp(((e.clientY - r.top) / r.height * H - c) / d); };
cv.addEventListener('pointerdown', e => { if (mode === 'hand') { at(e); try { cv.setPointerCapture(e.pointerId); } catch {} } });
cv.addEventListener('pointermove', e => { if (mode === 'hand' && (e.pointerType === 'mouse' || e.buttons)) at(e); });
addEventListener('keydown', e => { if (mode !== 'hand') return; const k = { ArrowLeft: [-.06, 0], ArrowRight: [.06, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (k) { hand.x = clamp(hand.x + k[0], .04, .96); hand.near = clamp(hand.near + k[1]); e.preventDefault(); } });
function byHand() { stopEyes(); mode = 'hand'; hand = { x: .5, near: .3 }; }
let lock = null; const awake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch {} };
function stopEyes() { if (eyes) { eyes.stop(); eyes = null; } moons.forEach(m => { m.face = null; m.seen = 0; }); }
async function byEyes(then) {
  if (byEyes.busy) return; byEyes.busy = true; const b = $('cam'), t = b.innerHTML; b.textContent = 'Opening the camera…'; const e = new Eyes($('v'));
  try { await e.start(s => b.textContent = s); if (document.hidden) { e.stop(); return; } eyes = e; mode = 'camera'; moons.forEach(m => m.pull = 0); lost = 0; awake(); then(); }
  catch (err) { e.stop(); console.warn('camera:', err && err.name, err && err.message); byHand(); then(); $('do').textContent = ''; lastSay = ''; const why = err && err.name === 'NotAllowedError' ? 'The camera said no, and that’s fine.' : err && err.name === 'NotFoundError' ? 'There’s no camera here, and that’s fine.' : 'The camera wouldn’t open here. It may work if you open this page in Safari or Chrome.'; toast(why + ' Slide the moon with your finger instead.'); }
  finally { byEyes.busy = false; b.innerHTML = t; } }
function toast(s) { let d = $('toast'); if (!d) { d = document.createElement('p'); d.id = 'toast'; d.className = 'toast'; d.setAttribute('role', 'status'); body.append(d); } d.textContent = s; d.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => d.hidden = true, 7000); }
const calm = () => show(CALM);
$('cam').onclick = () => { sound.wake(); byEyes(() => go(0)); };
$('hand').onclick = () => { sound.wake(); byHand(); go(0); };
$('calm').onclick = $('calm2').onclick = () => { sound.wake(); byEyes(calm); };
$('again').onclick = () => { sound.wake(); mode === 'camera' ? byEyes(() => go(0)) : (byHand(), go(0)); };
$('next').onclick = () => { if (!finished) { page.after && words(page.after, ''); finished = .001; hold = 0; rest = 3; } else go(Math.min(no + 1, PAGES.length - 1)); };
$('home').onclick = home; $('true').onclick = () => $('facts').showModal(); $('shut').onclick = () => $('facts').close();
$('snd').onclick = () => { const on = sound.toggle(); $('snd').textContent = on ? 'Sound on' : 'Sound off'; $('snd').setAttribute('aria-pressed', on); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { sound.hush(true); if (mode === 'camera') home(); } else sound.hush(false); });
window.lean = { go: (i, m) => { mode = m || 'hand'; hand = { x: .5, near: .3 }; go(i); }, calm: () => { mode = 'hand'; calm(); }, get state() { return { page: page.id, mode, hold, finished, lost, moons: moons.map(m => ({ x: m.x, near: m.near, pull: m.pull, vx: m.vx })), people: eyes ? eyes.people.map(p => p && { ...p }) : null, ms: eyes ? eyes.ms : 0, ship: ship.x, frames: clock }; } };
size(); load.then(() => { ship.x = 760; body.dataset.ready = '1'; show(COVER); requestAnimationFrame(t => { was = t; requestAnimationFrame(frame); }); }).catch(e => { console.error(e); $('start').insertAdjacentText('beforeend', 'Some of the pictures didn’t arrive. Try reloading the page.'); });
