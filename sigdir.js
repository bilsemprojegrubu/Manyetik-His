// Ekrana sığdırma yedeği: bir ekran CSS ile de sığmazsa (çok küçük/alçak ekran) bütün ekranı orantılı küçültür.
(function () {
  const IDS = ["menu-screen", "game-screen", "online-screen"];
  const ZOOMLU = ["menu-screen", "online-screen"];
  const MIN = 0.5;
  let raf = 0;
  // Oyun ekranı: tahta boyutu oyun başladıktan kısa süre sonra kilitlenir; test sonucu, Pas düğmesi gibi
  // panel değişiklikleri tahtayı küçültüp büyütmesin. Yalnızca pencere boyutu değişince yeniden sığdırılır.
  let kilitAnahtar = null, kilitT0 = 0, zorla = false;
  // Ekran klavyesi açılınca tarayıcı pencere yüksekliğini küçültür; bu bir yerleşim değişikliği değildir.
  // Yazı alanı odaktayken yeniden sığdırma yapılmaz, klavyesiz yükseklik korunur.
  let bazH = window.innerHeight, bazW = window.innerWidth;
  const yaziyor = () => { const a = document.activeElement; return !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.tagName === "SELECT" || a.isContentEditable); };
  function olc() {
    if (!yaziyor() || window.innerWidth !== bazW) { bazH = window.innerHeight; bazW = window.innerWidth; }
    document.documentElement.style.setProperty("--vh", (bazH / 100) + "px");
  }
  function gorunur(el) { return el && getComputedStyle(el).display !== "none"; }
  function sigdir() {
    raf = 0;
    if (yaziyor()) return;
    olc();
    IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (!gorunur(el)) { if (el.style.zoom) el.style.zoom = ""; if (id === "game-screen") kilitAnahtar = null; return; }
      if (id === "game-screen") { // oyun: yalnızca tahtayı küçült, panel olduğu gibi kalsın
        const anahtar = el.dataset.fitKey || "";
        if (anahtar !== kilitAnahtar) { kilitAnahtar = anahtar; kilitT0 = Date.now(); }
        if (anahtar && !zorla && Date.now() - kilitT0 > 1200) return;
        zorla = false;
        const g = document.getElementById("board-grid");
        g.style.removeProperty("--shrink");
        let s = 1;
        while ((el.scrollHeight > bazH + 1 || el.scrollWidth > window.innerWidth + 1) && s > 0.4) {
          s = Math.round((s - 0.06) * 100) / 100; g.style.setProperty("--shrink", String(s));
        }
        return;
      }
      el.style.zoom = "";
      const vh = bazH, vw = window.innerWidth;
      // Taşmayı belgenin kendisinden ölç: zoom'lu öğenin kendi scrollHeight'ı küçülmeyi göstermez.
      const root = document.documentElement;
      const tasma = () => root.scrollHeight > vh + 1 || root.scrollWidth > vw + 1;
      if (!tasma()) return;
      // Sığan en büyük yakınlaştırmayı ikili aramayla bul (gereksiz küçültme yok)
      let lo = MIN, hi = 1;
      for (let i = 0; i < 9; i++) {
        const mid = (lo + hi) / 2;
        el.style.zoom = String(mid);
        if (tasma()) hi = mid; else lo = mid;
      }
      el.style.zoom = String(Math.floor(lo * 100) / 100);
    });
  }
  function iste() { if (!raf) raf = requestAnimationFrame(sigdir); }
  window.addEventListener("resize", () => { zorla = true; iste(); });
  document.addEventListener("focusout", () => setTimeout(iste, 350), true);
  window.addEventListener("orientationchange", () => setTimeout(() => { zorla = true; iste(); }, 250));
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
