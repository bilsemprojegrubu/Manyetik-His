// Ekrana sığdırma yedeği: bir ekran CSS ile de sığmazsa (çok küçük/alçak ekran) bütün ekranı orantılı küçültür.
(function () {
  const IDS = ["menu-screen", "game-screen", "online-screen"];
  const ZOOMLU = ["menu-screen", "online-screen"];
  const MIN = 0.5;
  let raf = 0;
  function gorunur(el) { return el && getComputedStyle(el).display !== "none"; }
  function sigdir() {
    raf = 0;
    IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (!gorunur(el)) { if (el.style.zoom) el.style.zoom = ""; return; }
      if (id === "game-screen") { // oyun: yalnızca tahtayı küçült, panel olduğu gibi kalsın
        const g = document.getElementById("board-grid");
        g.style.removeProperty("--shrink");
        let s = 1;
        while ((el.scrollHeight > window.innerHeight + 1 || el.scrollWidth > window.innerWidth + 1) && s > 0.4) {
          s = Math.round((s - 0.06) * 100) / 100; g.style.setProperty("--shrink", String(s));
        }
        return;
      }
      el.style.zoom = "";
      const vh = window.innerHeight, vw = window.innerWidth;
      const tasma = () => el.scrollHeight > vh + 1 || el.scrollWidth > vw + 1;
      if (!tasma()) return;
      let z = 1;
      for (let i = 0; i < 12 && z > MIN; i++) {
        z = Math.max(MIN, Math.round((z * Math.min(vh / Math.max(el.scrollHeight, 1), vw / Math.max(el.scrollWidth, 1)) - 0.01) * 100) / 100);
        el.style.zoom = String(z);
        if (!tasma()) break;
      }
    });
  }
  function iste() { if (!raf) raf = requestAnimationFrame(sigdir); }
  window.addEventListener("resize", iste);
  window.addEventListener("orientationchange", () => setTimeout(iste, 250));
  document.addEventListener("click", () => setTimeout(iste, 60), true);
  document.addEventListener("DOMContentLoaded", () => {
    const hedef = new Set(IDS.concat(["home-panel", "tekli-panel", "coklu-panel", "coklu-options", "coklu-modes", "name-inputs", "bluff-warn"]));
    const son = {};
    const mo = new MutationObserver((list) => {
      if (list.some((m) => {
        const id = m.target.id;
        if (!id || !hedef.has(id)) return false;
        if (IDS.indexOf(id) < 0) return true;
        const g = gorunur(m.target);
        if (son[id] === g) return false;
        son[id] = g; return true;
      })) iste();
    });
    IDS.forEach((id) => { const el = document.getElementById(id); if (el) mo.observe(el, { attributes: true, attributeFilter: ["style"], subtree: true }); });
    const g = document.getElementById("board-grid");
    if (g) new MutationObserver(iste).observe(g, { childList: true });
    iste();
  });
})();
