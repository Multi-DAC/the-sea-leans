// Finds faces in the camera picture, here on the device. Nothing leaves: the page's own rules (the Content-Security-Policy line in index.html) block every address but this one.
// The finder works on a small square, so a face far from the camera comes out too big or not at all. So: look around in pieces until somebody turns up, then keep a close-up on each person.
const SIDE = 256;
export class Eyes {
  constructor(video) { this.video = video; this.people = [null, null]; this.ms = 0; this.on = false; this.n = 0; this.pad = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }); this.g = this.pad.getContext('2d', { alpha: false }); }
  async start(tell) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('no camera here'), { name: 'NoCamera' });
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
    this.video.srcObject = this.stream; await this.video.play(); tell('Learning to see you…');
    for (let i = 0; !this.finder; i++) try {      // if the web drops a piece of it, ask again
      const { FaceDetector, FilesetResolver } = await import('./eyes/vision_bundle.mjs' + (i ? '?' + i : ''));
      this.finder = await FaceDetector.createFromOptions(await FilesetResolver.forVisionTasks(new URL('eyes', location.href).href), { baseOptions: { modelAssetPath: 'eyes/face.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', minDetectionConfidence: .5 });
    } catch (e) { if (i >= 3) throw e; await new Promise(ok => setTimeout(ok, 500 * 2 ** i)); }
    this.on = true; this.look(); }
  // the faces inside one square of the picture, in the picture's own measure
  within(cx, cy, side) {
    const x = cx - side / 2, y = cy - side / 2, k = side / SIDE; this.g.fillStyle = '#777'; this.g.fillRect(0, 0, SIDE, SIDE); this.g.drawImage(this.video, x, y, side, side, 0, 0, SIDE, SIDE);
    return this.finder.detect(this.pad).detections.map(d => ({ cx: x + (d.boundingBox.originX + d.boundingBox.width / 2) * k, cy: y + (d.boundingBox.originY + d.boundingBox.height / 2) * k, size: d.boundingBox.width * k, sure: d.categories[0].score })); }
  look() {
    if (!this.on) return; const v = this.video, t = performance.now();
    if (v.readyState >= 2 && v.videoWidth) { try { this.follow(v.videoWidth, v.videoHeight, t); } catch (e) { if (!this.bad) console.warn('look:', e.message); this.bad = (this.bad || 0) + 1; } this.ms = this.ms * .9 + (performance.now() - t) * .1; }
    const e = performance.now() - t; this.timer = setTimeout(() => this.look(), Math.max(20, 60 - e, e * 1.5)); }   // a slow phone gets more rest between looks, so the sea stays smooth
  follow(w, h, t) {
    const P = this.people, far = (a, b) => Math.hypot(a.cx - b.cx, a.cy - b.cy) / Math.max(a.size, b.size); let sure = 0;
    const slow = this.ms > 25 && P[0] && P[0].here && P[1] && P[1].here;
    P.forEach((p, i) => { if (!p) return; p.here = t - p.t < 700; if (!p.here) return; if (slow && i === this.n % 2) { sure++; return; }      // two people on a slow phone: take turns
      const f = this.within(p.cx, p.cy, Math.max(p.size * 2.7, 48)).filter(f => !P.some(q => q && q !== p && q.here && far(f, q) < far(f, p))).sort((a, b) => far(a, p) - far(b, p))[0];
      if (f && far(f, p) < 1.1) { this.put(p, f, t, w); sure++; } });
    if (P[0] && P[1] && P[0].here && P[1].here && far(P[0], P[1]) < .5) P[P[0].born > P[1].born ? 0 : 1].t = -1e4;      // both on one face: the newer one goes
    this.n++; if (sure === 2 || (sure === 1 && this.n % 4)) return;
    const big = Math.max(w, h), half = big * .5, at = [[w / 2, h / 2, big], [w / 2, h / 2, half], [w * .28, h / 2, half], [w * .72, h / 2, half]][this.look4 = ((this.look4 || 0) + 1) % 4];
    for (const f of this.within(...at).sort((a, b) => b.size - a.size)) {
      if (P.some(p => p && p.here && far(p, f) < .9)) continue;
      const biggest = Math.max(0, ...P.map(p => p && p.here ? p.size : 0)); if (f.size < biggest * .33) continue;
      const g = this.within(f.cx, f.cy, f.size * 2.2).sort((a, b) => far(a, f) - far(b, f))[0]; if (!g || g.sure < .6 || far(g, f) > 1 || P.some(p => p && p.here && far(p, g) < .9)) continue;       // look twice before believing it
      let j = P.findIndex(p => p && !p.here && t - p.t < 6000 && far(p, g) < 2.5); if (j < 0) j = P.findIndex(p => !p || !p.here); if (j < 0) break;
      const back = P[j] && t - P[j].t < 6000 && far(P[j], g) < 2.5; P[j] = { cx: g.cx, cy: g.cy, size: g.size, s0: back ? P[j].s0 : g.size, born: back ? P[j].born : t, t, near: .3 }; this.put(P[j], g, t, w); } }
  put(p, f, t, w) {
    const dt = Math.min((t - p.t) / 1000, .5), k = 1 - Math.exp(-dt / .07); p.cx += (f.cx - p.cx) * k; p.cy += (f.cy - p.cy) * k; p.size += (f.size - p.size) * k; p.t = t; p.here = true; p.x = 1 - p.cx / w;
    // how far you have leaned in, against how you were sitting. It settles in the first second; if you sit back it goes with you in a few seconds, and if you stay leaned in it takes a minute to forget.
    const settle = t - p.born < 1200 ? .4 : p.size < p.s0 ? 4 : 60; p.s0 += (p.size - p.s0) * (1 - Math.exp(-dt / settle)); p.near = Math.min(1, Math.max(0, .3 + 1.25 * Math.log2(p.size / p.s0))); }
  stop() { this.on = false; clearTimeout(this.timer); if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.video.srcObject = null; try { this.finder && this.finder.close(); } catch {} this.finder = null; }
}
