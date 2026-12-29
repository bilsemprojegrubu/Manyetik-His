"use strict";

// ----------------------------------------------------------------------------
// DENE BAKALIM! — ana sayfadaki küçük deneme masası
// Kareler açıktır (ne olduğu görünür). Kimse dokunmazsa araçlar sırayla kendi kendine, sessizce dener.
// Çocuk bir aracı tutunca gösteri durur: araç kareye yaklaştıkça çekildiğini ya da itildiğini hisseder.
// Tepkiler oyunla aynı kuraldan gelir (react). Test animasyonu kapalıysa gösteri oynamaz.
// ----------------------------------------------------------------------------
(() => {
  const panel = document.getElementById("home-panel");
  if (!panel) return;
  const KARELER = [["N", "N", "N kutbu"], ["S", "S", "S kutbu"], ["Fe", "Fe", "Demir"], ["Cu", "Cu/Al", "Bakır/Alüminyum"]];
  const SONUC = { [PULL]: "⬇ çekti", [PUSH]: "⬆ itti", [NONE]: "• tepki yok" };
  const GOSTERI = [["N", 1], ["N", 0], ["Fe", 0], ["S", 0], ["S", 1], ["N", 2], ["Fe", 3], ["S", 2], ["N", 3], ["Fe", 1]];
  const BEKLE = 12000; // son dokunuştan bu kadar sonra gösteri yeniden başlar
  const hareketli = () => animAcik() && !REDUCED_MOTION;
  const yap = (etiket, sinif, yazi) => { const e = document.createElement(etiket); e.className = sinif; if (yazi) e.textContent = yazi; return e; };

  const masa = yap("section", "dene");
  masa.setAttribute("aria-label", "Dene bakalım: test araçlarını karelerde dene");
  const baslik = yap("div", "dene-baslik");
  baslik.append(yap("b", "", "Dene bakalım!"), yap("span", "", "Bir aracı tut, kareye götür."));
  const alan = yap("div", "dene-alan"), ust = yap("div", "dene-ust"), alt = yap("div", "dene-alt");
  const sonuc = yap("div", "dene-sonuc");
  sonuc.setAttribute("role", "status");

  const araclar = {};
  ["N", "S", "Fe"].forEach((t) => {
    const yuva = yap("div", "dene-yuva"), b = yap("button", "dene-arac");
    b.type = "button";
    b.setAttribute("aria-label", TOOL_NAMES[t]);
    b.append(makePawn(t));
    yuva.append(b, yap("small", "", TOOL_NAMES[t]));
    ust.append(yuva);
    araclar[t] = { t, b, fig: b.querySelector(".pawn-fig"), x: 0, y: 0, no: 0 };
  });
  const kareler = KARELER.map(([m, kisa, ad]) => {
    const k = yap("div", "dene-kutu"), b = yap("button", "cell dene-kare");
    b.type = "button";
    b.setAttribute("aria-label", ad);
    b.append(yap("span", `dene-malzeme dene-${m}`, kisa));
    k.append(b, yap("small", "", m === "Cu" ? "Bakır/Al" : ad));
    alt.append(k);
    return { m, ad, b };
  });
  alan.append(ust, alt);
  masa.append(baslik, alan, sonuc);
  panel.append(masa);

  // ---- konum ----
  const olcek = () => alan.getBoundingClientRect().width / alan.offsetWidth || 1; // küçük ekranda sayfa küçültülmüş olabilir
  // Aracın evinden, tabanı karenin ortasına gelecek kadar uzaklığı
  function uzaklik(a, kare) {
    const o = olcek(), r = a.b.parentNode.getBoundingClientRect(), k = kare.b.getBoundingClientRect();
    return { x: (k.left + k.width / 2 - r.left - r.width / 2) / o, y: (k.top + k.height / 2 - r.top) / o - a.b.offsetHeight * 0.62 };
  }
  function tasi(a, x, y, sure = 0) {
    a.x = x; a.y = y;
    a.b.style.transition = sure ? `transform ${sure}ms ease` : "none";
    a.b.style.transform = `translate(${x}px, ${y}px)`;
  }
  function temizle(a) {
    a.no++; // süren denemesini geçersiz kıl
    a.fig.className = "pawn-fig";
    a.b.querySelectorAll(".arrows").forEach((e) => e.remove());
    a.b.classList.remove("ustte");
    if (a.kare) a.kare.b.classList.remove("flash-cekme", "flash-itme", "flash-yok");
    a.kare = null;
  }
  function eve(a) { temizle(a); tasi(a, 0, 0, hareketli() ? 350 : 0); }

  // Aracı kareye koy, tepkiyi göster, sonra evine döndür
  function dene(a, kare, elle) {
    // Karede başka araç varsa evine dönsün
    Object.values(araclar).forEach((d) => { if (d !== a && d.kare === kare) eve(d); });
    temizle(a);
    const no = a.no, r = react(a.t, kare.m), h = hareketli(), u = uzaklik(a, kare), yakin = Math.hypot(u.x - a.x, u.y - a.y) < 95;
    a.kare = kare;
    a.b.classList.add("ustte");
    const ucus = !h ? 0 : yakin ? 120 : 550;
    tasi(a, u.x, u.y, ucus);
    setTimeout(() => {
      if (no !== a.no) return;
      if (elle) Ses.play(r);
      sonuc.className = `dene-sonuc dene-${r}`;
      sonuc.textContent = `${TOOL_NAMES[a.t]}, ${kare.ad.replace("Demir", "demir").replace("Bakır/Alüminyum", "bakır/alüminyum")}: ${SONUC[r]}`;
      if (h) {
        a.fig.classList.add(`react-${r}`);
        kare.b.classList.add(`flash-${r}`);
        if (r !== NONE) {
          const o = yap("div", `arrows arrows-${r}`);
          for (let i = 0; i < 3; i++) o.append(yap("span", "", r === PULL ? "⬇" : "⬆"));
          a.b.firstChild.append(o);
        }
      }
      setTimeout(() => { if (no === a.no) eve(a); }, 2000);
    }, ucus);
  }

  // ---- kendi kendine gösteri ----
  let sira = 0, sonDokunus = -Infinity;
  const gorunur = () => masa.offsetParent !== null && !document.hidden && document.getElementById("modal-overlay").style.display !== "flex";
  function gosteri() {
    if (!hareketli() || !gorunur() || tutulan || performance.now() - sonDokunus < BEKLE) return;
    const [t, k] = GOSTERI[sira++ % GOSTERI.length];
    dene(araclar[t], kareler[k], false);
  }
  setInterval(gosteri, 3400);
  setTimeout(gosteri, 900);

  // ---- çocuk deniyor ----
  let tutulan = null, secili = null;
  function sec(a) {
    if (secili) secili.b.classList.remove("secili");
    secili = a;
    if (a) a.b.classList.add("secili");
  }
  function dokunuldu() {
    if (performance.now() - sonDokunus > BEKLE) Object.values(araclar).forEach((a) => { if (a.kare) eve(a); });
    sonDokunus = performance.now();
  }
  const MENZIL = 85; // kuvvetin hissedildiği uzaklık (piksel)
  function enYakin(a, x, y) {
    let en = null;
    kareler.forEach((k) => { const u = uzaklik(a, k), d = Math.hypot(u.x - x, u.y - y); if (!en || d < en.d) en = { k, u, d }; });
    return en;
  }
  Object.values(araclar).forEach((a) => {
    a.b.addEventListener("pointerdown", (e) => {
      if (e.button || tutulan) return;
      dokunuldu();
      const o = olcek(), r = a.b.getBoundingClientRect(), y = a.b.parentNode.getBoundingClientRect();
      temizle(a);
      // Araç yoldayken tutulduysa göründüğü yerde dursun, parmaktan kaymasın
      tasi(a, (r.left + r.width / 2 - y.left - y.width / 2) / o, (r.top - y.top) / o);
      a.b.classList.add("ustte");
      sonuc.className = "dene-sonuc"; sonuc.textContent = "";
      tutulan = { a, id: e.pointerId, bx: e.clientX / o - a.x, by: e.clientY / o - a.y, x0: e.clientX, y0: e.clientY, x: a.x, y: a.y, oynadi: false };
      try { a.b.setPointerCapture(e.pointerId); } catch (err) { /* yoksay */ }
    });
    a.b.addEventListener("pointermove", (e) => {
      const s = tutulan;
      if (!s || s.a !== a || s.id !== e.pointerId) return;
      if (!s.oynadi && Math.hypot(e.clientX - s.x0, e.clientY - s.y0) < 8) return;
      s.oynadi = true;
      sec(null);
      const o = olcek();
      s.x = e.clientX / o - s.bx; s.y = e.clientY / o - s.by;
      let { x, y } = s;
      const y0 = enYakin(a, x, y), r = react(a.t, y0.k.m);
      if (hareketli() && y0.d < MENZIL && r !== NONE) {
        const f = 1 - y0.d / MENZIL;
        if (r === PULL) { x += (y0.u.x - x) * f * 0.8; y += (y0.u.y - y) * f * 0.8; } // kareye doğru kayar
        else { // kareden uzağa ve yukarı kaçar, hafifçe titrer
          const yon = (x - y0.u.x) / (y0.d || 1);
          x += yon * f * 26 + Math.sin(performance.now() / 45) * f * 2.5; y -= f * 34;
        }
      }
      tasi(a, x, y);
    });
    const birak = (e) => {
      const s = tutulan;
      if (!s || s.a !== a || s.id !== e.pointerId) return;
      tutulan = null;
      sonDokunus = performance.now();
      if (!s.oynadi) { eve(a); return; } // dokunma: seçim "click" ile yapılır
      a.surukledi = true;
      setTimeout(() => { a.surukledi = false; }, 60);
      const en = enYakin(a, s.x, s.y);
      if (e.type === "pointerup" && en.d < 60) dene(a, en.k, true); else eve(a);
    };
    a.b.addEventListener("pointerup", birak);
    a.b.addEventListener("pointercancel", birak);
    a.b.addEventListener("click", () => {
      if (a.surukledi) return;
      dokunuldu();
      sec(secili === a ? null : a);
      sonuc.className = "dene-sonuc";
      sonuc.textContent = secili ? `${TOOL_NAMES[a.t]} seçildi. Şimdi bir kareye dokun.` : "";
      if (secili) Ses.play("tik");
    });
  });
  kareler.forEach((k) => k.b.addEventListener("click", () => {
    dokunuldu();
    if (secili) { const a = secili; sec(null); dene(a, k, true); return; }
    sonuc.className = "dene-sonuc";
    sonuc.textContent = "Önce yukarıdan bir araç seç.";
  }));

  // ---- yer: masa sığmıyorsa önce sıkışır, yine sığmazsa gizlenir (düğmeler hiç küçülmesin) ----
  // Ana sayfa ekranda dikey ortalanır; Tekli/Çoklu sayfaları yukarıdan başlar (ad yazarken klavye düğmeleri kapatmasın)
  const ekran = document.getElementById("menu-screen"), kok = document.documentElement, logo = ekran.querySelector(".logo-h1");
  const acik = () => getComputedStyle(ekran).display !== "none";
  function yerles() {
    if (!acik()) return;
    logo.style.marginTop = "";
    if (panel.style.display === "none") return;
    ekran.style.zoom = "";
    masa.className = "dene";
    masa.style.marginTop = "";
    const tasiyor = () => kok.scrollHeight > window.innerHeight;
    if (window.matchMedia("(min-width: 900px) and (orientation: landscape)").matches) { if (window.mhSigdir) window.mhSigdir(); return; }
    if (tasiyor()) masa.classList.add("dar");
    if (tasiyor()) masa.classList.add("yok");
    ortala(1);
    if (window.mhSigdir) window.mhSigdir(); // bilgisayarda büyütme (sigdir.js)
  }
  // z: sayfanın büyütme oranı; ekrandaki piksel farkı sayfanın kendi ölçüsüne çevrilir
  function ortala(z) {
    if (!acik() || panel.style.display === "none" || window.matchMedia("(min-width: 900px) and (orientation: landscape)").matches) return;
    const tasiyor = () => kok.scrollHeight > window.innerHeight;
    // Düğmelerden ayrı dursun: altta kalan boş yerin yarısı kadar (en çok 50 px) aşağı iner
    const bos = window.innerHeight - ekran.querySelector(".version").getBoundingClientRect().bottom;
    const inis = Math.min(50, Math.floor(bos / 2 / z));
    if (inis > 0) {
      masa.style.marginTop = parseFloat(getComputedStyle(masa).marginTop) + inis + "px";
      if (tasiyor()) masa.style.marginTop = "";
    }
    const ust = logo.getBoundingClientRect().top, alt = window.innerHeight - ekran.querySelector(".version").getBoundingClientRect().bottom;
    const kay = Math.floor((alt - ust) / 2 / z);
    if (kay > 0) {
      logo.style.marginTop = parseFloat(getComputedStyle(logo).marginTop) + kay + "px";
      if (tasiyor()) logo.style.marginTop = "";
    }
  }
  window.mhMenuSifirla = () => { logo.style.marginTop = ""; masa.style.marginTop = ""; };
  window.mhMenuOrtala = ortala;
  let genis = window.innerWidth, yuksek = window.innerHeight;
  window.addEventListener("resize", () => {
    if (window.innerWidth === genis && window.innerHeight === yuksek) return;
    genis = window.innerWidth; yuksek = window.innerHeight;
    Object.values(araclar).forEach(eve);
    yerles();
  });
  new MutationObserver(yerles).observe(panel, { attributes: true, attributeFilter: ["style"] });
  // Oyundan dönünce yeniden yerleş (arada ekran dönmüş olabilir)
  let acikti = acik();
  new MutationObserver(() => { const a = acik(); if (a !== acikti) { acikti = a; yerles(); } }).observe(ekran, { attributes: true, attributeFilter: ["style", "class"] });
  window.addEventListener("load", yerles);
  yerles();
})();
