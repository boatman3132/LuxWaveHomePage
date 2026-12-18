/* LuxWave 共用腳本：語言切換、導覽列下拉選單、手機選單、捲動動畫 */
(function () {
  "use strict";
  // 網址列不顯示 index.html：直接打開 /index.html 時改寫成 /
  try {
    if (/\/index\.html$/.test(location.pathname) && window.history && history.replaceState) {
      history.replaceState(null, "", location.pathname.replace(/index\.html$/, "") + location.search + location.hash);
    }
  } catch (e) {}
  var LANGS = ["zh-TW", "zh-CN", "en-US", "ja-JP"];
  var SHORT = { "zh-TW": "繁中", "zh-CN": "简中", "en-US": "EN", "ja-JP": "日本語" };
  var DEFAULT_LANG = "en-US";

  document.documentElement.classList.add("js");

  function savedLang() {
    var l = null;
    try { l = localStorage.getItem("selectedLanguage"); } catch (e) {}
    return LANGS.indexOf(l) > -1 ? l : DEFAULT_LANG;
  }

  function t(lang, key) {
    if (typeof translations === "undefined") return null;
    var d = translations[lang] || {};
    if (d[key] != null && String(d[key]).trim() !== "") return d[key];
    return null;
  }

  function applyTranslations(lang) {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = t(lang, el.getAttribute("data-i18n"));
      if (v != null) el.textContent = v;
    });
    document.querySelectorAll("[data-split]").forEach(function (el) {
      var txt = el.textContent, m = txt.match(/^(.+?)[：:]\s*(.+)$/);
      if (!m) return;
      el.textContent = "";
      var b = document.createElement("strong"); b.textContent = m[1];
      var sp = document.createElement("span"); sp.textContent = m[2];
      el.appendChild(b); el.appendChild(sp);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var v = t(lang, el.getAttribute("data-i18n-placeholder"));
      if (v != null) el.setAttribute("placeholder", v);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var v = t(lang, el.getAttribute("data-i18n-aria"));
      if (v != null) el.setAttribute("aria-label", v);
    });
    document.querySelectorAll("[data-lang-current]").forEach(function (el) { el.textContent = SHORT[lang] || lang; });
    document.querySelectorAll("[data-lang]").forEach(function (b) {
      b.setAttribute("aria-checked", b.getAttribute("data-lang") === lang ? "true" : "false");
    });
  }
  window.applyTranslations = applyTranslations;

  // 先把語言設好，頁面自己的腳本在 DOMContentLoaded 時就會讀到正確的值
  var select = document.getElementById("languageSelect");
  var current = savedLang();
  if (select) select.value = current;
  applyTranslations(current);

  function setLang(lang) {
    if (!select) { applyTranslations(lang); return; }
    if (select.value === lang) return;
    select.value = lang;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function initLanguage() {
    if (select) {
      select.addEventListener("change", function (e) {
        var lang = e.target.value;
        try { localStorage.setItem("selectedLanguage", lang); } catch (err) {}
        applyTranslations(lang);
      });
    }
    document.querySelectorAll("[data-lang]").forEach(function (b) {
      b.addEventListener("click", function () {
        setLang(b.getAttribute("data-lang"));
        closeAll();
      });
    });
    document.body.classList.remove("invisible");
  }

  /* ---------- 下拉選單 ---------- */
  var openTimer, closeTimer;
  function setOpen(item, open) {
    item.classList.toggle("open", open);
    var trig = item.querySelector("[aria-expanded]");
    if (trig) trig.setAttribute("aria-expanded", open ? "true" : "false");
  }
  function closeAll(except) {
    document.querySelectorAll(".nav-item.open, .lang.open").forEach(function (i) { if (i !== except) setOpen(i, false); });
  }
  function initDropdowns() {
    var hoverable = window.matchMedia("(hover: hover) and (pointer: fine)");
    document.querySelectorAll(".nav-item.has-dd, .lang").forEach(function (item) {
      var trig = item.querySelector("[aria-expanded]");
      if (!trig) return;
      trig.addEventListener("click", function (e) {
        e.preventDefault();
        var willOpen = !item.classList.contains("open");
        closeAll(item);
        setOpen(item, willOpen);
      });
      if (item.classList.contains("has-dd")) {
        item.addEventListener("mouseenter", function () {
          if (!hoverable.matches) return;
          clearTimeout(closeTimer);
          openTimer = setTimeout(function () { closeAll(item); setOpen(item, true); }, 80);
        });
        item.addEventListener("mouseleave", function () {
          if (!hoverable.matches) return;
          clearTimeout(openTimer);
          closeTimer = setTimeout(function () { setOpen(item, false); }, 180);
        });
      }
      item.addEventListener("focusout", function (e) {
        if (e.relatedTarget && !item.contains(e.relatedTarget)) setOpen(item, false);
      });
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".nav-item, .lang")) closeAll();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var open = document.querySelector(".nav-item.open, .lang.open");
      if (open) {
        setOpen(open, false);
        var trig = open.querySelector("[aria-expanded]");
        if (trig) trig.focus();
      }
      if (document.body.classList.contains("menu-open")) toggleMenu(false);
    });
  }

  /* ---------- 手機選單 ---------- */
  function toggleMenu(open) {
    var btn = document.querySelector(".menu-toggle");
    document.body.classList.toggle("menu-open", open);
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  function initMobileMenu() {
    var btn = document.querySelector(".menu-toggle");
    if (btn) btn.addEventListener("click", function () { toggleMenu(!document.body.classList.contains("menu-open")); });
    document.querySelectorAll(".m-acc").forEach(function (acc) {
      acc.addEventListener("click", function () {
        acc.setAttribute("aria-expanded", acc.getAttribute("aria-expanded") === "true" ? "false" : "true");
      });
    });
    document.querySelectorAll(".mobile-panel a").forEach(function (a) {
      a.addEventListener("click", function () { toggleMenu(false); });
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 1120) toggleMenu(false); });
  }

  /* ---------- 捲動 ---------- */
  function initScroll() {
    var header = document.querySelector(".site-header");
    function onScroll() { if (header) header.classList.toggle("is-scrolled", window.scrollY > 12); }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    var els = document.querySelectorAll("[data-reveal]");
    if (!("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.add("is-visible"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });

    document.querySelectorAll(".to-top").forEach(function (b) {
      b.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    });
  }

  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach(function (root) {
      var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
      var ink = root.querySelector(".sh-ink");
      function moveInk() {
        var cur = tabs.filter(function (t) { return t.getAttribute("aria-selected") === "true"; })[0];
        if (!ink || !cur) return;
        ink.style.width = cur.offsetWidth + "px";
        ink.style.transform = "translateX(" + cur.offsetLeft + "px)";
      }
      function select(i, focus) {
        tabs.forEach(function (t, j) {
          var on = i === j;
          t.setAttribute("aria-selected", on ? "true" : "false");
          t.tabIndex = on ? 0 : -1;
          var panel = document.getElementById(t.getAttribute("aria-controls"));
          if (panel) panel.hidden = !on;
        });
        if (focus) tabs[i].focus();
        moveInk();
        var list = tabs[i].parentNode;
        if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: tabs[i].offsetLeft - 16, behavior: "smooth" });
      }
      tabs.forEach(function (t, i) {
        t.addEventListener("click", function () { select(i); });
        t.addEventListener("keydown", function (e) {
          var n = tabs.length, k = e.key;
          if (k === "ArrowRight" || k === "ArrowLeft" || k === "Home" || k === "End") {
            e.preventDefault();
            var to = k === "ArrowRight" ? (i + 1) % n : k === "ArrowLeft" ? (i - 1 + n) % n : k === "Home" ? 0 : n - 1;
            select(to, true);
          }
        });
      });
      moveInk();
      window.addEventListener("resize", moveInk);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInk);
      var sel = document.getElementById("languageSelect");
      if (sel) sel.addEventListener("change", function () { setTimeout(moveInk, 30); });
      document.querySelectorAll("[data-lang]").forEach(function (b) { b.addEventListener("click", function () { setTimeout(moveInk, 30); }); });
    });
  }

  function init() {
    initLanguage();
    initDropdowns();
    initMobileMenu();
    initScroll();
    initTabs();
    document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
