/* ============================================================
   skillfield.js — 首屏「技能星系」画布
   可视化工作论文的核心发现：职业内技能收敛、职业间技能分化。
   编排：散点浮现 → 聚簇成形 → 2022.12 光标扫过
        → 簇内收紧 + 簇心拉开 → 静止微漂移
   交互：鼠标扰动；语言切换重绘标签；尊重 reduced-motion。
   ============================================================ */
(function () {
  "use strict";

  const canvas = document.getElementById("skillfield");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");

  /* ---------- 星系定义：6 个职业簇 ---------- */
  const HUES = ["#d9a05b", "#7fa8c9", "#9b8ec4", "#8fb99b", "#c98a8a", "#9aa3ad"];
  // 每簇 [dotCount, 相对半径, 相对中心位置(x,y ∈ 0..1, 偏右留出文字区)]
  const CLUSTERS = [
    [30, 1.0, 0.60, 0.34],
    [24, 0.8, 0.74, 0.62],
    [20, 0.7, 0.52, 0.72],
    [17, 0.6, 0.83, 0.30],
    [14, 0.55, 0.66, 0.46],
    [11, 0.5, 0.90, 0.78],
  ];
  const DIVERGE = 0.55; // 事件后簇心漂移系数（相对簇半径）
  const SHRINK = 0.42;  // 事件后簇内半径收缩系数

  let W = 0, H = 0, DPR = 1, S = 1; // S = 响应式缩放

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || canvas.parentElement.clientWidth || 900;
    H = canvas.clientHeight || canvas.parentElement.clientHeight || 560;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    S = Math.max(0.55, Math.min(1, W / 1200));
  }

  /* ---------- 簇与点 ---------- */
  const clusters = [];
  (function build() {
    let seed = 42;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    CLUSTERS.forEach(([n, r, cx, cy], ci) => {
      const dots = [];
      for (let i = 0; i < n; i++) {
        // 均匀盘内分布（sqrt 技巧）
        const a = rnd() * Math.PI * 2;
        const d = Math.sqrt(rnd());
        dots.push({
          ang: a, dist: d,                  // 簇内极坐标
          wob: rnd() * Math.PI * 2,         // 静止漂移相位
          spd: 0.3 + rnd() * 0.5,           // 漂移速度
          sz: 0.9 + rnd() * 1.1,            // 点半径
          halo: rnd() < 0.12,               // 少数亮点带光晕
          x: 0, y: 0,                       // 当前渲染位置
          sx: rnd(), sy: rnd(),             // 初始散布位置(0..1)
          p: 0,                             // 聚簇进度
        });
      }
      clusters.push({ hue: HUES[ci % HUES.length], r, cx, cy, dots, div: 0 });
    });
  })();

  /* 簇心：基础位置 + 事件后沿预设方向漂移 */
  function center(c, div) {
    const dx = (c.cx - 0.5) * 2, dy = (c.cy - 0.5) * 2;
    const len = Math.hypot(dx, dy) || 1;
    return [
      (c.cx + (dx / len) * DIVERGE * div * 0.11) * W,
      (c.cy + (dy / len) * DIVERGE * div * 0.15) * H,
    ];
  }
  function radius(c) { return c.r * 120 * S; }

  /* ---------- 时间轴 ---------- */
  const T_IN = 1.0, T_FORM = 2.6, T_SWEEP_A = 2.9, T_SWEEP_B = 4.7;
  let start = null, done = false;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const easeIO = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

  function progressAt(t) {
    const fadeIn = Math.min(1, t / T_IN);
    const form = Math.min(1, Math.max(0, (t - T_IN) / (T_FORM - T_IN)));
    let sweep = -1;
    if (t > T_SWEEP_A) sweep = Math.min(1, (t - T_SWEEP_A) / (T_SWEEP_B - T_SWEEP_A));
    return { fadeIn, form, sweep };
  }

  /* ---------- 绘制 ---------- */
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function labels() {
    return document.documentElement.lang === "zh"
      ? { cap: "任务空间里的招聘要求 —— 生成式 AI 会放宽还是收紧入场？", ev: "2022.12" }
      : { cap: "hiring requirements in task space — does generative AI widen or narrow entry?", ev: "Dec 2022" };
  }

  function draw(t) {
    const { fadeIn, form, sweep } = progressAt(t);
    ctx.clearRect(0, 0, W, H);

    // 微弱星云底晕
    const g = ctx.createRadialGradient(W * 0.68, H * 0.5, 0, W * 0.68, H * 0.5, Math.max(W, H) * 0.6);
    g.addColorStop(0, "rgba(63,79,112,0.24)");
    g.addColorStop(1, "rgba(13,21,38,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const mouse = mousePos;
    const evX = sweep >= 0 ? (0.14 + 0.72 * sweep) * W : -1;

    clusters.forEach((c) => {
      // 光标扫过该簇 → 触发簇动画（收敛+漂移）
      const [ccx, ccy] = center(c, 0);
      const cr = radius(c);
      let trig = c.div;
      if (sweep >= 0) {
        const d = evX - ccx;
        if (d > -cr * 0.4) trig = Math.min(1, Math.max(trig, 0.06 + d / (cr * 2 + 1)));
      }
      c.div = trig;
      const div = easeIO(trig);
      const [cx, cy] = center(c, div);
      const rr = cr * (1 - (1 - SHRINK) * div);

      // 簇心星云微光
      if (fadeIn > 0.2) {
        const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr * 1.25);
        cg.addColorStop(0, hexA(c.hue, 0.07 * fadeIn));
        cg.addColorStop(1, hexA(c.hue, 0));
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(cx, cy, cr * 1.25, 0, Math.PI * 2); ctx.fill();
      }

      c.dots.forEach((o) => {
        // 初始散布位置 → 簇内位置
        const bx = o.sx * W, by = o.sy * H;
        const wob = t > 0 ? Math.sin(t * o.spd + o.wob) * 2.2 : 0;
        const tx = cx + Math.cos(o.ang + wob * 0.05) * o.dist * rr + wob;
        const ty = cy + Math.sin(o.ang + wob * 0.05) * o.dist * rr + wob * 0.6;
        const p = easeIO(form) * fadeIn;
        let x = bx + (tx - bx) * p;
        let y = by + (ty - by) * p;

        // 鼠标扰动
        if (mouse) {
          const md = Math.hypot(mouse[0] - x, mouse[1] - y);
          if (md < 90 && md > 0.1) {
            const f = (1 - md / 90) * 16;
            x += ((x - mouse[0]) / md) * f;
            y += ((y - mouse[1]) / md) * f;
          }
        }
        o.x = x; o.y = y;

        // 事件通过时的瞬时提亮
        let a = (0.62 + o.sz * 0.18) * fadeIn;
        if (evX >= 0 && Math.abs(evX - x) < 60) a = Math.min(1, a + 0.35 * (1 - Math.abs(evX - x) / 60));
        const sz = o.sz * S * 1.35 * (o.halo ? 1.6 : 1);

        if (o.halo) {
          const hg = ctx.createRadialGradient(x, y, 0, x, y, sz * 6);
          hg.addColorStop(0, hexA(c.hue, 0.55 * a));
          hg.addColorStop(1, hexA(c.hue, 0));
          ctx.fillStyle = hg;
          ctx.beginPath(); ctx.arc(x, y, sz * 6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = hexA(c.hue, a);
        ctx.beginPath(); ctx.arc(x, y, sz, 0, Math.PI * 2); ctx.fill();
      });
    });

    // 2022.12 光标（扫过时）
    if (sweep >= 0 && sweep < 1) {
      const lg = ctx.createLinearGradient(evX - 70, 0, evX + 70, 0);
      lg.addColorStop(0, "rgba(233,214,180,0)");
      lg.addColorStop(0.5, "rgba(233,214,180,0.14)");
      lg.addColorStop(1, "rgba(233,214,180,0)");
      ctx.fillStyle = lg;
      ctx.fillRect(evX - 70, 0, 140, H);
      ctx.fillStyle = "rgba(240,228,204,0.85)";
      ctx.fillRect(evX - 0.5, 0, 1, H);
      const L = labels();
      ctx.fillStyle = "rgba(240,228,204,0.92)";
      ctx.font = `${Math.round(10 * S + 2)}px ui-monospace, "SF Mono", Menlo, monospace`;
      ctx.textAlign = "left";
      ctx.fillText(L.ev, Math.min(evX + 12, W - 110), H * 0.1);
    }
  }

  function drawCaption() {
    const L = labels();
    ctx.fillStyle = "rgba(240,228,204,0.62)";
    ctx.font = `${Math.round(10 * S + 2)}px ui-monospace, "SF Mono", Menlo, monospace`;
    ctx.textAlign = "left";
    ctx.fillText(L.cap, 16, H - 16);
  }

  /* ---------- 循环 ---------- */
  function frame(ts) {
    if (start === null) { start = ts; resize(); }
    const t = (ts - start) / 1000;
    lastT = t;
    draw(t);
    if (t < 5.2) requestAnimationFrame(frame);
    else { done = true; lastT = 6; idleStart = ts; draw(6); drawCaption(); }
  }

  function begin() {
    resize();
    if (reduced) {
      // 静态终态：成簇、分化完成
      done = true;
      clusters.forEach((c) => (c.div = 1));
      draw(6);
      drawCaption();
      return;
    }
    requestAnimationFrame(frame);
  }

  /* ---------- 交互（静止后的微漂移 + 鼠标扰动） ---------- */
  let mousePos = null, raf = 0, idleStart = null, lastT = 6;
  function redraw() {
    if (raf || !done) return;
    raf = requestAnimationFrame((ts) => {
      raf = 0;
      if (idleStart === null) idleStart = ts;
      lastT = 6 + (ts - idleStart) / 1000;
      draw(lastT);
      drawCaption();
    });
  }

  const panel = canvas.parentElement;
  panel.addEventListener("mousemove", (e) => {
    const b = canvas.getBoundingClientRect();
    mousePos = [e.clientX - b.left, e.clientY - b.top];
    redraw();
  });
  panel.addEventListener("mouseleave", () => { mousePos = null; redraw(); });

  new ResizeObserver(() => {
    resize();
    if (done) { draw(lastT); drawCaption(); }
  }).observe(canvas);

  new MutationObserver(() => { if (done) drawCaption(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { io.disconnect(); begin(); } });
    }, { threshold: 0.2 });
    io.observe(canvas);
  } else begin();
})();
