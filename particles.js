// Fundo de partículas prateadas conectadas, com leve reação ao mouse.
(() => {
  const c = document.getElementById("particles"), x = c.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const mouse = { x: -999, y: -999 };
  let w, h, pts = [], raf;

  const rand = (a, b) => a + Math.random() * (b - a);

  function resize() {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    c.width = w * d; c.height = h * d;
    x.setTransform(d, 0, 0, d, 0, 0);
    pts = Array.from({ length: Math.min(130, Math.floor(w * h / 12000)) }, () => ({
      x: rand(0, w), y: rand(0, h),
      vx: rand(-.22, .22), vy: rand(-.3, .08),
      r: rand(.6, 2.2), a: rand(.25, .8)
    }));
    draw();
  }

  function draw() {
    x.clearRect(0, 0, w, h);
    pts.forEach((p, i) => {
      const dx = p.x - mouse.x, dy = p.y - mouse.y, md = Math.hypot(dx, dy);
      if (md < 120 && md > 0) { p.x += dx / md * .9; p.y += dy / md * .9; }
      for (let j = i + 1; j < pts.length; j++) {
        const q = pts[j], d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 120) {
          x.strokeStyle = `rgba(190,200,215,${.16 * (1 - d / 120)})`;
          x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke();
        }
      }
      x.fillStyle = `rgba(225,231,240,${p.a})`;
      x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill();
    });
  }

  function loop() {
    pts.forEach(p => {
      p.x = (p.x + p.vx + w) % w;
      p.y = (p.y + p.vy + h) % h;
    });
    draw();
    raf = requestAnimationFrame(loop);
  }

  function start() { cancelAnimationFrame(raf); if (!still.matches) loop(); }

  addEventListener("resize", resize);
  addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  document.documentElement.addEventListener("pointerleave", () => { mouse.x = mouse.y = -999; });
  still.addEventListener("change", start);
  resize(); start();
})();
