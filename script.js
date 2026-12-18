/* LuxWave 共用腳本：語言切換、導覽列下拉選單、手機選單、捲動動畫 */
(function () {
  "use strict";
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

  function init() {
    initLanguage();
    initDropdowns();
    initMobileMenu();
    initScroll();
    document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
