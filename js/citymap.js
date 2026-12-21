/* ============================================================
   citymap.js — 首屏「城市群像」画布
   ~170 个地级市墨点 + 胡焕庸线 + ChatGPT(2022.12) 扩散波纹。
   加载编排一次；此后静止，仅鼠标邻近提亮。尊重 reduced-motion。
   ============================================================ */
(function () {
  "use strict";

  const canvas = document.getElementById("citymap");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");

  /* ---------- 数据：[lon, lat, tier]（3=核心都市 2=主要城市 1=一般地级市） ---------- */
  const CITIES = [
    [116.4, 39.9, 3], [121.47, 31.23, 3], [113.26, 23.13, 3], [114.06, 22.55, 3],
    [117.2, 39.08, 2], [118.18, 39.63, 2], [119.6, 39.94, 1], [114.51, 38.04, 2],
    [114.54, 36.63, 1], [114.5, 37.07, 1], [115.46, 38.87, 2], [114.89, 40.82, 1],
    [117.96, 40.95, 1], [116.84, 38.3, 1], [116.7, 39.52, 1], [115.67, 37.73, 1],
    [123.43, 41.8, 2], [121.62, 38.91, 2], [126.63, 45.75, 2], [125.32, 43.9, 2],
    [123.92, 47.35, 1], [129.63, 44.55, 1], [130.32, 46.8, 1], [125.1, 46.59, 1],
    [123.01, 41.11, 1], [123.96, 41.88, 1], [121.13, 41.1, 1], [122.24, 40.67, 1],
    [123.17, 41.26, 1], [122.07, 41.12, 1], [123.84, 42.29, 1], [120.45, 41.57, 1],
    [120.84, 40.71, 1], [127.53, 50.24, 1],
    [120.16, 30.27, 3], [120.58, 31.3, 2], [118.8, 32.06, 2], [121.55, 29.87, 2],
    [120.31, 31.49, 2], [119.97, 31.78, 2], [120.86, 32.01, 2], [120.76, 30.75, 2],
    [120.58, 30.03, 2], [120.7, 28.0, 2], [121.42, 28.66, 2], [119.65, 29.08, 1],
    [120.09, 30.87, 1], [122.2, 30.0, 1], [119.42, 32.39, 1], [119.92, 32.45, 1],
    [119.42, 32.2, 1], [117.28, 34.26, 2], [119.22, 34.6, 1], [119.02, 33.61, 1],
    [120.16, 33.35, 1], [118.28, 33.96, 1],
    [114.3, 30.6, 3], [112.94, 28.23, 2], [115.86, 28.68, 2], [117.28, 31.86, 2],
    [118.38, 31.33, 1], [117.39, 32.92, 1], [117.05, 30.51, 1], [118.51, 31.67, 1],
    [116.98, 32.63, 1], [116.96, 33.95, 1], [115.82, 32.9, 1], [116.98, 33.97, 1],
    [117.81, 30.95, 1], [118.32, 32.32, 1], [116.52, 31.75, 1], [115.78, 33.85, 1],
    [118.34, 29.71, 1],
    [104.07, 30.57, 2], [106.55, 29.56, 3], [104.68, 31.47, 2], [104.4, 31.13, 1],
    [103.77, 29.55, 1], [104.62, 28.75, 1], [105.44, 28.87, 1], [104.78, 29.34, 1],
    [106.11, 30.84, 1], [107.47, 31.21, 1], [105.57, 30.51, 1], [105.06, 29.58, 1],
    [106.63, 30.45, 1], [103.85, 30.05, 1], [104.64, 30.13, 1], [101.72, 26.58, 1],
    [103.04, 30.07, 1], [106.75, 31.87, 1], [102.27, 27.89, 1],
    [108.94, 34.34, 2], [109.5, 34.5, 1], [108.71, 34.33, 1], [107.14, 34.37, 1],
    [107.02, 33.07, 1], [109.03, 32.68, 1], [109.94, 33.87, 1], [109.49, 36.59, 1],
    [109.73, 38.28, 1], [108.98, 34.9, 1],
    [113.63, 34.75, 2], [112.45, 34.62, 2], [114.3, 34.8, 1], [114.39, 36.1, 1],
    [113.93, 35.3, 1], [112.53, 32.99, 1], [114.09, 32.15, 1], [115.65, 34.41, 1],
    [114.02, 33.01, 1], [114.7, 33.62, 1], [113.31, 33.77, 1], [113.24, 35.22, 1],
    [111.2, 34.77, 1], [115.03, 35.76, 1], [114.04, 33.8, 1], [114.3, 35.75, 1],
    [117.12, 36.65, 2], [120.38, 36.07, 2], [121.39, 37.52, 2], [122.12, 37.51, 1],
    [119.16, 36.71, 2], [118.05, 36.78, 2], [118.35, 35.05, 1], [116.59, 35.41, 1],
    [117.13, 36.2, 1], [115.48, 35.23, 1], [116.36, 37.43, 1], [115.98, 36.46, 1],
    [117.97, 37.38, 1], [118.67, 37.43, 1], [119.53, 35.42, 1], [117.32, 34.81, 1],
    [112.55, 37.87, 2], [113.3, 40.08, 1], [113.12, 36.19, 1], [113.58, 37.86, 1],
    [111.52, 36.09, 1], [111.0, 35.03, 1], [112.85, 35.49, 1], [112.43, 39.33, 1],
    [112.73, 38.42, 1], [111.14, 37.52, 1],
    [119.3, 26.08, 2], [118.09, 24.48, 2], [118.59, 24.91, 2], [117.65, 24.51, 1],
    [119.01, 25.45, 1], [119.53, 26.66, 1], [118.18, 26.64, 1], [117.02, 25.08, 1],
    [117.64, 26.27, 1],
    [114.06, 22.55, 3], [113.12, 23.02, 2], [113.75, 23.02, 2], [113.58, 22.27, 1],
    [113.39, 22.52, 1], [114.42, 23.11, 1], [113.08, 22.58, 1], [112.47, 23.05, 1],
    [116.68, 23.35, 1], [116.62, 23.66, 1], [116.37, 23.55, 1], [115.37, 22.78, 1],
    [116.12, 24.29, 1], [114.7, 23.74, 1], [113.06, 23.68, 1], [112.04, 22.92, 1],
    [110.93, 21.66, 1], [110.36, 21.27, 1], [111.98, 21.86, 1], [113.6, 24.81, 1],
    [110.2, 20.04, 1], [109.51, 18.25, 1],
    [102.71, 25.04, 2], [106.63, 26.65, 2], [108.32, 22.82, 2], [110.29, 25.27, 1],
    [109.43, 24.33, 1], [109.12, 21.48, 1], [100.27, 25.61, 1], [100.23, 26.86, 1],
    [103.8, 25.5, 1], [102.55, 24.35, 1], [99.16, 25.11, 1], [100.97, 22.79, 1],
    [100.09, 23.88, 1], [103.72, 27.34, 1], [106.93, 27.73, 1], [109.19, 27.73, 1],
    [105.28, 27.3, 1], [105.95, 26.25, 1], [104.86, 26.6, 1], [107.98, 26.58, 1],
    [107.52, 26.26, 1], [104.9, 25.09, 1],
    [103.83, 36.06, 2], [105.72, 34.58, 1], [98.28, 39.77, 1], [100.45, 38.93, 1],
    [102.64, 37.93, 1], [98.49, 39.74, 1], [107.34, 35.54, 1], [107.64, 35.73, 1],
    [104.63, 35.58, 1], [104.92, 33.4, 1], [103.21, 35.6, 1], [101.78, 36.62, 1],
    [94.9, 36.4, 1],
    [87.62, 43.83, 2], [84.89, 45.58, 1], [80.26, 41.17, 1], [86.15, 41.76, 1],
    [75.99, 39.47, 1], [81.28, 43.91, 1], [89.19, 42.95, 1], [93.51, 42.82, 1],
    [88.14, 47.85, 1], [82.99, 46.75, 1], [82.07, 44.9, 1], [98.49, 25.01, 1],
    [111.75, 40.84, 2], [109.84, 40.66, 1], [109.78, 39.6, 1], [118.89, 42.26, 1],
    [122.26, 43.65, 1], [119.77, 49.2, 1], [106.28, 38.47, 1], [106.79, 39.66, 1],
    [113.13, 41.0, 1], [107.39, 40.74, 1],
    [91.11, 29.65, 1], [88.88, 29.27, 1], [94.36, 29.65, 1], [97.17, 31.14, 1],
    [91.77, 29.24, 1], [92.05, 31.48, 1],
  ];

  const HEIHE = [127.53, 50.24];
  const TENGCHONG = [98.49, 25.01];
  const SHANGHAI = [121.47, 31.23];

  /* ---------- 投影 ---------- */
  const LON0 = 73.5, LON1 = 135.5, LAT0 = 17.5, LAT1 = 54.5;
  const KX = Math.cos((35.5 * Math.PI) / 180);
  const ASPECT = ((LON1 - LON0) * KX) / (LAT1 - LAT0);
  const PAD = 26;
  let W = 0, SCALE = 1;

  function project(lon, lat) {
    return [
      PAD + (lon - LON0) * KX * SCALE,
      PAD + (LAT1 - lat) * SCALE,
    ];
  }

  /* ---------- 配色（与 css tokens 一致） ---------- */
  const css = getComputedStyle(document.documentElement);
  const C = {
    ink: css.getPropertyValue("--ink").trim() || "#1c1e21",
    ink3: css.getPropertyValue("--ink-3").trim() || "#8f949b",
    rule: css.getPropertyValue("--rule-strong").trim() || "#b9b9ae",
    cinnabar: css.getPropertyValue("--cinnabar").trim() || "#b23b2c",
  };
  const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

  function labels() {
    return document.documentElement.lang === "zh"
      ? { hu: "胡焕庸线（1935）", ai: "2022年12月 · ChatGPT" }
      : { hu: "Hu Line (1935)", ai: "Dec 2022 · ChatGPT" };
  }

  /* ---------- 尺寸 ---------- */
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || canvas.parentElement.clientWidth || 600;
    const h = Math.round(w / ASPECT);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    W = w;
    SCALE = (W - PAD * 2) / ((LON1 - LON0) * KX);
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);

  /* ---------- 绘制 ---------- */
  /* huP/aiP ∈ [0,1]：胡线与波纹的进度；tintR = 波纹前沿半径（CSS px）或 -1 */
  function drawFrame(huP, aiP, mouse, tintR) {
    const L = labels();
    const hh = H();
    ctx.clearRect(0, 0, W, hh + 2);

    // 图框 + 角标
    ctx.strokeStyle = hexA(C.rule, 0.9);
    ctx.lineWidth = 1;
    ctx.strokeRect(6.5, 6.5, W - 13, hh - 13);
    ctx.strokeStyle = hexA(C.ink3, 0.8);
    const cn = 9;
    ctx.beginPath();
    [[6.5, 6.5, -1, -1], [W - 6.5, 6.5, 1, -1], [6.5, hh - 6.5, -1, 1], [W - 6.5, hh - 6.5, 1, 1]]
      .forEach(([x, y, sx, sy]) => {
        ctx.moveTo(x, y + sy * cn); ctx.lineTo(x, y); ctx.lineTo(x + sx * cn, y);
      });
    ctx.stroke();

    // 经纬刻度
    ctx.fillStyle = hexA(C.ink3, 0.75);
    ctx.font = `9px ${MONO}`;
    ctx.textAlign = "center";
    [80, 100, 120].forEach((lon) => {
      ctx.fillText(lon + "°E", project(lon, LAT0)[0], hh - 12);
    });
    ctx.textAlign = "left";
    [25, 35, 45].forEach((lat) => {
      ctx.fillText(lat + "°N", 10, project(LON0 + 1, lat)[1] + 3);
    });

    // 城市墨点
    const sh = project(SHANGHAI[0], SHANGHAI[1]);
    CITIES.forEach(([lon, lat, tier]) => {
      const [x, y] = project(lon, lat);
      const r = tier === 3 ? 2.5 : tier === 2 ? 1.9 : 1.4;
      let a = tier === 3 ? 0.85 : tier === 2 ? 0.68 : 0.5;
      let color = C.ink;
      if (tintR >= 0) {
        const d = Math.hypot(x - sh[0], y - sh[1]);
        if (Math.abs(d - tintR) < 26) color = C.cinnabar;
      }
      if (mouse) {
        const d = Math.hypot(mouse[0] - x, mouse[1] - y);
        if (d < 46) a = Math.min(1, a + 0.38 * (1 - d / 46));
      }
      ctx.fillStyle = hexA(color, a);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      if (tier === 3) {
        ctx.strokeStyle = hexA(color, a * 0.45);
        ctx.beginPath(); ctx.arc(x, y, r + 2.6, 0, Math.PI * 2); ctx.stroke();
      }
    });

    // 胡焕庸线
    const [hx, hy] = project(HEIHE[0], HEIHE[1]);
    const [tx2, ty2] = project(TENGCHONG[0], TENGCHONG[1]);
    if (huP > 0) {
      const p = easeOut(huP);
      const ex = hx + (tx2 - hx) * p, ey = hy + (ty2 - hy) * p;
      ctx.strokeStyle = hexA(C.cinnabar, 0.92);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.fillStyle = hexA(C.cinnabar, 0.92);
      ctx.fillRect(hx - 1.8, hy - 1.8, 3.6, 3.6);
      ctx.fillRect(ex - 1.8, ey - 1.8, 3.6, 3.6);
      if (huP >= 1) {
        ctx.font = `10px ${MONO}`;
        ctx.textAlign = "left";
        ctx.fillText(L.hu, (hx + tx2) / 2 + 10, (hy + ty2) / 2 - 7);
      }
    }

    // ChatGPT 扩散波纹（自上海向西）
    if (aiP > 0) {
      const p = easeOut(aiP);
      const R = Math.hypot(project(LON0, 31.23)[0] - sh[0], project(LON0, 31.23)[1] - sh[1]) * p;
      if (p < 1) {
        ctx.strokeStyle = hexA(C.cinnabar, 0.5 * (1 - p));
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(sh[0], sh[1], Math.max(R, 0.1), 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = hexA(C.cinnabar, 0.95);
      ctx.beginPath(); ctx.arc(sh[0], sh[1], 2.8, 0, Math.PI * 2); ctx.fill();
      if (p > 0.06) {
        ctx.fillStyle = hexA(C.cinnabar, Math.min(1, p * 3));
        ctx.font = `10px ${MONO}`;
        ctx.textAlign = "left";
        ctx.fillText(L.ai, sh[0] + 12, sh[1] - 12);
      }
    }
  }

  function H() { return Math.round(W / ASPECT); }

  /* ---------- 加载编排 ---------- */
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let start = null, rippleStart = null, done = false;
  const HU_T = 1100, RIP_T = 1900, RIP_DELAY = 950;

  function finalNow() {
    resize();
    drawFrame(1, 1, null, -1);
    done = true;
  }

  function tick(ts) {
    if (start === null) { start = ts; resize(); }
    const t = ts - start;
    const huP = Math.min(1, t / HU_T);
    let aiP = 0, tintR = -1;
    if (t > RIP_DELAY) {
      if (rippleStart === null) rippleStart = ts;
      aiP = Math.min(1, (ts - rippleStart) / RIP_T);
      const p = easeOut(aiP);
      const sh = project(SHANGHAI[0], SHANGHAI[1]);
      tintR = Math.hypot(project(LON0, 31.23)[0] - sh[0], project(LON0, 31.23)[1] - sh[1]) * p;
    }
    drawFrame(huP, aiP, null, tintR);
    if (aiP >= 1) { done = true; drawFrame(1, 1, null, -1); return; }
    requestAnimationFrame(tick);
  }

  function begin() {
    if (reduced) { finalNow(); return; }
    requestAnimationFrame(tick);
  }

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) { io.disconnect(); begin(); }
      });
    }, { threshold: 0.15 });
    io.observe(canvas);
  } else begin();

  /* ---------- 静止后的交互：鼠标 / 尺寸 / 语言 ---------- */
  let mousePos = null, raf = 0;
  function redraw() {
    if (raf || !done) return;
    raf = requestAnimationFrame(() => { raf = 0; drawFrame(1, 1, mousePos, -1); });
  }
  canvas.addEventListener("mousemove", (e) => {
    const b = canvas.getBoundingClientRect();
    mousePos = [e.clientX - b.left, e.clientY - b.top];
    redraw();
  });
  canvas.addEventListener("mouseleave", () => { mousePos = null; redraw(); });

  new ResizeObserver(() => { resize(); if (done) drawFrame(1, 1, mousePos, -1); }).observe(canvas);

  new MutationObserver(() => { if (done) drawFrame(1, 1, mousePos, -1); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
