"use strict";
// The pages' language, set in their head so that they show nothing in the other one while app.js loads: the one a
// link asks for with ?lang=, else the one chosen on this browser with the switch, else the first of Chinese and
// English the browser asks for, any Chinese, Traditional and Cantonese among them, reading as the pages' Chinese, and
// English when it asks for neither. The page holds its wordmark and its opening line in both, and app.css shows those
// of the language set here, which app.js reads.
(() => {
  const asked = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
  const chosen = (() => { try { return localStorage.getItem("lang"); } catch { return null; } })();
  const tongue = l => { const first = String(l).toLowerCase().split(/[-_]/)[0]; return first === "yue" ? "zh" : first; };
  const en = ([new URLSearchParams(location.search).get("lang"), chosen].find(l => l === "en" || l === "zh")
    || asked.map(tongue).find(l => l === "zh" || l === "en") || "en") === "en";
  const page = document.documentElement;
  page.lang = en ? "en" : "zh-CN";
  if (!en) return;
  // The title in English is the one the page names, as the demo does, else the product's name. The manifest in
  // English is also the one the page names, which only the service's page does, so that a copy keeps its own.
  document.title = page.dataset.titleEn || "Sycamo";
  const manifest = document.querySelector('link[rel="manifest"][data-en]');
  if (manifest) manifest.href = manifest.dataset.en;
})();
