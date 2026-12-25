/* =====================================================================
   Shuhan WANG — personal homepage interactions
   1. 语言切换 (EN / 中文; 默认中文, ?lang=en 或本标签页内记住)
   2. 阅读进度条 + 导航小节高亮
   3. 一次性的滚动显现 (IntersectionObserver)
   4. 论文筛选 (All / R&R / Working Paper / Competition)
   5. 邮箱复制 (带 toast)
   6. 回到顶部 / 移动端菜单
   首屏地图画布在 js/citymap.js, 独立运行。
   ===================================================================== */

(function () {
  "use strict";

  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const on = (el, ev, fn, opts) => el.addEventListener(ev, fn, opts);

  /* ---------- 1. 语言切换 ---------- */
  const langBtn = $("#langToggle");
  const cvChip = $("#cvChip");
  const normLang = (l) => (l === "zh" || l === "en" ? l : null);
  let lang =
    normLang(new URLSearchParams(location.search).get("lang")) ||
    normLang(sessionStorage.getItem("lang")) ||
    "zh";
  try {
    localStorage.removeItem("lang");
  } catch {}
  function setYear() {
    const y = $("#year");
    if (y) y.textContent = new Date().getFullYear();
  }
  function applyLang(l) {
    lang = l;
    document.documentElement.setAttribute("lang", l);
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      if (l === "zh") {
        if (el.dataset.enHtml === undefined) el.dataset.enHtml = el.innerHTML;
        const t = (window.I18N_ZH || {})[el.dataset.i18n];
        el.innerHTML = t !== undefined ? t : el.dataset.enHtml;
      } else if (el.dataset.enHtml !== undefined) {
        el.innerHTML = el.dataset.enHtml;
      }
    });
    document.title =
      l === "zh"
        ? "Shuhan WANG｜研究主页"
        : "Shuhan WANG | Generative AI & Hiring — Agglomeration, Place-Based Policy";
    if (langBtn) langBtn.textContent = l === "zh" ? "EN" : "中文";
    if (cvChip) cvChip.href = l === "zh" ? cvChip.dataset.hrefZh : cvChip.dataset.hrefEn;
    setYear();
    try {
      sessionStorage.setItem("lang", l);
    } catch {}
  }
  applyLang(lang);
  if (langBtn)
    on(langBtn, "click", () => applyLang(lang === "zh" ? "en" : "zh"));

  /* ---------- 2. 进度条 + 导航变色 + 高亮 ---------- */
  const bar = $("#progressBar");
  const toTop = $("#toTop");
  const nav = $("#nav");
  const heroEl = document.querySelector(".hero");
  const darkHero = heroEl && !heroEl.classList.contains("light");
  function onScroll() {
    const h = document.documentElement;
    const pct = h.scrollTop / (h.scrollHeight - h.clientHeight || 1);
    if (bar) bar.style.width = (pct * 100).toFixed(1) + "%";
    if (toTop) toTop.classList.toggle("show", h.scrollTop > 480);
    if (nav && darkHero) {
      const past = h.scrollTop > heroEl.offsetHeight - 72;
      nav.classList.toggle("solid", past && h.scrollTop > 0);
    }
  }
  on(window, "scroll", onScroll, { passive: true });
  onScroll();

  const navMap = new Map(
    $$(".nav-links a[data-nav]").map((a) => [a.dataset.nav, a])
  );
  const secObs = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          $$(".nav-links a").forEach((a) => a.classList.remove("active"));
          const link = navMap.get(e.target.id);
          if (link) link.classList.add("active");
        }
      });
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );
  $$("main section[id]").forEach((s) => secObs.observe(s));

  /* ---------- 3. 滚动显现（一次性） ---------- */
  const revealEls = $$("[data-reveal]");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---------- 4. 论文筛选 ---------- */
  const papers = $$(".paper");
  $$(".filter").forEach((btn) =>
    on(btn, "click", () => {
      $$(".filter").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const f = btn.dataset.filter;
      papers.forEach((p) => {
        const show = f === "all" || (p.dataset.tags || "").includes(f);
        p.style.display = show ? "" : "none";
        if (show) p.classList.add("in");
      });
    })
  );

  /* ---------- 5. 邮箱复制 ---------- */
  const emailChip = $("#emailChip");
  const toast = $("#toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.hidden = true), 1600);
  }
  if (emailChip) {
    on(emailChip, "click", async (e) => {
      e.preventDefault();
      const mail = emailChip.textContent.replace("✉ ", "").trim();
      try {
        await navigator.clipboard.writeText(mail);
        showToast("Email copied: " + mail);
      } catch {
        showToast(mail);
      }
    });
  }

  /* ---------- 6. 回到顶部 / 移动端菜单 ---------- */
  if (toTop)
    on(toTop, "click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  const navLinks = $("#navLinks");
  const menuBtn = $("#menuToggle");
  if (menuBtn && navLinks) {
    on(menuBtn, "click", () => navLinks.classList.toggle("open"));
    on(navLinks, "click", (e) => {
      if (e.target.tagName === "A") navLinks.classList.remove("open");
    });
    on(document, "keydown", (e) => {
      if (e.key === "Escape") navLinks.classList.remove("open");
    });
  }
})();
