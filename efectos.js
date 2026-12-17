// Efectos visuales: nieve, luces navideñas y la rueda de bingo con su bolita.
(() => {
  "use strict";
  const PAL = ["#ff3b4e", "#19d37a", "#ffc83d", "#e9eef5", "#3aa0ff", "#ff7ac8"];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = u => (u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ================= Nieve ================= */
  const nv = document.getElementById("nieve"), gn = nv.getContext("2d");
  let NW = 0, NH = 0, copos = [];
  function ajustarNieve() {
    NW = nv.width = innerWidth; NH = nv.height = innerHeight;
    const n = reducido ? 0 : Math.round(Math.min(160, NW * NH / 9000));
    copos = Array.from({ length: n }, () => {
      const r = rnd(1, 3.6);
      return { x: rnd(0, NW), y: rnd(0, NH), r, vy: 18 + r * 14, ph: rnd(0, 6.28), sw: rnd(.5, 1.5) };
    });
  }
  function dibujarNieve(dt, t) {
    gn.clearRect(0, 0, NW, NH);
    gn.fillStyle = "#fff";
    for (const c of copos) {
      c.y += c.vy * dt; c.x += Math.sin(t * c.sw + c.ph) * 18 * dt;
      if (c.y > NH + 5) { c.y = -5; c.x = rnd(0, NW); }
      if (c.x > NW + 5) c.x = -5; else if (c.x < -5) c.x = NW + 5;
      gn.globalAlpha = .25 + c.r / 6;
      gn.beginPath(); gn.arc(c.x, c.y, c.r, 0, 6.283); gn.fill();
    }
    gn.globalAlpha = 1;
  }

  /* ================= Luces ================= */
  const lz = document.getElementById("luces");
  function armarLuces() {
    const w = innerWidth, gap = w < 600 ? 34 : 46, span = gap * 3;
    const yy = x => 6 + 22 * Math.sin(Math.PI * ((x % span) / span));
    let d = "M0 6";
    for (let x = 6; x <= w + 6; x += 6) d += ` L${x} ${yy(x).toFixed(1)}`;
    lz.innerHTML = `<svg width="${w}" height="40"><path d="${d}" fill="none" stroke="#2c2c31" stroke-width="2"/></svg>`;
    for (let x = gap / 2; x < w; x += gap) {
      const b = document.createElement("i");
      b.className = "bulbo";
      b.style.cssText = `left:${x - 6}px;top:${yy(x).toFixed(1)}px;--c:${PAL[Math.floor(x / gap) % PAL.length]};animation-delay:${(-Math.random() * 2).toFixed(2)}s`;
      lz.appendChild(b);
    }
  }

  /* ================= Rueda de bingo ================= */
  const cv = document.getElementById("jaula"), g = cv.getContext("2d");
  const RF = 30;                         // radio final de la bolita en la bandeja
  let W = 0, H = 0, cx = 0, cy = 0, R = 0, r = 10, trayX = 0, trayY = 0;
  const bolas = [];
  let theta = 0, omega = .5, sorteo = null, parts = [];
  const T = { ag: 1.7, sal: .9, esp: .4, abre: 1.0 };

  function ajustarJaula() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.min(H * .31, W * .36); cx = W / 2; cy = R + 12; r = Math.max(9, R * .15);
    trayX = cx; trayY = H - RF - 62;
  }

  function nuevaBola() {
    const a = rnd(0, 6.28), d = rnd(0, R * .5);
    return { x: cx + Math.cos(a) * d, y: cy - R * .5 + Math.sin(a) * d * .3, vx: rnd(-80, 80), vy: 0,
             col: PAL[Math.floor(Math.random() * PAL.length)], a: rnd(0, 6.28), w: rnd(-3, 3) };
  }
  function setBolas(n) {
    if (sorteo) return;
    while (bolas.length < n) bolas.push(nuevaBola());
    while (bolas.length > n) bolas.splice(Math.floor(Math.random() * bolas.length), 1);
  }

  function fisica(dt) {
    const sub = 2, h = dt / sub, lim = R - r;
    for (let s = 0; s < sub; s++) {
      theta += omega * h;
      for (const b of bolas) {
        b.vy += 900 * h; b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
        const dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
        if (d > lim) {
          const nx = dx / d, ny = dy / d;
          b.x = cx + nx * lim; b.y = cy + ny * lim;
          const vn = b.vx * nx + b.vy * ny;
          if (vn > 0) { b.vx -= 1.45 * vn * nx; b.vy -= 1.45 * vn * ny; }
          const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty, dv = (omega * R - vt) * .18;
          b.vx += tx * dv; b.vy += ty * dv; b.w += dv / r * .1;
          b.w = clamp(b.w, -9, 9);
        }
      }
      for (let i = 0; i < bolas.length; i++) for (let j = i + 1; j < bolas.length; j++) {
        const A = bolas[i], B = bolas[j], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), m = 2 * r;
        if (d < m && d > .001) {
          const nx = dx / d, ny = dy / d, p = (m - d) / 2;
          A.x -= nx * p; A.y -= ny * p; B.x += nx * p; B.y += ny * p;
          const vr = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
          if (vr < 0) { const k = vr * .8; A.vx += k * nx; A.vy += k * ny; B.vx -= k * nx; B.vy -= k * ny; }
        }
      }
    }
  }

  function bola(x, y, rad, col, ang) {
    g.save(); g.translate(x, y);
    g.shadowColor = col; g.shadowBlur = rad * .5;
    g.fillStyle = col; g.beginPath(); g.arc(0, 0, rad, 0, 6.283); g.fill();
    g.shadowBlur = 0;
    const sh = g.createRadialGradient(-rad * .35, -rad * .4, rad * .05, 0, 0, rad);
    sh.addColorStop(0, "rgba(255,255,255,.75)"); sh.addColorStop(.35, "rgba(255,255,255,0)");
    sh.addColorStop(.75, "rgba(0,0,0,.12)"); sh.addColorStop(1, "rgba(0,0,0,.5)");
    g.fillStyle = sh; g.fill();
    g.save(); g.rotate(ang); g.beginPath(); g.arc(0, 0, rad, 0, 6.283); g.clip();
    g.fillStyle = "rgba(255,214,94,.95)"; g.fillRect(-rad, -rad * .13, rad * 2, rad * .26);
    g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(-rad, rad * .13, rad * 2, rad * .04);
    g.restore(); g.restore();
  }

  function mitades(x, y, rad, col, e, alpha) {
    g.save(); g.globalAlpha = alpha;
    for (const s of [-1, 1]) {
      g.save(); g.translate(x + s * e * 10, y + s * e * 30); g.rotate(s * e * .5);
      g.beginPath(); g.rect(-rad * 1.4, s < 0 ? -rad * 1.4 : 0, rad * 2.8, rad * 1.4); g.clip();
      bola(0, 0, rad, col, 0);
      g.restore();
    }
    g.restore();
  }

  function confeti(x, y, n = 46) {
    const cols = PAL.concat(["#d1fe17", "#ffd45e"]);
    for (let i = 0; i < n; i++)
      parts.push({ x, y, vx: rnd(-260, 260), vy: rnd(-520, -120), col: cols[Math.floor(Math.random() * cols.length)],
                   life: rnd(1.2, 2.2), t: 0, rot: rnd(0, 6.28), vr: rnd(-9, 9), w: rnd(4, 8), h: rnd(3, 6) });
  }

  function dibujarJaula() {
    g.clearRect(0, 0, W, H);
    // resplandor de la bandeja
    const sg = g.createRadialGradient(trayX, trayY + RF, 0, trayX, trayY + RF, 80);
    sg.addColorStop(0, "rgba(209,254,23,.16)"); sg.addColorStop(1, "rgba(209,254,23,0)");
    g.fillStyle = sg; g.fillRect(0, trayY - 40, W, H - trayY + 40);

    // alambres de la esfera
    g.lineWidth = 1.4; g.strokeStyle = "rgba(255,255,255,.17)";
    for (let k = 0; k < 6; k++) {
      const rx = R * Math.abs(Math.cos(theta + k * Math.PI / 6));
      g.beginPath(); g.ellipse(cx, cy, Math.max(.5, rx), R, 0, 0, 6.283); g.stroke();
    }
    for (const lat of [-.55, 0, .55]) {
      const rr = R * Math.cos(Math.asin(lat));
      g.beginPath(); g.ellipse(cx, cy + R * lat, rr, rr * .16, 0, 0, 6.283); g.stroke();
    }

    for (const b of bolas) bola(b.x, b.y, r, b.col, b.a);

    // aro dorado
    g.save(); g.lineWidth = 3; g.strokeStyle = "#ffd45e"; g.shadowColor = "#ffd45e"; g.shadowBlur = 14;
    g.beginPath(); g.arc(cx, cy, R, 0, 6.283); g.stroke(); g.restore();
    // boca de salida
    g.fillStyle = "#ffd45e"; g.fillRect(cx - 13, cy + R - 2, 26, 8);
    // manivela
    if (cx + R + 36 < W) {
      const mx = cx + R + 22, my = cy;
      g.strokeStyle = "#ffd45e"; g.lineWidth = 3; g.beginPath(); g.arc(mx, my, 6, 0, 6.283); g.stroke();
      const ka = theta * 1.3, kx = mx + Math.cos(ka) * 15, ky = my + Math.sin(ka) * 15;
      g.beginPath(); g.moveTo(mx, my); g.lineTo(kx, ky); g.stroke();
      g.fillStyle = "#ff3b4e"; g.beginPath(); g.arc(kx, ky, 5, 0, 6.283); g.fill();
    }

    // bolita del sorteo
    const S = sorteo;
    if (S && S.vis) {
      const v = S.vis;
      if (v.fase === "abre") {
        const e = ease(clamp(v.u * 1.6)), rr = 20 + 100 * e, al = Math.max(0, 1 - v.u) * .95;
        const fl = g.createRadialGradient(v.x, v.y, 0, v.x, v.y, rr);
        fl.addColorStop(0, `rgba(255,250,210,${al})`); fl.addColorStop(.25, `rgba(209,254,23,${al * .35})`);
        fl.addColorStop(.6, `rgba(209,254,23,${al * .08})`); fl.addColorStop(1, "rgba(209,254,23,0)");
        g.fillStyle = fl; g.beginPath(); g.arc(v.x, v.y, rr, 0, 6.283); g.fill();
        mitades(v.x, v.y, v.rad, S.col, e, 1 - clamp((v.u - .5) / .5));
        g.save();
        g.globalAlpha = Math.sin(Math.PI * clamp(v.u * 1.1));
        g.font = '900 44px "Segoe UI Symbol","Segoe UI",sans-serif'; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillStyle = "#d1fe17"; g.shadowColor = "#d1fe17"; g.shadowBlur = 22;
        g.fillText("♪", v.x, v.y - 14 - 64 * e);
        g.restore();
      } else bola(v.x, v.y, v.rad, S.col, v.ang);
    }

    // confeti
    for (const p of parts) {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      g.globalAlpha = clamp(1.4 - p.t / p.life); g.fillStyle = p.col; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      g.restore();
    }
  }

  function avanzarSorteo(dt) {
    const S = sorteo; let objetivo = .5;
    S.t += dt;
    if (S.t < T.ag) {
      objetivo = 6;
      for (const b of bolas) if (Math.random() < .04) { b.vx += rnd(-250, 250); b.vy -= rnd(0, 350); }
    } else {
      objetivo = .6;
      if (!S.sale) {
        S.sale = true;
        const i = bolas.indexOf(S.bola); if (i >= 0) bolas.splice(i, 1);
        S.p0 = { x: S.bola.x, y: S.bola.y }; S.col = S.bola.col; S.a0 = S.bola.a % 6.283;
      }
      const tl = S.t - T.ag;
      if (tl < T.sal) {
        const u = ease(tl / T.sal), q = 1 - u, c1 = { x: cx, y: cy + R + 4 };
        S.vis = { fase: "sal", x: q * q * S.p0.x + 2 * q * u * c1.x + u * u * trayX,
                  y: q * q * S.p0.y + 2 * q * u * c1.y + u * u * trayY, rad: r + (RF - r) * u, ang: S.a0 * q };
      } else if (tl < T.sal + T.esp) {
        S.vis = { fase: "esp", x: trayX, y: trayY, rad: RF * (1 + .06 * Math.sin((tl - T.sal) * 30)), ang: 0 };
      } else {
        const u = (tl - T.sal - T.esp) / T.abre;
        if (!S.abierta) { S.abierta = true; confeti(trayX, trayY); if (S.onOpen) S.onOpen(); }
        S.vis = { fase: "abre", x: trayX, y: trayY, rad: RF, u: clamp(u) };
        if (u >= 1) { sorteo = null; S.res(); }
      }
    }
    return objetivo;
  }

  /* ================= Bucle ================= */
  let last = performance.now(), tt = 0;
  function frame(now) {
    const dt = Math.min(.033, (now - last) / 1000); last = now; tt += dt;
    dibujarNieve(dt, tt);
    let objetivo = .5;
    if (sorteo) objetivo = avanzarSorteo(dt);
    omega += (objetivo - omega) * Math.min(1, dt * 3);
    fisica(dt);
    for (const p of parts) { p.t += dt; p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
    parts = parts.filter(p => p.t < p.life);
    dibujarJaula();
    requestAnimationFrame(frame);
  }

  /* ================= API ================= */
  window.Sorteo = {
    setBolas,
    sortear(onOpen) {
      if (sorteo) return Promise.resolve();
      if (!bolas.length) bolas.push(nuevaBola());
      return new Promise(res => {
        sorteo = { t: 0, bola: bolas[Math.floor(Math.random() * bolas.length)], onOpen, res, sale: false, abierta: false, vis: null };
      });
    },
    festejo() { confeti(trayX, trayY - 10, 40); },
  };

  ajustarNieve(); armarLuces(); ajustarJaula();
  addEventListener("resize", () => { ajustarNieve(); armarLuces(); ajustarJaula(); });
  requestAnimationFrame(frame);
})();
