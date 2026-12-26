// Камера наблюдения, как в погонях: стоит у трассы и ведёт героя. Включается только колёсиком от себя, выключается колёсиком к себе.
export class Cctv {
  step(g) {
    const R = g.race, on = !!(g.cctv && R.on && R.go && !R.over), src = (this.src ||= document.querySelector('canvas'));
    if (!on) { if (this.was) { this.was = false; this.P = null; this.el.style.display = 'none'; src.style.filter = ''; } if (!R.on || R.over) g.cctv = 0; return; }
    if (!this.el) { const d = (this.el = document.createElement('div')); d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 1px,transparent 1px 3px),radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.6));font:700 14px ui-monospace,Consolas,monospace;color:#eef6f0;text-shadow:0 0 3px #000;letter-spacing:.08em'; d.innerHTML = '<div style="position:absolute;left:22px;bottom:86px"></div>'; document.body.appendChild(d); this.txt = d.firstChild; }
    const p = g.r.pos, cam = g.cam; if (!this.P || this.n !== g.cctv || p.x - this.P.x > 26 || this.P.x - p.x > 80) { this.n = g.cctv; this.k = (this.k || 0) + 1; this.P = { x: p.x + 26, o: null }; }
    // камера берёт свою сторону у обычной камеры погони (там героя точно видно), отъезжает дальше и встаёт столбом впереди
    const P = this.P, m = 1.5 + (this.k % 3) * 0.3, dy = Math.max(2, cam.position.y - p.y) * m + 2, dz = (cam.position.z - p.z) * m;
    if (!P.o) P.o = { y: dy, z: dz }; else { P.o.y += (dy - P.o.y) * 0.03; P.o.z += (dz - P.o.z) * 0.03; }
    cam.position.set(P.x, Math.max(p.y + P.o.y, g.wet(P.x, p.z + P.o.z) + 2.5), p.z + P.o.z); cam.up.set(0, 1, 0); cam.lookAt(p.x, p.y + 1, p.z); g.setFov(34);
    this.was = true; this.el.style.display = ''; src.style.filter = 'grayscale(.75) sepia(.22) contrast(1.15)';
    this.txt.innerHTML = `<span style="color:#ff4a3d">● REC</span>  КАМ-0${1 + (this.k % 4)}  ${new Date().toTimeString().slice(0, 8)}  ${Math.round(g.r.V * 3.6 * 1.6)} КМ/Ч`;
  }
}
